/**
 * Free hands of the character, from what the sheet knows is held: `hands-free:N` / `hands-free:but-really:N` and the numeric
 * `hands-free` of Foundry predicates (Dueling Parry, Twin Parry, Aldori Parry, Laughing Shadow, Desert Rat...).
 *
 * Free hands = 2 minus the hands taken by
 *   - every wielded weapon (`wielded.hands`: a one-handed weapon 1, a two-handed one or a two-hand grip 2), except the weapons attached to a
 *     shield (Shield Boss / Spikes use the shield's hand) and the handwraps. The Free-Hand trait ("doesn't take up your hand": Gauntlet)
 *     takes no hand for `hands-free` but does for `hands-free:but-really` (Foundry `reallyHeldCount`): two numbers, `free` and `really`;
 *   - the equipped shield: "all shields ... must be strapped to your arm and held in one hand, so you can't hold anything with that
 *     hand" (Player Core, Shields), raised or not. A buckler "doesn't take up your hand", and the Hardlight barrier "needs no hand".
 * The Fist and every unarmed Strike take no hand (they are never in the equipment as wielded weapons).
 *
 * Foundry's `hands-free:N` leaves every shield out and only `hands-free:but-really` counts it; the sheet follows the manual and the shield
 * takes a hand in BOTH numbers (decision of the coordinator, 2026-11-19): a shield in hand is not a free hand for Dueling Parry ("hold
 * nothing else in your hands") nor for the Aldori Parry.
 *
 * What the sheet cannot know (a torch, a book, a potion in hand: held objects that are not weapons) the player says with the fixed
 * "object in hand (not a weapon)" row of the situational panel (`held-object`): one free hand less, added on top of this number
 * (situationalToggles.getDerivedToggles). `hands-free:K` toggles saved by older sheets are ignored.
 *
 * Leaf module (types, pf2e-loader and grantedItemsActive only): situationalToggles and activeRules import it.
 */
import type { Character } from '../types';
import { getShields, getWeapons } from '../data/pf2e-loader';
import { activeEquipment } from './grantedItemsActive';
import { getEffectiveWieldedHands } from './weaponGrip';

/** Hands a character has (Foundry `system.hands.max`): the sheet has no source of extra arms */
export const MAX_HANDS = 2;

/** Same id as `fistStrike.HANDWRAPS_ID` (a test asserts it): fistStrike is not a leaf, this module must be */
export const HANDWRAPS_ITEM_ID = 'FNDq4NFSN0g2HKWO';
const FIST_ID = 'fist';

/** `hands-free:K` and `hands-free:but-really:K`: the atoms of the free hands */
export const HANDS_FREE_ATOM = /^hands-free:(?:but-really:)?([0-9])$/;
const REALLY_ATOM = /^hands-free:but-really:([0-9])$/;
const PLAIN_ATOM = /^hands-free:([0-9])$/;

const hasTrait = (traits: readonly string[] | undefined, slug: string): boolean => (traits ?? []).some(t => t.toLowerCase() === slug);

/**
 * Does the equipped shield take a hand? Only a buckler "doesn't take up your hand" (Player Core, Shields), recognized by its base item
 * (`baseItem === 'buckler'`: Sapling Shield, War Mage's Buckler, Glamorous Buckler... are built on it), not by the +1 bonus to AC that the
 * Klar, Dart Shield or Heavy Rondache share. No shield: no hand.
 */
function shieldTakesHand(character: Character): boolean {
    const id = character.equippedShield;
    if (!id) return false;
    const def = getShields().find(s => s.id === id);
    if (!def) return true; // a shield the catalog does not know (removed custom item): assume a normal one
    if (def.temporary) return false;
    // Only the buckler leaves the hand free: the base item `buckler` (Sapling Shield, War Mage's Buckler... are built on it), the Gauntlet Buckler
    // (foldaway) and the Hardlight barrier (temporary, above). Other +1 shields (Klar, Dart Shield, Heavy Rondache...) are held in the hand.
    if (def.baseItem) return def.baseItem !== 'buckler' && !hasTrait(def.traits, 'foldaway');
    // No base item (unique or custom shield): the name decides
    return !/buckler/i.test(def.name) && !hasTrait(def.traits, 'foldaway');
}

export interface HandsFreeCounts {
    /** `hands-free`: the Free-Hand trait does not take the hand ("doesn't take up your hand") */
    free: number;
    /** `hands-free:but-really`: a Free-Hand weapon counts as held (Foundry `reallyHeldCount`: "doesn't apply if you have a free-hand weapon or other item in that hand") */
    really: number;
}

/**
 * Free hands counted from the wielded weapons and the equipped shield, each 0..2. The shield takes a hand in BOTH numbers (decision: the manual,
 * not Foundry, which leaves it out of `hands-free`); only the Free-Hand weapons make the two differ. The "object in hand" toggle is NOT applied
 * here (getDerivedToggles does).
 */
export function getHandsFreeCounts(character: Character): HandsFreeCounts {
    let taken = 0;
    let freeHandTaken = 0;
    const weapons = getWeapons();
    for (const item of activeEquipment(character.equipment)) {
        if (!item.wielded || item.id === HANDWRAPS_ITEM_ID || item.id === FIST_ID) continue;
        const def = weapons.find(w => w.id === item.id);
        // Shield Boss / Spikes use the shield's hand: no second hand, in either number
        if (def && hasTrait(def.traits, 'attached-to-shield')) continue;
        // The grip really held (a two-handed weapon with no jousting trait is in two hands whatever grip was saved: weaponGrip.ts)
        const hands = getEffectiveWieldedHands(character, item, def) === 2 ? 2 : 1;
        if (def && hasTrait(def.traits, 'free-hand')) freeHandTaken += hands;
        else taken += hands;
    }
    if (shieldTakesHand(character)) taken += 1;
    const clamp = (n: number) => Math.max(0, Math.min(MAX_HANDS, MAX_HANDS - n));
    return { free: clamp(taken), really: clamp(taken + freeHandTaken) };
}

/** `hands-free`: free hands without counting the Free-Hand weapons */
export function getHandsFree(character: Character): number {
    return getHandsFreeCounts(character).free;
}

/** The number a set of roll options says: `really` reads `hands-free:but-really:K`, otherwise `hands-free:K` (the effective toggles hold one of each) */
export function handsFreeFromToggles(toggles: ReadonlySet<string>, really = false): number | undefined {
    const atom = really ? REALLY_ATOM : PLAIN_ATOM;
    let out: number | undefined;
    for (const t of toggles) {
        const m = t.match(atom);
        if (m) out = Number(m[1]);
    }
    return out;
}
