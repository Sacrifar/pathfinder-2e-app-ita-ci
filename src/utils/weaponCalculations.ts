/**
 * Weapon Calculation Utilities
 * Optimized functions for weapon attack bonuses, damage, and MAP calculations
 */

import { Character } from '../types';
import { LoadedWeapon } from '../data/pf2e-loader';
import { calculateWeaponDamage, getWeaponDamageParts } from './pf2e-math';
import { getStrikeTraits } from './championSanctification';
import { AGILE_MAP_STEP, STANDARD_MAP_STEP } from './strikeMap';
import { hasJoustingTrait } from './weaponJousting';

/**
 * Multiple Attack Penalty values
 */
export interface MAPValues {
    first: number;    // First attack: 0
    second: number;   // Second attack: -5 (-4 for agile)
    third: number;    // Third attack: -10 (-8 for agile)
}

/**
 * Calculate MAP (Multiple Attack Penalty) for a weapon
 * Agile weapons have reduced penalty; `step` is the always-on penalty of the second attack
 * (strikeMap.getPassiveMapStep: 5, 4 agile, 3 agile with Agile Grace) and wins over `isAgile`.
 */
export function calculateMAP(isAgile: boolean, step?: number): MAPValues {
    const s = step ?? (isAgile ? AGILE_MAP_STEP : STANDARD_MAP_STEP);
    return { first: 0, second: -s, third: -2 * s };
}

/**
 * Format attack bonus with MAP (e.g., "+8/+3/-2")
 */
export function formatAttackWithMAP(baseBonus: number, map: MAPValues): string {
    const first = baseBonus >= 0 ? `+${baseBonus}` : `${baseBonus}`;
    const second = baseBonus + map.second >= 0 ? `+${baseBonus + map.second}` : `${baseBonus + map.second}`;
    const third = baseBonus + map.third >= 0 ? `+${baseBonus + map.third}` : `${baseBonus + map.third}`;
    return `${first}/${second}/${third}`;
}

/**
 * The weapon's damage ("1d8") with the die it rolls in this grip: the die the sheet's base damage shows, taken from `calculateWeaponDamage` itself
 * (two-hand / jousting trait, Humble Strikes, Magus study, Shield Warfare, Everstand Stance...), so a feat's "weapon damage die" always matches it.
 * The dice COUNT is the weapon's own (the damage the feats' dice are counted from), not the one with the striking runes: a damage without dice
 * ("3") comes back unchanged. `equipped` is what `calculateWeaponDamage` takes (customization: improvised for the Magus step).
 */
export function getGripWeaponDamage(
    character: Character,
    weapon: LoadedWeapon,
    twoHanded: boolean,
    equipped?: Parameters<typeof calculateWeaponDamage>[3]
): string {
    const profile = getWeaponDiceProfile(character, weapon, twoHanded, equipped);
    return profile ? `${profile.ownDice}d${profile.die}` : weapon.damage;
}

/** The dice of a Strike as the roll (`calculateWeaponDamage`) builds them: the weapon's own count, the die of the grip, the extra dice of striking. */
export interface WeaponDiceProfile {
    /** The weapon's own dice (`1` of `1d8`), before the striking runes / automatic bonus progression */
    ownDice: number;
    /** The die the weapon rolls in this grip, with every step the roll applies (two-hand, jousting, Magus study, Shield Warfare, Everstand Stance, Humble Strikes) */
    die: number;
    /** Extra weapon dice from the striking rune (or the automatic bonus progression) */
    strikingDice: number;
}

/**
 * THE one place the sheet reads the dice of a Strike from: it takes them from `calculateWeaponDamage` itself, so the summary of the damage on the
 * card (damageBreakdown.ts), the dice window and the feats' "weapon damage die" (`getGripWeaponDamage`) can never differ. Null when the damage has no
 * dice ("3"). `weapon.traits` must be the Strike's traits (`getStrikeTraits` with the grip), as the dice window passes them.
 */
export function getWeaponDiceProfile(
    character: Character,
    weapon: LoadedWeapon,
    twoHanded: boolean,
    equipped?: Parameters<typeof calculateWeaponDamage>[3]
): WeaponDiceProfile | null {
    const parts = getWeaponDamageParts(character, weapon, twoHanded, equipped);
    return parts?.die ? { ownDice: parts.ownDice, die: parts.die, strikingDice: parts.strikingDice } : null;
}

/**
 * The weapon the class features' always-on dice (`getClassFeatureStrikeDamage`) are read from in the weapon's dice window: the weapon with the damage
 * die of the grip (`getGripWeaponDamage`) and the dice counts the window already computed. One function, used by the Weapons panel, so what the
 * panel hands to the class features is what is tested.
 */
export function getGripStrikeWeapon(
    character: Character,
    weapon: LoadedWeapon,
    twoHanded: boolean,
    counts: { damageDice: number; strikingBonus: number; strikingGrade?: number },
    equipped?: Parameters<typeof calculateWeaponDamage>[3]
): LoadedWeapon & { damageDice: number; strikingBonus: number; strikingGrade?: number } {
    return { ...weapon, damage: getGripWeaponDamage(character, weapon, twoHanded, equipped), ...counts };
}

/**
 * The weapon has a grip that changes its damage die: the two-hand-d* trait (two hands: the larger die) or the jousting-d* trait (one hand: the
 * trait's die). The 1H/2H grip button shows for these weapons.
 */
export function hasTwoHandTrait(weapon: LoadedWeapon, character: Character): boolean {
    const traits = getStrikeTraits(weapon.traits, character, weapon);
    return traits.some(t => t.startsWith('two-hand-d')) || hasJoustingTrait(traits);
}

/**
 * Get weapon type category for display
 */
export function getWeaponCategoryLabel(category: string): string {
    const labels: Record<string, string> = {
        'simple': 'Simple',
        'martial': 'Martial',
        'advanced': 'Advanced',
        'unarmed': 'Unarmed'
    };
    return labels[category] || category;
}
