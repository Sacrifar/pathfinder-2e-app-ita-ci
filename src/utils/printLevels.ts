// Level table (1-20) for the print sheet (/sheet/:id/print). No slot logic of its own: the slots and the feat that fills each
// come from utils/featSlotRows.ts, the same functions the level sidebar renders, so paper and screen cannot disagree.
// A slot with no feat yet is a row with an empty name: the paper sheet leaves it blank to fill by hand.
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { isBackgroundOwnEntry } from './backgroundOwnEntry';
import { ancestries, classes, skills as skillsData } from '../data';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { savedLoreLabel } from './knownLore';
import { savedSkillName } from './ancestryBackgroundEffects';
import { getExtraSkillIncreaseCount } from './customSlots';
import { getCountedSkillIncrease } from './skillActions';
import { COMBAT_FLEXIBILITY_SOURCE } from './fighterCombatFlexibility';
import { getCharacterSkillIncreaseLevels, hasAbilityBoostAtLevel } from './levelingSchedule';
import { getFeatSlotRows, getFeatSlotsByLevel, getGrantedClassFeatures, isFeatWithoutSlot } from './featSlotRows';
import { getInvalidAncestryFeats } from './characterRecalculator';
import { getUnmetDedicationFeats } from './unmetFeatPrereqs';
import { methodologyFeatureLabel } from '../components/desktop/levelSections';
import { getCharacterWarriorOfLegendType, getFighterWeaponGroups, getOwnedClassFeatures } from './fighterWarriorOfLegend';
import { parseFeatChoices } from './featChoiceParsing';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';
import { getFeatPlanChoicesCached } from './featPlanCache';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getKineticistPlanChoices } from './kineticistPlanChoices';
import { getPsychicSubconsciousMind, weaponGroupLabel } from './characterChoices';
import { hasClassFeatureOf } from './classFeatureOf';
import { STYLISH_TRICKS_LEVELS } from './swashbucklerStylishTricks';
import { loreDisplayName } from './loreSuggestions';
import { localizedName, makePrintTranslator } from './printSheet';
import type { PlanChoiceLabels } from './planChoiceTypes';
import { isSpecializationGrantTag } from './grantTags';
import { inactiveFeatNoteKey, isDormantLevelGrant, isInactiveArchetypeFeat } from './featSlotUsage';

export interface PrintLevelSlot {
    /** 'ancestry' | 'class' | 'secondClass' | 'general' | 'archetype' | 'skill' */
    type: string;
    /** Slot added by hand (Custom Feat Choice) */
    custom: boolean;
    /** Localized feat name, '' while the slot is empty */
    name: string;
    /** The name with localized answers, for the printed line only. */
    nameWithChoices?: string;
    /** Id as stored in character.feats (slug or Foundry _id), undefined while empty */
    featId?: string;
    /** The sidebar's warning on this slot's feat: 'ancestry' = ancestry feat of another ancestry (no effect), 'dedication' = archetype feat whose Dedication is missing. Absent when the feat is fine or the slot is empty. */
    invalid?: 'ancestry' | 'dedication';
    /** The feat is saved at a level above the character's current one: it is a plan (builder mode keeps it), not yet in effect. Absent otherwise. */
    planned?: true;
}

export interface PrintLevelRow {
    level: number;
    /** Ability boosts at this level (level 1 has the starting boosts, not a level-up) */
    abilityBoost: boolean;
    /** Skill increase of this level: the skill's localized name, '' while unchosen, undefined when the level has none */
    skillIncrease?: string;
    /** Skill increases added by hand at this level (Custom Skill Increases), as `skillIncrease` one by one; absent when none */
    extraSkillIncreases?: string[];
    slots: PrintLevelSlot[];
    /** Free feats granted by heritage, background or a class specialization (they do not use a slot) */
    freeFeats: string[];
    /** Subset of `freeFeats` added outside the slots whose own type is skill, general or ancestry: printed with those feats; absent when none */
    leftFreeFeats?: string[];
    /** Subset of `freeFeats` saved above the character's current level (planned, like a slot feat above it); absent when none */
    plannedFreeFeats?: string[];
    /** Entries of `freeFeats` a switched-off variant sets aside (Dual Class, Free Archetype), with the sheet's reason; absent when none */
    inactiveFreeFeats?: Array<{ name: string; noteKey: ReturnType<typeof inactiveFeatNoteKey> }>;
    /** Class features, features granted by a feat of another class, and ancestry features gained at this level */
    features: string[];
}

