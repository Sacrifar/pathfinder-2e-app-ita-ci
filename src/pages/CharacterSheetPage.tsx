import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { hasClassFeatureOf } from '../utils/classFeatureOf';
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
import { isBlankCharacter } from '../utils/blankCharacter';
import { getCharacterFeatSlots } from '../utils/levelingSchedule';
import { getCharacter, upsertCharacter } from '../utils/characterStorage';
import { shouldAdoptStoredCopy } from '../utils/storedCopyAdoption';
import { Character, createEmptyCharacter, CharacterFeat, SkillProficiency, AbilityName } from '../types';
import { LoadedFeat, getClasses, getFeats, getFeatById } from '../data/pf2e-loader';
import { backgrounds, classes } from '../data';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { updateSpellSlotsForLevel } from '../utils/spellcastingInitializer';
import { updateDedicationTrackingOnRemove, reconcileDedicationTracking, removeDedicationAndArchetypeFeats, removeSingleDedicationEntry, isArchetypeDedication, isArchetypeEntryFeat } from '../utils/archetypeDedication';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { applyIntBonusSkills } from '../utils/intBonusSkills';
import { getIntBonusSkillSlots } from '../utils/recalcAbilitiesSkills';
import { applyFeatSelection, clearFeatSlotType, findOpenSlotFeatIndex, isLockedFeatEntry, openedFeatTarget, FEAT_PICKER_SLOT } from '../utils/featSelection';
import { applyAncestrySelection, applyBackgroundSelection, applyClassSelection, applySecondaryClassSelection } from '../utils/characterSelections';
import { getClassTrainedSkills } from '../utils/classTrainedSkills';
import { getHeritagePickFeat, removeHeritagePickFeats } from '../utils/heritageFeatChoices';
import { hasOnlyGrantedCopies, isGrantedFeatEntry, withoutRemovedFeat } from '../utils/backgroundItemFeats';
import { SESSION_GIFT_APPLIED } from '../services/sessionGiftDelivery';
import { getMaxPreparedTactics, getTacticsFolioSize } from '../utils/commanderTactics';
import { scheduleWarmPrereqIndexes } from '../utils/prereqValidator';

type LevelUpBoostLevel = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20;
type SelectionType = 'ancestry' | 'heritage' | 'background' | 'class' | 'secondaryClass' | 'boost' | 'ancestryFeat' | 'classFeat' | 'secondClassFeat' | 'archetypeFeat' | 'skillTraining' | 'boost2' | 'boost3' | 'boost4' | 'boost5' | 'boost6' | 'boost7' | 'boost8' | 'boost9' | 'boost10' | 'boost11' | 'boost12' | 'boost13' | 'boost14' | 'boost15' | 'boost16' | 'boost17' | 'boost18' | 'boost19' | 'boost20' | 'skillFeat' | 'generalFeat' | 'skillIncrease' | 'tactics' | 'intBonusSkills' | 'heritageFeat' | 'extraSkillIncrease' | 'customSlots' | null;

const CharacterSheetPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const { t } = useLanguage();
    const getName = useLocalizedName();
    const isMobile = useMediaQuery(SHEET_MOBILE_MEDIA_QUERY);
    const [character, setCharacter] = useState<Character | null>(null);
    const characterRef = useRef<Character | null>(null);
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
            setCharacter(current => current?.id === updated.id ? updated : current);
        };
        window.addEventListener(SESSION_GIFT_APPLIED, receive);
        return () => window.removeEventListener(SESSION_GIFT_APPLIED, receive);
    }, []);

    useEffect(() => {
        // A newer copy of this character reached storage from outside the sheet (cloud sync download, another tab):
        // adopt it, otherwise the next edit here would silently overwrite it with this older state.
        // Edits made here are stamped in storage and in state alike, so they never look "newer".
        if (!id) return;
        const adoptNewerStoredCopy = () => {
            const stored = getCharacter(id);
            if (!stored || !shouldAdoptStoredCopy(stored, characterRef.current, id)) return;
            const adopted = prepareStoredCharacter(stored);
            upsertCharacter(adopted, { silent: true });
            setCharacter(adopted);
        };
        // Deferred: the storage layer's own 'storage' listener must drop its cache first
        const onOutsideChange = () => { setTimeout(adoptNewerStoredCopy, 0); };
        window.addEventListener('pf2e-characters-synced', onOutsideChange);
        window.addEventListener('storage', onOutsideChange);
        return () => {
            window.removeEventListener('pf2e-characters-synced', onOutsideChange);
            window.removeEventListener('storage', onOutsideChange);
        };
    }, [id]);

    useEffect(() => {
        if (id) {
            // Load character from the storage cache
            const found = getCharacter(id);
            {
                if (found) {
                    const migrated = prepareStoredCharacter(found);

                    // Single silent save of the migrated + recalculated character: it never changes updatedAt nor
                    // goes to the cloud, and is skipped when nothing changed (opening a sheet is not an edit)
                    upsertCharacter(migrated, { silent: true });

                    setNotFound(false);
                    setCharacter(migrated);
                    return;
                }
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
    const handleCharacterUpdate = useCallback((updated: Character) => {
        // ALWAYS recalculate character on any update to ensure saves, perception, and HP are correct
        // This handles level ups, feat additions, and any other changes
        // The dedication tracking is derived from the feats: keep it in line whatever changed them
        let recalculated = recalculateCharacter(reconcileDedicationTracking(updated));
        // Update spell slots when level changes for spellcaster classes
        recalculated = updateSpellSlotsForLevel(recalculated);

        // Persist (debounced; cache is updated immediately). The stored copy carries the bumped updatedAt:
        // keep the state in line with it, so a later "newer copy in storage" check only fires for outside changes.
        if (!getCharacter(recalculated.id) && isBlankCharacter(recalculated)) {
            // Don't persist a still-blank new character (nothing chosen yet)
            setCharacter(recalculated);
            return;
        }
        const stored = upsertCharacter(recalculated);
        setCharacter(stored.updatedAt === recalculated.updatedAt ? recalculated : { ...recalculated, updatedAt: stored.updatedAt });
    }, []);

    // Round-based effects follow this character's turn in the remote session initiative (start and end)
    useTurnEffects(character, handleCharacterUpdate);
    // Buff degli alleati: ritiro / «non confermato» degli effetti ricevuti, qualunque pannello sia aperto (desktop e mobile)
    useAllyEffectsReconcile(character, handleCharacterUpdate);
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

    const handleSelectAncestry = (ancestryId: string) => {
        if (character) {
            handleCharacterUpdate(applyAncestrySelection(character, ancestryId));
        }
        setSelectionType(null);
    };

    const handleSelectHeritage = (heritageId: string) => {
        if (character) {
            const same = heritageId === character.heritageId;
            handleCharacterUpdate(recalculateCharacter({
                ...character, heritageId,
                heritageChoice: same ? character.heritageChoice : undefined,
                heritageSkillChoice: same ? character.heritageSkillChoice : undefined,
                heritageGrantPicks: same ? character.heritageGrantPicks : undefined,
                heritageChoices: same ? character.heritageChoices : undefined,
            }));
        }
        setSelectionType(null);
    };

    const handleApplyHeritageFeat = (featId: string, pick?: HeritageFeatPick) => {
        const heritageId = character?.heritageId;
        if (character && heritageId && pick) {
            const current = getHeritagePickFeat(character);
            if (current && heritageId === character.heritageId && (current.featId === pick.feat.id || current.featId === pick.feat.rawId)) {
                setSelectionType(null);
                return;
            }

            // The pick goes through the regular feat selection (ChoiceSets, granted feats, dedication tracking)
            // and is tagged grantedBy = heritage so a heritage swap drops it
            const base: Character = {
                ...removeHeritagePickFeats(character),
                heritageId,
                heritageChoice: featId,
                heritageChoices: heritageId === character.heritageId ? character.heritageChoices : undefined,
            };
            const updated = applyFeatSelection(base, {
                feat: pick.feat,
                source: 'heritage',
                slotType: 'ancestry',
                level: 1,
                choices: pick.choices,
                grantedItems: pick.grantedItems,
                grantedBy: heritageId,
            }, 0);
            if (updated) handleCharacterUpdate(updated);
        }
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
        options?: { alternateAncestryBoosts: boolean; voluntaryFlaws: AbilityName[] },
    ) => {
        if (character) {
            // The modal previews the same calculation recalculateCharacter runs, and the optional rules
            // (alternate ancestry boosts, voluntary flaws) are stored with the boosts
            const updated: Character = {
                ...character,
                abilityScores: scores,
                abilityBoosts: boosts,
                ...(options ? {
                    alternateAncestryBoosts: options.alternateAncestryBoosts || undefined,
                    voluntaryFlaws: options.voluntaryFlaws.length > 0 ? options.voluntaryFlaws : undefined,
                } : {}),
            };

            // Validate INT bonus skills: remove skills for levels that no longer have INT boosts
            if (character.intBonusSkills && Object.keys(character.intBonusSkills).length > 0) {
                const validatedIntBonusSkills: { [level: number]: string[] } = {};
                const removedSkillNames = new Set<string>();

                for (const [lvl, skills] of Object.entries(character.intBonusSkills)) {
                    const level = parseInt(lvl);
                    // Skills paid by the INT modifier gain at that level (a half boost at 18+ gives none)
                    const intBoostsAtLevel = getIntBonusSkillSlots({ ...character, abilityBoosts: boosts }, level);

                    if (intBoostsAtLevel > 0 && skills.length > 0) {
                        // Keep skills for this level (truncate if needed)
                        validatedIntBonusSkills[level] = skills.slice(0, intBoostsAtLevel);
                    } else {
                        // Mark these skills for removal
                        skills.forEach(skill => removedSkillNames.add(skill));
                    }
                }

                // Update skills array: downgrade removed skills to untrained
                if (removedSkillNames.size > 0) {
                    const updatedSkills = [...character.skills];
                    const classesList = getClasses();
                    const classData = classesList.find(c => c.id === character.classId);
                    const autoTrainedSkills = getClassTrainedSkills(classData, character);

                    let backgroundSkills: string[] = [];
                    if (character.backgroundId) {
                        const bgData = backgrounds.find(b => b.id === character.backgroundId);
                        if (bgData?.trainedSkills) {
                            backgroundSkills = bgData.trainedSkills;
                        }
                    }

                    for (const skillName of removedSkillNames) {
                        const existingSkill = updatedSkills.find(s => s.name.toLowerCase() === skillName.toLowerCase());
                        if (existingSkill && existingSkill.proficiency === 'trained') {
                            const isAutoTrained = autoTrainedSkills.some((s: string) => s.toLowerCase() === skillName.toLowerCase()) ||
                                backgroundSkills.some((s: string) => s.toLowerCase() === skillName.toLowerCase()) ||
                                skillName.toLowerCase() === 'perception';

                            if (!isAutoTrained) {
                                existingSkill.proficiency = 'untrained';
                            }
                        }
                    }

                    updated.skills = updatedSkills;
                }

                updated.intBonusSkills = validatedIntBonusSkills;
            }

            // Always recalculate: HP, skills, saves and spell DCs all depend on the ability scores
            handleCharacterUpdate(recalculateCharacter(updated));
        }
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
            // Use selectionLevel if set, otherwise fall back to character.level
            const targetLevel = selectionLevel ?? character.level;

            // Opened on an entry: its own slot type. Otherwise the one of the open picker
            const slotType: CharacterFeat['slotType'] = openedEntry?.slotType ?? (selectionType ? FEAT_PICKER_SLOT[selectionType] : undefined);

            // Custom Feat Choice slot (the Nth slot of the type, after the standard ones): remember it so removing the slot removes the feat
            const customSlot = openedEntry ? !!openedEntry.customSlot : !!slotType && !!character.extraFeatSlots?.length
                && selectionSlotIndex >= getCharacterFeatSlots(character, false)
                    .filter(s => s.type === slotType && s.level === targetLevel).length;
            const updatedCharacter = applyFeatSelection(
                character,
                {
                    feat, source, slotType, level: targetLevel, choices, grantedItems, ...(customSlot ? { customSlot } : {}),
                    ...(openedEntry ? { replaceIndex: preSelectedEntryIndex! } : {}),
                },
                selectionSlotIndex
            );
            if (!updatedCharacter) {
                alert(t('errors.cannotReplaceGrantedFeat') || 'This feat was automatically granted by your class specialization and cannot be changed.');
                return; // Prevent the feat replacement
            }

            handleCharacterUpdate(updatedCharacter);
        }
        // Il browser riaperto da un altro slot non riparte dal talento/livello della scelta precedente
        handleCloseSelection();
    };

    const handleApplySkillTraining = (trainedSkills: SkillProficiency[], manualSkillTraining: string[], classSkillChoice?: string) => {
        if (character) {
            const updated = recalculateCharacter({
                ...character,
                skills: trainedSkills,
                manualSkillTraining: manualSkillTraining, // Save the original skill names for later recalculation
                classSkillChoice,
            });
            handleCharacterUpdate(updated);
        }
        setSelectionType(null);
    };

    const handleApplyLevelUpBoosts = (level: LevelUpBoostLevel, boosts: AbilityName[]) => {
        if (character) {
            // Build updated abilityBoosts
            const updatedAbilityBoosts = {
                ...character.abilityBoosts,
                levelUp: {
                    ...character.abilityBoosts.levelUp,
                    [level]: boosts,
                },
            };

            // Check if INT boosts were removed at this level
            // (counted as skill slots: a half boost at 18+ does not raise the INT modifier)
            const oldIntBoosts = getIntBonusSkillSlots(character, level);
            const newIntBoosts = getIntBonusSkillSlots({ ...character, abilityBoosts: updatedAbilityBoosts }, level);

            let updatedSkills = character.skills;
            let updatedIntBonusSkills = character.intBonusSkills || {};

            // If INT boosts were reduced, remove excess skills
            if (newIntBoosts < oldIntBoosts && character.intBonusSkills?.[level]) {
                const skillsAtLevel = character.intBonusSkills[level];
                const skillsToRemove = skillsAtLevel.slice(newIntBoosts); // Remove excess skills

                // Update intBonusSkills
                if (newIntBoosts === 0) {
                    // No INT boosts at this level anymore, remove all skills for this level
                    delete updatedIntBonusSkills[level];
                } else {
                    // Keep only the first newIntBoosts skills
                    updatedIntBonusSkills = {
                        ...updatedIntBonusSkills,
                        [level]: skillsAtLevel.slice(0, newIntBoosts)
                    };
                }

                // Downgrade removed skills to untrained
                const classesList = getClasses();
                const classData = classesList.find(c => c.id === character.classId);
                const autoTrainedSkills = getClassTrainedSkills(classData, character);

                let backgroundSkills: string[] = [];
                if (character.backgroundId) {
                    const bgData = backgrounds.find(b => b.id === character.backgroundId);
                    if (bgData?.trainedSkills) {
                        backgroundSkills = bgData.trainedSkills;
                    }
                }

                updatedSkills =character.skills.map(skill => {
                    if (skillsToRemove.some(s => s.toLowerCase() === skill.name.toLowerCase()) && skill.proficiency === 'trained') {
                        const isAutoTrained = autoTrainedSkills.some((s: string) => s.toLowerCase() === skill.name.toLowerCase()) ||
                            backgroundSkills.some((s: string) => s.toLowerCase() === skill.name.toLowerCase()) ||
                            skill.name.toLowerCase() === 'perception';

                        if (!isAutoTrained) {
                            return { ...skill, proficiency: 'untrained' as const };
                        }
                    }
                    return skill;
                });
            }

            const updated = recalculateCharacter({
                ...character,
                abilityBoosts: updatedAbilityBoosts,
                skills: updatedSkills,
                intBonusSkills: updatedIntBonusSkills,
            });
            handleCharacterUpdate(updated);
        }
        setSelectionType(null);
    };

    const handleApplyExtraSkillIncrease = (skillName: string) => {
        if (!character || !selectionLevel) return;
        const names = [...(character.extraSkillIncreaseChoices?.[selectionLevel] ?? [])];
        while (names.length <= selectionSlotIndex) names.push('');
        names[selectionSlotIndex] = skillName;
        handleCharacterUpdate(recalculateCharacter({
            ...character,
            extraSkillIncreaseChoices: { ...character.extraSkillIncreaseChoices, [selectionLevel]: names },
        }));
    };

    const handleApplySkillIncrease = (skillName: string) => {
        console.log('[SkillIncrease] Called with skillName:', skillName, 'selectionLevel:', selectionLevel);
        if (character && selectionLevel) {
            console.log('[SkillIncrease] Current skillIncreases:', character.skillIncreases);
            const newSkillIncreases = {
                ...character.skillIncreases,
                [selectionLevel]: skillName,
            };
            console.log('[SkillIncrease] New skillIncreases:', newSkillIncreases);
            const updated = recalculateCharacter({
                ...character,
                skillIncreases: newSkillIncreases,
            });
            console.log('[SkillIncrease] Updated character skillIncreases:', updated.skillIncreases);
            handleCharacterUpdate(updated);
        }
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

    const handleApplyIntBonusSkills = (intBonusSkills: { [level: number]: string[] }) => {
        if (character) {
            const updated = applyIntBonusSkills(character, intBonusSkills);

            handleCharacterUpdate(updated);
        }
        setSelectionType(null);
    };

    const handleRemoveFeat = (featId: string) => {
        if (!character) return;

        const allFeats = getFeats();
        const featToRemove = allFeats.find(f => f.id === featId);

        if (!featToRemove) return;

        let updatedCharacter: Character;

        // Index of the feat in the opened slot, when it can be identified
        const openSlotType = selectionType ? FEAT_PICKER_SLOT[selectionType] : undefined;
        const slotIdxs = openSlotType
            ? character.feats.map((f, i) => (f.level === (selectionLevel ?? character.level) && f.slotType === openSlotType ? i : -1)).filter(i => i >= 0)
            : [];
        const candidate = slotIdxs[selectionSlotIndex];
        const isTargetFeat = (storedId: string | undefined) => storedId === featToRemove.id || (!!featToRemove.rawId && storedId === featToRemove.rawId);
        // The row that opened the picker wins over the slot guess (unless another feat was then picked in the list)
        const clicked = preSelectedEntryIndex !== null && isTargetFeat(character.feats[preSelectedEntryIndex]?.featId) ? preSelectedEntryIndex : undefined;
        // A granted copy follows its source: from its row «Remove» takes the player's own copies (-1)
        const named = clicked !== undefined ? clicked
            : candidate !== undefined && isTargetFeat(character.feats[candidate]?.featId) ? candidate : undefined;
        const removeIdx = named !== undefined && !isGrantedFeatEntry(character, character.feats[named]) ? named : -1;
        if (hasOnlyGrantedCopies(character, featToRemove)) return;

        if (isArchetypeDedication(featToRemove) || isArchetypeEntryFeat(featToRemove)) {
            // A Dedication stored twice (hand-picked copy + the one granted by Eldritch Trickster): only that copy goes
            const single = removeSingleDedicationEntry(character, featId, removeIdx >= 0 ? removeIdx : undefined);
            if (single) {
                updatedCharacter = recalculateCharacter(single);
            } else {
                // Remove dedication (or the entry feat of an item archetype) and ALL archetype feats
                const result = removeDedicationAndArchetypeFeats(character, featId);
                updatedCharacter = result.character;

                // Recalculate after removing archetype feats
                updatedCharacter = recalculateCharacter(updatedCharacter);
            }
        } else {
            // Regular feat removal - remove this feat and any bonus feats it granted
            updatedCharacter = { ...character, feats: withoutRemovedFeat(character, featId, featToRemove, removeIdx) };

            // Update dedication tracking
            // (a Dedication granted by the removed feat, Multitalented, goes with it: reconcile)
            updatedCharacter = reconcileDedicationTracking(updateDedicationTrackingOnRemove(updatedCharacter, featId));

            // Recalculate after removing feat
            updatedCharacter = recalculateCharacter(updatedCharacter);
        }

        handleCharacterUpdate(updatedCharacter);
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
                    onClose={handleCloseSelection}
                    onSelect={handleSelectFeat}
                    onRemove={handleRemoveFeat}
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
                    onClose={handleCloseSelection}
                    onSelect={handleSelectFeat}
                    onRemove={handleRemoveFeat}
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
                    onClose={handleCloseSelection}
                    onSelect={handleSelectFeat}
                    onRemove={handleRemoveFeat}
                    onClearSlot={handleClearSlotFeats}
                    filterCategory="class"
                    characterLevel={selectionLevel ?? character.level}
                    classId={character.secondaryClassId}
                    character={character}
                    openSlotFeatIndex={openSlotFeatIndexFor('secondClass')}
                    titleLevel={titleLevelFor('secondClass')}
                    kindTitle={secondClassName ? t('builder.secondClassFeat').replace('{class}', secondClassName) : undefined}
                    clearSlotType="secondClass"
                    preSelectedFeatId={preSelectedFeatId}
                    lockedNote={lockedNote}
                />
            )}

            {selectionType === 'archetypeFeat' && (
                <FeatBrowser
                    onClose={handleCloseSelection}
                    onSelect={handleSelectFeat}
                    onRemove={handleRemoveFeat}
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
                    onClose={handleCloseSelection}
                    onSelect={handleSelectFeat}
                    onRemove={handleRemoveFeat}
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
                    onClose={handleCloseSelection}
                    onSelect={handleSelectFeat}
                    onRemove={handleRemoveFeat}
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



            {selectionType === 'tactics' && hasClassFeatureOf(character, 'Commander') && (() => {
                // Determine max selections based on level
                const level = selectionLevel ?? character.level;
                // Dimensione totale del folio (5 + 2 per tier + 2 per Tactical Expansion)
                const maxSelections = getTacticsFolioSize(character, level);

                return (
                    <TacticBrowser
                        characterLevel={level}
                        knownTactics={character.tactics?.known || []}
                        maxSelections={maxSelections}
                        onSelect={(tactic) => {
                            if (character) {
                                const currentTactics = character.tactics || { known: [], prepared: [] };
                                const newKnown = [...currentTactics.known, tactic.id];

                                // Auto-add to prepared if we have room
                                const newPrepared = [...currentTactics.prepared];
                                const maxPrepared = getMaxPreparedTactics(character, level);
                                if (newPrepared.length < maxPrepared && !newPrepared.includes(tactic.id)) {
                                    newPrepared.push(tactic.id);
                                }

                                handleCharacterUpdate({
                                    ...character,
                                    tactics: {
                                        ...currentTactics,
                                        known: newKnown,
                                        prepared: newPrepared,
                                    },
                                });
                            }
                            // Don't close the browser - let user continue selecting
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
