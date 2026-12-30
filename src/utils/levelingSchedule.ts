/**
 * Pathfinder 2e Leveling Schedule
 * Defines feat slots, skill increases, and ability boosts per level
 * Supports Variant Rules from GMG
 */

import { Character } from '../types/character';
import { getFeatLevels } from '../data/classProgressions';
import { CUSTOM_ID_PREFIX } from '../types/customPack';

export interface FeatSlot {
    type: 'ancestry' | 'class' | 'secondClass' | 'general' | 'skill' | 'archetype'; // 'archetype' for Free Archetype, 'secondClass' for Dual Class
    level: number;
    /** Manual extra slot (Custom Feat Choice), shown with the "(Custom)" label */
    custom?: boolean;
}

export interface LevelFeatures {
    ancestryFeat: boolean;
    classFeat: boolean;
    generalFeat: boolean;
    skillFeat: boolean;
    skillIncrease: boolean;
    abilityBoost: boolean;
}

// Levels at which ability boosts are gained (4 free boosts each)
export const ABILITY_BOOST_LEVELS = [5, 10, 15, 20] as const;

// Levels at which skill increases are gained
export const SKILL_INCREASE_LEVELS = [3, 5, 7, 9, 11, 13, 15, 17, 19] as const;

/**
 * Levels at which a class gains a skill increase. Most classes use the standard
 * schedule; the Rogue gets one at level 2 and every level after.
 */
export function getSkillIncreaseLevels(classId?: string): number[] {
    if (classId) {
        const levels = getFeatLevels(classId, 'skillIncreases');
        if (levels.length > 0) return levels;
    }
    return [...SKILL_INCREASE_LEVELS];
}

/** The second class while Dual Class is on and it differs from the first (same gate as `getActiveSecondaryClassId`). */
function activeSecondClass(character: Partial<Pick<Character, 'classId' | 'secondaryClassId' | 'variantRules'>>): string | undefined {
    const id = character.secondaryClassId;
    return character.variantRules?.dualClass && id && id !== character.classId ? id : undefined;
}

/**
 * Levels at which THIS character gains a skill increase: its class's and, with Dual Class, also the second class's, one per level
 * (Gamemastery Guide p. 193: «A dual-class rogue/ranger still gets the extra skill feat and skill increase at levels where the
 * other class doesn't provide them»). The single source for the plan, the print and the recalculation.
 */
export function getCharacterSkillIncreaseLevels(character: Pick<Character, 'classId' | 'secondaryClassId' | 'variantRules'>): number[] {
    const own = getSkillIncreaseLevels(character.classId);
    const second = activeSecondClass(character);
    if (!second) return own;
    return [...new Set([...own, ...getSkillIncreaseLevels(second)])].sort((a, b) => a - b);
}

// Levels for Ancestry Paragon variant rule
export const ANCESTRY_PARAGON_LEVELS = [1, 3, 7, 11, 15, 19] as const;

// Levels for Free Archetype variant rule (even levels)
export const FREE_ARCHETYPE_LEVELS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20] as const;

