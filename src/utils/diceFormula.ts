/**
 * Dice formula helpers (pure).
 */

/** Critical hit (×2) or «triplo» (×3, carte opzionali del gruppo): the multiplier of the damage TOTAL (see `planMultipliedRoll`). */
export type DamageFactor = 2 | 3;

/** Damage groups use spaced plus signs, or a plus following a type. Keep numerical bonuses like 1d4+1 together.
 * A lone persistent formula is already a roll of its own. Splash always has a dedicated button. */
export function splitSpellRolls(damage = '') {
    const parts = damage.split(/\s+\+\s+|(?<=[a-z])\s*\+\s*/i);
    const separate: string[] = [];
    const direct: string[] = [];
    for (const part of parts) {
        if (/\bsplash\b/i.test(part) || (parts.length > 1 && /\bpersistent\b/i.test(part))) separate.push(part);
        else direct.push(part);
    }
    return { initial: separate.length ? direct.join(' + ') : damage, separate };
}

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

/** Player Core p. 406: apply after modifiers and before multiplying the damage. */
export function minimumDamage(total: number): number {
    return Math.max(1, total);
}

/** Leave dice for the actual roll, and a missing damage formula empty. */
export function minimumFlatDamage(formula: string): string {
    if (!formula || formula.includes('d')) return formula;
    const total = Number(sumFlatTerms(formula));
    return total < 1 ? String(minimumDamage(total)) : formula;
}

/** Damage buttons and final formula use the same floor after the optional modifiers. */
export function withStrikeMinimum<T extends { formula: string }>(armed: T): T {
    const formula = minimumFlatDamage(armed.formula);
    return formula === armed.formula ? armed : { ...armed, formula };
}

/**
 * Total of a multiplied roll: `max(1, total - undoubled) × factor + undoubled`. The minimum of 1 applies to the damage roll BEFORE it is
 * multiplied (Player Core: a damage roll of 0 or less deals 1; then the critical hit doubles it).
 */
export function multipliedTotal(total: number, undoubled: number, factor: DamageFactor = 2): number {
    return minimumDamage(total - undoubled) * factor + undoubled;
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

/**
 * A formula as a button title shows it: no spaces, the flat numbers added up («1d4 + 6+2» -> «1d4+8», the armed ticks append their bonus
 * to the weapon's or the spell's own; «1d4 + 6» -> «1d4+6», so that a title reads the same with and without a tick). The dice keep their
 * order and the sum goes last. With a damage type in the text, only the first block without spaces is touched (where the bonuses of the ticks
 * go): the terms after it may be of another type, so no number moves across them. A leading sign stays (the extras of a critical hit:
 * «+1d10+5+2» -> «+1d10+7»). Only for what is SHOWN: the roll keeps its own formula.
 */
export function sumFlatTerms(formula: string): string {
    const onlyTerms = /^\s*[+-]?\s*(?:\d+d\d+|\d+)(?:\s*[+-]\s*(?:\d+d\d+|\d+))*\s*$/.test(formula);
    const head = onlyTerms ? formula : /^[+-]?(?:\d+d\d+|\d+)(?:[+-](?:\d+d\d+|\d+))*(?=\s|$)/.exec(formula)?.[0];
    if (!head) return formula;
    const text = head.replace(/\s+/g, '');
    const terms = text.match(/[+-]?[^+-]+/g) ?? [];
    const dice = terms.filter(t => t.includes('d')).join('');
    const sum = terms.filter(t => !t.includes('d')).reduce((total, n) => total + parseInt(n, 10), 0);
    const body = !dice ? String(sum) : sum === 0 ? dice : `${dice}${sum > 0 ? '+' : ''}${sum}`;
    const bare = body.replace(/^\+/, '');
    const signed = /^[+-]/.test(text) && !bare.startsWith('-') ? `+${bare}` : bare;
    return signed + formula.slice(head.length);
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
export function deadlyCriticalDice(traits: string[], baseDamage: string | number): string {
    const deadly = traits.map(t => /^deadly-d(\d+)$/.exec(t)).find(Boolean);
    if (!deadly) return '';
    const weaponDice = typeof baseDamage === 'number' ? baseDamage : Number(/(\d+)d\d+/.exec(baseDamage.replace(/\s+/g, ''))?.[1] ?? 1);
    const count = Math.max(1, weaponDice - 1);
    return `+${count}d${deadly[1]}`;
}
