import { isCustomId } from '../../utils/customPack';
import { formatMessage } from '../../utils/formatMessage';
import { showActionNotice } from '../../utils/actionNotice';
import { getKineticistPlanChoices } from '../../utils/kineticistPlanChoices';
import { dedicationFolioGrowsAt, getLearnedTacticIds, getTacticsFolioSize } from '../../utils/commanderTactics';
import { getFeatById } from '../../data/pf2e-loader';
import { isPlanChoiceRequired } from '../../utils/planChoiceRequired';
import { stripTrailingPunctuation } from '../../utils/planChoiceSummaryLabel';
import { getClassFeatureByName } from '../../data/classFeatures';
import { getSpecializationById } from '../../data/classSpecializations';
import { getClassFeatureAction } from '../../utils/classFeatureAction';
import { getChosenSpecializationDescription } from '../../utils/classFeatureChoiceDescription';
import { getGrantedActionRows, grantedActionSymbol } from '../../utils/featGrantedActions';
import { getCharacterActions } from '../../utils/characterActions';
import { isClassArchetypeDedicationGrant, getClassArchetypeDedications } from '../../utils/classArchetypeDedication';
import { getClassFeatureNameIt } from '../../data/classFeatureNamesIt';
import { getClassFeatureDescriptionIt } from '../../data/classFeatureDescriptionsIt';
import { getFeatPlanChoicesCached } from '../../utils/featPlanCache';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { getSkillPicksOverLimit, skillSlotsOverText } from '../../utils/skillTrainingSlots';
import { COMBAT_FLEXIBILITY_SOURCE } from '../../utils/fighterCombatFlexibility';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import type { BuildChoice } from './LevelSidebar';
import type { IconName } from '../../icons/names';
import type { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { Character, CharacterFeat } from '../../types';
import { ancestries, classes, backgrounds, skills as skillsData } from '../../data';
import { getInvalidAncestryFeats } from '../../utils/characterRecalculator';
import { getFeatSlotsByLevel, getFeatSlotRows, getGrantedClassFeatures, isFeatWithoutSlot } from '../../utils/featSlotRows';
import {
    hasAbilityBoostAtLevel,
    getCharacterSkillIncreaseLevels,
} from '../../utils/levelingSchedule';
import { getLevelOneBoostProgress } from '../../utils/levelOneBoosts';
import { getClassIdByName, getClassNameById } from '../../data/classMetadata';

import { hasClassFeatureOf } from '../../utils/classFeatureOf';
import { isVindicator } from '../../utils/rangerHuntersEdge';
import { filterSharedClassParagraphs } from '../../utils/sharedFeatureClassFilter';
import { savedSkillName } from '../../utils/ancestryBackgroundEffects';
import { loreDisplayName } from '../../utils/loreSuggestions';
import { savedLoreLabel } from '../../utils/knownLore';
import { LANGUAGE_NAMES_IT } from '../../utils/characterChoices';
import { getCountedSkillIncrease } from '../../utils/skillActions';
import { getAbpSkillSlots } from '../../utils/choiceActions';
import { getAbpSkills } from '../../utils/sheetSkillDefinitions';
import { getLanguageChoices, getPlannedLanguageChoices } from '../../utils/recalcMovementSenses';
import { tallyLanguages } from '../../utils/languagePicker';
import { getIntBonusSkillSlots } from '../../utils/recalcAbilitiesSkills';
import { getIntBonusPickCollisions } from '../../utils/intBonusSkills';
import { getUnmetDedicationFeats } from '../../utils/unmetFeatPrereqs';
import { getHeritagePickFeat, isHeritagePickFeat, isInnateFeatSource } from '../../utils/heritageFeatChoices';
import { isPlayerCopy } from '../../utils/redundantFeatCopies';
import { getAutomaticFeatGrants, type AutomaticFeatGrant } from '../../utils/automaticFeatGrants';
import { isRepeatableFeat } from '../../utils/featAvailability';
import { isBackgroundOwnEntry } from '../../utils/backgroundItemFeats';
import { getFighterWeaponGroups, getOwnedClassFeatures, getWarriorOfLegendType } from '../../utils/fighterWarriorOfLegend';
import { isSpecializationGrantTag } from '../../utils/grantTags';
import { getFeatsInPlay, getRedundantFeats, inactiveFeatNoteKey, isDormantLevelGrant, isInactiveArchetypeFeat } from '../../utils/featSlotUsage';
import type { CharacterChoiceKind, useChoiceSummary } from './CharacterChoiceModal';
import { psychicMindLabel } from './psychicMindLabel';

export interface LevelSectionsContext {
    character: Character;
    t: ReturnType<typeof useLanguage>['t'];
    language: ReturnType<typeof useLanguage>['language'];
    getName: ReturnType<typeof useLocalizedName>;
    choiceSummary: ReturnType<typeof useChoiceSummary>;
    ancestryName: string;
    className: string;
    secondaryClassName: string | null;
    backgroundName: string;
    heritageName: string;
    selectedAncestry: (typeof ancestries)[number] | undefined;
    selectedBackground: (typeof backgrounds)[number] | undefined;
    selectedClass: (typeof classes)[number] | undefined;
    onOpenSelection: (type: string, targetLevel?: number, slotIndex?: number) => void;
    onOpenFeatBrowser?: (featId: string, entryLevel?: number, entryIndex?: number) => void;
    onOpenPlanChoice?: (choice: PlanChoice) => void;
    openChoiceModal: (modal: { kind: CharacterChoiceKind; level?: number; slotIndex?: number }) => void;
}

/** La nota di una scelta salvata che non vale più, per motivo */
const STALE_PICK_NOTES: Record<NonNullable<PlanChoice['stalePick']>['reason'], string> = {
    heritage: 'featChoice.staleHeritage', level: 'featChoice.staleLevel', style: 'featChoice.staleStyle',
    bloodline: 'featChoice.staleBloodline', chosen: 'featChoice.staleChosen', innovation: 'featChoice.staleInnovation',
    unavailable: 'featChoice.staleUnavailable',
};

/** Catalog icon of a plan row, shared by the desktop sidebar and the mobile build tab (same information on both layouts). */
export function getPlannerIconName(type: string, id = ''): IconName {
    // Kineticist plan slots all carry the generic 'generalFeat' type: their ids tell them apart
    if (/^kinetic-(gate-impulse-\d+|threshold-\d+-impulse)$/.test(id)) return 'kinetic-impulses';
    if (/-junction$/.test(id) && id.startsWith('kinetic-threshold-')) return 'aura';
    if (id.startsWith('kinetic-gate') || /^kinetic-threshold-\d+(-element)?$/.test(id)) return 'kinetic-gate';
    if (id === 'skillTraining') return 'brain';
    if (type === 'languages' || id.startsWith('choice-languages-') || id === 'automatic-languages') return 'globe';
    if (type === 'ancestryFeat' || type === 'heritageFeat') return 'feats';
    if (type === 'heritage') return 'twisting-tree';
    if (type === 'classFeat' || type === 'secondClassFeat') return 'class-feat';
    const lower = type.toLowerCase();
    if (lower.includes('ancestry')) return 'planner-ancestry';
    if (type === 'background') return 'planner-background';
    if (lower.includes('class') || type === 'archetypeFeat' || type === 'classFeature') return 'planner-class';
    if (type === 'skillFeat') return 'planner-ability';
    if (type === 'generalFeat' || type === 'tactics') return 'planner-general';
    return 'settings';
}

/**
 * A plan row is done when it has a value; skill and boost cards carry no text value and are done when their counter is full.
 * The Commander's tactics row also counts (its text value is «N tactics» even with none picked): done when the folio is full.
 */
export function isChoiceCompleted(choice: Pick<BuildChoice, 'type' | 'value' | 'currentCount' | 'maxValue' | 'invalidDuplicate'>): boolean {
    if (choice.invalidDuplicate) return false;
    if ((choice.type === 'skill' || choice.type === 'boost' || choice.type === 'tactics') && choice.currentCount !== undefined && choice.maxValue !== undefined) {
        return choice.maxValue > 0 && choice.currentCount >= choice.maxValue;
    }
    return !!choice.value && choice.value !== '';
}

/**
 * A row still waiting for the player: not informational, not done, and either an unanswered ChoiceSet child that can be answered
 * (`choiceRequired`, already limited to the current level) or a required top-level slot (feat slot, boosts, skill increase...).
 */
export function isChoicePending(choice: BuildChoice): boolean {
    if (choice.readOnly || isChoiceCompleted(choice)) return false;
    return choice.parentId ? !!choice.choiceRequired : choice.required;
}

type PlanSection = { level: number; choices: BuildChoice[] };

/**
 * How many choices the player still has to make up to `currentLevel` (levels above it are saved but not asked yet).
 * `isPending` replaces the rule for one call (the sidebar skips rows just answered in a dropdown while the plan catches up).
 */
export function countPendingChoices(sections: PlanSection[], currentLevel: number, isPending: (choice: BuildChoice) => boolean = isChoicePending): number {
    return sections.reduce((total, section) => section.level > currentLevel ? total : total + section.choices.filter(isPending).length, 0);
}

/**
 * Notice for a level change: «Level 4: 2 choices to make» (or just «Level 4»). The count comes from the plan on screen (the
 * same rows the badge counts). Called from the sheet's single level-change point, so every control (top bar, plan sidebar,
 * mobile level field) announces the same way.
 */
export function announceLevelChange(sections: PlanSection[], newLevel: number, t: (key: string) => string): void {
    const pending = countPendingChoices(sections, newLevel);
    const levelText = `${t('builder.level')} ${newLevel}`;
    showActionNotice(pending === 0
        ? levelText
        : `${levelText}: ${pending === 1 ? t('builder.choicesToMakeOne') : t('builder.choicesToMakeMany').replace('{count}', String(pending))}`);
}

/** The first pending choice in plan order (level, then row), or undefined when nothing is left to choose. */
export function findFirstPendingChoice(sections: PlanSection[], currentLevel: number): { level: number; id: string } | undefined {
    for (const section of sections) {
        if (section.level > currentLevel) continue;
        const choice = section.choices.find(isChoicePending);
        if (choice) return { level: section.level, id: choice.id };
    }
    return undefined;
}

/** Attribute that marks a plan row waiting for the player (set only on levels up to the current one): the "N choices to make" badge scrolls to it. */
export const PENDING_CHOICE_ATTR = 'data-pending';

/** Scroll to the first row marked pending inside `root` and move the keyboard focus to its control. False when there is none. */
export function focusFirstPendingChoice(root: ParentNode | null): boolean {
    const card = root?.querySelector<HTMLElement>(`[${PENDING_CHOICE_ATTR}="true"]`);
    if (!card) return false;
    const reduceMotion = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView?.({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    // The row is the control (role=button) or holds one (dropdown); a row without either keeps the focus where it was
    const control = card.matches('select, button, [tabindex]') ? card : card.querySelector<HTMLElement>('select, button, [tabindex]');
    control?.focus({ preventScroll: true });
    return true;
}

/** Longest option list the plan row shows as a dropdown: above it the modal's searchable picker takes over (same threshold as its search box). */
export const INLINE_PLAN_CHOICE_MAX_OPTIONS = 20;

/**
 * A simple pick (closed list, plain labels, no rules text to read) is made with a dropdown right in the plan row.
 * Free text, options with descriptions and long lists keep opening the plan choice modal.
 * The slot's own `description` of a feat sub-choice is just the parent feat's text (set on every feat slot, and the parent row
 * opens it), so it does not count; for the other slots (class feature, heritage, kineticist gate...) it is shared rules text
 * the player needs to read before picking, so those keep the modal.
 */
export function isInlinePlanChoice(slot: PlanChoice): boolean {
    if (slot.text) return false;
    if (slot.options.length === 0 || slot.options.length > INLINE_PLAN_CHOICE_MAX_OPTIONS) return false;
    if (slot.options.some(o => o.description?.trim())) return false;
    return slot.parentId.startsWith('feat-') || !slot.description?.trim();
}

/** Value picked from a plan row dropdown: replaces the feat entry's choice (never deletes by level) and recalculates through the slot. */
export function selectInlinePlanChoice(slot: PlanChoice, character: Character, value: string): Character {
    return slot.select(character, value);
}

/** What a plan dropdown shows and whether it can be used: the value just picked (until the plan catches up) and the stale lock.
 *  A level above the character's stays editable: its choices are saved, the recalculation ignores their effects until the level is reached. */
export function getInlineSelectState(choice: PlanChoice, optimistic: Record<string, string>, planStale: boolean): { value: string; disabled: boolean } {
    const picked = planStale ? optimistic[choice.id] : undefined;
    return { value: picked ?? choice.value, disabled: planStale };
}

/**
 * A feat the player picked at `level` (a slot, the heritage's own pick, the pick inside another feat's choice) that cannot be
 * taken twice and that the heritage, the background or a class feature gives at that level or below. The pick stays (builder
 * invariant: nothing is deleted): its row says, once, who gives it and that another feat can be chosen there. It does not
 * matter whether the origin's entry is on the sheet: a pick at the level of the grant covers it, and the entry is not written.
 */
function alreadyGrantedNote(
    ctx: Pick<LevelSectionsContext, 't' | 'heritageName' | 'backgroundName'>,
    grants: () => readonly AutomaticFeatGrant[],
    featId: string,
    level: number,
): string | undefined {
    const feat = getFeatById(featId);
    if (!feat || isRepeatableFeat(feat)) return undefined;
    const from = new Set(grants().filter(g => g.featId === feat.id && g.level <= level).map(g => g.from));
    if (from.has('heritage')) return formatMessage(ctx.t('featChoice.alreadyFromOrigin'), { origin: ctx.heritageName });
    if (from.has('background')) return formatMessage(ctx.t('featChoice.alreadyFromOrigin'), { origin: ctx.backgroundName });
    return from.has('class') ? ctx.t('featChoice.alreadyFromClass') : undefined;
}

/** The entries the player picked in a slot or as the heritage's own pick: a granted entry never says it can be changed */
const isPickedByPlayer = (entry: CharacterFeat) => isPlayerCopy(entry) && (!entry.grantedBy || isHeritagePickFeat(entry));

/** Action symbol of a feat, so its plan row shows it the way the feat sheet does. */
const featActionOf = (featId: string | undefined): BuildChoice['featAction'] => {
    const feat = featId ? getFeatById(featId) : undefined;
    return feat?.actionType ? { actionType: feat.actionType, actionCost: feat.actionCost } : undefined;
};

/** Builds the level sections (choices per level, pending choices on top) shown in the level sidebar. Variant-aware. */
export function buildLevelSections(ctx: LevelSectionsContext) {
    const {
        character, t, language, getName, choiceSummary, ancestryName, className, secondaryClassName, backgroundName,
        heritageName, selectedAncestry, selectedBackground, selectedClass, onOpenSelection, onOpenFeatBrowser, openChoiceModal,
    } = ctx;
    const sections: Array<{ level: number; choices: BuildChoice[] }> = [];
    const featPlanChoices = [...getKineticistPlanChoices(character, { t, language, getName }), ...getFeatPlanChoicesCached(character, { t, language, getName }), ...getFeaturePlanChoices(character, { t, language, getName })];
    const feats = character.feats || [];
    // Read from the rules only when a row asks, once per plan
    let automaticGrants: AutomaticFeatGrant[] | undefined;
    const grants = () => automaticGrants ??= getAutomaticFeatGrants(character);
    const redundant = getRedundantFeats(getFeatsInPlay(character));
    const grantedNoteOf = (entry: CharacterFeat | undefined) => {
        const note = entry && isPickedByPlayer(entry) ? alreadyGrantedNote(ctx, grants, entry.featId, entry.level) : undefined;
        return note ? { staleNote: note } : {};
    };
    // An entry set aside by a variant that is off (Dual Class, Free Archetype) stays (builder invariant): its row says it is inactive
    const inactiveRowOf = (entry: CharacterFeat) => isInactiveArchetypeFeat(character, entry)
        ? { label: 'builder.inactiveFeat', staleNote: t(inactiveFeatNoteKey(character, entry)) } : {};
    const variantRules = character.variantRules || {};
    // Features shared by many classes (Weapon Expertise, Expert Spellcaster...) list one paragraph per class: show only the character's own
    const ownClassNames = [character.classId, variantRules.dualClass ? character.secondaryClassId : undefined].map(id => id ? getClassNameById(id) : undefined);
    const forOwnClasses = (html: string | undefined) => html ? filterSharedClassParagraphs(html, ownClassNames) : html;
    const unmetFeats = getUnmetDedicationFeats(character);
    // Class features granted by a feat of another class (Rogue Dedication -> Surprise Attack), listed at the feat's level
    const ownClassFeatureNames = new Set((selectedClass?.features || []).map(f => f.name));
    const grantedClassFeatures = getGrantedClassFeatures(character, ownClassFeatureNames);

    // The chosen Investigator methodology is a class feature of its own ("Empiricism Methodology") that grants an action
    // (Expeditious Inspection, Quick Tincture, Pointed Question) through an unconditional GrantItem
    const methodologyFeatures = (() => {
        const specId = [character.classSpecializationId ?? []].flat().find(id => id.startsWith('method_'));
        const spec = selectedClass?.name === 'Investigator' && specId ? getSpecializationById(specId) : undefined;
        return spec ? [{ name: `${spec.name} Methodology`, level: 1 }] : [];
    })();
    const classFeatures = getOwnedClassFeatures(character, selectedClass?.features || []);
    const fighterGroups = hasClassFeatureOf(character, 'Fighter') ? getFighterWeaponGroups(character) : undefined;
    const abpSkills = variantRules.automaticBonusProgression ? getAbpSkills(character) : undefined;
    const fighterDescription = (name: string) => {
        if (!fighterGroups?.fixed) return undefined;
        if (name === 'Fighter Weapon Mastery') return t('fighter.warriorOfLegend.mastery');
        if (name === 'Weapon Legend') return t('fighter.warriorOfLegend.legend');
        // One text for every class that has it: here the feature is the first class's, a Champion keeps heavy armor
        if (name === 'Armor Expertise' && getWarriorOfLegendType(character)) return t('fighter.warriorOfLegend.armorExpertise');
    };
    // Armor Mastery has one paragraph per class: only the Fighter's changes, also when the Fighter is the second class
    const withLegendArmor = (name: string, html: string | undefined) => fighterGroups?.fixed && name === 'Armor Mastery'
        ? html?.replace(/(<strong>(?:Fighter|Guerriero)<\/strong>)[^<]*/, (_, label: string) => `${label} ${t('fighter.warriorOfLegend.armorMastery')}`) : html;
    const grantedActionRows = getGrantedActionRows(character, [
        ...classFeatures.map(f => ({ name: f.name, level: f.level })),
        ...methodologyFeatures,
        ...grantedClassFeatures,
    ]);

    // Helper to get feat name by id
    const getFeatName = (featId: string | undefined) => {
        if (!featId) return '';
        const feat = getFeatById(featId);
        return feat ? getName(feat) : isCustomId(featId) ? `${t('customPackUi.missing')} · ${featId}` : featId;
    };

    // A saved skill name as the plan shows it: the app's skills, and the Lores (saved in English, or in Italian on old sheets)
    const getSkillLabel = (skillName: string) => {
        const skillDef = skillsData.find(s => s.name.toLowerCase() === skillName.toLowerCase());
        return skillDef ? getName(skillDef) : savedLoreLabel(savedSkillName(skillName), language);
    };

    // Calculate INT-based skill bonuses (Remastered rule)
    // Each INT boost after level 1 grants 1 Trained skill
    const calculateIntBonusSkillsAvailable = () => {
        let intBoostCount = 0;
        if (character.abilityBoosts?.levelUp) {
            for (const [level, boosts] of Object.entries(character.abilityBoosts.levelUp)) {
                const lvl = parseInt(level);
                if (lvl > 1 && boosts.includes('int')) {
                    intBoostCount += getIntBonusSkillSlots(character, lvl);
                }
            }
        }
        // Count total selected skills across all levels
        let selectedCount = 0;
        if (character.intBonusSkills) {
            Object.values(character.intBonusSkills).forEach(skills => {
                selectedCount += skills.length;
            });
        }
        const available = intBoostCount - selectedCount;
        return Math.max(0, available);
    };

    // Get INT bonus skills available at a specific level
    const getIntBonusSkillsAvailableAtLevel = (level: number) => {
        // Skills paid by the INT modifier gain at this level (a half boost at 18+ gives none)
        const intBoostsAtLevel = getIntBonusSkillSlots(character, level);

        // Count how many skills have been selected at this level
        const selectedAtLevel = character.intBonusSkills?.[level]?.length || 0;

        // Return the number of available slots at this level
        return Math.max(0, intBoostsAtLevel - selectedAtLevel);
    };

    const _intBonusSkillsAvailable = calculateIntBonusSkillsAvailable();

    // Feat slots of every level (variant-aware), grouped by level: shared with the print sheet (utils/featSlotRows.ts)
    const featSlotsByLevel = getFeatSlotsByLevel(character);

    // Build sections for each level 1-20
    let languageSlotsBefore = 0;
    for (let level = 1; level <= 20; level++) {
        const choices: BuildChoice[] = [];

        // Level 1 has special character creation choices
        if (level === 1) {
            choices.push(
                {
                    id: 'ancestry',
                    type: 'ancestry',
                    label: 'builder.ancestry',
                    value: ancestryName,
                    required: true,
                    onClick: () => onOpenSelection('ancestry', 1),
                },
                {
                    id: 'heritage',
                    type: 'heritage',
                    label: 'builder.heritage',
                    value: heritageName,
                    required: true,
                    onClick: () => onOpenSelection('heritage', 1),
                },
                // Feat picked through the heritage's own ChoiceSet (Versatile Human, Ancient Elf): its own row, not the ancestry slot
                ...(isInnateFeatSource(character.heritageId || '') ? [{
                    id: 'heritageFeat',
                    featEntryIndex: feats.indexOf(getHeritagePickFeat(character)!),
                    type: 'heritageFeat',
                    label: 'builder.heritageFeat',
                    value: getFeatName(getHeritagePickFeat(character)?.featId),
                    ...grantedNoteOf(getHeritagePickFeat(character)),
                    required: true,
                    onClick: () => onOpenSelection('heritageFeat', 1),
                }] : []),
                {
                    id: 'background',
                    type: 'background',
                    label: 'builder.background',
                    value: backgroundName,
                    required: true,
                    onClick: () => onOpenSelection('background', 1),
                },
                // Background grants have their own rows opening the existing feat description panel.
                ...(() => {
                    if (!selectedBackground) return [];
                    return feats
                        .filter(f => !f.customBackgroundGrant?.inactive && isBackgroundOwnEntry(selectedBackground.id, f))
                        .map(f => ({
                            id: `backgroundFeat-${f.featId}`,
                            featEntryIndex: feats.indexOf(f),
                            type: 'generalFeat',
                            label: 'builder.freeFeat',
                            ...inactiveRowOf(f),
                            value: getFeatName(f.featId),
                            featAction: featActionOf(f.featId),
                            required: false,
                            onClick: () => onOpenFeatBrowser?.(f.featId, f.level, feats.indexOf(f)),
                        }));
                })(),
                {
                    id: 'class',
                    type: 'class',
                    label: 'builder.class',
                    value: className,
                    required: true,
                    onClick: () => onOpenSelection('class', 1),
                },
                ...(variantRules.dualClass ? [{
                    id: 'secondaryClass',
                    type: 'secondaryClass',
                    label: 'builder.secondaryClass',
                    value: secondaryClassName || '',
                    required: true,
                    onClick: () => onOpenSelection('secondaryClass', 1),
                } as const] : []),
                {
                    id: 'boosts',
                    type: 'boost',
                    label: 'builder.abilityBoosts',
                    value: '',  // Icon and badge provide all info
                    currentCount: getLevelOneBoostProgress(character, selectedAncestry, selectedBackground).current,
                    maxValue: getLevelOneBoostProgress(character, selectedAncestry, selectedBackground).max,
                    required: true,
                    onClick: () => onOpenSelection('boost', 1),
                }
            );
        }

        // Add ability boosts if this level has them (including Gradual Ability Boosts)
        if (level > 1 && hasAbilityBoostAtLevel(level, variantRules.gradualAbilityBoosts)) {
            const levelBoosts = character.abilityBoosts?.levelUp?.[level] || [];
            const boostsCount = variantRules.gradualAbilityBoosts ? 1 : 4;

            choices.push({
                id: `boosts${level}`,
                type: 'boost',
                label: variantRules.gradualAbilityBoosts ? 'builder.abilityBoost' : 'builder.levelUpBoosts',
                value: '',  // Icon and badge provide all info
                currentCount: levelBoosts.length,
                maxValue: boostsCount,
                required: true,
                onClick: () => onOpenSelection(`boost${level}`, level),
            });
        }

        // Add INT bonus skills section (Remastered rule: 1 Trained skill when a level-up boost raises the INT modifier)
        // This appears at the level where INT was boosted
        const _intBonusSkillsAtLevel = getIntBonusSkillsAvailableAtLevel(level);
        const intSlotsAtLevel = getIntBonusSkillSlots(character, level);

        if (level > 1 && intSlotsAtLevel > 0) {
            // Show skills selected at this specific level
            const selectedSkillsAtLevel = character.intBonusSkills?.[level] || [];
            const skillNames = selectedSkillsAtLevel.map(getSkillLabel).join(', ');

            const intBoostsAtLevel = intSlotsAtLevel;
            // The same skill kept at another level (also a dormant one): saved, but the slot waits for another skill
            const duplicate = getIntBonusPickCollisions(character, level).length > 0;

            choices.push({
                id: `intBonusSkills${level}`,
                type: 'skill',
                label: 'builder.intBonusSkills',
                value: skillNames,
                currentCount: selectedSkillsAtLevel.length,
                maxValue: intBoostsAtLevel,
                required: duplicate || selectedSkillsAtLevel.length < intBoostsAtLevel,
                ...(duplicate ? { invalidDuplicate: true, valueFlags: ['warning' as const] } : {}),
                onClick: () => onOpenSelection('intBonusSkills', level),
            });
        }

        // Add skill increases if this level has them
        if (getCharacterSkillIncreaseLevels(character).includes(level)) {
            const name = getCountedSkillIncrease(character, level);
            choices.push({
                id: `skillIncrease${level}`,
                type: 'skill',
                label: 'builder.skillIncrease',
                value: name ? getSkillLabel(name) : '',
                currentCount: name ? 1 : 0,
                maxValue: 1,
                required: true,
                onClick: () => onOpenSelection('skillIncrease', level),
            });
        }

        // Custom skill increases (Pathbuilder "Custom Skill Increases"): one row per level, one pick per extra increase
        const extraSkillCount = character.extraSkillIncreases?.[level] ?? 0;
        for (let i = 0; i < extraSkillCount; i++) {
            const name = getCountedSkillIncrease(character, level, i);
            choices.push({
                id: `extraSkillIncrease${level}-${i}`,
                type: 'skill',
                label: 'builder.skillIncreaseCustom',
                value: name ? getSkillLabel(name) : '',
                currentCount: name ? 1 : 0,
                maxValue: 1,
                required: true,
                onClick: () => onOpenSelection('extraSkillIncrease', level, i),
            });
        }

        // Custom ability increases: read-only summary, edited from the "Custom" menu
        const extraAbilities = Object.entries(character.extraAbilityIncreases?.[level] ?? {}).filter(([, n]) => (n ?? 0) > 0);
        if (extraAbilities.length > 0) {
            choices.push({
                id: `extraAbilityIncrease${level}`,
                type: 'boost',
                label: 'builder.abilityIncreaseCustom',
                value: extraAbilities.map(([a, n]) => `${t(`ability.${a}`) || a.toUpperCase()} +${n}`).join(', '),
                required: false,
                onClick: () => onOpenSelection('customSlots', level),
            });
        }

        // Add feat slots for this level
        // Plan order and the feat that fills each slot: utils/featSlotRows.ts (shared with the print sheet)
        getFeatSlotRows(character, level, featSlotsByLevel).forEach(({ slot, idx, slotIndex, feat: slotFeat }) => {
            const featId: string | undefined = slotFeat?.featId;

            // Determine label based on feat type
            let labelKey = 'builder.classFeat';
            switch (slot.type) {
                case 'ancestry':
                    labelKey = 'builder.ancestryFeat';
                    break;
                case 'class':
                case 'archetype':
                    labelKey = slot.type === 'archetype' ? (character.variantRules?.freeArchetype ? 'builder.freeArchetypeFeat' : 'builder.archetypeFeat') : 'builder.classFeat';
                    break;
                case 'secondClass':
                    // Dual Class: the second class's class feat, named after it («Class Feat (Cleric)»); the renderers pass the
                    // label through t(), which hands back a text that is not a key
                    labelKey = formatMessage(t('builder.secondClassFeat'), { class: secondaryClassName || '' });
                    break;
                case 'general':
                    labelKey = 'builder.generalFeat';
                    break;
                case 'skill':
                    labelKey = 'builder.skillFeat';
                    break;
            }

            // Custom Feat Choice slot: same picker, label with "(Custom)"
            if (slot.custom) labelKey = `${labelKey}Custom`;

            let featValue = getFeatName(featId);
            // Warning / lock markers are metadata (rendered as icons by the planner), never prefixes of the text value
            const valueFlags: NonNullable<BuildChoice['valueFlags']> = [];

            // Ancestry feat from a previous ancestry: kept (builder invariant) but flagged and inactive
            if (featId && slot.type === 'ancestry' && getInvalidAncestryFeats(character).some(f => f.featId === featId)) {
                featValue = `${featValue} (${t('builder.invalidAncestryFeat') || 'invalid: wrong ancestry, no effect'})`;
                valueFlags.push('warning');
            }

            // Archetype feat whose dedication is gone: kept (builder invariant) but flagged
            if (featId && slotFeat && unmetFeats.some(u => u.feat === slotFeat)) {
                featValue = `${featValue} (${t('feats.unmetDedicationShort') || 'dedication missing'})`;
                valueFlags.push('warning');
            }

            // Class archetype (Avenger, Warrior of Legend, Palatine Detective...): the 2nd-level class feat is its Dedication, imposed by the class feature (slot locked)
            const lockedByClassFeature = isClassArchetypeDedicationGrant(slotFeat?.grantedBy);
            if (lockedByClassFeature) valueFlags.push('locked');
            let lockedNote: string | undefined;
            if (lockedByClassFeature) {
                const grantor = getClassArchetypeDedications().find(e => e.grantId === slotFeat?.grantedBy);
                const grantorName = grantor
                    ? (language === 'it' ? getClassFeatureNameIt(grantor.featureName) ?? grantor.featureName : grantor.featureName)
                    : t('builder.dedicationLockedGeneric');
                lockedNote = formatMessage(t('builder.dedicationLockedBy'), { feature: grantorName });
            }

            choices.push({
                id: `${slot.type}Feat${level}-${idx}`,
                featEntryIndex: slotFeat ? feats.indexOf(slotFeat) : -1,
                ...grantedNoteOf(slotFeat),
                type: `${slot.type}Feat`,  // e.g., 'ancestryFeat', 'classFeat', 'generalFeat', 'skillFeat'
                label: labelKey,
                value: featValue,
                valueFlags: valueFlags.length ? valueFlags : undefined,
                featAction: featActionOf(featId),
                lockedNote,
                required: true,
                onClick: lockedByClassFeature ? () => undefined : () => onOpenSelection(slot.type === 'archetype' ? 'archetypeFeat' : `${slot.type}Feat`, level, slotIndex),
            });
        });

        // Add Commander tactics selection
        // Commander gains new tactics at levels 1, 7, 15, 19
        if (hasClassFeatureOf(character, 'Commander')) { // first or (Dual Class) second class
            const tacticsLevels: { level: number; tier: string; count: number }[] = [
                { level: 1, tier: 'basic', count: 5 },
                { level: 7, tier: 'expert', count: 2 },
                { level: 15, tier: 'master', count: 2 },
                { level: 19, tier: 'legendary', count: 2 },
            ];

            // Tactical Expansion aggiunge 2 tattiche al folio al livello in cui viene preso
            const expansionHere = (character.feats || []).some(
                f => f.level === level && (f.featId === 'tactical-expansion' || f.featId === '7CbjQCIEiGRp9Q2n')
            );
            const tacticsInfo = tacticsLevels.find(t => t.level === level)
                ?? (expansionHere ? { level, tier: 'basic', count: 2 } : undefined);
            if (tacticsInfo) addTacticsChoice(`commander.tactics${tacticsInfo.tier.charAt(0).toUpperCase() + tacticsInfo.tier.slice(1)}`);
        } else if (dedicationFolioGrowsAt(character, level)) {
            addTacticsChoice('commander.tactics');
        }
        function addTacticsChoice(label: string) {
            const folioSize = getTacticsFolioSize(character, level);
            const occupied = getLearnedTacticIds(character, level).length;
            // Earlier steps show progress only. After lowering the level, show the full saved count (e.g. 7/5).
            const known = folioSize < getTacticsFolioSize(character) ? Math.min(folioSize, occupied) : occupied;
            choices.push({
                id: `tactics${level}`,
                type: 'tactics',
                label,
                // «known/folio»: language-neutral and the same text the desktop sidebar shows for a half-filled folio
                // (it used to be the English «N tactics» on both layouts, whatever the language)
                value: `${known}/${folioSize}`,
                // The folio at this level holds getTacticsFolioSize() tactics: fewer known = still to choose (counted by the badge)
                currentCount: known,
                maxValue: folioSize,
                required: true,
                onClick: () => onOpenSelection('tactics', level),
            });
        }

        // Class / build choices that have no feat slot: fighter weapon group, monk path, psychic mind,
        // free languages, background skill and ABP skill potency
        const addChoiceCard = (kind: CharacterChoiceKind, label: string, value: string, cardLevel?: number, slotIndex?: number) => {
            choices.push({
                id: `choice-${kind}-${level}-${slotIndex ?? 0}`,
                type: 'secondaryClass',
                label,
                value,
                required: true,
                onClick: () => openChoiceModal({ kind, level: cardLevel, slotIndex }),
            });
        };
        const picked = (kind: CharacterChoiceKind, cardLevel?: number) => choiceSummary(kind, character, cardLevel);
        if (fighterGroups) {
            if (level === 1) addChoiceCard('fighterWarriorOfLegend', 'choice.fighterWarriorOfLegend', picked('fighterWarriorOfLegend'));
            if (!fighterGroups.fixed && level === 5) addChoiceCard('fighterWeaponGroup', 'choice.fighterWeaponGroup', picked('fighterWeaponGroup'));
            if (!fighterGroups.fixed && level === 13) addChoiceCard('fighterWeaponLegend', 'choice.fighterWeaponLegend', picked('fighterWeaponLegend'));
        }
        if (hasClassFeatureOf(character, 'Monk') && (level === 7 || level === 11 || level === 15)) {
            addChoiceCard('monkPath', 'choice.monkPath', picked('monkPath', level), level);
        }
        if (level === 1) {
            // A second-class Psychic has its mind as a child of the second class's row (featurePlanChoices.ts)
            if (character.classId && character.classId === getClassIdByName('Psychic')) {
                addChoiceCard('psychicSubconscious', 'choice.psychicSubconscious', picked('psychicSubconscious'));
            }
            const languageChoices = getLanguageChoices(character);
            // "known/capacity" counts Common and the other automatic languages as known, plus the free slots filled
            const languageTally = tallyLanguages({ fixed: languageChoices.fixedLanguages, chosen: languageChoices.chosenLanguages, totalSlots: languageChoices.totalSlots });
            if (languageChoices.fixedLanguages.length) choices.push({
                id: 'automatic-languages', type: 'secondaryClass', required: false, readOnly: true,
                label: `${t('languagePicker.count')} ${languageTally.known}/${languageTally.capacity} · ${t('choice.languagesAutomatic')}: ${languageChoices.fixedLanguages.map(l => language === 'it' ? LANGUAGE_NAMES_IT[l] ?? l : l).join(', ')}`,
                onClick: () => {},
            });
            // Heritage / background ChoiceSets (Elementheart Kobold element, Corpse Stitcher feat, Brevic Noble lineage...)
        }
        if (abpSkills) {
            getAbpSkillSlots(character, level).forEach(({ value }, i) => {
                const skill = abpSkills.find(s => s.id === value);
                addChoiceCard('abpSkill', `${t('choice.abpSkill')} ${i + 1}`, skill ? getName(skill) : value, level, i);
            });
        }

        // Feats granted for free by heritage, class or specializations (the background's own copies, untagged, have their own row at
        // level 1: a copy of the same feat from another source is listed here)
        const heritagePickFeatId = getHeritagePickFeat(character)?.featId;
        // A feat granted by a class specialization (Investigator methodology -> Quick Identification / That's Odd, Bard muse,
        // Druid order) is extra: the class feature grants it, it never fills a feat slot (the Empiricism Investigator still
        // has a free 1st-level class feat), so it is always a free row.
        // (of the first class or of the second, Dual Class)
        const specializationFeatWithoutSlot = (f: CharacterFeat) => isSpecializationGrantTag(f.grantedBy);
        // A feat picked through a parent feat's own ChoiceSet (General Training, Ancestral Paragon...) is already listed as the
        // indented child row of that choice: it must not appear a second time as a free feat.
        const shownAsChoiceChild = (f: CharacterFeat) => featPlanChoices.some(slot => slot.parentId.startsWith('feat-') && slot.level === level
            && !!slot.value && getFeatById(slot.value)?.id === getFeatById(f.featId)?.id);
        feats
            // Combat Flexibility feats are shown by their own plan slot (featurePlanChoices), not as free feats
            .filter(f => f.level === level && !!f.grantedBy && f.grantedBy !== COMBAT_FLEXIBILITY_SOURCE && (f.source === 'heritage' || f.source === 'bonus' || specializationFeatWithoutSlot(f))
                && !isDormantLevelGrant(character, f) && f.featId !== heritagePickFeatId
                && !(f.source === 'bonus' && shownAsChoiceChild(f)))
            .forEach(f => {
                // Two sources can grant the same repeatable feat: the second row needs its own id
                const rowId = `freeFeat-${f.featId}-${level}`;
                choices.push({
                    id: choices.some(c => c.id === rowId) ? `${rowId}-${feats.indexOf(f)}` : rowId,
                    featEntryIndex: feats.indexOf(f),
                    type: 'generalFeat',
                    label: 'builder.freeFeat',
                    ...inactiveRowOf(f),
                    value: getFeatName(f.featId),
                    featAction: featActionOf(f.featId),
                    required: false,
                    onClick: () => onOpenFeatBrowser?.(f.featId, f.level, feats.indexOf(f)),
                });
            });

        // Feats no slot takes ("Browse feats" with the slot already taken, a slot that is gone) need a row of their own: without
        // it their choices would sit under whatever row happens to be last
        const slotRows = getFeatSlotRows(character, level, featSlotsByLevel);
        feats.forEach((f, index) => {
            if (f.level !== level || !isFeatWithoutSlot(character, f, slotRows) || choices.some(c => c.featEntryIndex === index)) return;
            // Already shown as the value of a class / kineticist plan slot
            if (featPlanChoices.some(slot => slot.level === level && !slot.parentId.startsWith('feat-') && !!slot.value && getFeatById(slot.value)?.id === getFeatById(f.featId)?.id)) return;
            choices.push({
                id: `addedFeat-${f.featId}-${index}`,
                featEntryIndex: index,
                ...grantedNoteOf(f),
                type: 'generalFeat',
                label: 'builder.addedFeat',
                ...inactiveRowOf(f),
                value: getFeatName(f.featId),
                featAction: featActionOf(f.featId),
                required: false,
                onClick: () => onOpenFeatBrowser?.(f.featId, f.level, index),
            });
        });

        // Skill training picks open one grouped modal from a single row; their plan slots are not listed separately.
        const skillTrainingSlots = featPlanChoices.filter(slot => slot.level === level && slot.parentId === 'class-skill-training');
        // Picks beyond the slots have no plan slot of their own: the row counts them and says so
        const overLimit = level === 1 && character.classId ? getSkillPicksOverLimit(character).length : 0;
        if (skillTrainingSlots.length > 0 || overLimit > 0) {
            choices.push({
                id: 'skillTraining', type: 'skill', label: 'builder.skillTraining', value: '',
                currentCount: skillTrainingSlots.filter(slot => slot.value).length + overLimit, maxValue: skillTrainingSlots.length,
                required: true, onClick: () => onOpenSelection('skillTraining', 1),
                ...(overLimit > 0 ? { staleNote: skillSlotsOverText(overLimit, t) } : {}),
            });
        }

        // One editable child row for every option, including unanswered, granted and future-level choices.
        featPlanChoices.filter(slot => slot.level === level && slot.parentId !== 'class-skill-training').forEach(choice => {
            // Both the inline picker and the dialog read this slot. Keep the key visible in either view.
            const slot = choice.id === 'second-psychic-subconscious' ? {
                ...choice, prompt: t('choice.keyAttribute'),
                options: choice.options.map(o => ({ ...o, label: psychicMindLabel(o.value, language, t) ?? o.label })),
            } : choice;
            const entryIndex = slot.parentId.startsWith('feat-') ? Number(slot.parentId.slice('feat-'.length)) : -1;
            // A pick that gives a feat and names one the character gets anyway (featSelection then grants nothing here)
            const grantedPick = slot.grantsFeat && slot.value ? alreadyGrantedNote(ctx, grants, slot.value, slot.level) : undefined;
            // An invalid duplicate names the saved pick in the warning, without completing the row.
            const duplicateLabel = slot.duplicate && !slot.value ? slot.valueLabel : undefined;
            const row = {
                id: slot.id, parentId: slot.parentId,
                type: 'generalFeat', label: `${stripTrailingPunctuation(slot.label)} — ${slot.prompt}`,
                // A saved value no longer among the options (a feat picked before its prerequisite changed) still shows its translated feat name, not the raw id
                value: duplicateLabel ? '' : slot.text && slot.value ? slot.valueLabel ?? loreDisplayName(slot.value, language)
                    : (slot.options.find(o => o.value === slot.value)?.label || slot.valueLabel || (slot.value && getFeatById(slot.value) ? getFeatName(slot.value) : slot.value)),
                required: true,
                // The sub-choices of an inactive entry stay, with what was picked, but nothing is asked
                choiceRequired: !(feats[entryIndex] && (redundant.has(feats[entryIndex]) || isInactiveArchetypeFeat(character, feats[entryIndex])))
                    && isPlanChoiceRequired(slot, character.level || 1),
                featAction: slot.value ? featActionOf(slot.value) : undefined,
                ...(slot.staleLabel ? { staleNote: formatMessage(t('featChoice.staleSpell'), { name: slot.staleLabel }) }
                    : slot.stalePick ? { staleNote: formatMessage(t(STALE_PICK_NOTES[slot.stalePick.reason]), { name: slot.stalePick.label }) }
                    : slot.duplicate ? { staleNote: [duplicateLabel, t('featChoice.alreadyChosen')].filter(Boolean).join(' — ') }
                    : slot.unmetPrerequisites ? { staleNote: t('feats.prereqUnmet') }
                    : grantedPick ? { staleNote: grantedPick } : {}),
                ...(isInlinePlanChoice(slot) ? { inlineChoice: slot } : {}),
                onClick: () => ctx.onOpenPlanChoice?.(slot),
            };
            let parent = choices.findIndex(c => entryIndex >= 0 ? 'featEntryIndex' in c && c.featEntryIndex === entryIndex : c.id === slot.parentId);
            // A feat given by another feat's pick has no row of its own: its sub-choices go under that pick (Basic Kata -> Qi Spells)
            if (parent < 0 && feats[entryIndex]?.grantedBy) {
                const given = getFeatById(feats[entryIndex].featId)?.id;
                const pick = featPlanChoices.find(s => s.level === level && s.parentId.startsWith('feat-') && !!s.value && getFeatById(s.value)?.id === given);
                if (pick) parent = choices.findIndex(c => c.id === pick.id);
            }
            if (parent < 0) choices.push(row);
            else {
                let after = parent + 1;
                // Skip this parent's descendants only, so nested choices stay beside their own parent.
                const ancestors = new Set([choices[parent].id, slot.parentId]);
                while (after < choices.length) {
                    const next = choices[after];
                    if (!next.parentId || !ancestors.has(next.parentId)) break;
                    ancestors.add(next.id);
                    after++;
                }
                choices.splice(after, 0, row);
            }
        });

        // The background's skill pick sits under the background: after its indented sub-choices, which stay with it. A row of its
        // own (no parentId), so it counts as a choice to make like the other cards
        const bgSkillOptions = (selectedBackground as { skillChoices?: string[] } | undefined)?.skillChoices;
        if (level === 1 && bgSkillOptions && bgSkillOptions.length > 1) {
            addChoiceCard('backgroundSkill', 'choice.backgroundSkill', picked('backgroundSkill'));
            const card = choices.pop()!;
            let after = choices.findIndex(c => c.id === 'background') + 1;
            while (after < choices.length && choices[after].parentId) after++;
            choices.splice(after, 0, card);
        }

        // Language slots unlock with Intelligence and Multilingual: each card sits at the level where its slot appears
        const languageSlotsNow = getLanguageChoices(character, level).totalSlots;
        if (languageSlotsNow > languageSlotsBefore) {
            const { languageSlots } = getPlannedLanguageChoices(character, level);
            for (let i = languageSlotsBefore; i < languageSlotsNow; i++) {
                const value = languageSlots[i] || '';
                addChoiceCard('languages', `${t('choice.languages')} ${i + 1}`, language === 'it' ? LANGUAGE_NAMES_IT[value] ?? value : value, level, i);
            }
        }
        languageSlotsBefore = languageSlotsNow;

        // Class features gained at this level (read-only)
        classFeatures.filter(feature => feature.level === level).forEach(feature => {
            choices.push({
                id: `classFeature-${feature.name}-${level}`,
                type: 'classFeature',
                label: methodologyFeatureLabel(character, selectedClass?.name, feature.name, language)
                    ?? (language === 'it' && feature.nameIt ? feature.nameIt : feature.name),
                value: '',
                required: false,
                readOnly: true,
                // A container feature (Methodology, Instinct, Muse...) shows the chosen option's text, not the generic "choose one" one
                description: feature.name === 'Trackless Journey' && isVindicator(character) ? t('ranger.trackless.description')
                    : fighterDescription(feature.name) ?? getChosenSpecializationDescription(character, selectedClass?.name, feature.name, language)
                    ?? forOwnClasses(withLegendArmor(feature.name, (language === 'it' ? getClassFeatureDescriptionIt(feature.name) : undefined) ?? (getClassFeatureByName(feature.sourceName ?? feature.name)?.description || undefined))),
                featAction: getClassFeatureAction(feature.name, selectedClass?.name),
                onClick: () => { },
            });
        });

        // Class features granted by a feat of another class (Rogue Dedication -> Surprise Attack), at the feat's level
        grantedClassFeatures.filter(feature => feature.level === level).forEach(feature => {
            choices.push({
                id: `grantedClassFeature-${feature.name}-${level}`,
                type: 'classFeature',
                label: language === 'it' ? getClassFeatureNameIt(feature.name) ?? feature.name : feature.name,
                value: '',
                required: false,
                readOnly: true,
                description: forOwnClasses((language === 'it' ? getClassFeatureDescriptionIt(feature.name) : undefined) ?? (getClassFeatureByName(feature.name)?.description || undefined)),
                featAction: getClassFeatureAction(feature.name),
                onClick: () => { },
            });
        });

        // Actions granted through a GrantItem rule by a feat or a class feature (On the Case -> Clue In, Pursue a Lead;
        // Palatine Detective Dedication -> Mystic Aegis), read-only with the action / reaction symbol, at the granting level
        const namesAtLevel = new Set(choices.filter(c => c.readOnly).map(c => c.label));
        // Language-independent comparison: the class-feature cards carry the localized label (IT "Doppio Colpo Magico"),
        // the granted action may only have the English name ("Double Spellstrike"), so also compare the English source names.
        const sourceNamesAtLevel = new Set<string>(
            [
                ...classFeatures.filter(feature => feature.level === level).flatMap(feature => [feature.name, feature.sourceName]),
                ...grantedClassFeatures.filter(feature => feature.level === level).map(feature => feature.name),
            ].filter((name): name is string => !!name),
        );
        grantedActionRows.filter(row => row.level === level).forEach(({ action }) => {
            const label = getName(action);
            if (namesAtLevel.has(label) || namesAtLevel.has(action.name) || sourceNamesAtLevel.has(action.name)) return;
            choices.push({
                id: `grantedAction-${action.id}-${level}`,
                type: 'classFeature',
                label,
                value: '',
                required: false,
                readOnly: true,
                // Spit Ambient Magic: the same text as the Actions card (dice of the sheet's level, type picked by Versatile Mutation), never the formula in words (QA g2 FL-1)
                description: (action.name === 'Spit Ambient Magic' ? getCharacterActions(character, language).find(a => a.id === action.id)?.rawDescription : undefined)
                    || (language === 'it' && (action.rawDescriptionIt || action.descriptionIt))
                    || action.rawDescription || action.description || undefined,
                featAction: grantedActionSymbol(action),
                onClick: () => { },
            });
        });

        // Ancestry features gained at this level (read-only); level 0 features are granted at level 1
        (selectedAncestry?.levelFeatures || []).filter(feature => Math.max(1, feature.level) === level).forEach(feature => {
            choices.push({
                id: `ancestryFeature-${feature.name}-${level}`,
                type: 'classFeature',
                label: language === 'it' && feature.nameIt ? feature.nameIt : feature.name,
                value: '',
                required: false,
                readOnly: true,
                description: (language === 'it' && feature.descriptionIt) || feature.description || undefined,
                onClick: () => { },
            });
        });

        // A duplicate keeps its name and origin note, but the slot waits for a legal answer.
        for (const row of choices) {
            const entry = row.featEntryIndex === undefined ? undefined : feats[row.featEntryIndex];
            if (!entry || !redundant.has(entry) || !isPickedByPlayer(entry) || row.readOnly) continue;
            row.staleNote ??= t('featChoice.nonRepeatable');
            row.invalidDuplicate = true;
            if (!row.valueFlags?.includes('warning')) row.valueFlags = [...(row.valueFlags ?? []), 'warning'];
            row.required = true;
        }

        sections.push({
            level,
            choices,
        });
    }

    return sections;
}

/**
 * Plan name of the Investigator's "Methodology" feature once a methodology is chosen: "<Name> Methodology" /
 * "Metodologia <nome>" for every methodology (Esoterica Methodology, Empiricism Methodology...; no colon, user decision).
 * Undefined for any other feature or while no methodology is chosen (the generic feature name stays).
 */
export function methodologyFeatureLabel(character: Pick<Character, 'classSpecializationId'>, className: string | undefined, featureName: string, language: string): string | undefined {
    const specId = [character.classSpecializationId ?? []].flat().find(id => id.startsWith('method_'));
    if (className !== 'Investigator' || featureName !== 'Methodology' || !specId) return undefined;
    const spec = getSpecializationById(specId);
    if (!spec) return undefined;
    const name = language === 'it' && spec.nameIt ? spec.nameIt : spec.name;
    return language === 'it' ? `Metodologia ${name}` : `${name} Methodology`;
}

export { loreDisplayName };
