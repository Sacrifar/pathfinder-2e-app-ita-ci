import { formatMessage } from '../utils/formatMessage';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { archiveGuard } from '../utils/archiveSession';
import { NotFoundPage } from './NotFoundPage';
import { useLanguage, useLocalizedName } from '../hooks/useLanguage';
import { useMediaQuery, SHEET_MOBILE_MEDIA_QUERY } from '../hooks/useMediaQuery';
import { useTurnEffects } from '../hooks/useTurnEffects';
import { useAllyEffectsReconcile } from '../hooks/useAllyEffectsReconcile';
import { useSpentEffects } from '../hooks/useSpentEffects';
import { useCriticalDeckSheet } from '../hooks/useCriticalDeckSheet';
import {
    DesktopCharacterLayout,
    AncestryBrowser,
    HeritageBrowser,
    BackgroundBrowser,
    ClassBrowser,
    AbilityBoostModal,
    FeatBrowser,
    SkillTrainingModal,
    LevelUpBoostModal,
    SkillIncreaseModal,
    CustomSlotsModal,
    TacticBrowser,
    IntBonusSkillModal,
    HeritageFeatModal,
} from '../components/desktop';
import { SheetInitiativePanel } from '../components/desktop/SheetInitiativePanel';
import type { HeritageFeatPick } from '../components/desktop/HeritageFeatModal';
import { pickerTitleLevel } from '../components/desktop/featBrowserLogic';
import { CHARACTERS_STORAGE_KEY, getCharacter, getLatestCharacter, sameCharacterContent } from '../utils/characterStorage';
import { isCustomLibraryKey, refreshCustomLibraries } from '../utils/customPack';
import { customArchiveRevision } from '../utils/customArchive';
import { commitCharacterUpdate, openStoredSheet } from '../utils/characterUpdate';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { pickFeat, pickHeritageFeat, removeFeat, selectHeritage } from '../utils/featActions';
import { shouldAdoptStoredCopy } from '../utils/storedCopyAdoption';
import { Character, createEmptyCharacter, CharacterFeat, SkillProficiency, AbilityName } from '../types';
import { LoadedFeat, getFeatById } from '../data/pf2e-loader';
import { classes } from '../data';
import { applyAbilityBoosts, applyLevelUpBoosts, type BoostRuleOptions } from '../utils/boostActions';
import { applyExtraSkillIncrease, applySkillIncrease, applySkillTraining } from '../utils/skillActions';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { applyIntBonusSkills, type IntBonusSkillEdit } from '../utils/intBonusSkills';
import { clearFeatSlotType, findOpenSlotFeatIndex, isLockedFeatEntry, openedFeatTarget, FEAT_PICKER_SLOT } from '../utils/featSelection';
import { applyAncestrySelection, applyBackgroundSelection, applyClassSelection, applySecondaryClassSelection } from '../utils/characterSelections';
import { SESSION_GIFT_APPLIED } from '../services/sessionGiftDelivery';
import { addTacticToFolio, getLearnedTacticIds, getTacticsFolioSize, getTacticsPickerLimits, hasTactics, isCommander } from '../utils/commanderTactics';
import { scheduleWarmPrereqIndexes } from '../utils/prereqValidator';

type LevelUpBoostLevel = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20;
type SelectionType = 'ancestry' | 'heritage' | 'background' | 'class' | 'secondaryClass' | 'boost' | 'ancestryFeat' | 'classFeat' | 'secondClassFeat' | 'archetypeFeat' | 'skillTraining' | 'boost2' | 'boost3' | 'boost4' | 'boost5' | 'boost6' | 'boost7' | 'boost8' | 'boost9' | 'boost10' | 'boost11' | 'boost12' | 'boost13' | 'boost14' | 'boost15' | 'boost16' | 'boost17' | 'boost18' | 'boost19' | 'boost20' | 'skillFeat' | 'generalFeat' | 'skillIncrease' | 'tactics' | 'intBonusSkills' | 'heritageFeat' | 'extraSkillIncrease' | 'customSlots' | null;

const CharacterSheetPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    // /sheet stays mounted through creation. A blank character has no stored copy to lose.
    const createdId = useRef<string>();
    const [currentArchive] = useState(archiveGuard);
    const { t } = useLanguage();
    const getName = useLocalizedName();
    const isMobile = useMediaQuery(SHEET_MOBILE_MEDIA_QUERY);
    const [character, setCharacter] = useState<Character | null>(null);
    const characterRef = useRef<Character | null>(null);
    // The raw copy behind the visible sheet, independent of cache invalidations.
    const storedRef = useRef<Character>();
    const libraryRevision = useRef(0);
    characterRef.current = character;
    const [notFound, setNotFound] = useState(false);
    const [selectionType, setSelectionType] = useState<SelectionType>(null);
    const [selectionLevel, setSelectionLevel] = useState<number | null>(null);
    const [selectionSlotIndex, setSelectionSlotIndex] = useState<number>(0);
    const [preSelectedFeatId, setPreSelectedFeatId] = useState<string | null>(null);
    // Level of the feat entry that opened the picker (title only; selection, replacement and removal never read it)
    const [preSelectedFeatLevel, setPreSelectedFeatLevel] = useState<number | null>(null);
    // Index in character.feats of the row that opened the picker: «Remove» takes that copy of a repeatable feat
    const [preSelectedEntryIndex, setPreSelectedEntryIndex] = useState<number | null>(null);

    useEffect(() => {
        // B271: build the feat picker's prerequisite indexes while the browser is idle, so the first opening is not slow
        return scheduleWarmPrereqIndexes();
    }, []);

    useEffect(() => {
        // Delivery starts from the current storage cache, which already contains
        // unsaved/debounced sheet edits. Refresh React too, so the next edit keeps the gift.
        const receive = (event: Event) => {
            const updated = (event as CustomEvent<Character>).detail;
            if (characterRef.current?.id !== updated.id) return;
            storedRef.current = getCharacter(updated.id);
            setCharacter(updated);
        };
        window.addEventListener(SESSION_GIFT_APPLIED, receive);
        return () => window.removeEventListener(SESSION_GIFT_APPLIED, receive);
    }, []);

    useEffect(() => {
        // A newer copy of this character reached storage from outside the sheet (cloud sync download, another tab):
        // adopt it, otherwise the next edit here would silently overwrite it with this older state.
        // Edits made here are stamped in storage and in state alike, so they never look "newer".
        let active = true;
        const adoptNewerStoredCopy = (fromStorage: boolean) => {
            const sheetId = id ?? createdId.current;
            if (!active || !currentArchive()) return;
            refreshCustomLibraries();
            // A different listener may have refreshed the libraries before this page.
            // Consume each revision once, even when the character notice arrived first.
            const changed = libraryRevision.current !== customArchiveRevision();
            libraryRevision.current = customArchiveRevision();
            if (!sheetId) {
                if (changed) setCharacter(c => c && recalculateCharacter(c));
                return;
            }
            const stored = getLatestCharacter(sheetId);
            const current = characterRef.current;
            if (current && current.id !== sheetId) return;
            if (!stored) {
                setCharacter(null);
                setNotFound(true);
                return;
            }
            const before = storedRef.current;
            if (current && !shouldAdoptStoredCopy(stored, current, sheetId, () =>
                changed || !before || (before !== stored && !sameCharacterContent(stored, before)))) return;
            setNotFound(false);
            // Never echo a remote calculation: another version can produce different numbers at the same timestamp.
            const view = changed && fromStorage ? openStoredSheet(stored) : prepareStoredCharacter(stored);
            storedRef.current = getCharacter(sheetId);
            setCharacter(view);
        };
        // Deferred: the storage layer's own 'storage' listener must drop its cache first
        const onOutsideChange = (event: Event) => {
            const key = (event as StorageEvent).key;
            const libraryEvent = event.type === 'storage' && isCustomLibraryKey(key);
            if (event.type === 'storage' && key !== null && key !== CHARACTERS_STORAGE_KEY && !libraryEvent) return;
            setTimeout(() => adoptNewerStoredCopy(event.type === 'storage'), 0);
        };
        const resume = () => {
            if (document.visibilityState !== 'hidden') adoptNewerStoredCopy(false);
        };
        window.addEventListener('pageshow', resume);
        document.addEventListener('visibilitychange', resume);
        window.addEventListener('pf2e-characters-synced', onOutsideChange);
        window.addEventListener('storage', onOutsideChange);
        return () => {
            active = false;
            window.removeEventListener('pageshow', resume);
            document.removeEventListener('visibilitychange', resume);
            window.removeEventListener('pf2e-characters-synced', onOutsideChange);
            window.removeEventListener('storage', onOutsideChange);
        };
    }, [id, currentArchive]);

    useEffect(() => {
        createdId.current = undefined;
        storedRef.current = undefined;
        refreshCustomLibraries();
        const found = id ? getLatestCharacter(id) : undefined;
        libraryRevision.current = customArchiveRevision();
        if (id) {
            if (found) {
                setNotFound(false);
                setCharacter(openStoredSheet(found));
                storedRef.current = getCharacter(id);
                return;
            }
            // An explicit id that matches no stored character: show a not-found state instead of a blank sheet
            setNotFound(true);
            return;
        }
        setNotFound(false);

        // Create new character if not found
        const newChar = createEmptyCharacter();
        newChar.name = '';
        setCharacter(newChar);
    }, [id]);

    // Stable callbacks (useCallback): DesktopCharacterLayout is memoized on its props.
    const handleCharacterUpdate = useCallback((updated: Character, base = storedRef.current, source?: 'automatic') => {
        if (!currentArchive()) return;
        const saved = commitCharacterUpdate(updated, base, source);
        if (!saved) {
            setNotFound(true);
            setCharacter(null);
            return;
        }
        storedRef.current = getCharacter(saved.id);
        if (!id && !createdId.current && storedRef.current) createdId.current = saved.id;
        setCharacter(saved);
    }, [currentArchive, id]);

    // Round-based effects follow this character's turn in the remote session initiative (start and end)
    useTurnEffects(character, updated => {
        // The turn listener can already be working on a download while the
        // sheet is still waiting for its deferred adoption callback.
        const cached = getCharacter(updated.id);
        const adopted = shouldAdoptStoredCopy(cached, characterRef.current, updated.id);
        handleCharacterUpdate(updated, adopted ? cached : storedRef.current, 'automatic');
    });
    // Buff degli alleati: ritiro / «non confermato» degli effetti ricevuti, qualunque pannello sia aperto (desktop e mobile)
    useAllyEffectsReconcile(character, updated => handleCharacterUpdate(updated, storedRef.current, 'automatic'));
    // Effetti di un solo uso (Sure Strike, Bless Ally...): il tiro che consuma la spunta spegne l'effetto
    useSpentEffects(character, handleCharacterUpdate);
    // Mazzo dei critici (opzione del tavolo): la finestra dei dadi pesca dal mazzo salvato su questa scheda
    useCriticalDeckSheet(character, characterRef, handleCharacterUpdate);

    const handleOpenSelection = useCallback((type: string, targetLevel?: number, slotIndex?: number) => {
        const validTypes = ['ancestry', 'heritage', 'background', 'class', 'secondaryClass', 'boost', 'ancestryFeat', 'classFeat', 'secondClassFeat', 'archetypeFeat', 'skillTraining', 'boost2', 'boost3', 'boost4', 'boost5', 'boost6', 'boost7', 'boost8', 'boost9', 'boost10', 'boost11', 'boost12', 'boost13', 'boost14', 'boost15', 'boost16', 'boost17', 'boost18', 'boost19', 'boost20', 'skillFeat', 'generalFeat', 'skillIncrease', 'tactics', 'intBonusSkills', 'heritageFeat', 'extraSkillIncrease', 'customSlots'];
        if (validTypes.includes(type)) {
            // Every opening from a slot starts clean: a feat pre-selected by an earlier opening (handleOpenFeatBrowser, which sets
            // its own pre-selection AFTER and does not go through here) must not follow the user to another slot.
            setPreSelectedFeatId(null);
            setPreSelectedFeatLevel(null);
            setPreSelectedEntryIndex(null);
            setSelectionType(type as SelectionType);
            setSelectionLevel(targetLevel ?? null);
            setSelectionSlotIndex(slotIndex ?? 0);
        }
    }, []);

    const handleCloseSelection = () => {
        setSelectionType(null);
        setSelectionLevel(null);
        setSelectionSlotIndex(0);
        setPreSelectedFeatId(null);
        setPreSelectedFeatLevel(null);
        setPreSelectedEntryIndex(null);
    };

    const handleOpenFeatBrowser = useCallback((featId: string, entryLevel?: number, entryIndex?: number) => {
        // Determine the feat category from the feat
        const feat = getFeatById(featId);

        if (!feat) return;

        // The entry that was clicked: its slot is the one the picker is open on (never the current level's). The plan's rows can
        // lag behind the sheet (useWarmPlanCharacter): their index counts only while it still names that feat at that level
        const current = characterRef.current;
        const isClicked = (f: CharacterFeat | undefined) => f?.featId === featId && (entryLevel === undefined || f.level === entryLevel);
        const found = current?.feats.findIndex(isClicked) ?? -1;
        const index = entryIndex !== undefined && isClicked(current?.feats[entryIndex]) ? entryIndex : found >= 0 ? found : undefined;
        const target = current && index !== undefined ? openedFeatTarget(current, index) : undefined;
        const locked = !current || index === undefined || isLockedFeatEntry(current, current.feats[index]);

        // Set the pre-selected feat
        setPreSelectedFeatId(featId);
        setPreSelectedFeatLevel(entryLevel ?? null);
        setPreSelectedEntryIndex(index ?? null);

        // Determine the selection type based on feat category
        let selectionTypeValue: SelectionType = 'generalFeat';
        if (feat.category === 'ancestry') {
            selectionTypeValue = 'ancestryFeat';
        } else if (feat.category === 'class') {
            // Check if it's an archetype feat
            if (feat.traits.includes('archetype')) {
                selectionTypeValue = 'archetypeFeat';
            } else {
                selectionTypeValue = 'classFeat';
            }
        } else if (feat.category === 'skill') {
            selectionTypeValue = 'skillFeat';
        } else if (feat.category === 'general') {
            selectionTypeValue = 'generalFeat';
        }
        // The entry's slot wins over the category (a skill feat in a general slot, an archetype feat in a class slot, the
        // Dual Class second class). A locked entry only shows the feat, in its category's list
        if (target?.pickerType && !locked) selectionTypeValue = target.pickerType as SelectionType;

        setSelectionType(selectionTypeValue);
        setSelectionLevel(target?.level ?? null);
        setSelectionSlotIndex(target?.slotIndex ?? 0);
    }, []);

    // Picker opened on a feat of the sheet that cannot be swapped from here (or on no entry at all)
    const openedEntry = preSelectedEntryIndex !== null ? character?.feats[preSelectedEntryIndex] : undefined;
    const openedLocked = preSelectedFeatId !== null && (!character || !openedEntry || isLockedFeatEntry(character, openedEntry));
    const lockedNote = openedLocked ? t('feats.lockedEntry') : undefined;
    const pickerPlace = { selectionType, selectionLevel, selectionSlotIndex, entryIndex: preSelectedEntryIndex };

    const handleSelectAncestry = (ancestryId: string) => {
        if (character && character.ancestryId !== ancestryId) {
            handleCharacterUpdate(applyAncestrySelection(character, ancestryId));
        }
        setSelectionType(null);
    };

    const handleSelectHeritage = (heritageId: string) => {
        if (character) handleCharacterUpdate(selectHeritage(character, heritageId));
        setSelectionType(null);
    };

    const handleApplyHeritageFeat = (featId: string, pick?: HeritageFeatPick) => {
        const updated = character ? pickHeritageFeat(character, featId, pick) : null;
        if (updated) handleCharacterUpdate(updated);
        // Close the modal and clear pending state
        setSelectionType(null);
    };

    // Lore picked in the background browser (survives the skill-overlap modal round trip)

    const handleSelectBackground = (backgroundId: string) => {
        if (character && character.backgroundId !== backgroundId) {
            const updated = applyBackgroundSelection(character, backgroundId, undefined, undefined);
            if (updated) handleCharacterUpdate(updated);
        }
        setSelectionType(null);
    };

    const handleSelectClass = (classId: string) => {
        if (character && character.classId !== classId) handleCharacterUpdate(applyClassSelection(character, classId));
        setSelectionType(null);
    };

    const handleSelectSecondaryClass = (classId: string) => {
        if (character) handleCharacterUpdate(applySecondaryClassSelection(character, classId));
        setSelectionType(null);
    };

    const handleApplyBoosts = (
        scores: Character['abilityScores'],
        boosts: Character['abilityBoosts'],
        options?: BoostRuleOptions,
    ) => {
        if (character) handleCharacterUpdate(applyAbilityBoosts(character, scores, boosts, options));
        setSelectionType(null);
    };

    // Feat occupying the slot the picker is open on (left out of the prerequisite view: picking another feat replaces it)
    const openSlotFeatIndexFor = (slotType: CharacterFeat['slotType']) => {
        if (!character || openedLocked) return undefined;
        if (openedEntry) return preSelectedEntryIndex ?? undefined;
        return findOpenSlotFeatIndex(character, slotType, selectionLevel ?? character.level, selectionSlotIndex);
    };

    // Level in the picker title: the slot's level; opened from a feat already chosen (no slot level) it is that feat's own level, or none
    const titleLevelFor = (slotType: NonNullable<CharacterFeat['slotType']>): number | null => {
        const pre = preSelectedFeatId ? getFeatById(preSelectedFeatId) : undefined;
        return pickerTitleLevel({
            selectionLevel, clickedLevel: preSelectedFeatLevel, feats: character?.feats,
            ids: preSelectedFeatId ? [preSelectedFeatId, pre?.id, pre?.rawId] : [], slotType,
        });
    };

    const handleSelectFeat = (
        feat: LoadedFeat,
        source: CharacterFeat['source'],
        choices?: Record<string, string>,
        grantedItems?: Array<{ uuid: string; type: string }>
    ) => {
        // The picker is disabled on a locked entry: nothing is ever written elsewhere in its place
        if (openedLocked) {
            handleCloseSelection();
            return;
        }
        if (character) {
            const updatedCharacter = pickFeat(character, pickerPlace, { feat, source, choices, grantedItems });
            if (!updatedCharacter) {
                alert(t('errors.cannotReplaceGrantedFeat') || 'This feat was automatically granted by your class specialization and cannot be changed.');
                return; // Prevent the feat replacement
            }

            handleCharacterUpdate(updatedCharacter);
        }
        // Il browser riaperto da un altro slot non riparte dal talento/livello della scelta precedente
        handleCloseSelection();
    };

    const handleApplySkillTraining = (trainedSkills: SkillProficiency[], manualSkillTraining: string[], classSkillChoice?: string, draft?: string[]) => {
        if (character) handleCharacterUpdate(applySkillTraining(character, trainedSkills, manualSkillTraining, classSkillChoice, draft));
        setSelectionType(null);
    };

    const handleApplyLevelUpBoosts = (level: LevelUpBoostLevel, boosts: AbilityName[]) => {
        if (character) handleCharacterUpdate(applyLevelUpBoosts(character, level, boosts));
        setSelectionType(null);
    };

    const handleApplyExtraSkillIncrease = (skillName: string) => {
        if (!character || !selectionLevel) return;
        handleCharacterUpdate(applyExtraSkillIncrease(character, selectionLevel, selectionSlotIndex, skillName));
    };

    const handleApplySkillIncrease = (skillName: string) => {
        if (character && selectionLevel) handleCharacterUpdate(applySkillIncrease(character, selectionLevel, skillName));
        setSelectionType(null);
        setSelectionLevel(null);
    };

    const _handleSelectKineticistImpulse = (feats: CharacterFeat[]) => {
        if (character) {
            const updated = recalculateCharacter({
                ...character,
                feats: [...character.feats, ...feats],
            });
            handleCharacterUpdate(updated);
        }
        setSelectionType(null);
    };

    const handleApplyIntBonusSkills = (intBonusSkills: IntBonusSkillEdit) => {
        if (character) {
            const updated = applyIntBonusSkills(character, intBonusSkills);
            // The modal already checked and applied the pick to this snapshot.
            handleCharacterUpdate(updated, intBonusSkills.latestSheet ?? storedRef.current);
        }
        setSelectionType(null);
    };

    // The browser calls onClose immediately after onRemove. Decline that close if the player
    // highlighted a different owned feat in the list. An empty slot has no removal action at all.
    const pickerSlot = selectionType && FEAT_PICKER_SLOT[selectionType];
    const removalIndex = preSelectedFeatId !== null ? preSelectedEntryIndex ?? undefined
        : pickerSlot ? openSlotFeatIndexFor(pickerSlot) : undefined;
    let removalDeclined = false;
    const featBrowserActions = {
        onRemove: removalIndex === undefined || !character ? undefined : (featId: string) => {
            const updated = removeFeat(character, pickerPlace, featId);
            if (updated) handleCharacterUpdate(updated);
            else {
                removalDeclined = true;
                const selected = getFeatById(featId);
                alert(selected ? `${getName(selected)} — ${t('feats.lockedEntry')}` : t('feats.lockedEntry'));
            }
        },
        onClose: () => {
            if (!removalDeclined) handleCloseSelection();
            removalDeclined = false;
        },
    };

    // Removes every feat stored in slots of the open slot's type (all levels), plus the bonus feats they granted
    const handleClearSlotFeats = () => {
        if (!character || !selectionType) return;
        const openSlotType = FEAT_PICKER_SLOT[selectionType];
        if (!openSlotType) return;
        const updatedCharacter = clearFeatSlotType(character, openSlotType);
        if (!updatedCharacter) return;
        handleCharacterUpdate(updatedCharacter);
    };

    if (notFound) {
        return <NotFoundPage messageKey="sheet.notFoundCharacter" />;
    }

    if (!character) {
        if (isMobile) {
            return <main className="mobile-character-sheet" role="status">{t('sheet.loadingPanel')}</main>;
        }
        return (
            <div className="desktop-layout" style={{ alignItems: 'center', justifyContent: 'center' }}>
                <div className="loading-spinner"></div>
            </div>
        );
    }

    // Dual Class: name of the second class, in the title of its class feat slot's picker
    const secondClass = classes.find(c => c.id === character.secondaryClassId);
    const secondClassName = secondClass ? getName(secondClass) : '';

    return (
        <>
            <DesktopCharacterLayout
                // A new import must not inherit the previous sheet's menu, tabs or detail dialogs.
                key={character.id}
                mobile={isMobile}
                character={character}
                onCharacterUpdate={handleCharacterUpdate}
                onOpenSelection={handleOpenSelection}
                onOpenFeatBrowser={handleOpenFeatBrowser}
            />
            {!isMobile && <SheetInitiativePanel character={character} />}

            {/* Selection Modals */}
            {selectionType === 'ancestry' && (
                <AncestryBrowser
                    currentAncestryId={character.ancestryId}
                    onClose={handleCloseSelection}
                    onSelect={handleSelectAncestry}
                />
            )}

            {selectionType === 'heritage' && (
                <HeritageBrowser
                    ancestryId={character.ancestryId}
                    currentHeritageId={character.heritageId}
                    currentSkillChoice={character.heritageSkillChoice}
                    character={character}
                    onClose={handleCloseSelection}
                    onSelect={handleSelectHeritage}
                />
            )}

            {selectionType === 'background' && (
                <BackgroundBrowser
                    currentBackgroundId={character.backgroundId}
                    currentLoreChoice={character.backgroundLoreChoice}
                    currentSkillChoice={character.backgroundSkillChoice}
                    onClose={handleCloseSelection}
                    onSelect={handleSelectBackground}
                />
            )}

            {selectionType === 'class' && (
                <ClassBrowser
                    currentClassId={character.classId}
                    onClose={handleCloseSelection}
                    onSelect={handleSelectClass}
                />
            )}

            {selectionType === 'secondaryClass' && (
                <ClassBrowser
                    currentClassId={character.secondaryClassId || ''}
                    excludeClassId={character.classId}
                    onClose={handleCloseSelection}
                    onSelect={handleSelectSecondaryClass}
                />
            )}

            {selectionType === 'boost' && (
                <AbilityBoostModal
                    character={character}
                    onClose={handleCloseSelection}
                    onApply={handleApplyBoosts}
                />
            )}

            {selectionType === 'ancestryFeat' && (
                <FeatBrowser
                    {...featBrowserActions}
                    onSelect={handleSelectFeat}
                    onClearSlot={handleClearSlotFeats}
                    filterCategory="ancestry"
                    characterLevel={selectionLevel ?? character.level}
                    ancestryId={character.ancestryId}
                    heritageId={character.heritageId}
                    character={character}
                    openSlotFeatIndex={openSlotFeatIndexFor('ancestry')}
                    titleLevel={titleLevelFor('ancestry')}
                    preSelectedFeatId={preSelectedFeatId}
                    lockedNote={lockedNote}
                />
            )}

            {selectionType === 'classFeat' && (
                <FeatBrowser
                    {...featBrowserActions}
                    onSelect={handleSelectFeat}
                    onClearSlot={handleClearSlotFeats}
                    filterCategory="class"
                    characterLevel={selectionLevel ?? character.level}
                    classId={character.classId}
                    character={character}
                    openSlotFeatIndex={openSlotFeatIndexFor('class')}
                    titleLevel={titleLevelFor('class')}
                    preSelectedFeatId={preSelectedFeatId}
                    lockedNote={lockedNote}
                />
            )}

            {selectionType === 'secondClassFeat' && (
                // Dual Class: the second class's slot lists the second class's feats (and archetype feats, as a class slot does)
                <FeatBrowser
                    {...featBrowserActions}
                    onSelect={handleSelectFeat}
                    onClearSlot={handleClearSlotFeats}
                    filterCategory="class"
                    characterLevel={selectionLevel ?? character.level}
                    classId={character.secondaryClassId}
                    character={character}
                    openSlotFeatIndex={openSlotFeatIndexFor('secondClass')}
                    titleLevel={titleLevelFor('secondClass')}
                    kindTitle={secondClassName ? formatMessage(t('builder.secondClassFeat'), { class: secondClassName }) : undefined}
                    clearSlotType="secondClass"
                    preSelectedFeatId={preSelectedFeatId}
                    lockedNote={lockedNote}
                />
            )}

            {selectionType === 'archetypeFeat' && (
                <FeatBrowser
                    {...featBrowserActions}
                    onSelect={handleSelectFeat}
                    onClearSlot={handleClearSlotFeats}
                    filterCategory="class"
                    characterLevel={selectionLevel ?? character.level}
                    character={character}
                    archetypeOnly={true}
                    openSlotFeatIndex={openSlotFeatIndexFor('archetype')}
                    titleLevel={titleLevelFor('archetype')}
                    preSelectedFeatId={preSelectedFeatId}
                    lockedNote={lockedNote}
                />
            )}

            {selectionType === 'skillFeat' && (
                <FeatBrowser
                    {...featBrowserActions}
                    onSelect={handleSelectFeat}
                    onClearSlot={handleClearSlotFeats}
                    filterCategory="skill"
                    characterLevel={selectionLevel ?? character.level}
                    character={character}
                    openSlotFeatIndex={openSlotFeatIndexFor('skill')}
                    titleLevel={titleLevelFor('skill')}
                    preSelectedFeatId={preSelectedFeatId}
                    lockedNote={lockedNote}
                />
            )}

            {selectionType === 'generalFeat' && (
                <FeatBrowser
                    {...featBrowserActions}
                    onSelect={handleSelectFeat}
                    onClearSlot={handleClearSlotFeats}
                    filterCategory="general"
                    characterLevel={selectionLevel ?? character.level}
                    character={character}
                    openSlotFeatIndex={openSlotFeatIndexFor('general')}
                    titleLevel={titleLevelFor('general')}
                    preSelectedFeatId={preSelectedFeatId}
                    lockedNote={lockedNote}
                />
            )}

            {selectionType === 'skillTraining' && (
                <SkillTrainingModal
                    character={character}
                    onClose={handleCloseSelection}
                    onApply={handleApplySkillTraining}
                />
            )}

            {selectionType?.startsWith('boost') && selectionType !== 'boost' && (() => {
                const boostLevel = Number(selectionType.slice(5)) as LevelUpBoostLevel;
                return (
                    <LevelUpBoostModal
                        character={character}
                        level={boostLevel}
                        onClose={handleCloseSelection}
                        onApply={(boosts) => handleApplyLevelUpBoosts(boostLevel, boosts)}
                    />
                );
            })()}

            {selectionType === 'extraSkillIncrease' && selectionLevel && (
                <SkillIncreaseModal
                    character={character}
                    level={selectionLevel}
                    extraIndex={selectionSlotIndex}
                    onClose={handleCloseSelection}
                    onApply={handleApplyExtraSkillIncrease}
                />
            )}

            {selectionType === 'customSlots' && (
                <CustomSlotsModal
                    character={character}
                    onClose={handleCloseSelection}
                    onChange={(patch) => handleCharacterUpdate(recalculateCharacter({ ...character, ...patch }))}
                />
            )}

            {selectionType === 'skillIncrease' && selectionLevel && (
                <SkillIncreaseModal
                    character={character}
                    level={selectionLevel}
                    onClose={handleCloseSelection}
                    onApply={handleApplySkillIncrease}
                />
            )}



            {selectionType === 'tactics' && hasTactics(character) && (() => {
                // Earlier rows edit the current class folio (including retraining). Later rows still allow planning ahead.
                const row = selectionLevel ?? character.level;
                const level = isCommander(character) ? Math.max(row, character.level) : row;
                const learned = getLearnedTacticIds(character, level);
                // Choices parked on future rows already occupy slots. Never offer an extra slot after lowering the level.
                const maxSelections = Math.max(learned.length, getTacticsFolioSize(character, level));
                const limits = getTacticsPickerLimits(character, level);

                return (
                    <TacticBrowser
                        characterLevel={level}
                        allowedTiers={limits.tiers}
                        maxExpert={limits.maxExpert}
                        knownTactics={learned}
                        maxSelections={maxSelections}
                        onSelect={(tactic) => {
                            // Prepared too when there is room. Don't close the browser - let user continue selecting
                            if (character) handleCharacterUpdate(addTacticToFolio(character, tactic.id, level));
                        }}
                        onRemove={(tacticId) => {
                            if (character) {
                                const currentTactics = character.tactics || { known: [], prepared: [] };
                                const newKnown = currentTactics.known.filter(id => id !== tacticId);
                                const newPrepared = currentTactics.prepared.filter(id => id !== tacticId);

                                handleCharacterUpdate({
                                    ...character,
                                    tactics: {
                                        ...currentTactics,
                                        known: newKnown,
                                        prepared: newPrepared,
                                    },
                                });
                            }
                        }}
                        onClose={handleCloseSelection}
                    />
                );
            })()}

            {selectionType === 'intBonusSkills' && character && (
                <IntBonusSkillModal
                    character={character}
                    level={selectionLevel ?? undefined}
                    onClose={handleCloseSelection}
                    onApply={handleApplyIntBonusSkills}
                />
            )}

            {selectionType === 'heritageFeat' && character && (
                <HeritageFeatModal
                    isOpen={true}
                    heritageId={character.heritageId || ''}
                    character={character}
                    onClose={() => {
                        setSelectionType(null);
                    }}
                    onApply={handleApplyHeritageFeat}
                />
            )}


        </>
    );
};

export default CharacterSheetPage;
