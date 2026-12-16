/**
 * Class-derived proficiency helpers (pure functions; they reach the game-data loader indirectly through
 * conditionModifiers, which reads the condition rules):
 * class DC rank + key attribute, weapon group proficiencies.
 *
 * The numbers come from src/data/classProgressions.ts; recalculateCharacter() stores the results on the
 * Character (classDCProficiency, classKeyAbility, weaponProficiencies) so every consumer agrees.
 */

import type { AbilityName, Character, Proficiency } from '../types/character';
import { getPsychicClassKeyAbility } from './characterChoices';
import { rogueClassKey } from './classKeyAbility';
import { getWarriorOfLegendType, WARRIOR_OF_LEGEND_WEAPON_GROUPS } from './fighterWarriorOfLegend';
import {
    FIGHTER_WEAPON_LEGEND_GROUP,
    FIGHTER_WEAPON_MASTERY_GROUP,
    getClassDCAtLevel,
    getClassProgression,
    proficiencyLevelToName,
    type ProficiencyLevel,
} from '../data/classProgressions';

import { calculateConditionPenalties, getDCPenalty, getEffectiveConditions } from './conditionModifiers';

const ABILITIES: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const PROFICIENCY_ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

export function proficiencyIndex(p: Proficiency | undefined): number {
    const i = p ? PROFICIENCY_ORDER.indexOf(p) : 0;
    return i < 0 ? 0 : i;
}

export function higherProficiency(a: Proficiency, b: Proficiency): Proficiency {
    return proficiencyIndex(a) >= proficiencyIndex(b) ? a : b;
}

/** Normalise the `keyAbility` of a LoadedClass (string or string[]) to a list of valid ability names. */
export function normalizeKeyAbilityOptions(keyAbility: unknown): AbilityName[] {
    const raw = Array.isArray(keyAbility) ? keyAbility : keyAbility ? [keyAbility] : [];
    return raw
        .map(a => String(a).toLowerCase())
        .filter((a): a is AbilityName => (ABILITIES as string[]).includes(a));
}

const mod = (score: number | undefined) => Math.floor(((score ?? 10) - 10) / 2);

/**
 * The attribute a character's class DC uses.
 * - single key attribute: that attribute
 * - several options (e.g. Fighter STR/DEX): the class key boost the player chose (abilityBoosts.class) when it is
 *   one of the options, otherwise the option with the best modifier
 * - no options listed (e.g. Psychic): the spellcasting key attribute, then the class boost
 */
export function resolveClassKeyAbility(character: Character, options: AbilityName[]): AbilityName | undefined {
    const fromRacket = rogueClassKey(character);
    if (fromRacket) return fromRacket;
    // Psychic: the chosen subconscious mind dictates the key attribute (Foundry lists ['int','cha'] as options)
    const fromMind = getPsychicClassKeyAbility(character);
    if (fromMind && (options.length === 0 || options.includes(fromMind))) return fromMind;
    if (options.length === 1) return options[0];
    if (options.length === 0) {
        const fromSpells = character.spellcasting?.keyAbility;
        if (fromSpells) return fromSpells;
        const chosen = character.abilityBoosts?.class;
        return chosen && (ABILITIES as string[]).includes(chosen) ? (chosen as AbilityName) : undefined;
    }
    const chosen = character.abilityBoosts?.class as AbilityName | undefined;
    if (chosen && options.includes(chosen)) return chosen;
    return options.reduce((best, a) =>
        mod(character.abilityScores?.[a]) > mod(character.abilityScores?.[best]) ? a : best
    );
}

/** Class DC rank name for a character's class at its level ('untrained' when it has no class). */
export function getCharacterClassDCRank(character: Character): Proficiency {
    if (!character.classId) return 'untrained';
    return proficiencyLevelToName(
        getClassDCAtLevel(character.classId, character.level || 1, character.classSpecializationId as string | undefined)
    );
}

/**
 * Class DC value for the character's own class: 10 + key mod + rank bonus (+ level unless proficiency-without-level).
 * Returns undefined without a class.
 */
export function calculateClassDC(
    character: Character,
    keyOptions: AbilityName[],
    options: { itemBonus?: number } = {}
): { value: number; rank: Proficiency; keyAbility: AbilityName } | undefined {
    if (!character.classId) return undefined;
    // Psychic: the subconscious mind always wins over a stored (possibly stale) key attribute
    const keyAbility = getPsychicClassKeyAbility(character) ?? character.classKeyAbility ?? resolveClassKeyAbility(character, keyOptions) ?? 'str';
    const rank = character.classDCProficiency ?? getCharacterClassDCRank(character);
    const rankValue = proficiencyIndex(rank) * 2; // trained 2, expert 4, master 6, legendary 8
    const level = rank === 'untrained' ? 0 : character.level || 1;
    const withoutLevel = character.variantRules?.proficiencyWithoutLevel;
    const profBonus = rank === 'untrained' ? 0 : (withoutLevel ? 0 : level) + rankValue;
    return {
        value: 10 + mod(character.abilityScores?.[keyAbility]) + profBonus + (options.itemBonus ?? 0),
        rank,
        keyAbility,
    };
}

