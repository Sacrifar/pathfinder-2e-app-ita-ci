/**
 * Agile Shield Grip, step 2 of the Strike chain (strikeData.ts, WeaponsPanel preview): the agile trait, «as long as the weapon damage
 * die is 1d4». It lives apart from agileShieldGrip.ts because it needs `calculateWeaponDamage` (pf2e-math), which imports back
 * towards situationalEffects, which imports the constants of agileShieldGrip.ts: keeping this one out of that module keeps the import
 * graph free of a cycle (importCycles.test.ts).
 *
 * The trait is decided on the FINAL die, the one `calculateWeaponDamage` rolls (it counts every step of the die: custom dice steps
 * already in `weapon.damage`, Shield Warfare, Everstand Stance, Humble Strikes, Magus): with a die raised above the d4 the Strike keeps
 * the raised die and gets no agile trait.
 */
import type { Character } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { calculateWeaponDamage } from './pf2e-math';
import { isAgileShieldGripOn, isShieldBossOrSpikes } from './agileShieldGrip';

/** Step 2 (after the custom options): adds `agile` to the shield boss / spikes Strike when the grip is on and the final die is d4. */
export function applyAgileShieldGripTrait<T extends LoadedWeapon>(weapon: T, character: Character): T {
    if (!isShieldBossOrSpikes(weapon) || !isAgileShieldGripOn(character) || weapon.traits.includes('agile')) return weapon;
    const finalDie = /^\d+d(\d+)/.exec(calculateWeaponDamage(character, weapon))?.[1];
    return finalDie === '4' ? { ...weapon, traits: [...weapon.traits, 'agile'] } : weapon;
}