// Complete feat schedule for levels 1-20
export const LEVEL_FEATURES: Record<number, LevelFeatures> = {
    1: { ancestryFeat: true, classFeat: true, generalFeat: false, skillFeat: false, skillIncrease: false, abilityBoost: false },
    2: { ancestryFeat: false, classFeat: true, generalFeat: false, skillFeat: true, skillIncrease: false, abilityBoost: false },
    3: { ancestryFeat: false, classFeat: false, generalFeat: true, skillFeat: false, skillIncrease: true, abilityBoost: false },
    4: { ancestryFeat: false, classFeat: true, generalFeat: false, skillFeat: true, skillIncrease: false, abilityBoost: false },
    5: { ancestryFeat: true, classFeat: false, generalFeat: false, skillFeat: false, skillIncrease: true, abilityBoost: true },
    6: { ancestryFeat: false, classFeat: true, generalFeat: false, skillFeat: true, skillIncrease: false, abilityBoost: false },
    7: { ancestryFeat: false, classFeat: false, generalFeat: true, skillFeat: false, skillIncrease: true, abilityBoost: false },
    8: { ancestryFeat: false, classFeat: true, generalFeat: false, skillFeat: true, skillIncrease: false, abilityBoost: false },
    9: { ancestryFeat: true, classFeat: false, generalFeat: false, skillFeat: false, skillIncrease: true, abilityBoost: false },
    10: { ancestryFeat: false, classFeat: true, generalFeat: false, skillFeat: true, skillIncrease: false, abilityBoost: true },
    11: { ancestryFeat: false, classFeat: false, generalFeat: true, skillFeat: false, skillIncrease: true, abilityBoost: false },
    12: { ancestryFeat: false, classFeat: true, generalFeat: false, skillFeat: true, skillIncrease: false, abilityBoost: false },
    13: { ancestryFeat: true, classFeat: false, generalFeat: false, skillFeat: false, skillIncrease: true, abilityBoost: false },
    14: { ancestryFeat: false, classFeat: true, generalFeat: false, skillFeat: true, skillIncrease: false, abilityBoost: false },
    15: { ancestryFeat: false, classFeat: false, generalFeat: true, skillFeat: false, skillIncrease: true, abilityBoost: true },
    16: { ancestryFeat: false, classFeat: true, generalFeat: false, skillFeat: true, skillIncrease: false, abilityBoost: false },
    17: { ancestryFeat: true, classFeat: false, generalFeat: false, skillFeat: false, skillIncrease: true, abilityBoost: false },
    18: { ancestryFeat: false, classFeat: true, generalFeat: false, skillFeat: true, skillIncrease: false, abilityBoost: false },
    19: { ancestryFeat: false, classFeat: false, generalFeat: true, skillFeat: false, skillIncrease: true, abilityBoost: false },
    20: { ancestryFeat: false, classFeat: true, generalFeat: false, skillFeat: true, skillIncrease: false, abilityBoost: true },
};

/**
 * Get all features available at a specific level
 */
export function getFeaturesAtLevel(level: number): LevelFeatures {
    return LEVEL_FEATURES[level] || {
        ancestryFeat: false,
        classFeat: false,
        generalFeat: false,
        skillFeat: false,
        skillIncrease: false,
        abilityBoost: false,
    };
}

// ===================================
// VARIANT RULES FUNCTIONS
// ===================================

/**
 * Get all feat slots up to and including a given level, considering variant rules
 */
export function getAllFeatSlotsUpToLevel(
    level: number,
    variantRules?: Character['variantRules'],
    classId?: string,
    extraSlots?: Character['extraFeatSlots'],
    secondaryClassId?: string,
): FeatSlot[] {
    const slots: FeatSlot[] = [];
    // Class/skill feat levels come from the class progression (Rogue: skill feat at every level)
    const classLevels = classId ? getFeatLevels(classId, 'classFeats') : [];
    const skillLevels = classId ? getFeatLevels(classId, 'skillFeats') : [];
    // Only the primary pack class overrides the standard schedule. Empty lists,
    // like skill feats, fall back to the table (also used for a missing class).
    const custom = classId?.startsWith(CUSTOM_ID_PREFIX) ? classId : undefined;
    const generalLevels = custom ? getFeatLevels(custom, 'generalFeats') : [];
    const ancestryLevels = custom ? getFeatLevels(custom, 'ancestryFeats') : [];
    // Dual Class (Gamemastery Guide p. 193): the class feats of the second class too, at its own class feat levels. General and skill
    // feats come only once per level, but «a dual-class rogue/ranger still gets the extra skill feat [...] at levels where the other
    // class doesn't provide them»: the skill feat levels are the union of the two classes', one slot per level
    const secondClass = activeSecondClass({ classId, secondaryClassId, variantRules });
    const secondClassLevels = secondClass ? getFeatLevels(secondClass, 'classFeats') : [];
    const secondSkillLevels = secondClass ? getFeatLevels(secondClass, 'skillFeats') : [];

    for (let l = 1; l <= level; l++) {
        const features = LEVEL_FEATURES[l];
        if (ancestryLevels.length ? ancestryLevels.includes(l) : features?.ancestryFeat) slots.push({ type: 'ancestry', level: l });
        if (classLevels.length > 0 ? classLevels.includes(l) : features?.classFeat) slots.push({ type: 'class', level: l });
        if (secondClassLevels.includes(l)) slots.push({ type: 'secondClass', level: l });
        if (generalLevels.length ? generalLevels.includes(l) : features?.generalFeat) slots.push({ type: 'general', level: l });
        if ((skillLevels.length > 0 ? skillLevels.includes(l) : features?.skillFeat) || secondSkillLevels.includes(l)) slots.push({ type: 'skill', level: l });

        // Free Archetype: Extra class feat at even levels (must be used for archetypes)
        if (variantRules?.freeArchetype && (FREE_ARCHETYPE_LEVELS as readonly number[]).includes(l)) {
            slots.push({ type: 'archetype', level: l });
        }

        // Ancestry Paragon: Extra ancestry feats at specific levels
        if (variantRules?.ancestryParagon && (ANCESTRY_PARAGON_LEVELS as readonly number[]).includes(l)) {
            // Paragon slots are in addition to the standard ones (level 1 gets two ancestry feats)
            slots.push({ type: 'ancestry', level: l });
        }
    }

    // Custom Feat Choice: manual extra slots, after the standard ones of the same level (builder invariant: all levels are listed)
    for (const extra of extraSlots ?? []) {
        if (extra.level >= 1 && extra.level <= level) slots.push({ type: extra.type, level: extra.level, custom: true });
    }
    // Keep levels in ascending order (stable: standard slots stay before the custom ones of their level)
    return slots.sort((a, b) => a.level - b.level);
}

