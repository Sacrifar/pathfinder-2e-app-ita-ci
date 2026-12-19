/**
 * Weapon Specialization (Remaster, Player Core)
 *
 * Damage bonus to weapon/unarmed Strikes with which the character has expert
 * or better proficiency: +2 / +3 / +4 (expert / master / legendary).
 * Greater Weapon Specialization doubles it: +4 / +6 / +8.
 * Level at which each class gets the features comes from the Foundry class data
 * (martials L7/L15, spellcasters L13, Guardian L11/L17).
 */

import type { Character } from '../types/character';
import { getClassNameById } from '../data/classMetadata';
import { getActiveSecondaryClassId } from './secondaryClassView';

interface SpecLevels {
    spec: number;
    greater: number | null;
}

const DEFAULT_LEVELS: SpecLevels = { spec: 7, greater: 15 };
const CASTER_LEVELS: SpecLevels = { spec: 13, greater: null };

const CLASS_SPEC_LEVELS: Record<string, SpecLevels> = {
    Alchemist: CASTER_LEVELS,
    Animist: CASTER_LEVELS,
    Bard: CASTER_LEVELS,
    Cleric: CASTER_LEVELS,
    Druid: CASTER_LEVELS,
    Kineticist: CASTER_LEVELS,
    Necromancer: CASTER_LEVELS,
    Oracle: CASTER_LEVELS,
    Psychic: CASTER_LEVELS,
    Sorcerer: CASTER_LEVELS,
    Summoner: CASTER_LEVELS,
    Witch: CASTER_LEVELS,
    Wizard: CASTER_LEVELS,
    Guardian: { spec: 11, greater: 17 },
    Exemplar: { spec: 99, greater: null }, // only Divine Weapon Mastery, no specialization
    Runesmith: { spec: 99, greater: null },
};

export function getWeaponSpecializationLevels(character: Pick<Character, 'classId'>): SpecLevels {
    const name = character.classId ? getClassNameById(character.classId) : undefined;
    return (name && CLASS_SPEC_LEVELS[name]) || DEFAULT_LEVELS;
}

/**
 * Pure bonus calculation.
 * @param rankValue numeric proficiency rank (2 trained, 4 expert, 6 master, 8 legendary)
 */
export function calculateWeaponSpecializationBonus(
    level: number,
    rankValue: number,
    levels: SpecLevels
): number {
    if (rankValue < 4 || level < levels.spec) return 0;
    const base = rankValue >= 8 ? 4 : rankValue >= 6 ? 3 : 2;
    const greater = levels.greater !== null && level >= levels.greater;
    return greater ? base * 2 : base;
}

/**
 * Damage bonus for a weapon whose proficiency rank value is `rankValue`.
 * Dual Class (Gamemastery Guide p. 192): both classes give their class features, so the specialization comes with the class
 * that has it first, first or second class (classFeatureOf.ts). It is the same feature twice: the bonuses do not add up, the
 * best one counts, so reading both classes never doubles it: the two class ids come from the one Dual Class gate
 * (`getActiveSecondaryClassId`: variant on, a second class different from the first), which on a class's projection
 * (`secondaryClassModalView`, classes swapped) gives the first class back, so the second class's modal shows the same value.
 * The level is the character's (builder mode).
 */
export function getWeaponSpecializationDamage(
    character: Pick<Character, 'classId' | 'level'> & Partial<Character>,
    rankValue: number
): number {
    const second = getActiveSecondaryClassId(character as Character);
    const classIds = second ? [character.classId, second] : [character.classId];
    return Math.max(...classIds.map(classId => calculateWeaponSpecializationBonus(
        character.level || 1,
        rankValue,
        getWeaponSpecializationLevels({ classId })
    )));
}