/**
 * Class DC as used in play: `calculateClassDC` plus the status penalty of the character's active conditions on the
 * key attribute (same rule as the sheet, sheetStats.ts). Use this where a DC is shown or rolled against; the stored
 * values (characterRecalculator / recalcDefenses) must keep using the plain `calculateClassDC`.
 */
export function calculateClassDCWithConditions(
    character: Character,
    keyOptions: AbilityName[],
    options: { itemBonus?: number } = {}
): { value: number; rank: Proficiency; keyAbility: AbilityName } | undefined {
    const dc = calculateClassDC(character, keyOptions, options);
    if (!dc) return undefined;
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    return { ...dc, value: dc.value + getDCPenalty(dc.keyAbility, penalties) };
}

// ---------------------------------------------------------------------------
// Weapon proficiencies (rebuilt from scratch on every recalculation)
// ---------------------------------------------------------------------------

export interface WeaponProficiencyEntry {
    category: string;
    proficiency: Proficiency;
}

/** Category key used for weapon-group ranks: `group:<slug>` (simple/martial/unarmed) and `group:<slug>:advanced`. */
export function weaponGroupCategory(group: string, advanced = false): string {
    return `group:${group.toLowerCase()}${advanced ? ':advanced' : ''}`;
}

/**
 * Class-granted weapon proficiencies at the character's level: simple/martial/unarmed/advanced categories plus
 * weapon-group ranks (firearms, bombs, Fighter Weapon Mastery/Legend). Pure: depends only on class, level, choices.
 */
export function buildClassWeaponProficiencies(character: Character): WeaponProficiencyEntry[] {
    if (!character.classId) return [];
    const level = character.level || 1;
    const idx = Math.max(0, Math.min(19, level - 1));
    const progression = getClassProgression(character.classId, character.classSpecializationId as string | undefined);
    const result: WeaponProficiencyEntry[] = [];
    const push = (category: string, rank: ProficiencyLevel | undefined) => {
        if (!rank) return;
        const existing = result.find(e => e.category === category);
        const name = proficiencyLevelToName(rank);
        if (existing) existing.proficiency = higherProficiency(existing.proficiency, name);
        else result.push({ category, proficiency: name });
    };

    for (const category of ['simple', 'martial', 'unarmed', 'advanced'] as const) {
        push(category, progression.weaponProficiencies[category]?.[idx]);
    }

    for (const g of progression.weaponGroupProficiencies ?? []) {
        push(weaponGroupCategory(g.group), g.nonAdvanced[idx]);
        push(weaponGroupCategory(g.group, true), g.advanced[idx]);
    }

    // Fighter Weapon Mastery (L5) and Weapon Legend (L13): rank in a single chosen weapon group
    const isFighter = getClassProgression(character.classId) === getClassProgression('fighter');
    // Warrior of Legend: both features apply to spears and polearms only (no other group can be chosen)
    const warrior = isFighter && !!getWarriorOfLegendType(character);
    const masteryGroups: string[] = warrior ? [...WARRIOR_OF_LEGEND_WEAPON_GROUPS] : character.fighterWeaponGroup ? [character.fighterWeaponGroup] : [];
    const legendGroups: string[] = warrior ? [...WARRIOR_OF_LEGEND_WEAPON_GROUPS] : (character.fighterWeaponLegendGroup || character.fighterWeaponGroup) ? [(character.fighterWeaponLegendGroup || character.fighterWeaponGroup)!] : [];
    if (isFighter) {
        for (const g of masteryGroups) {
            push(weaponGroupCategory(g), FIGHTER_WEAPON_MASTERY_GROUP.nonAdvanced[idx]);
            push(weaponGroupCategory(g, true), FIGHTER_WEAPON_MASTERY_GROUP.advanced[idx]);
        }
        for (const g of legendGroups) {
            push(weaponGroupCategory(g), FIGHTER_WEAPON_LEGEND_GROUP.nonAdvanced[idx]);
            push(weaponGroupCategory(g, true), FIGHTER_WEAPON_LEGEND_GROUP.advanced[idx]);
        }
    }

    return result;
}
