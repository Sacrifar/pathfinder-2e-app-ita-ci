/**
 * Agile Shield Grip (Champion / Fighter, level 1; Lost Omens: Knights of Lastwall, one action, "Requirements: you are wielding a shield
 * with a shield boss or shield spikes in one hand"). Description: «You reduce your shield boss and shield spikes weapon damage die to
 * 1d4. As long as the weapon damage die is 1d4, your shield boss and shield spike Strikes gain the agile weapon trait. You can use
 * Agile Shield Grip again to switch to a normal grip, returning the damage to the usual amount and removing the agile trait.»
 *
 * Foundry: RollOption `agile-shield-grip` (toggleable), DamageDice `override: { dieSize: d4 }` on `shield-boss-damage` /
 * `shield-spikes-damage` and an ItemAlteration that adds `agile` to the shield boss / spikes. The grip is a state the player switches
 * with the action, so it is a toggle in the situational panel; ON it rewrites the boss / spikes Strike (die d4 + agile trait), OFF the
 * Strike is the normal one. Two steps in the Strike chain (strikeData.ts): the d4 override comes first (here), the agile trait last
 * (agileShieldGripTrait.ts: it depends on the final die). This module must stay a leaf for the cycle guard: situationalEffects.ts
 * imports it, so it never imports pf2e-math.
 */
import type { Character } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatById } from '../data/pf2e-loader';
import { getEffectiveToggles } from './situationalToggles';

export const AGILE_SHIELD_GRIP_TOGGLE = 'agile-shield-grip';
const AGILE_SHIELD_GRIP_SLUG = 'agile-shield-grip';

/** Shield boss and shield spikes, the only Strikes the grip changes (shield bash is not covered). */
export function isShieldBossOrSpikes(weapon: Pick<LoadedWeapon, 'name'>): boolean {
    return /^shield (boss|spikes)$/i.test(weapon.name.trim());
}

/** The character has Agile Shield Grip at the current level and the entry is active (not an archetype slot with Free Archetype off). */
export function hasAgileShieldGrip(character: Character): boolean {
    return getEffectiveFeats(character).some(f => f.level <= (character.level || 1) && (f.featId === AGILE_SHIELD_GRIP_SLUG || getFeatById(f.featId)?.id === AGILE_SHIELD_GRIP_SLUG));
}

/** The shield is gripped the agile way: the feat held and its toggle on. */
export function isAgileShieldGripOn(character: Character): boolean {
    return hasAgileShieldGrip(character) && getEffectiveToggles(character).has(AGILE_SHIELD_GRIP_TOGGLE);
}

/**
 * Step 1 (before the weapon's custom options): the shield boss / spikes Strike with its damage die set to d4 (Foundry `override`);
 * any other weapon, or the grip off, comes back unchanged. Every later step of the die (custom dice steps, Shield Warfare, Everstand
 * Stance, Humble Strikes...) applies on top of the d4, as Foundry applies upgrades after the override.
 */
export function applyAgileShieldGrip<T extends LoadedWeapon>(weapon: T, character: Character): T {
    if (!isShieldBossOrSpikes(weapon) || !isAgileShieldGripOn(character)) return weapon;
    const m = /^(\d+)d\d+(.*)$/.exec(weapon.damage);
    const damage = m ? `${m[1]}d4${m[2]}` : weapon.damage;
    return damage === weapon.damage ? weapon : { ...weapon, damage };
}