/**
 * The character's own feat slots of levels 1-20: ONE source for every reader (plan rows, print, picker, custom-slot removal), so
 * none can forget a variant (Free Archetype, Ancestry Paragon, the Dual Class second class). `withExtras` adds the Custom Feat
 * Choice slots (the plan lists them, the counters of standard slots do not).
 */
export function getCharacterFeatSlots(
    character: Pick<Character, 'variantRules' | 'classId' | 'secondaryClassId' | 'extraFeatSlots'>,
    withExtras = true,
): FeatSlot[] {
    return getAllFeatSlotsUpToLevel(20, character.variantRules, character.classId, withExtras ? character.extraFeatSlots : undefined,
        character.secondaryClassId);
}

/**
 * Get ability boost levels up to a given level, considering Gradual Ability Boosts variant
 */
export function getAbilityBoostLevelsUpTo(
    level: number,
    gradualBoosts?: boolean
): number[] {
    if (gradualBoosts) {
        // Gradual Ability Boosts: 1 boost at levels 2,3,4,5, 7,8,9,10, 12,13,14,15, 17,18,19,20
        // Pause levels (no boost): 6, 11, 16
        return Array.from({ length: level }, (_, i) => i + 1).filter(l => l > 1 && l % 5 !== 1);
    }
    return ABILITY_BOOST_LEVELS.filter(l => l <= level);
}

/**
 * Check if a level grants ability boosts, considering variant rules
 */
export function hasAbilityBoostAtLevel(
    level: number,
    gradualBoosts?: boolean
): boolean {
    if (gradualBoosts) {
        // Gradual boosts at every level from 2-20 except pause levels (6, 11, 16)
        // These are levels where level % 5 == 1 (i.e., 6, 11, 16, 21...)
        return level > 1 && level % 5 !== 1;
    }
    return ABILITY_BOOST_LEVELS.includes(level as typeof ABILITY_BOOST_LEVELS[number]);
}

/**
 * Get total number of ability boosts up to a given level
 */
export function getTotalAbilityBoostsUpTo(
    level: number,
    gradualBoosts?: boolean
): number {
    if (gradualBoosts) {
        // Count gradual boost levels (levels 2-20 except 6, 11, 16)
        const gradualLevels = Array.from({ length: level }, (_, i) => i + 1)
            .filter(l => l > 1 && l % 5 !== 1).length;
        return gradualLevels;
    }
    return ABILITY_BOOST_LEVELS.filter(l => l <= level).length * 4; // 4 boosts per level
}
