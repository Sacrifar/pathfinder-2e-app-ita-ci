import type { LoadedWeapon } from '../data/pf2e-loader';

/** A zero in the data can load as "0" or "0null". Persistent and splash rolls are separate. */
export function hasNoDirectDamage(damage: string): boolean {
    return /^(?:0+(?:null)?)?$/.test(String(damage).trim());
}

/** Dice counted by rules, distinct from dice rolled. A positive flat base counts as one,
 * regardless of its amount. Keep this module independent of the Strike calculations. */
export function countStrikeRuleDice(weapon: Pick<LoadedWeapon, 'damage' | 'ammoExtraDice'>, striking: number): number {
    if (hasNoDirectDamage(weapon.damage)) return 0;
    const dice = /^(\d+)d\d+/.exec(weapon.damage);
    return dice ? Number(dice[1]) + (weapon.ammoExtraDice ?? 0) + striking : Number(weapon.damage) > 0 ? 1 : 0;
}
