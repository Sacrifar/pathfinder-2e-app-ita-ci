/**
 * Dice formula helpers (pure).
 */

/** Critical hit (×2) or «triplo» (×3, carte opzionali del gruppo): the multiplier of the damage TOTAL (see `planMultipliedRoll`). */
export type DamageFactor = 2 | 3;

/**
 * How a critical hit (×2) or «triplo» (×3) is rolled: the damage is rolled ONCE with the normal dice and the TOTAL is multiplied
 * (Player Core, «Doubling and Halving Damage»). What a critical hit adds apart (deadly / fatal die, critical-only extras, splash) is
 * rolled after the body in the same formula and added AFTER the multiplication: `undoubledDice` is how many of the LAST dice
 * groups of `formula` it covers, `undoubledFlat` the sum of its flat terms, `undoubledText` its text ("+1d10").
 */
export interface MultipliedRollPlan {
    formula: string;
    factor: DamageFactor;
    undoubledDice: number;
    undoubledFlat: number;
    undoubledText: string;
}

const cleanFormula = (f: string): string => f.replace(/\s+/g, '').toLowerCase();

export function planMultipliedRoll(body: string, factor: DamageFactor = 2, ...extras: string[]): MultipliedRollPlan {
    const text = extras.map(cleanFormula).filter(Boolean).map(e => (/^[+-]/.test(e) ? e : `+${e}`)).join('');
    const dice = text.match(/\d+d\d+/g)?.length ?? 0;
    const flat = (text.replace(/\d+d\d+/g, '').match(/[+-]?\d+/g) ?? []).reduce((sum, n) => sum + parseInt(n, 10), 0);
    return { formula: cleanFormula(body) + text, factor, undoubledDice: dice, undoubledFlat: flat, undoubledText: text };
}

/**
 * Total of a multiplied roll: `max(1, total - undoubled) × factor + undoubled`. The minimum of 1 applies to the damage roll BEFORE it is
 * multiplied (Player Core: a damage roll of 0 or less deals 1; then the critical hit doubles it).
 */
export function multipliedTotal(total: number, undoubled: number, factor: DamageFactor = 2): number {
    return Math.max(1, total - undoubled) * factor + undoubled;
}

/** «(2d8+4) ×2 + 1d10 = 37»: the detail of a multiplied roll (empty for any other roll). The multiplied body is the formula without its undoubled tail. */
export function multipliedBreakdown(roll: { doubled?: boolean; formula: string; total: number; damageFactor?: number; undoubledText?: string }): string {
    if (!roll.doubled) return '';
    const tail = roll.undoubledText ?? '';
    const body = tail && roll.formula.endsWith(tail) ? roll.formula.slice(0, roll.formula.length - tail.length) : roll.formula;
    const extra = tail ? ` ${tail.startsWith('-') ? '-' : '+'} ${tail.replace(/^[+-]/, '')}` : '';
    // A spell's damage type glued to the formula by the whitespace strip ("2d6fire") is not part of the breakdown
    return `(${body.replace(/(\d)[a-z]{2,}/g, '$1')}) ×${roll.damageFactor ?? 2}${extra} = ${roll.total}`;
}

/** Fatal trait (`fatal-d12`): the die size of the trait, undefined when the weapon is not fatal (the `fatal-aim-dN` trait is a different one). */
export function fatalDieOf(traits: string[]): number | undefined {
    const m = traits.map(t => /^fatal-d(\d+)$/.exec(t)).find(Boolean);
    return m ? Number(m[1]) : undefined;
}

/**
 * Deadly trait: on a critical hit add extra dice of the deadly die, not doubled: one die, two with greater
 * striking (3 weapon dice), three with major striking (4 weapon dice). `baseDamage` is the weapon's own damage
 * ("2d6+3"): its first dice term gives the weapon dice. Returns "+2d10" or "" when the weapon is not deadly.
 */
export function deadlyCriticalDice(traits: string[], baseDamage: string): string {
    const deadly = traits.map(t => /^deadly-d(\d+)$/.exec(t)).find(Boolean);
    if (!deadly) return '';
    const weaponDice = Number(/(\d+)d\d+/.exec(baseDamage.replace(/\s+/g, ''))?.[1] ?? 1);
    const count = Math.max(1, weaponDice - 1);
    return `+${count}d${deadly[1]}`;
}
