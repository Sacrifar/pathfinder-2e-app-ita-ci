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
import { BATTLE_CREED_REACTIVE_STRIKE_GRANT } from './clericDomainSystem';
import { getCharacterSkillIncreaseLevels, hasAbilityBoostAtLevel } from './levelingSchedule';
import { getFeatSlotRows, getFeatSlotsByLevel, getGrantedClassFeatures, isFeatWithoutSlot } from './featSlotRows';
import { getInvalidAncestryFeats } from './characterRecalculator';
import { getUnmetDedicationFeats } from './unmetFeatPrereqs';
import { methodologyFeatureLabel } from '../components/desktop/levelSections';
import { getOwnedClassFeatures } from './fighterWarriorOfLegend';
import { isSpecializationGrantTag } from './grantTags';
import { inactiveFeatNoteKey, isInactiveArchetypeFeat } from './featSlotUsage';

export interface PrintLevelSlot {
    /** 'ancestry' | 'class' | 'secondClass' | 'general' | 'archetype' | 'skill' */
    type: string;
    /** Slot added by hand (Custom Feat Choice) */
    custom: boolean;
    /** Localized feat name, '' while the slot is empty */
    name: string;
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

/** Localized feat name of a stored feat id (slug or Foundry _id); the id itself when the feat is not in the data. */
function featName(featId: string, language: 'en' | 'it'): string {
    const feat = getFeatById(featId);
    if (!feat) return featId;
    return language === 'it' && feat.nameIt ? feat.nameIt : feat.name;
}

/** Table of levels 1-20: slots with their feats (empty ones as blank names), skill increases, boosts, free feats, features. */
export function getFeatsByLevel(character: Character, language: 'en' | 'it'): PrintLevelRow[] {
    const variantRules = character.variantRules || {};
    const feats = character.feats || [];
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
            return {
                type: slot.type,
                custom: !!slot.custom,
                name: feat ? featName(feat.featId, language) : '',
                ...(feat ? { featId: feat.featId } : {}),
                ...(invalid ? { invalid } : {}),
                ...(feat && feat.level > character.level ? { planned: true as const } : {}),
            };
        });
        const classFeatures = getOwnedClassFeatures(character, selectedClass?.features || []).filter(f => f.level === level);
        // The box joins free feats and features: a feat the class grants under the feature's own name (Shield Block) is written once, as the feature
        const featureNames = new Set(classFeatures.map(f => f.name));
        const freeFeatEntries = feats
            // A dormant doctrine grant is not a feat the player planned for a future level.
            .filter(f => f.grantedBy !== BATTLE_CREED_REACTIVE_STRIKE_GRANT || f.level <= character.level)
            .filter(f => f.level === level && ((!!f.grantedBy && f.grantedBy !== COMBAT_FLEXIBILITY_SOURCE
                && (f.source === 'heritage' || f.source === 'bonus' || isSpecializationGrantTag(f.grantedBy)))
                // No slot takes it: the same rows the level sidebar shows
                || (!f.customBackgroundGrant?.inactive && isBackgroundOwnEntry(character.backgroundId, f))
                || isFeatWithoutSlot(character, f, slotRows)))
            .filter(f => f.source === 'heritage' || !featureNames.has(getFeatById(f.featId)?.name ?? ''));
        const freeFeats = freeFeatEntries.map(f => featName(f.featId, language));
        const plannedFreeFeats = freeFeatEntries.filter(f => f.level > character.level).map(f => featName(f.featId, language));
        const inactiveFreeFeats = freeFeatEntries.filter(f => isInactiveArchetypeFeat(character, f))
            .map(f => ({ name: featName(f.featId, language), noteKey: inactiveFeatNoteKey(character, f) }));
        // The column follows the feat's own type: after a reload slotType only repeats the source
        const leftFreeFeats = freeFeatEntries.filter(f => {
            const def = getFeatById(f.featId);
            return !!def && isFeatWithoutSlot(character, f, slotRows) && ['skill', 'general', 'ancestry'].includes(def.category)
                && !def.traits.includes('archetype');
        }).map(f => featName(f.featId, language));
        const features = [
            ...classFeatures.map(f =>
                methodologyFeatureLabel(character, selectedClass?.name, f.name, language) ?? (language === 'it' && f.nameIt ? f.nameIt : f.name)),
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
