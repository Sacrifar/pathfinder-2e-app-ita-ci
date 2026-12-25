/**
 * Attribute modifier, the only place of the formula (guard: abilityModifier.scan.test.ts).
 * No imports on purpose: modules that `pf2e-math.ts` pulls in can read it from here without an import cycle; `pf2e-math.ts` re-exports it.
 * A missing score is up to the caller (`?? 10`).
 */
export function getAbilityModifier(score: number): number {
    return Math.floor((score - 10) / 2);
}
