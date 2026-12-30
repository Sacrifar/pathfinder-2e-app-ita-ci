/**
 * Get Automatic Bonus Progression (ABP) values (leaf module: pf2e-math.ts re-exports it, formulaEvaluator.ts imports it without
 * pulling the whole math module into an import cycle).
 * @param level Character level
 * @returns Object with potency, striking, and resilient bonuses
 */
export function getABPBonuses(level: number) {
    // Automatic Bonus Progression (GM Core): bonus value reached at each level threshold
    const fromLevels = (thresholds: number[]) => thresholds.filter(l => level >= l).length;
    return {
        potency: fromLevels([2, 10, 16]),    // attack potency (item bonus to attack rolls)
        striking: fromLevels([4, 12, 19]),   // devastating attacks (extra weapon dice)
        defense: fromLevels([5, 11, 18]),    // defense potency (item bonus to AC)
        resilient: fromLevels([8, 14, 20]),  // save potency (item bonus to saves)
        perception: fromLevels([7, 13, 19]), // perception potency
    };
}
