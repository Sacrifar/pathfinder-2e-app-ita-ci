/**
 * Cleric (and Ranger Vindicator) weapon feats that change the Strike itself.
 * - Champion Deific Weapon: same die step for the deity's favored weapon (and an advanced one counts as martial for proficiency).
 * - Deadly Simplicity: damage die of the deity's favored weapon (simple, or an unarmed attack with a d4) up one step;
 *   an unarmed favored weapon with a die smaller than d6 becomes d6.
 */
import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { increaseWeaponDie } from './weaponDie';
import { clericFavoredWeaponRank, vindicatorFavoredWeaponRank, isChampionFavoredWeapon } from './weaponFamiliarity';

const DEADLY_SIMPLICITY_IDS = ['deadly-simplicity', 'DfLkIIg2reyYW3a8'];

export function hasDeadlySimplicity(character: Character): boolean {
    return getEffectiveFeats(character).some(f => DEADLY_SIMPLICITY_IDS.includes(f.featId) && (f.level ?? 1) <= (character.level || 1));
}

interface FavoredWeapon { name: string; category: string; traits: string[]; damage: string; dieIncreased?: boolean }

/** New damage string ("1d6") for a Cleric's favored weapon with Deadly Simplicity; the input when it does not apply. */
export const applyDeadlySimplicityDamage = (character: Character, weapon: FavoredWeapon): string => applyDeadlySimplicity(character, weapon).damage;

/** The favored weapon with its die one step up, marked as increased (weaponDie.ts); the same object when it does not apply. */
export function applyDeadlySimplicity<T extends FavoredWeapon>(character: Character, weapon: T): T {
    // Cleric / Vindicator with Deadly Simplicity, or the Champion's Deific Weapon class feature (level 1: same die step)
    const deadly = hasDeadlySimplicity(character) && clericFavoredWeaponRank(character, weapon) + vindicatorFavoredWeaponRank(character, weapon) > 0;
    if (!deadly && !isChampionFavoredWeapon(character, weapon)) return weapon;
    return weapon.category === 'simple' || (weapon.category === 'unarmed' && /^\d+d4$/.test(weapon.damage)) ? increaseWeaponDie(weapon) : weapon;
}
