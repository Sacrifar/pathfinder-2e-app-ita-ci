/**
 * The hands a wielded weapon is REALLY held in: the one source of truth for the grip (strike lines, free hands, Twin Parry, Inexorable Iron, the dice preview).
 *
 * The saved grip (`wielded.hands`) is the player's declaration and is never rewritten (builder-mode invariant). It is IGNORED while it cannot hold: a weapon
 * that needs two hands by its own usage (`hands === 2`) is in one hand only while a jousting trait allows it (the weapon's own or a custom one, or Jousting
 * Mount while its toggle is on: «while mounted, you can wield the weapon in one hand»). With the trait gone the weapon is in two hands; the saved one-hand grip
 * comes back with the trait (QA D9).
 *
 * Leaf module (types, weaponCustomOptions, weaponJousting, featSlotUsage and pf2e-loader only): handsFree.ts and the other readers import it, so it must
 * not read the roll toggles (getEffectiveToggles) or the strike traits (strikeTraitToggles): Jousting Mount is read here from `activeToggles`, which is
 * where its toggle lives (it is not derived from any other state).
 */
import type { Character, WeaponCustomization } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { applyWeaponCustomOptions } from './weaponCustomOptions';
import { hasJoustingTrait, joustingMountTraits } from './weaponJousting';

const JOUSTING_MOUNT = 'jousting-mount';

/** What the grip needs of the weapon: its own usage (hands needed), damage ("1d12") and traits */
export interface GripWeapon {
    hands?: number;
    damage?: string;
    traits: readonly string[];
}

/** What the grip needs of the equipment entry: the saved grip and the customization (a hand-added Jousting trait) */
export interface GripItem {
    wielded?: { hands?: number } | null;
    customization?: WeaponCustomization;
}

function joustingMountOn(character: Pick<Character, 'activeToggles' | 'feats' | 'level' | 'variantRules'>): boolean {
    if (!(character.activeToggles ?? []).includes(JOUSTING_MOUNT)) return false;
    return getEffectiveFeats(character).some(f => f.featId === JOUSTING_MOUNT || getFeatById(f.featId)?.id === JOUSTING_MOUNT);
}

/**
 * Can the weapon be held in one hand right now? Always for a weapon that is one-handed by its own usage; for a two-handed one only with a jousting trait
 * (own, custom, or given by Jousting Mount while its toggle is on). The weapon is read AS CUSTOMIZED (a Jousting trait added by hand counts).
 */
export function weaponAllowsOneHand(
    character: Pick<Character, 'activeToggles' | 'feats' | 'level' | 'variantRules'>,
    weapon: GripWeapon,
    customization?: WeaponCustomization,
): boolean {
    if (weapon.hands !== 2) return true;
    const effective = applyWeaponCustomOptions({ damage: weapon.damage ?? '', traits: [...weapon.traits] }, customization);
    if (hasJoustingTrait(effective.traits)) return true;
    return joustingMountOn(character) && joustingMountTraits({ hands: weapon.hands, damage: effective.damage }, effective.traits).length > 0;
}

/** The hands the wielded weapon is held in: the saved grip, except that a two-handed weapon with no jousting trait is held in two. `undefined` = not wielded. */
export function getEffectiveWieldedHands(
    character: Pick<Character, 'activeToggles' | 'feats' | 'level' | 'variantRules'>,
    item: GripItem,
    weapon: GripWeapon | undefined,
): 1 | 2 | undefined {
    const saved = item.wielded?.hands;
    if (saved === undefined || saved === null) return undefined;
    if (saved === 2) return 2;
    if (weapon && !weaponAllowsOneHand(character, weapon, item.customization)) return 2;
    return 1;
}
