import { getEffectiveFeatLevel } from '../../utils/rogueEldritchTrickster';
import { getCustomClassById } from '../../utils/customPack';
import { getAdditionalFeatOffer } from '../../data/archetypeAdditionalFeats';
import { RichDescription } from '../common/RichDescription';
import { Icon } from '../common/Icon';
import { isRepeatableFeat, isArchetypeFeat, isFeatAvailableForCharacter } from '../../utils/featAvailability';
import { localizePrerequisiteLine, localizePrerequisiteList, localizeUnmetPrerequisites } from '../../utils/spellText';
import { localizeTrait } from '../../utils/traitLabel';
import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useLanguage, useLocalizedName, useLocalizedRawDescription } from '../../hooks/useLanguage';
import { useBackToClose } from '../../hooks/useBackToClose';
import { registerDetailModal, shouldCloseOnEscape } from '../../utils/detailModalEscape';
import { BrowserFiltersToggle } from './BrowserFiltersToggle';
import { isLegacyFeat, filterLegacyFeats } from '../../utils/featLegacy';
import { getFeats, LoadedFeat, getFeatById } from '../../data/pf2e-loader';
import { hasOnlyGrantedCopies } from '../../utils/backgroundItemFeats';
import { getCustomPackRevision } from '../../utils/customPack';
import { CharacterFeat, Character } from '../../types';
import { checkPrerequisites, extractSkillFromPrerequisites, type PrereqResult } from '../../utils/prereqValidator';
import { characterAtLevel } from '../../utils/characterAtLevel';
import { skills as allSkills, getAncestryById, getClassById, getHeritageById } from '../../data';
import { FeatActionIcon } from '../../utils/actionIcons';
import { getKineticistElements } from '../../utils/kineticistElements';
import { viewForClass } from '../../utils/classFeatureOf';
import { getOwnedFeatIds } from '../../utils/heritageFeatChoices';
import { parseGrantedItems } from '../../utils/featChoices';
import { getCountedAncestrySlugs } from '../../utils/originGrants';
import { foundrySlug } from '../../utils/foundrySlug';
import { descriptionWithEffectiveFrequency, featFrequencyNote } from '../../utils/featFrequency';
import {
    getActiveDedicationConstraint,
    getOpenDedicationConstraints,
    canSelectFeatWithDedicationConstraint,
    isArchetypeDedication,
    isFeatOfArchetype,
    getArchetypeNameFromDedication,
    isSecondMythicDestiny,
    getMythicDestinies,
    localizeArchetypeName,
} from '../../utils/archetypeDedication';
import { featHasPlanChildren } from '../../utils/featPlanChoicePreview';
import { findGrantedAction } from '../../utils/featGrantedActions';
import { resolveGrantedFeat } from '../../utils/originGrants';
import { isGeneralSlotFeat } from '../../utils/generalSlotFeat';
import { summarizeClearSlot, buildClearSlotConfirmMessage, pickerSlotType } from '../../utils/clearFeatSlotConfirm';
import { clearableSlotFeats } from '../../utils/featSelection';
import { matchesRemasterAlias } from '../../data/remasterAliases';
import { getClassArchetypeDedications } from '../../utils/classArchetypeDedication';
import { FEAT_KINDS, type FeatKind } from '../../utils/featKinds';
import { grantedFlagLabel, grantedTypeKey } from '../../utils/grantedFlagLabel';
import { nextTabForSearch, offeredLevels, resolveLevelFilter, type FeatKindTab } from './featBrowserLogic';

type FeatCategory ='all' | 'ancestry' | 'class' | 'skill' | 'general' | 'archetype';


/** Archetype Additional Feats on offer for the character (Palatine Detective: Thaumaturgic Ritualist at 6th) */
const additionalOfferFor = (character: Character | undefined, f: LoadedFeat) =>
    character ? getAdditionalFeatOffer(f.name, Object.keys(character.archetypeDedications ?? {})) : undefined;

/** Level of a feat in the picker: an Additional Feat takes the archetype's level in the archetype slot */
const featLevelFor = (character: Character | undefined, f: LoadedFeat, archetypeOnly?: boolean): number =>
    (archetypeOnly ? additionalOfferFor(character, f)?.level : undefined) ?? getEffectiveFeatLevel(character, f);

// Helper to check if a feat can be selected multiple times (Foundry maxTakable + description)
const isRepeatable = isRepeatableFeat;

/** The list shows at most this many feats (the rest is reachable through search / filters; a notice says so) */
const FEAT_LIST_LIMIT = 300;

interface FeatBrowserProps {
    onClose: () => void;
    onSelect: (
        feat: LoadedFeat,
        source: CharacterFeat['source'],
        choices?: Record<string, string>,
        grantedItems?: Array<{ uuid: string; type: string }>
    ) => void;
    onRemove?: (featId: string) => void; // Optional callback for removing a feat
    filterCategory?: 'ancestry' | 'class' | 'skill' | 'general'; // Pre-filter by category
    characterLevel?: number;
    ancestryId?: string; // For filtering ancestry-specific feats
    heritageId?: string; // For filtering heritage-specific feats (versatile heritages)
    classId?: string; // For filtering class-specific feats
    /** Kind of slot in the title, in place of the one read from filterCategory (Dual Class: «Class Feat (Cleric)») */
    kindTitle?: string;
    character?: Character; // For prerequisite validation
    skillFilter?: string; // For filtering skill feats by skill
    archetypeOnly?: boolean; // When true, show only archetype feats (class category feats with archetype trait)
    preSelectedFeatId?: string | null; // Pre-select a specific feat by ID when browser opens
    /** Opened on a feat that cannot be swapped from here (granted): «Select» is off and this note says why */
    lockedNote?: string;
    /** Feat entry (featId) that this pick replaces (heritage pick): it is not "already selected" and can be picked again */
    replacingFeatId?: string;
    allowedFeatIds?: string[]; // Offer only these feats (slugs), e.g. the options of a heritage ChoiceSet; level and category filters are skipped
    title?: string; // Overrides the modal title
    /** Level shown in the title when it differs from `characterLevel` (picker opened from a feat already chosen); `null` = no level in the title */
    titleLevel?: number | null;
    /** Removes every feat of the open slot's category (asks for confirmation first) */
    onClearSlot?: () => void;
    /** Slot type «Clear» works on, when filterCategory does not say it (Dual Class second class) */
    clearSlotType?: CharacterFeat['slotType'];
    /** Tab the picker opens on (default: the first one that has feats) */
    initialKindTab?: FeatKindTab;
    /** Level the picker opens filtered on (default: all levels); a level the slot does not offer is ignored */
    initialLevelFilter?: number;
    /** Index in `character.feats` of the feat occupying the open slot: it is left out of the prerequisite view (picking another feat replaces it) */
    openSlotFeatIndex?: number;
    /** The pick is a grant that ignores the feat's level prerequisite (Ancient Elf's multiclass Dedication): only the other prerequisites count */
    ignoreFeatLevelPrerequisite?: boolean;
}


