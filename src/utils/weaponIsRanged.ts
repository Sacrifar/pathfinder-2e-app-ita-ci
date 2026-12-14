/**
 * Leaf module (no imports): the "is this a ranged weapon" test, shared by pf2e-math.ts and weaponPredicateFilter.ts.
 * It lives apart so weaponPredicateFilter (imported by situationalEffects) does not pull pf2e-math and its whole
 * import graph: that closed an import cycle (see importCycles.test.ts).
 */

/** A weapon is a ranged weapon when it has a range increment (bows, crossbows, darts, javelins). */
export function isRangedWeapon(weapon: { range: number | null }): boolean {
    return weapon.range !== null && weapon.range !== undefined && weapon.range > 0;
}
