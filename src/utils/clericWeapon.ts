/**
 * Cleric (and Ranger Vindicator) weapon feats that change the Strike itself.
 * - Champion Deific Weapon: same die step for the deity's favored weapon (and an advanced one counts as martial for proficiency).
 * - Deadly Simplicity: damage die of the deity's favored weapon (simple, or an unarmed attack with a d4) up one step;
 *   an unarmed favored weapon with a die smaller than d6 becomes d6.
 */
import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { clericFavoredWeaponRank, vindicatorFavoredWeaponRank, isChampionFavoredWeapon } from './weaponFamiliarity';

const DICE_FACES = [4, 6, 8, 10, 12];
const DEADLY_SIMPLICITY_IDS = ['deadly-simplicity', 'DfLkIIg2reyYW3a8'];

export function hasDeadlySimplicity(character: Character): boolean {
    return getEffectiveFeats(character).some(f => DEADLY_SIMPLICITY_IDS.includes(f.featId) && (f.level ?? 1) <= (character.level || 1));
}

/** New damage string ("1d6") for a Cleric's favored weapon with Deadly Simplicity; the input when it does not apply. */
export function applyDeadlySimplicityDamage(
    character: Character,
    weapon: { name: string; category: string; traits: string[]; damage: string },
): string {
    // Cleric / Vindicator with Deadly Simplicity, or the Champion's Deific Weapon class feature (level 1: same die step)
    const deadly = hasDeadlySimplicity(character) && clericFavoredWeaponRank(character, weapon) + vindicatorFavoredWeaponRank(character, weapon) > 0;
    if (!deadly && !isChampionFavoredWeapon(character, weapon)) return weapon.damage;
    const m = weapon.damage.match(/^(\d+)d(\d+)$/);
    if (!m) return weapon.damage;
    const faces = Number(m[2]);
    const unarmed = weapon.category === 'unarmed';
    if (!(weapon.category === 'simple' || (unarmed && faces === 4))) return weapon.damage;
    if (unarmed && faces < 6) return `${m[1]}d6`;
    const i = DICE_FACES.indexOf(faces);
    if (i < 0) return weapon.damage;
    return `${m[1]}d${DICE_FACES[Math.min(DICE_FACES.length - 1, i + 1)]}`;
}
