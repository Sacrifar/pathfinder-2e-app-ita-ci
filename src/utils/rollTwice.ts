/**
 * "Roll twice" (Foundry `RollTwice`): fortune effects (use the higher of two d20) and misfortune effects (use the lower).
 *
 * Player Core, "Fortune and misfortune": you can never have more than one fortune effect or misfortune effect on a single roll (with several
 * fortune effects you pick one; with two misfortune effects the worse applies), and a fortune effect and a misfortune effect that apply to the
 * same roll cancel each other out: the roll is normal. So a roll takes at most two d20, kept higher or lower, or one.
 *
 * The 3D dice throw `2d20` like any formula (no engine change); the roll then keeps one d20 and remembers the other one (`discarded`).
 */

import type { DiceRoll } from '../types/dice';

export type RollTwiceKeep = 'higher' | 'lower';

export interface RollTwiceResolution {
    keep: RollTwiceKeep | null;
    /** A fortune and a misfortune effect met on this roll and cancelled each other out */
    cancelled: boolean;
}

/** What the fortune / misfortune effects that apply to one roll make of it (`keeps`: one entry per effect) */
export function resolveRollTwice(keeps: ReadonlyArray<RollTwiceKeep>): RollTwiceResolution {
    const fortune = keeps.includes('higher');
    const misfortune = keeps.includes('lower');
    if (fortune && misfortune) return { keep: null, cancelled: true };
    if (fortune) return { keep: 'higher', cancelled: false };
    if (misfortune) return { keep: 'lower', cancelled: false };
    return { keep: null, cancelled: false };
}

/** The keep rule a roll takes from the ticks it used (`applyArmedModifiers(...).used`); undefined = a normal roll */
export function rollTwiceOf(used: ReadonlyArray<{ rollTwice?: RollTwiceKeep }>): RollTwiceKeep | undefined {
    return resolveRollTwice(used.flatMap(m => (m.rollTwice ? [m.rollTwice] : []))).keep ?? undefined;
}

/** What a roll takes from the effects it carries on its own (`statics`: an effect that is on, labelled) and from the ticks it used */
export interface RollTwiceOfRoll {
    keep?: RollTwiceKeep;
    /** A fortune and a misfortune effect cancel out on this roll */
    cancelled?: true;
    /** Names of the effects that are on and give fortune / misfortune to this roll by themselves (shown in the roll label) */
    from?: string[];
}
export function rollTwiceOfRoll(used: ReadonlyArray<{ rollTwice?: RollTwiceKeep }>, statics: ReadonlyArray<{ rollTwice?: RollTwiceKeep; label?: string }> = []): RollTwiceOfRoll {
    const { keep, cancelled } = resolveRollTwice([...statics, ...used].flatMap(m => (m.rollTwice ? [m.rollTwice] : [])));
    const from = statics.filter(s => s.rollTwice).map(s => s.label ?? '').filter(Boolean);
    return { ...(keep ? { keep } : {}), ...(cancelled ? { cancelled: true as const } : {}), ...(from.length ? { from } : {}) };
}

/**
 * Strike attack roll: Perfected Form (`attackMinD20`, a d20 below the minimum counts as the minimum) is a fortune effect too, so it meets the
 * ticks of the roll: with a misfortune tick both cancel (normal roll, no minimum); with a roll-twice-higher tick only one fortune applies (the
 * double roll, no minimum on top); alone it stays.
 */
export function weaponRollTwice(used: ReadonlyArray<{ rollTwice?: RollTwiceKeep }>, attackMinD20: number | undefined): { keep: RollTwiceKeep | undefined; attackMinD20: number | undefined; cancelled: boolean } {
    const keeps = used.flatMap(m => (m.rollTwice ? [m.rollTwice] : []));
    if (resolveRollTwice(attackMinD20 ? [...keeps, 'higher'] : keeps).cancelled) return { keep: undefined, attackMinD20: undefined, cancelled: true };
    const fromTicks = rollTwiceOf(used);
    return { keep: fromTicks, attackMinD20: fromTicks ? undefined : attackMinD20, cancelled: false };
}

/** A fortune and a misfortune tick are among the ticks the roll used: they cancel out (the label says so instead of «roll twice») */
export function rollTwiceCancelled(used: ReadonlyArray<{ rollTwice?: RollTwiceKeep }>): boolean {
    return resolveRollTwice(used.flatMap(m => (m.rollTwice ? [m.rollTwice] : []))).cancelled;
}

/** Note of the roll label when fortune and misfortune cancel out: a normal roll */
export function rollTwiceCancelNote(language: string): string {
    return language === 'it' ? 'fortuna e sfortuna si annullano: tiro normale' : 'fortune and misfortune cancel out: normal roll';
}

/** `1d20+5` -> `2d20+5`: the formula the 3D dice throw. Anything that is not a single d20 plus a flat modifier is returned as it is */
export function twiceD20Formula(formula: string): string {
    const clean = formula.replace(/\s+/g, '');
    return /^1d20([+-]\d+)*$/i.test(clean) ? `2d20${clean.slice(4)}` : formula;
}

/**
 * Two d20 -> the kept one. The first group of two d20 becomes `{ count: 1, results: [kept], total: kept, discarded: [other] }`, so everything that
 * reads the natural d20 (critical flags, outcome against the DC, banner) sees one die. Anything else is returned unchanged (same array).
 */
export function applyRollTwice(rolls: DiceRoll['rolls'], keep: RollTwiceKeep | undefined | null): DiceRoll['rolls'] {
    if (!keep) return rolls;
    const index = rolls.findIndex(r => r.sides === 20 && r.results.length === 2);
    if (index < 0) return rolls;
    const [a, b] = rolls[index].results;
    const kept = keep === 'higher' ? Math.max(a, b) : Math.min(a, b);
    const discarded = kept === a ? b : a;
    return rolls.map((r, i) => (i === index ? { count: 1, sides: 20, results: [kept], total: kept, discarded: [discarded] } : r));
}

/** Short text of the rule for the roll label and the ticks, English / Italian */
export function rollTwiceNote(keep: RollTwiceKeep, language: string): string {
    if (language === 'it') return keep === 'higher' ? 'tira due volte, tieni il risultato migliore' : 'tira due volte, tieni il risultato peggiore';
    return keep === 'higher' ? 'roll twice, take the higher result' : 'roll twice, take the lower result';
}