export const FeatBrowser: React.FC<FeatBrowserProps> = ({
    onClose,
    onSelect,
    onRemove,
    onClearSlot,
    clearSlotType,
    filterCategory,
    characterLevel: slotLevel,
    ancestryId,
    heritageId,
    classId,
    kindTitle,
    character,
    skillFilter,
    archetypeOnly,
    preSelectedFeatId,
    lockedNote,
    allowedFeatIds,
    replacingFeatId,
    title,
    titleLevel,
    initialKindTab,
    initialLevelFilter,
    openSlotFeatIndex,
    ignoreFeatLevelPrerequisite,
}) => {
    const characterLevel = slotLevel ?? 20;
    const { t, language } = useLanguage();
    useBackToClose(true, onClose);
    // Esc closes the picker, like the detail modals (a modal opened on top of it keeps the key for itself)
    const overlayRef = useRef<HTMLDivElement>(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;
    useEffect(() => {
        const id = Symbol('feat-browser');
        const unregister = registerDetailModal(id);
        const onKeyDown = (e: KeyboardEvent) => {
            const dialogTarget = e.target instanceof Element ? e.target.closest('[role="dialog"]') : null;
            if (shouldCloseOnEscape({ key: e.key, defaultPrevented: e.defaultPrevented, dialogTarget }, id, dialog => overlayRef.current?.contains(dialog as Node) ?? false)) onCloseRef.current();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            unregister();
        };
    }, []);
    const ln = useLocalizedName();
    const lrd = useLocalizedRawDescription();
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<FeatCategory>(filterCategory || 'all');
    const [pickedLevel, setLevelFilter] = useState<number | null>(initialLevelFilter ?? null);
    const [sortMode, setSortMode] = useState<'name' | 'level'>('name');
    const [selectedFeat, setSelectedFeat] = useState<LoadedFeat | null>(null);
    const [hideUnavailable, setHideUnavailable] = useState(false);
    const [hideLegacy, setHideLegacy] = useState(false);
    const selectedFeatIdRef = useRef<string | null>(null);
    selectedFeatIdRef.current = selectedFeat?.id ?? null;
    const [selectedSkillFilter, setSelectedSkillFilter] = useState<string | null>(skillFilter || null);
    const [kindTab, setKindTab] = useState<FeatKindTab | null>(initialKindTab ?? null);
    const listRef = useRef<HTMLDivElement>(null);
    // Load all feats
    const customRevision = getCustomPackRevision();
    const allFeats = useMemo(() => getFeats(), [customRevision]); // eslint-disable-line react-hooks/exhaustive-deps

    // Prerequisites are judged on the character as it is at the level of the slot being filled (rank gained at that level
    // included, later ranks/feats excluded), not at the level currently set on the sheet. Computed once per slot.
    // Pickers with their own offer list (heritage) pass a placeholder level: they keep the sheet as it is.
    const prereqCharacter = useMemo(
        () => (character && slotLevel !== undefined && !allowedFeatIds ? characterAtLevel(character, slotLevel, openSlotFeatIndex) : character),
        [character, slotLevel, allowedFeatIds, openSlotFeatIndex],
    );
    // An Additional Feat in an archetype slot counts at the archetype's level, lower than its own
    // Memoized per feat for the open slot: search, level filter and sort reuse the results instead of re-parsing every
    // prerequisite on each keystroke (a class slot lists hundreds of feats; the sort alone compares them thousands of times).
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the inputs only invalidate the cache
    const prereqResults = useMemo(() => new Map<LoadedFeat, PrereqResult>(), [character, archetypeOnly, prereqCharacter, ignoreFeatLevelPrerequisite]);
    const checkFeatPrereqs = useCallback((f: LoadedFeat): PrereqResult => {
        let result = prereqResults.get(f);
        if (!result) {
            const effective = ignoreFeatLevelPrerequisite ? 0 : featLevelFor(character, f, archetypeOnly);
            result = checkPrerequisites(effective < f.level ? { ...f, level: effective } : f, prereqCharacter!);
            prereqResults.set(f, result);
        }
        return result;
    }, [prereqResults, character, archetypeOnly, prereqCharacter, ignoreFeatLevelPrerequisite]);

    // Auto-select the pre-selected feat when the browser opens
    useEffect(() => {
        if (preSelectedFeatId && allFeats.length > 0) {
            const feat = getFeatById(preSelectedFeatId);
            if (feat) {
                setSelectedFeat(feat);


            }
        }
    }, [preSelectedFeatId, allFeats, character]);

    // Get IDs of feats already owned by the character
    // Contains both stored featIds and the slug ids of feats stored by Foundry rawId
    const ownedFeatIds = useMemo(() => {
        if (!character?.feats) return new Set<string>();
        return getOwnedFeatIds(character.feats, replacingFeatId);
    }, [character?.feats, replacingFeatId]);

    // Parse granted items for selected feat
    const grantedItems = useMemo(() => {
        if (!selectedFeat) return [];
        return parseGrantedItems(selectedFeat);
    }, [selectedFeat]);

    const hasPlanChildren = useMemo(() => !!selectedFeat && featHasPlanChildren(selectedFeat.id, character, {
        t, language, getName: ln,
    }), [selectedFeat, character, t, language, ln]);

    // Get active archetype dedication constraint
    const activeDedicationConstraint = useMemo(() => {
        if (character && archetypeOnly) {
            return getActiveDedicationConstraint(character);
        }
        return null;
    }, [character, archetypeOnly]);

    // Every open Dedication requirement (exceptions can leave several), shown as a non-blocking notice
    const openDedicationConstraints = useMemo(
        () => (character && archetypeOnly ? getOpenDedicationConstraints(character) : []),
        [character, archetypeOnly],
    );

    // Two-feat Dedication rule: the open requirements the selected Dedication does not respect (a warning, never a block)
    const selectedDedicationWarning = useMemo(() => {
        if (!character || !selectedFeat) return null;
        const check = canSelectFeatWithDedicationConstraint(character, selectedFeat, characterLevel);
        return check.irregular ? check.constraints ?? [] : null;
    }, [character, selectedFeat, characterLevel]);

    // Only one mythic destiny (War of Immortals): the destinies already taken when the selected feat would be a second one
    const secondDestinyOf = useMemo(() => {
        if (!character || !selectedFeat || !isSecondMythicDestiny(character, selectedFeat)) return null;
        const own = getArchetypeNameFromDedication(selectedFeat.name);
        return getMythicDestinies(character).filter(d => d !== own);
    }, [character, selectedFeat]);

    // Feats offered by the open slot (category, class/ancestry, archetype availability): independent of search, level filter and sort
    const slotFeats = useMemo(() => {
        let feats = allFeats.filter(f => {
            if (allowedFeatIds) return allowedFeatIds.includes(f.id);
            // When there's an active dedication constraint, allow showing all feats from that archetype
            // even if they're above character level (so user can see what's available for future levels)
            if (activeDedicationConstraint) {
                if (isFeatOfArchetype(f, activeDedicationConstraint.archetypeName)) {
                    return true;
                }
            }

            // Standard filter: only show feats at or below character level
            return featLevelFor(character, f, archetypeOnly) <= characterLevel;
        });

        // Filter by category (the general slot also takes any feat with the General trait)
        if (categoryFilter !== 'all' && !allowedFeatIds) {
            // (an archetype's Additional Feats may be skill/general feats: Venture-Gossip's Gossip Lore, Mammoth Lord's Quick Mount)
            feats = feats.filter(f => categoryFilter === 'general' ? isGeneralSlotFeat(f)
                : f.category === categoryFilter || (categoryFilter === 'class' && !!archetypeOnly && !!additionalOfferFor(character, f)));
        }

        // Additional filtering for ancestry/class specific feats
        if (categoryFilter === 'ancestry' && ancestryId) {
            // Get the ancestry name from ID
            const ancestry = getAncestryById(ancestryId);
            if (!ancestry) {
                // If ancestry not found, show no feats
                feats = [];
            } else {
                // Feat traits are Foundry slugs («awakened-animal»): the ancestry name and the traits are compared as slugs
                const ancestrySlug = foundrySlug(ancestry.name || ancestryId);
                const adoptedAncestries = (character ? getCountedAncestrySlugs(character) : []).map(foundrySlug);

                // Get heritage traits if a versatile heritage is selected
                let heritageTraits: string[] = [];
                if (heritageId) {
                    const heritage = getHeritageById(heritageId);
                    if (heritage) {
                        // For versatile heritages, use the heritage name as a trait
                        // For example: "Changeling" heritage gives access to feats with "Changeling" trait
                        heritageTraits = [foundrySlug(heritage.name)];
                        // Also add any other traits the heritage might have
                        heritageTraits.push(...heritage.traits.map(foundrySlug));
                    }
                }

                // Filter by ancestry trait OR heritage traits
                // This shows feats with the selected ancestry trait OR the selected heritage's traits
                feats = feats.filter(f => {
                    const featTraits = f.traits.map(foundrySlug);

                    // Check if feat has the selected ancestry as a trait
                    const hasAncestryTrait = featTraits.includes(ancestrySlug);

                    // Check if feat has any of the heritage traits
                    const hasHeritageTrait = heritageTraits.length > 0 &&
                        heritageTraits.some(trait => featTraits.includes(trait));

                    // Adopted Ancestry: the adopted ancestry's feats are available too
                    const hasAdoptedTrait = adoptedAncestries.some(trait => featTraits.includes(trait));

                    return hasAncestryTrait || hasHeritageTrait || hasAdoptedTrait;
                });
            }
        }

        if (categoryFilter === 'class' && classId) {
            // Get the class name from ID
            const cls = getClassById(classId);
            if (!cls) {
                // If class not found, show no feats
                feats = [];
            } else {
                const className = cls.name?.toLowerCase() || classId.toLowerCase();
                const customClassFeatTraits = getCustomClassById(classId)?.additionalFeatTraits ?? [];

                // Filter by class trait - show ONLY feats with matching trait
                // This excludes feats with other class traits and generic feats without specific class traits
                feats = feats.filter(f => {
                    // Check if feat has the selected class as a trait
                    // Multiclass: archetype feats (dedications and archetype feats) can also fill class feat slots
                    // Custom class "Additional Feat Traits": feats carrying one of them are class feats too
                    return f.traits.some(t => t.toLowerCase() === className || customClassFeatTraits.includes(t.toLowerCase())) || isArchetypeFeat(f);
                });

                // For Kineticist, additionally filter by impulse element (Dual Class: the gates of the Kineticist, whichever of the two)
                const kineticist = cls.name === 'Kineticist' && character ? viewForClass(character, 'Kineticist') : undefined;
                if (kineticist?.classSpecializationId) {
                    const elements = getKineticistElements(kineticist, characterLevel);

                    // Filter impulse feats to only show those matching the character's elements
                    if (elements.length > 0) {
                        feats = feats.filter(f => {
                            const hasImpulse = f.traits.some(t => t.toLowerCase() === 'impulse');

                            // Check for "two or more kinetic elements" prerequisite
                            const hasMultiElementPrereq = f.prerequisites.some(p =>
                                p.toLowerCase().includes('two or more kinetic elements') ||
                                p.toLowerCase().includes('two or more elements')
                            );

                            // If feat requires multiple elements, hide it for single gate
                            if (hasMultiElementPrereq && elements.length < 2) {
                                return false;
                            }

                            // If it's an impulse feat, check element requirements
                            if (hasImpulse) {
                                // Define all possible Kineticist elements
                                const kineticistElements = ['air', 'earth', 'fire', 'metal', 'water', 'wood'];

                                // Find which elemental traits this feat has
                                const featElements = f.traits.filter(t => kineticistElements.includes(t));

                                // If feat has no elemental traits, show it (generic impulse)
                                if (featElements.length === 0) {
                                    return true;
                                }

                                // If feat has elemental traits, character must have ALL of them
                                // For example: if feat requires ["air", "fire"], character must have both
                                return featElements.every(elem => elements.includes(elem));
                            }
                            // Non-impulse class feats are still shown (unless they have multi-element prereq)
                            return true;
                        });
                    }
                }
            }
        }

        // Archetype-only mode: show only feats with the "archetype" trait
        // This is used for Free Archetype variant rule
        if (categoryFilter === 'class' && !classId && archetypeOnly) {
            feats = feats.filter(f => {
                // Show only class-category feats that have the "archetype" trait
                return f.traits.some(t => t.toLowerCase() === 'archetype') || !!additionalOfferFor(character, f);
            });
        }

        // Class / archetype / skill slots: archetype feats need their dedication; a new dedication needs the previous archetype completed
        // (skill-category archetype feats, e.g. Medical Researcher, are offered in skill slots)
        const isSkillSlot = categoryFilter === 'skill' || filterCategory === 'skill';
        if (character && ((categoryFilter === 'class' && (classId || archetypeOnly)) || isSkillSlot)) {
            feats = feats.filter(f => {
                if (!isArchetypeFeat(f)) return true;
                const res = isFeatAvailableForCharacter(character, f, characterLevel);
                return res.available || res.reason === 'taken';
            });
        }

        return feats;
    }, [allFeats, categoryFilter, characterLevel, ancestryId, heritageId, classId, character, activeDedicationConstraint, archetypeOnly, filterCategory, allowedFeatIds]);

    // Tabs: the picker keeps the slot's own feats, Dedications, archetype feats and class-archetype feats apart (one list mixed them all)
    const classArchetypeArchetypes = useMemo(() => getClassArchetypeDedications().map(d => ({
        dedicationName: d.dedicationName.toLowerCase(),
        archetypeName: getArchetypeNameFromDedication(d.dedicationName),
    })), []);
    const kindOfFeat = useMemo(() => {
        const cache = new Map<LoadedFeat, FeatKind>();
        return (f: LoadedFeat): FeatKind => {
            let kind = cache.get(f);
            if (kind) return kind;
            if (isArchetypeDedication(f)) {
                kind = classArchetypeArchetypes.some(c => c.dedicationName === f.name.toLowerCase()) ? 'classArchetype' : 'dedication';
            } else if (isArchetypeFeat(f) || (archetypeOnly && !!additionalOfferFor(character, f))) {
                kind = classArchetypeArchetypes.some(c => isFeatOfArchetype(f, c.archetypeName)) ? 'classArchetype' : 'archetype';
            } else {
                kind = 'base';
            }
            cache.set(f, kind);
            return kind;
        };
    }, [classArchetypeArchetypes, archetypeOnly, character]);
    const kindsPresent = useMemo(() => {
        if (allowedFeatIds || !filterCategory || filterCategory === 'ancestry' || filterCategory === 'general') return [] as FeatKind[];
        const seen = new Set<FeatKind>();
        for (const f of slotFeats) seen.add(kindOfFeat(f));
        return FEAT_KINDS.filter(k => seen.has(k));
    }, [slotFeats, kindOfFeat, allowedFeatIds, filterCategory]);
    const tabsEnabled = kindsPresent.length >= 2;
    // "All" is the last tab: every kind of the slot in one list (the feats that cannot be picked stay grey but can be opened)
    const activeKind: FeatKindTab | null = tabsEnabled
        ? (kindTab === 'all' || (kindTab && kindsPresent.includes(kindTab)) ? kindTab : kindsPresent[0])
        : null;
    const shownTabs: FeatKindTab[] = tabsEnabled ? [...kindsPresent, 'all'] : [];

    // Level filter: only the levels that have feats in the open tab of the open slot (a level whose feats are all in
    // another tab would give an empty list)
    const availableLevels = useMemo(
        () => offeredLevels(slotFeats, activeKind, kindOfFeat),
        [slotFeats, activeKind, kindOfFeat],
    );
    // a picked level that the tab/slot (changed category) no longer offers falls back to "all levels"
    const levelFilter = resolveLevelFilter(pickedLevel, availableLevels);

    // Search, level / skill filters, availability and sort on top of the slot's feats
    const { items: filteredFeats, total: filteredTotal, kindCounts } = useMemo(() => {
        let feats = slotFeats;

        // Filter by level
        if (levelFilter !== null) {
            feats = feats.filter(f => f.level === levelFilter);
        }

        // Hide pre-Remaster feats (off by default; owned feats and the one open in the detail stay listed)
        if (hideLegacy) {
            const keep = new Set(ownedFeatIds);
            if (selectedFeatIdRef.current) keep.add(selectedFeatIdRef.current);
            feats = filterLegacyFeats(feats, true, keep);
        }

        // Filter by search
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            feats = feats.filter(f =>
                f.name.toLowerCase().includes(q) ||
                (f.nameIt || '').toLowerCase().includes(q) ||
                matchesRemasterAlias('feats', f.name, q) ||
                f.traits.some(t => t.toLowerCase().includes(q)) ||
                f.prerequisites.some(p => p.toLowerCase().includes(q))
            );
        }

        // Filter skill feats by specific skill
        if ((categoryFilter === 'skill' || filterCategory === 'skill') && selectedSkillFilter) {
            feats = feats.filter(f => {
                const skillReq = extractSkillFromPrerequisites(f.prerequisites);
                return skillReq === selectedSkillFilter.toLowerCase();
            });
        }

        // Filter out unavailable feats if option enabled
        // BUT: When there's an active dedication constraint, allow showing other feats from that archetype
        if (hideUnavailable && character) {
            feats = feats.filter(f => {
                // If this feat belongs to the active archetype constraint, always allow it
                if (activeDedicationConstraint) {
                    // Always allow the dedication feat itself (for replacement)
                    if (isArchetypeDedication(f)) {
                        const featArchName = getArchetypeNameFromDedication(f.name);
                        if (featArchName === activeDedicationConstraint.archetypeName) {
                            return true;
                        }
                    }

                    // Always allow other feats from the constrained archetype
                    // (even if they don't meet prerequisites yet - user wants to see what's available)
                    if (isFeatOfArchetype(f, activeDedicationConstraint.archetypeName)) {
                        return true;
                    }
                }

                // Standard filter: hide if prerequisites not met
                return checkFeatPrereqs(f).met;
            });
        }

        // Filter out already-owned non-repeatable feats
        if (hideUnavailable && ownedFeatIds.size > 0) {
            feats = feats.filter(f => {
                // If this feat belongs to the active archetype constraint, allow it
                if (activeDedicationConstraint) {
                    // Always allow the dedication feat itself (for replacement)
                    if (isArchetypeDedication(f)) {
                        const featArchName = getArchetypeNameFromDedication(f.name);
                        if (featArchName === activeDedicationConstraint.archetypeName) {
                            return true;
                        }
                    }

                    // Always allow other feats from the constrained archetype
                    if (isFeatOfArchetype(f, activeDedicationConstraint.archetypeName)) {
                        return true;
                    }
                }

                // Standard filter: hide if already owned and not repeatable
                return !ownedFeatIds.has(f.id) || isRepeatable(f);
            });
        }

        // The two-feat Dedication rule is a warning shown on the selected feat, not a filter: nothing is hidden here

        // Sort: eligible feats first, then alphabetically (by the name shown, so Italian sorts on Italian names)
        const collator = new Intl.Collator(language);
        feats = [...feats];
        feats.sort((a, b) => {
            // Check if both feats meet prerequisites
            const aMet = prereqCharacter ? checkFeatPrereqs(a).met : true;
            const bMet = prereqCharacter ? checkFeatPrereqs(b).met : true;

            // If one meets prerequisites and the other doesn't, prioritize the one that does
            if (aMet && !bMet) return -1;
            if (!aMet && bMet) return 1;

            // If both or neither meet prerequisites, sort by the chosen mode
            if (sortMode === 'level' && a.level !== b.level) return a.level - b.level;
            return collator.compare(ln(a), ln(b));
        });

        const kindCounts: Partial<Record<FeatKindTab, number>> = {};
        if (activeKind) {
            for (const f of feats) { const k = kindOfFeat(f); kindCounts[k] = (kindCounts[k] ?? 0) + 1; }
            kindCounts.all = feats.length;
            if (activeKind !== 'all') feats = feats.filter(f => kindOfFeat(f) === activeKind);
        }

        return { items: feats.slice(0, FEAT_LIST_LIMIT), total: feats.length, kindCounts };
    }, [activeKind, kindOfFeat, slotFeats, sortMode, levelFilter, searchQuery, selectedSkillFilter, hideUnavailable, hideLegacy, ownedFeatIds, character, checkFeatPrereqs, prereqCharacter, activeDedicationConstraint, filterCategory, categoryFilter, language, ln]);

    // A pre-selected feat opens on its own tab
    useEffect(() => {
        if (!preSelectedFeatId) return;
        const feat = getFeatById(preSelectedFeatId);
        // (on the "All" tab, if that is where the picker was opened, the feat is already in the list)
        if (feat && initialKindTab !== 'all') setKindTab(kindOfFeat(feat));
    }, [preSelectedFeatId, kindOfFeat, initialKindTab]);

    // A new search / filter / sort starts the list from the top (the old scroll offset would land mid-list or at the bottom)
    useEffect(() => {
        const list = listRef.current;
        if (!list) return;
        list.scrollTop = 0;
        const content = list.parentElement;
        if (content) content.scrollTop = 0;
    }, [searchQuery, levelFilter, sortMode, selectedSkillFilter, hideUnavailable, hideLegacy, categoryFilter, activeKind]);

    // A search with no result in the open tab jumps to the first tab that has some (the counts on the tabs show where the rest is)
    // (only when the search text changes: a tab clicked by hand stays open, with the "in the other tabs" hint)
    const jumpedForQuery = useRef('');
    useEffect(() => {
        const { jumpedFor, tab } = nextTabForSearch({ searchQuery, activeKind, jumpedFor: jumpedForQuery.current, kindCounts, kindsPresent });
        jumpedForQuery.current = jumpedFor;
        if (tab) setKindTab(tab);
    }, [searchQuery, activeKind, kindCounts, kindsPresent]);

    // Row tooltip: why the feat is not available (missing prerequisites, slot level too low)
    const rowTooltip = (feat: LoadedFeat, prereqResult: PrereqResult, tooHighLevel: boolean): string => {
        const reasons: string[] = [];
        if (tooHighLevel) reasons.push(t('feats.levelTooHigh').replace('{level}', String(feat.level)));
        if (!prereqResult.met && prereqResult.unmet?.length) reasons.push(`${t('feats.prereqUnmet')}: ${localizeUnmetPrerequisites(prereqResult.unmet, language)}`);
        return reasons.join(' · ');
    };

    const getCategoryColor = (category: string): string => {
        switch (category) {
            case 'ancestry': return 'var(--desktop-accent-orange)';
            case 'class': return 'var(--desktop-accent-red)';
            case 'general': return 'var(--desktop-text-secondary)';
            case 'skill': return 'var(--desktop-accent-blue)';
            case 'archetype': return 'var(--desktop-accent-purple)';
            default: return 'var(--desktop-accent-green)';
        }
    };

    const handleSelectFeat = () => {
        if (selectedFeat) {
            let source: CharacterFeat['source'] = 'bonus';
            if (filterCategory === 'general') source = 'general';
            else if (selectedFeat.category === 'ancestry') source = 'ancestry';
            else if (selectedFeat.category === 'class') source = 'class';
            else if (selectedFeat.category === 'general') source = 'general';
            else if (selectedFeat.category === 'skill') source = 'skill';

            // Check if feat level is appropriate for character level
            // (Even though we show higher-level feats for planning, they can't be selected)
            if (featLevelFor(character, selectedFeat, archetypeOnly) > characterLevel) {
                console.warn(`Cannot select feat of level ${selectedFeat.level} at character level ${characterLevel}`);
                return;
            }

            // An irregular Dedication (two-feat rule) is only warned about in the detail panel: it is never blocked

            // Pass the choices and granted items to onSelect
            onSelect(selectedFeat, source, undefined, grantedItems);
        }
    };

    const handleRemoveFeat = () => {
        if (selectedFeat && onRemove && ownedFeatIds.has(selectedFeat.id)) {
            onRemove(selectedFeat.id);
            onClose();
        }
    };

    // Check if selected feat can be removed (owned and onRemove callback provided)
    // A granted copy (origin, feat, class feature, specialization) follows its source: Remove is not offered when the sheet
    // has no other copy
    const canRemoveSelectedFeat = selectedFeat && onRemove && ownedFeatIds.has(selectedFeat.id) && !hasOnlyGrantedCopies(character, selectedFeat);

    // Title: the kind of slot plus its level ("Class Feat – Level 4"), like the ability boost slots; the caller's title wins
    const slotKindTitle = kindTitle ? kindTitle : filterCategory === 'ancestry'
        ? t('builder.ancestryFeat') || 'Ancestry Feat'
        : filterCategory === 'class' && archetypeOnly
            ? t('builder.archetypeFeat') || 'Archetype Feat'
            : filterCategory === 'class'
                ? t('builder.classFeat') || 'Class Feat'
                : filterCategory === 'skill'
                    ? t('builder.skillFeat') || 'Skill Feat'
                    : filterCategory === 'general'
                        ? t('builder.generalFeat') || 'General Feat'
                        : t('browser.feats') || 'Feat Browser';
    const shownTitleLevel = titleLevel === undefined ? slotLevel : titleLevel ?? undefined;
    const modalTitle = title ? title : (filterCategory && shownTitleLevel !== undefined && !allowedFeatIds)
        ? `${slotKindTitle} – ${t('filters.level') || 'Level'} ${shownTitleLevel}`
        : slotKindTitle;

    return (
        <div className="modal-overlay" ref={overlayRef} onClick={onClose}>
            <div className="selection-modal feat-browser-modal" onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{modalTitle}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close')}><Icon name="close" /></button>
                </div>

                <div className="browser-filters">
                    {/* B21: la ricerca sta sopra il toggle anche a schermo (order:-1 su mobile): il Tab segue quell'ordine */}
                    <input
                        type="text"
                        placeholder={t('search.placeholder') || 'Search feats...'}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="browser-search"
                    />
                    <BrowserFiltersToggle />
                    <div className="filter-row">
                        {!filterCategory && (
                            <div className="category-filters">
                                {(['all', 'ancestry', 'class', 'skill', 'general'] as const).map(cat => (
                                    <button
                                        key={cat}
                                        className={`filter-btn ${categoryFilter === cat ? 'active' : ''}`}
                                        onClick={() => setCategoryFilter(cat)}
                                    >
                                        {cat === 'all' ? t('filters.all') || 'All' : t('label.' + cat)}
                                    </button>
                                ))}
                            </div>
                        )}
                        <select
                            className="level-filter"
                            value={levelFilter ?? ''}
                            onChange={e => setLevelFilter(e.target.value ? Number(e.target.value) : null)}
                        >
                            <option value="">{t('filters.allLevels') || 'All Levels'}</option>
                            {availableLevels.map(level => (
                                <option key={level} value={level}>
                                    {t('filters.level') || 'Level'} {level}
                                </option>
                            ))}
                        </select>
                        <select
                            className="level-filter"
                            value={sortMode}
                            onChange={e => setSortMode(e.target.value as 'name' | 'level')}
                        >
                            <option value="name">{t('feats.sortName')} A-Z</option>
                            <option value="level">{t('feats.sortLevel')} 1-20</option>
                        </select>
                    </div>

                    {/* Skill filter for skill feats */}
                    {(categoryFilter === 'skill' || filterCategory === 'skill') && (
                        <div className="filter-row">
                            <select
                                className="skill-filter"
                                value={selectedSkillFilter ?? ''}
                                onChange={e => setSelectedSkillFilter(e.target.value || null)}
                            >
                                <option value="">{t('filters.allSkills') || 'All Skills'}</option>
                                {allSkills.map(skill => (
                                    <option key={skill.id} value={skill.name.toLowerCase()}>
                                        {language === 'it' ? (skill.nameIt || skill.name) : skill.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    <label className="filter-checkbox">
                        <input
                            type="checkbox"
                            checked={hideLegacy}
                            onChange={e => setHideLegacy(e.target.checked)}
                        />
                        {t('filters.hideLegacy')}
                    </label>

                    {/* Hide unavailable toggle */}
                    {character && (
                        <label className="filter-checkbox">
                            <input
                                type="checkbox"
                                checked={hideUnavailable}
                                onChange={e => setHideUnavailable(e.target.checked)}
                            />
                            {t('filters.hideUnavailable') || 'Hide unavailable'}
                        </label>
                    )}
                </div>

                {/* Tabs: slot's own feats / Dedications / archetype feats / class archetypes, with the number of results of each */}
                {activeKind && (
                    <div className="type-tabs feat-kind-tabs" role="tablist">
                        {shownTabs.map(kind => (
                            <button
                                key={kind}
                                type="button"
                                role="tab"
                                title={t(kind === 'base' ? (filterCategory === 'skill' ? 'feats.kind.hint.skill' : 'feats.kind.hint.base') : `feats.kind.hint.${kind}`)}
                                aria-selected={activeKind === kind}
                                className={`type-tab ${activeKind === kind ? 'active' : ''} ${(kindCounts[kind] ?? 0) === 0 ? 'empty' : ''}`}
                                onClick={() => {
                                    setKindTab(kind);
                                    // the detail of a feat from another tab would stay open over the new list
                                    if (selectedFeat && kind !== 'all' && kindOfFeat(selectedFeat) !== kind) setSelectedFeat(null);
                                }}
                            >
                                {kind === 'base' ? (filterCategory === 'skill' ? t('label.skill') : t('feats.kind.class')) : t(`feats.kind.${kind}`)}
                                <span className="feat-kind-count">{kindCounts[kind] ?? 0}</span>
                            </button>
                        ))}
                    </div>
                )}

                {/* Two-feat Dedication rule: informational notice (the rule is a warning, never a block) */}
                {openDedicationConstraints.length > 0 && (
                    <div className="feat-dedication-notice" style={{
                        padding: '12px 16px',
                        margin: '0 16px 16px 16px',
                        background: 'rgba(155, 89, 182, 0.1)',
                        border: '1px solid var(--desktop-accent-purple)',
                        borderRadius: '4px',
                        fontSize: '14px',
                        color: 'var(--desktop-text)',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '18px' }}><Icon name="warning" /></span>
                            <div>
                                <strong>{t('feats.dedicationConstraint') || 'Archetype Dedication rule'}</strong>
                                {openDedicationConstraints.map(c => (
                                    <div key={c.archetypeName} style={{ marginTop: '4px', fontSize: '13px', opacity: 0.9 }}>
                                        {t(c.remainingFeatsNeeded === 1 ? 'feats.dedicationConstraintDescriptionOne' : 'feats.dedicationConstraintDescription').replace('{count}', String(c.remainingFeatsNeeded)).replace('{archetype}', localizeArchetypeName(c.archetypeName, ln, language))}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}

                {/* Results of the current search that sit in the other tabs: one clickable notice per tab */}
                {activeKind && activeKind !== 'all' && searchQuery && kindsPresent.some(k => k !== activeKind && (kindCounts[k] ?? 0) > 0) && (
                    <div className="feat-kind-hint" role="status">
                        {t('feats.kind.otherTabsHint')}{' '}
                        {kindsPresent.filter(k => k !== activeKind && (kindCounts[k] ?? 0) > 0).map(k => (
                            <button
                                key={k}
                                type="button"
                                className="feat-kind-hint-link"
                                onClick={() => {
                                    setKindTab(k);
                                    if (selectedFeat && kindOfFeat(selectedFeat) !== k) setSelectedFeat(null);
                                }}
                            >
                                {(k === 'base' ? (filterCategory === 'skill' ? t('label.skill') : t('feats.kind.class')) : t(`feats.kind.${k}`))} ({kindCounts[k]})
                            </button>
                        ))}
                    </div>
                )}

                <div className="browser-content">
                    <div className="browser-list" ref={listRef}>
                        {filteredFeats.length === 0 ? (
                            <div className="no-results">
                                {t('search.noResults') || 'No feats found.'}
                            </div>
                        ) : (
                            filteredFeats.map(feat => {
                                const prereqResult = prereqCharacter ? checkFeatPrereqs(feat) : { met: true, reasons: [] };
                                const isOwned = ownedFeatIds.has(feat.id);
                                const canSelectAgain = isOwned && isRepeatable(feat);
                                const isTooHighLevel = featLevelFor(character, feat, archetypeOnly) > characterLevel;

                                return (
                                    <div
                                        key={feat.rawId || feat.id}
                                        className={`browser-item ${selectedFeat?.id === feat.id ? 'selected' : ''} ${!prereqResult.met ? 'prereq-unmet' : ''} ${isOwned && !canSelectAgain ? 'already-owned' : ''} ${isTooHighLevel ? 'level-too-high' : ''}`}
                                        onClick={() => setSelectedFeat(prev => (prev?.id === feat.id ? null : feat))}
                                        title={rowTooltip(feat, prereqResult, isTooHighLevel) || undefined}
                                    >
                                        <div className="item-header">
                                            <span className="item-name">
                                                {isTooHighLevel && <span className="level-warning"><Icon name="lock" label={t('feats.levelTooHigh').replace('{level}', String(feat.level))} /></span>}
                                                {!prereqResult.met && !isTooHighLevel && <span className="prereq-warning"><Icon name="warning" label={t('feats.prereqUnmet')} /></span>}
                                                {ln(feat)}
                                            </span>
                                            {feat.actionType !== 'passive' && (
                                                <span className="item-action">
                                                    <FeatActionIcon actionType={feat.actionType} actionCost={feat.actionCost} />
                                                </span>
                                            )}
                                        <div className="item-meta">
                                            <span className="item-level">{t('ui.levelShort')} {feat.level}</span>
                                            <span
                                                className="item-category"
                                                style={{ color: getCategoryColor(feat.category) }}
                                            >
                                                {t('label.' + feat.category) === 'label.' + feat.category ? feat.category : t('label.' + feat.category)}
                                            </span>
                                            {feat.rarity !== 'common' && (
                                                <span className={`item-rarity rarity-${feat.rarity}`}>
                                                    {t('label.' + feat.rarity)}
                                                </span>
                                            )}
                                            {isTooHighLevel && (
                                                <span className="item-level-warning">
                                                    {t('feats.levelTooHigh').replace('{level}', String(feat.level))}
                                                </span>
                                            )}
                                            {!prereqResult.met && !!prereqResult.unmet?.length && (
                                                <span className="item-level-warning item-prereq-missing">
                                                    {t('feats.prereqMissingShort').replace('{list}', localizeUnmetPrerequisites(prereqResult.unmet, language))}
                                                </span>
                                            )}
                                            {prereqResult.met && !!(prereqResult as PrereqResult).warnings?.length && (() => {
                                                // VA6 (QA giro 2): il prerequisito non verificabile si vede anche nella riga, non solo nel dettaglio
                                                const text = `${t('feats.prereqUnverifiable')}: ${localizePrerequisiteList((prereqResult as PrereqResult).warnings, language)}`;
                                                return (
                                                    <span className="item-level-warning item-prereq-unverifiable" title={text} aria-label={text} data-testid="feat-prereq-unverifiable">
                                                        <Icon name="warning" />
                                                    </span>
                                                );
                                            })()}
                                            {isLegacyFeat(feat) && (
                                                <span className="legacy-badge" title={t('feats.legacyTooltip')}>{t('feats.legacy')}</span>
                                            )}
                                            {isOwned && (
                                                <span className={`item-owned ${canSelectAgain ? 'repeatable' : ''}`}>
                                                    <Icon name="check" /> {(canSelectAgain
                                                        ? (t('feats.alreadySelectedRepeatable') || 'Selezionato (ripetibile)')
                                                        : (t('feats.alreadySelected') || 'Già selezionato'))}
                                                </span>
                                            )}
                                        </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                        {filteredTotal > filteredFeats.length && (
                            <div className="no-results feat-list-truncated" role="status">
                                {t('feats.listTruncated').replace('{shown}', String(filteredFeats.length)).replace('{total}', String(filteredTotal))}
                            </div>
                        )}
                    </div>

                    {!selectedFeat && (
                        <div className="browser-detail">
                            <div className="empty-state">{t('browser.selectFeat')}</div>
                        </div>
                    )}

                    {selectedFeat && (
                        <div className="browser-detail">
                            <div className="detail-header">
                                <h3>{ln(selectedFeat)}</h3>
                                {selectedFeat.actionType !== 'passive' && (
                                    <span className="detail-action">
                                        <FeatActionIcon actionType={selectedFeat.actionType} actionCost={selectedFeat.actionCost} />
                                    </span>
                                )}
                            </div>

                            <div className="detail-meta">
                                <span className="detail-level">{t('feat.level')} {selectedFeat.level}</span>
                                <span aria-hidden="true"> · </span>
                                <span
                                    className="detail-category"
                                    style={{ color: getCategoryColor(selectedFeat.category) }}
                                >
                                    {t('label.' + selectedFeat.category) === 'label.' + selectedFeat.category ? selectedFeat.category : t('label.' + selectedFeat.category)}
                                </span>
                                {isLegacyFeat(selectedFeat) && (
                                    <span className="legacy-badge" title={t('feats.legacyTooltip')}>{t('feats.legacy')}</span>
                                )}
                                {selectedFeat.rarity !== 'common' && (
                                    <span className={`detail-rarity rarity-${selectedFeat.rarity}`}>
                                        {t('label.' + selectedFeat.rarity)}
                                    </span>
                                )}
                            </div>

                            {lockedNote && (
                                <div className="detail-prereqs detail-prereqs-warning" style={{ color: 'var(--desktop-accent-orange)' }}>
                                    <Icon name="warning" /> {lockedNote}
                                </div>
                            )}

                            {selectedFeat.source && (
                                <div className="detail-source">
                                    <strong>{t('browser.source')}:</strong> {selectedFeat.source}
                                </div>
                            )}

                            <div className="detail-rules-link">
                                <a
                                    href={`https://2e.aonprd.com/Search.aspx?q=${encodeURIComponent(selectedFeat.name)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    {t('feats.rules')}
                                </a>
                            </div>

                            {selectedFeat.traits.length > 0 && (
                                <div className="detail-traits">
                                    {selectedFeat.traits.map(trait => (
                                        <span key={trait} className="trait-tag">{localizeTrait(trait, language, t)}</span>
                                    ))}
                                </div>
                            )}

                            {selectedFeat.prerequisites.length > 0 && (
                                <div className="detail-prereqs">
                                    <strong>{t('feats.prerequisites') || 'Prerequisites'}:</strong>{' '}
                                    {localizePrerequisiteLine(selectedFeat.prerequisites, language)}
                                </div>
                            )}

                            {character && (() => {
                                const unmet = checkFeatPrereqs(selectedFeat).unmet;
                                return unmet && unmet.length > 0 ? (
                                    <div className="detail-prereqs detail-prereqs-unmet" style={{ color: 'var(--desktop-accent-red, #e74c3c)' }}>
                                        <Icon name="prohibited" /> {t('feats.prereqUnmet')}: {localizeUnmetPrerequisites(unmet, language)}
                                    </div>
                                ) : null;
                            })()}

                            {/* The sheet's level below the feat's level also blocks «Select» (heritage picker, whose slot level is a placeholder) */}
                            {(featLevelFor(character, selectedFeat, archetypeOnly) > characterLevel
                                || (!!character && checkFeatPrereqs(selectedFeat).levelRequired !== undefined)) && (
                                <div className="detail-prereqs detail-prereqs-unmet" style={{ color: 'var(--desktop-accent-red, #e74c3c)' }}>
                                    <Icon name="lock" /> {t('feats.levelTooHigh').replace('{level}', String(selectedFeat.level))}
                                </div>
                            )}

                            {selectedDedicationWarning && (
                                <div className="detail-prereqs detail-prereqs-warning" style={{ color: 'var(--desktop-accent-orange)' }}>
                                    <Icon name="warning" /> {t('feats.dedicationIrregular')}{' '}
                                    {selectedDedicationWarning.map(c => t(c.remainingFeatsNeeded === 1 ? 'feats.dedicationIrregularItemOne' : 'feats.dedicationIrregularItem').replace('{count}', String(c.remainingFeatsNeeded)).replace('{archetype}', localizeArchetypeName(c.archetypeName, ln, language)).replace(/^./, ch => ch.toUpperCase())).join(' ')}
                                </div>
                            )}

                            {secondDestinyOf && (
                                <div className="detail-prereqs detail-prereqs-warning" style={{ color: 'var(--desktop-accent-orange)' }}>
                                    <Icon name="warning" /> {t('feats.mythicDestinySecond').replace('{destinies}', secondDestinyOf.join(', '))}
                                </div>
                            )}

                            {character && (() => {
                                const warnings = checkFeatPrereqs(selectedFeat).warnings;
                                return warnings && warnings.length > 0 ? (
                                    <div className="detail-prereqs detail-prereqs-warning" style={{ color: 'var(--desktop-accent-orange)' }}>
                                        <Icon name="warning" /> {t('feats.prereqUnverifiable')}: {localizePrerequisiteList(warnings, language)}
                                    </div>
                                ) : null;
                            })()}

                            {/* A feat the character already has, whose frequency another feat changes (Reliable Luck: Cat's Luck once per hour): ItemAlteration frequency-per (featFrequency.ts) */}
                            {character && (() => {
                                const note = featFrequencyNote(character, selectedFeat, t, language);
                                return note ? <div className="detail-frequency-note" role="note"><strong>{note}</strong></div> : null;
                            })()}

                            <RichDescription className="detail-description" html={character ? descriptionWithEffectiveFrequency(lrd(selectedFeat), character, { featId: selectedFeat.rawId || selectedFeat.id }) : lrd(selectedFeat)} language={language} characterLevel={character?.level || characterLevel} featLevel={selectedFeat.level} />

                            {/* Granted Feats Section */}
                            {grantedItems.length > 0 && (
                                <div className="granted-items-section">
                                    <h4>{t('feats.grantedItems') || 'Granted Feats'}</h4>
                                    {grantedItems.map((item, index) => {
                                        // Extract feat name from UUID
                                        // Dynamic refs look like "{item|flags.pf2e.rulesSelections.flagName}": show the flag as a readable label
                                        const rawLabel = item.uuid.startsWith('{')
                                            ? (item.uuid.replace(/[{}]/g, '').split('.').pop() || '').replace(/([a-z])([A-Z])/g, '$1 $2')
                                            : item.uuid.split('.').pop()?.replace(/Item\./, '').replace(/-/g, ' ') || '';
                                        const featName = rawLabel.replace(/\b\w/g, l => l.toUpperCase()) || 'Unknown Feat';
                                        // Localized name of the granted feat / action; the type chip only names feats and spells ("ITEM" says nothing)
                                        const resolved = resolveGrantedFeat(item.uuid) ?? findGrantedAction(item.uuid.split('.Item.').pop() ?? '');
                                        // A dynamic ref named after the feat itself (Advanced Maneuver: flag advancedManeuver) is the pick the feat
                                        // asks for: show the feat's localized name instead of the English flag label
                                        const isOwnFlag = item.uuid.startsWith('{') && featName.replace(/[^a-z0-9]/gi, '').toLowerCase() === selectedFeat.name.replace(/[^a-z0-9]/gi, '').toLowerCase();
                                        const mkLabel = grantedFlagLabel(item.uuid, t);
                                        const shownName = mkLabel ?? (resolved ? ln(resolved) : isOwnFlag ? ln(selectedFeat) : featName);
                                        const typeKey = grantedTypeKey(selectedFeat, item, shownName, t);

                                        return (
                                            <div key={index} className="granted-item">
                                                <span className="granted-item-name">{shownName}</span>
                                                {typeKey && <span className="granted-item-type">{t(typeKey)}</span>}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            {hasPlanChildren && <p>{t('builder.choicesInPlan')}</p>}
                        </div>
                    )}
                </div>

                <div className="modal-footer">
                    <button className="modal-btn modal-btn-secondary" onClick={onClose}>
                        {t('actions.cancel')}
                    </button>
                    {onClearSlot && (
                        <button
                            className="modal-btn modal-btn-secondary"
                            disabled={!character || clearableSlotFeats(character, clearSlotType ?? pickerSlotType(filterCategory, archetypeOnly)).length === 0}
                            onClick={() => {
                                const summary = summarizeClearSlot(character, clearSlotType ?? pickerSlotType(filterCategory, archetypeOnly));
                                const message = buildClearSlotConfirmMessage(summary, {
                                    one: t('feats.clearConfirmOne'),
                                    many: t('feats.clearConfirm'),
                                    dedication: t('feats.clearConfirmDedication'),
                                    ask: t('feats.clearConfirmAsk'),
                                }, featId => { const f = getFeatById(featId); return f ? ln(f) : featId; });
                                if (window.confirm(message)) {
                                    onClearSlot();
                                    onClose();
                                }
                            }}
                        >
                            {t('feats.clear')}
                        </button>
                    )}
                    {canRemoveSelectedFeat && (
                        <button
                            className="modal-btn"
                            style={{ background: 'var(--desktop-accent-red, #e74c3c)', color: 'white' }}
                            onClick={handleRemoveFeat}
                        >
                            {t('actions.remove') || 'Remove'}
                        </button>
                    )}
                    <button
                        className="modal-btn modal-btn-primary"
                        onClick={handleSelectFeat}
                        disabled={
                            !selectedFeat || !!lockedNote ||
                            (ownedFeatIds.has(selectedFeat.id) && !isRepeatable(selectedFeat)) ||
                            featLevelFor(character, selectedFeat, archetypeOnly) > characterLevel ||
                            (character && !checkFeatPrereqs(selectedFeat).met)
                        }
                    >
                        {t('actions.select')}
                    </button>
                </div>
            </div>
        </div>
    );
};