function withChoices(name: string, picks?: string[]): string {
    return picks?.length ? `${name} (${picks.join(', ')})` : name;
}

// The Plan calls these boxes Order, Muse, Racket and Arcane school. Match the class feature in both languages.
const specializationFeatures: Record<string, string> = {
    Druid: 'Druidic Order', Bard: 'Muses', Rogue: "Rogue's Racket", Wizard: 'Arcane School',
};

// The plan cache keys translations by function identity. Reuse the same translator across print previews.
const printTranslators: Partial<Record<'en' | 'it', PlanChoiceLabels['t']>> = {};

/** Reuse the plan's localized answers. A repeatable feat owns its answers by entry, never by id. */
function printChoices(character: Character, language: 'en' | 'it') {
    const t = (printTranslators[language] ??= makePrintTranslator(language));
    const labels: PlanChoiceLabels = { language, t, getName: e => localizedName(e, language) };
    const plan = getFeatPlanChoicesCached(character, labels);
    const fallback = getFeatChoiceDisplayLabels(character, labels, plan);
    const feats = new Map<number, string[]>();
    const features = new Map<number, Map<string, string[]>>();
    const feature = (name: string) => language === 'it' ? getClassFeatureNameIt(name) ?? name : name;
    const className = classes.find(c => c.id === character.classId)?.name;
    const add = (level: number, label: string, value?: string) => {
        if (value === '') return;
        const row = features.get(level) ?? new Map<string, string[]>();
        row.set(label, [...(row.get(label) ?? []), ...(value ? [value] : [])]);
        features.set(level, row);
    };
    // Include choices stored outside choices[] (including grants, spell ids and class-specific fields).
    for (const slot of [...plan, ...getFeaturePlanChoices(character, labels), ...getKineticistPlanChoices(character, labels)]) {
        if (!slot.value || slot.value === '__none' || slot.parentId === 'class-skill-training') continue;
        if (/^(?:fighter-flexibility-|(?:second-)?wizard-curriculum-)/.test(slot.id)) continue;
        // The text box following a Lore pick already names the skill and its subject.
        if (slot.value === 'Lore' && plan.some(s => s.parentId === slot.parentId && s.text && s.value)) continue;
        const value = slot.valueLabel || slot.options.find(o => o.value === slot.value)?.label
            || (slot.text ? loreDisplayName(slot.value, language) : '');
        if (!value) continue;
        if (slot.parentId.startsWith('feat-')) {
            const index = Number(slot.parentId.slice(5));
            const picks = feats.get(index) ?? [];
            if (!picks.includes(value)) feats.set(index, [...picks, value]);
        } else {
            const parent = className && (slot.id === 'classSpecialization' || slot.id === 'wizard-school')
                ? specializationFeatures[className] : undefined;
            add(slot.level, parent ? feature(parent) : slot.label, value);
        }
    }
    // Standalone choice cards in levelSections do not use PlanChoice.
    if (hasClassFeatureOf(character, 'Swashbuckler')) {
        STYLISH_TRICKS_LEVELS.forEach((level, i) => {
            const skill = skillsData.find(s => s.name === character.swashbucklerStylishTricks?.[i]);
            if (skill) add(level, feature('Stylish Tricks'), labels.getName(skill));
        });
    }
    if (hasClassFeatureOf(character, 'Monk')) {
        ['Path to Perfection', 'Second Path to Perfection', 'Third Path to Perfection'].forEach((name, i) => {
            const save = character.monkPathToPerfection?.[i];
            if (save) add([7, 11, 15][i], feature(name), t(`choice.${save}`));
        });
    }
    if (hasClassFeatureOf(character, 'Fighter')) {
        const groups = getFighterWeaponGroups(character);
        const names = (values: readonly string[]) => values.map(g => weaponGroupLabel(g, language)).join(', ');
        add(5, feature('Fighter Weapon Mastery'), names(groups.fighterWeaponGroup));
        add(13, feature('Weapon Legend'), names(groups.fighterWeaponLegend));
        const legend = getCharacterWarriorOfLegendType(character);
        if (legend) add(1, t(`choice.fighterWarriorOfLegend.${legend}`));
    }
    if (className === 'Psychic') {
        const mind = getPsychicSubconsciousMind(character);
        if (mind) add(1, t('choice.psychicSubconscious'), labels.getName(mind));
    }
    const featName = (entry: Character['feats'][number]) => {
        const def = getFeatById(entry.featId);
        if (!def) return entry.featId;
        const name = labels.getName(def);
        // A custom background can retain answers to a previous, unrelated feat.
        const index = character.feats.indexOf(entry);
        if (entry.customBackgroundGrant && !parseFeatChoices(def).length && !plan.some(s => s.parentId === `feat-${index}`)) return name;
        const picks = feats.get(index) ?? fallback.get(index);
        return withChoices(name, def.id === 'additional-lore'
            ? picks?.map(p => language === 'it' ? p.replace(/^Sapienza \((.+)\)$/, '$1') : p.replace(/ Lore$/, ''))
            : picks);
    };
    // Only fold short grants into the parent. Decide before building either line, including when the child is saved first.
    const inline = new Set<Character['feats'][number]>();
    for (const entry of character.feats) {
        if (!entry.choiceParentId || entry.source !== 'bonus' || isDormantLevelGrant(character, entry)) continue;
        const index = character.feats.findIndex(f => f.planChoiceId === entry.choiceParentId);
        const def = getFeatById(entry.featId);
        const picks = feats.get(index);
        if (!def || !picks || character.feats[index].level !== entry.level) continue;
        const child = labels.getName(def);
        if (!picks.includes(child)) continue;
        // 64 mm of bold type in a slot. Err on the side of a separate line, wrapping remains enabled either way.
        if (featName(entry) === child && featName(character.feats[index]).length <= 50) inline.add(entry);
        else feats.set(index, picks.filter(p => p !== child));
    }
    return { featName, inline, features };
}

