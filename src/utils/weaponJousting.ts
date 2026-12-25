/**
 * Jousting weapon trait (Player Core, weapon traits; `jousting-dN`, the die in the trait name):
 *  - "while mounted, you can wield the weapon in one hand, changing the damage die to the listed value": with the weapon in one hand its damage die
 *    is the trait's die (Foundry `PCAttackTraitHelpers.adjustWeapon`: `handsHeld === 1`). The sheet has no mount state: the 1H/2H grip is the
 *    player's choice, exactly like the two-hand trait's, so the grip button shows for every weapon with the trait (`hasTwoHandTrait`).
 *  - "if you moved at least 10 feet on the action before your attack, add a circumstance bonus to damage equal to the number of damage dice":
 *    a damage tick (weaponTraitTicks.ts), never always on.
 * Jousting Mount (Apocalypse Rider 14): "While riding your apocalypse mount, any two-handed weapon you wield gains the jousting trait with a die
 * size equal to one die size lower than the weapon's normal damage die" (Foundry: ItemAlteration on `item:usage:hands:2` weapons, d12 -> d10,
 * d10 -> d8, d8 -> d6, d6 -> d4, nothing for a d4). The weapon must be two-handed by its own usage (`hands === 2`), not by the grip in use: in one
 * hand it keeps the trait that allows that grip.
 *
 * Leaf module (imports nothing): strikeTraitToggles.ts reads it and must import no calculation module.
 */

const JOUSTING_TRAIT = /^jousting-d(\d+)$/i;
const DIE_BELOW: Record<number, number> = { 6: 4, 8: 6, 10: 8, 12: 10 };

/** The die of the weapon's jousting trait (`jousting-d6` -> 6), or undefined when it has none. */
export function joustingDieOf(traits: readonly string[] | undefined): number | undefined {
    for (const trait of traits ?? []) {
        const m = JOUSTING_TRAIT.exec(String(trait));
        if (m) return Number(m[1]);
    }
    return undefined;
}

/** The weapon has a jousting trait. */
export function hasJoustingTrait(traits: readonly string[] | undefined): boolean {
    return joustingDieOf(traits) !== undefined;
}

/** The damage die with this grip: in one hand a jousting weapon rolls the trait's die, in two (or without the trait) the die it already has. */
export function joustingGripDie(dieSize: number, traits: readonly string[] | undefined, twoHanded: boolean): number {
    if (twoHanded) return dieSize;
    return joustingDieOf(traits) ?? dieSize;
}

/** The weapon as Jousting Mount reads it: its own usage (hands needed), its damage ("1d12") and the traits it already has. */
export interface JoustingMountWeapon {
    hands?: number;
    damage?: string;
}

/**
 * The trait Jousting Mount gives this weapon: `jousting-d{one step below its damage die}`, only for a weapon that needs two hands, whose die is d6 or
 * larger, and that has no jousting trait yet. An empty list otherwise.
 */
export function joustingMountTraits(weapon: JoustingMountWeapon, traits: readonly string[]): string[] {
    if (weapon.hands !== 2 || hasJoustingTrait(traits)) return [];
    const die = Number(/^\d+d(\d+)/.exec(String(weapon.damage ?? ''))?.[1]);
    const below = DIE_BELOW[die];
    return below ? [`jousting-d${below}`] : [];
}
