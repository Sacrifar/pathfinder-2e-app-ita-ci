/**
 * Rogue Avenger racket (War of Immortals): follower of a deity, trained in Intimidation, Religion, the deity's divine
 * skill, its favored weapon and medium armor. Sneak attack and critical specialization against off-guard targets with
 * the favored weapon; no Surprise Attack (Hunt Prey instead); Avenger Dedication is the 2nd-level class feat.
 * The Dedication is granted by the generic class archetype step (classArchetypeDedication.ts).
 * Pure functions with no dependency on rogueRacket (which imports from here).
 */
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getDeityById } from '../data/deities';
import { viewForClass } from './classFeatureOf';

export const AVENGER_RACKET_ID = 'racket_avenger';
export const AVENGER_DEDICATION_GRANT = 'racket:avenger:dedication';

const slugOf = (name: string): string => name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export function isAvenger(character: Pick<Character, 'classId' | 'classSpecializationId'>): boolean {
    if (!character.classId || character.classId !== getClassIdByName('Rogue')) return false;
    const raw = character.classSpecializationId as string | string[] | undefined;
    return (Array.isArray(raw) ? raw[0] : raw) === AVENGER_RACKET_ID;
}

/**
 * The character has the Avenger racket, as the class or (Dual Class) as the second class. `isAvenger` asks it of ONE class (a class view):
 * the class's own numbers (its additional skills, its chosen features) read that one.
 */
export function hasAvengerRacket(character: Character): boolean {
    return isAvenger(viewForClass(character, 'Rogue'));
}

/** True when the weapon (by name/category) is a favored weapon of the character's deity; fist matches any unarmed attack. */
export function isAvengerFavoredWeapon(character: Character, weapon: { name?: string; category?: string }): boolean {
    if (!hasAvengerRacket(character) || !character.deityId) return false;
    const favored = getDeityById(character.deityId)?.favoredWeapons ?? [];
    const w = weapon.name ? slugOf(weapon.name) : '';
    return favored.some(ref => (w !== '' && ref.id === w) || (ref.id === 'fist' && (weapon.category || '').toLowerCase() === 'unarmed'));
}

/** Divine skills of the deity (skill ids, lowercase); the first is the one the racket trains. */
export function getAvengerDivineSkills(character: Character): string[] {
    if (!hasAvengerRacket(character) || !character.deityId) return [];
    return (getDeityById(character.deityId)?.skills ?? []).map(s => s.id);
}
