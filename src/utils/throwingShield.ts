/**
 * Throwing Shield (Treasure Vault, adjustment `ydpA0pz0pPNqIUXU`): straps and weights that fit over a shield or buckler, «but not a tower shield». The shield can be
 * thrown as a martial thrown weapon (1d6 bludgeoning, thrown 20 ft: its `Strike` rule, read by grantedUnarmedStrikes.ts) and «the adjustments to make it more
 * aerodynamic make it slightly less sturdy, reducing its Hardness by 1» (shieldStats.ts). Both only count with the adjustment worn on a shield in hand that it fits.
 * Leaf module: no import from the Strike or the shield code (they both import it).
 */
import type { Character } from '../types/character';
import { getShields } from '../data/pf2e-loader';

/** Foundry `_id` of the Throwing Shield adjustment */
export const THROWING_SHIELD_ID = 'ydpA0pz0pPNqIUXU';

/** A shield in hand that the Throwing Shield fits: not a tower shield, not a temporary one (the Hardlight barrier is a spell effect, nothing to strap on) */
export function isThrowableShield(shield: { baseItem?: string; name: string; temporary?: boolean } | undefined): boolean {
    return !!shield && !shield.temporary && shield.baseItem !== 'tower-shield' && !/tower shield/i.test(shield.name);
}

/** The adjustment is worn (or invested) and the equipped shield is one it fits */
export function hasThrowingShieldFitted(character: Pick<Character, 'equipment' | 'equippedShield'>): boolean {
    const worn = (character.equipment ?? []).some(e => e.id === THROWING_SHIELD_ID && !e.grantedInactive && (e.worn || e.invested));
    if (!worn || !character.equippedShield) return false;
    return isThrowableShield(getShields().find(s => s.id === character.equippedShield));
}