/** Table of levels 1-20: slots with their feats (empty ones as blank names), skill increases, boosts, free feats, features. */
export function getFeatsByLevel(character: Character, language: 'en' | 'it'): PrintLevelRow[] {
    const variantRules = character.variantRules || {};
    const feats = character.feats || [];
    const { featName, inline, features: featureChoices } = printChoices(character, language);
    const selectedClass = classes.find(c => c.id === character.classId);
    const selectedAncestry = ancestries.find(a => a.id === character.ancestryId);
    const slotsByLevel = getFeatSlotsByLevel(character);
    const invalidAncestryFeats = getInvalidAncestryFeats(character);
    const unmetFeats = getUnmetDedicationFeats(character);
    const skillLevels = getCharacterSkillIncreaseLevels(character);
    const grantedClassFeatures = getGrantedClassFeatures(character, new Set((selectedClass?.features || []).map(f => f.name)));
    // What the sidebar writes for the slot (levelSections.ts), '' while it is to be filled
    const increaseLabel = (level: number, extraIndex?: number): string => {
        const raw = getCountedSkillIncrease(character, level, extraIndex);
        const def = skillsData.find(s => s.name.toLowerCase() === raw.toLowerCase());
        return !raw ? '' : def ? (language === 'it' && def.nameIt ? def.nameIt : def.name) : savedLoreLabel(savedSkillName(raw), language);
    };

    return Array.from({ length: 20 }, (_, i) => i + 1).map(level => {
        const slotRows = getFeatSlotRows(character, level, slotsByLevel);
        const slots: PrintLevelSlot[] = slotRows.map(({ slot, feat }) => {
            // Same two checks, in the same order, as the level sidebar (levelSections.ts): a kept-but-invalid feat is marked, not hidden
            const invalid: PrintLevelSlot['invalid'] = !feat ? undefined
                : slot.type === 'ancestry' && invalidAncestryFeats.includes(feat) ? 'ancestry'
                    : unmetFeats.some(u => u.feat === feat) ? 'dedication' : undefined;
            const name = feat ? localizedName(getFeatById(feat.featId), language) || feat.featId : '';
            const nameWithChoices = feat && featName(feat);
            return {
                type: slot.type,
                custom: !!slot.custom,
                name,
                ...(nameWithChoices && nameWithChoices !== name ? { nameWithChoices } : {}),
                ...(feat ? { featId: feat.featId } : {}),
                ...(invalid ? { invalid } : {}),
                ...(feat && feat.level > character.level ? { planned: true as const } : {}),
            };
        });
        const classFeatures = getOwnedClassFeatures(character, selectedClass?.features || []).filter(f => f.level === level);
        // The box joins free feats and features: a feat the class grants under the feature's own name (Shield Block) is written once, as the feature
        const featureNames = new Set(classFeatures.map(f => f.name));
        const freeFeatEntries = feats
            .filter(f => f.level === level && !isDormantLevelGrant(character, f) && ((!!f.grantedBy && f.grantedBy !== COMBAT_FLEXIBILITY_SOURCE
                && (f.source === 'heritage' || f.source === 'bonus' || isSpecializationGrantTag(f.grantedBy)))
                // No slot takes it: the same rows the level sidebar shows
                || (!f.customBackgroundGrant?.inactive && isBackgroundOwnEntry(character.backgroundId, f))
                || isFeatWithoutSlot(character, f, slotRows)))
            .filter(f => !inline.has(f) && (f.source === 'heritage' || !featureNames.has(getFeatById(f.featId)?.name ?? '')));
        const freeFeats = freeFeatEntries.map(featName);
        const plannedFreeFeats = freeFeatEntries.filter(f => f.level > character.level).map(featName);
        const inactiveFreeFeats = freeFeatEntries.filter(f => isInactiveArchetypeFeat(character, f))
            .map(f => ({ name: featName(f), noteKey: inactiveFeatNoteKey(character, f) }));
        // The column follows the feat's own type: after a reload slotType only repeats the source
        const leftFreeFeats = freeFeatEntries.filter(f => {
            const def = getFeatById(f.featId);
            return !!def && isFeatWithoutSlot(character, f, slotRows) && ['skill', 'general', 'ancestry'].includes(def.category)
                && !def.traits.includes('archetype');
        }).map(featName);
        const picks = featureChoices.get(level);
        const features = [
            ...classFeatures.map(f => {
                const name = localizedName(f, language);
                const values = picks?.get(name);
                picks?.delete(name);
                return methodologyFeatureLabel(character, selectedClass?.name, f.name, language) ?? withChoices(name, values);
            }),
            ...Array.from(picks ?? [], ([name, values]) => withChoices(name, values)),
            ...grantedClassFeatures.filter(f => f.level === level).map(f => (language === 'it' ? getClassFeatureNameIt(f.name) ?? f.name : f.name)),
            // Ancestry features of level 0 are gained at level 1
            ...(selectedAncestry?.levelFeatures || []).filter(f => Math.max(1, f.level) === level).map(f => (language === 'it' && f.nameIt ? f.nameIt : f.name)),
        ];
        const extraIncreases = Array.from({ length: getExtraSkillIncreaseCount(character, level) }, (_, i) => increaseLabel(level, i));
        return {
            level,
            abilityBoost: level > 1 && hasAbilityBoostAtLevel(level, variantRules.gradualAbilityBoosts),
            ...(skillLevels.includes(level) ? { skillIncrease: increaseLabel(level) } : {}),
            ...(extraIncreases.length > 0 ? { extraSkillIncreases: extraIncreases } : {}),
            slots,
            freeFeats,
            ...(leftFreeFeats.length > 0 ? { leftFreeFeats } : {}),
            ...(plannedFreeFeats.length > 0 ? { plannedFreeFeats } : {}),
            ...(inactiveFreeFeats.length > 0 ? { inactiveFreeFeats } : {}),
            features,
        };
    });
}
