import type { DiceRoll } from '../types/dice';
import { applyRollTwice } from './rollTwice';
import { minimumDamage, multipliedTotal, splitSpellRolls } from './diceFormula';

/** Fortune effects such as Perfected Form: a single d20 below `min` counts as `min` (the shown die is replaced). */
export function floorSingleD20(rolls: DiceRoll['rolls'], min: number | undefined): void {
    if (!min) return;
    const d20 = rolls.find(r => r.sides === 20);
    if (!d20 || d20.results.length !== 1 || d20.results[0] >= min) return;
    d20.results[0] = min;
    d20.total = min;
}

/**
 * Parse a dice formula (e.g. "1d20+5", "2d8+4", "4d6+6+1d12", "1d20-2"): the dice terms in order and the sum of the flat modifiers.
 * Handles formulas with a damage type like "1d10+4 untyped" by stripping the type first.
 */
export function parseDiceFormula(formula: string): { dice: Array<{ count: number; sides: number }>; modifier: number } {
    // The same parser handles a complete damage line and each individual button (including splash).
    if (/\b(?:persistent|splash)\b/i.test(formula)) {
        const { initial, separate } = splitSpellRolls(formula);
        formula = initial || (separate.length === 1 ? separate[0] : '');
    }
    // Common PF2E damage types that might appear after the formula
    const damageTypes = [
        'untyped', 'fire', 'cold', 'electricity', 'acid', 'poison', 'sonic',
        'force', 'vitality', 'void', 'chaos', 'positive', 'negative', 'bleed',
        'piercing', 'slashing', 'bludgeoning', 'mental', 'physical', 'healing',
        'spirit', 'holy', 'unholy', 'lawful', 'chaotic', 'good', 'evil',
        'air', 'earth', 'water', 'metal', 'wood', 'aether'
    ].join('|');

    // Strip the type of each part, keeping later dice and flat terms ("1d6 fire + 3d6 bludgeoning").
    const formulaWithoutType = formula.replace(new RegExp(`\\s+(${damageTypes})\\b`, 'gi'), '');

    const cleanFormula = formulaWithoutType.replace(/\s+/g, '').toLowerCase();
    const diceRegex = /(\d+)d(\d+)/gi;
    const dice: Array<{ count: number; sides: number }> = [];
    let match;
    while ((match = diceRegex.exec(cleanFormula)) !== null) {
        dice.push({ count: parseInt(match[1]), sides: parseInt(match[2]) });
    }

    // Sum all modifiers (handles multiple +X or -Y in formula like "4d6+6+1d12")
    const modifierMatches = cleanFormula.replace(diceRegex, '').match(/[+-]?\d+/g);
    const modifier = modifierMatches ? modifierMatches.reduce((sum, m) => sum + parseInt(m), 0) : 0;

    return { dice, modifier };
}

/** Half the total, rounded down; the last `unhalved` dice groups of the formula are added whole after the halving */
export function halvedTotal(total: number, rolls: ReadonlyArray<{ total: number }>, unhalved = 0): number {
    const whole = unhalved > 0 ? rolls.slice(-unhalved).reduce((sum, die) => sum + die.total, 0) : 0;
    return Math.floor((total - whole) / 2) + whole;
}

/**
 * True when the DiceBox groups hold, for every die size of the formula, exactly as many landed dice (integer value 1..sides) as the formula asks.
 * DiceBox `roll()` clears the board and `onRollComplete` returns whatever is on the board at that moment: a late completion of a
 * previous throw can hand over the next roll's dice still in flight (missing or stale values).
 */
export function is3DResultCompleteFor(rollResult: unknown, parsed: { dice: Array<{ count: number; sides: number }> }): boolean {
    if (!Array.isArray(rollResult) || rollResult.length === 0) return false;
    const landed = new Map<number, number>();
    for (const group of rollResult) {
        if (!group || typeof group !== 'object' || !('rolls' in group)) continue;
        const rolls: unknown = (group as { rolls: unknown }).rolls;
        if (!Array.isArray(rolls)) continue;
        for (const die of rolls) {
            if (!die || typeof die !== 'object') continue;
            const { value, sides } = die as { value?: unknown; sides?: unknown };
            const dieSides = typeof sides === 'number' ? sides : (group as { sides?: number }).sides;
            if (typeof dieSides !== 'number' || typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > dieSides) continue;
            landed.set(dieSides, (landed.get(dieSides) ?? 0) + 1);
        }
    }
    const expected = new Map<number, number>();
    for (const die of parsed.dice) expected.set(die.sides, (expected.get(die.sides) ?? 0) + die.count);
    if (expected.size === 0) return false;
    for (const [sides, count] of expected) if (landed.get(sides) !== count) return false;
    for (const sides of landed.keys()) if (!expected.has(sides)) return false;
    return true;
}

/**
 * A 3D result may be applied to `lastRoll` only if it is the result of THAT roll's throw: `throwRollId` (the id of the roll whose dice
 * were last thrown) must equal the roll's id, the roll must not already be final (`landed`: dice already landed, or its pre-rolled value
 * was published as final), and the result must hold all of the roll's dice. A result of a closed or replaced throw fails these checks.
 */
export function accept3DResult(
    lastRoll: DiceRoll | undefined,
    throwRollId: string | null | undefined,
    rollResult: unknown,
    parsed: { dice: Array<{ count: number; sides: number }> }
): boolean {
    if (!lastRoll || !lastRoll.id || !throwRollId || lastRoll.id !== throwRollId) return false;
    if (lastRoll.landed) return false;
    return is3DResultCompleteFor(rollResult, parsed);
}

/** The spell dice fly with the Strike, after all its own dice (including deadly/fatal). */
export function diceThrowFormula(roll: Pick<DiceRoll, 'formula' | 'spellDamage'>): string {
    return roll.formula + (roll.spellDamage ?? []).map(p => '+' + p.formula).join('');
}

/** Player Core p. 406. The minimum applies to the hit, never the d20,
 * healing or separate persistent/splash rolls from the same spell window.
 * Older direct rolls have spellData but no explicit damage flag. */
export function hasAttackMinimum(formula: string, roll?: Pick<DiceRoll, 'damage' | 'spellData' | 'weaponData'>): boolean {
    if (roll?.weaponData && roll.damage) return true;
    const spell = roll?.spellData;
    return !!spell?.requiresAttackRoll && !spell.healingOnly && !!(roll?.damage || spell.damage === formula)
        && !/\b(?:persistent|splash|healing)\b/i.test(formula);
}

/** Split by position, even when the weapon and the spell roll the same die or deal the same damage type. */
export function splitSpellDamage(thrown: DiceRoll['rolls'], modifier: number, parts: DiceRoll['spellDamage']) {
    const extras: NonNullable<DiceRoll['typedExtras']> = [];
    let end = thrown.length;
    for (const part of [...(parts ?? [])].reverse()) {
        const parsed = parseDiceFormula(part.formula);
        const start = end - parsed.dice.length;
        const value = thrown.slice(start, end).reduce((n, d) => n + d.total, parsed.modifier);
        extras.unshift({ damageType: part.damageType, value: value * part.factor });
        modifier -= parsed.modifier;
        end = start;
    }
    // An imbued spell has its own damage roll. Apply one minimum across all
    // its types before multiplying, never one point per die or per type.
    if (parts?.length && !parts[0].nonAttack) {
        const total = extras.reduce((n, e) => n + e.value, 0);
        if (total <= 0) extras[0].value += parts[0].factor - total;
    }
    return { dice: parts?.length ? thrown.slice(0, end) : thrown, modifier, extras };
}

/**
 * Applies a 3D result to the roll list: only to the LAST roll and only if `accept3DResult` allows it (result of that roll's own throw).
 * `applied` is the final roll to publish, or null when the result was discarded (list unchanged, nothing to publish).
 */
export function applyThrowResult(rolls: DiceRoll[], throwRollId: string | null | undefined, rollResult: unknown): { rolls: DiceRoll[]; applied: DiceRoll | null } {
    // «Last» = the last roll of the dice window: a quiet roll (UX-02, GM tracker initiative) added while the dice fly is not that roll
    let index = rolls.length - 1;
    while (index >= 0 && rolls[index].quiet) index--;
    const lastRoll = rolls[index];
    const parsed = lastRoll ? parseDiceFormula(diceThrowFormula(lastRoll)) : { dice: [], modifier: 0 };
    if (!lastRoll || !accept3DResult(lastRoll, throwRollId, rollResult, parsed)) return { rolls, applied: null };
    const applied = recomputeRollFrom3DResults(lastRoll, rollResult, parsed);
    if (!applied) return { rolls, applied: null };
    return { rolls: [...rolls.slice(0, index), applied, ...rolls.slice(index + 1)], applied };
}

/**
 * The roll once the 3D dice have landed: dice results from the DiceBox groups, total recomputed from the formula, then the flags that
 * change the total after the dice (`halved`; `doubled`, with the last `undoubledDice` dice groups added after the doubling: the deadly /
 * fatal die of a critical hit). `parsed` is the parsed formula of the roll. Returns null if the 3D result has an unexpected shape.
 * Dice of the same size in one formula (fatal d12: "2d12+4+1d12") take their results in order, never the same ones twice.
 */
export function recomputeRollFrom3DResults(
    lastRoll: DiceRoll,
    rollResult: unknown,
    parsed: { dice: Array<{ count: number; sides: number }>; modifier: number }
): DiceRoll | null {
    if (!Array.isArray(rollResult) || rollResult.length === 0) return null;
    const { dice, modifier } = parsed;

    // Group results by die type (sides)
    const dieGroups = new Map<number, number[]>();
    for (const rollGroup of rollResult) {
        if (rollGroup && typeof rollGroup === 'object' && 'sides' in rollGroup && 'rolls' in rollGroup) {
            const sides = (rollGroup as { sides: number }).sides;
            const rolls: unknown = (rollGroup as { rolls: unknown }).rolls;
            if (Array.isArray(rolls)) {
                for (const die of rolls) {
                    if (die && typeof die === 'object' && 'value' in die) {
                        if (!dieGroups.has(sides)) dieGroups.set(sides, []);
                        dieGroups.get(sides)!.push((die as { value: number }).value);
                    }
                }
            }
        }
    }

    // Build roll results matching the original formula
    const thrown: DiceRoll['rolls'] = [];
    const taken = new Map<number, number>();
    for (const die of dice) {
        const from = taken.get(die.sides) ?? 0;
        const actualResults = (dieGroups.get(die.sides) || []).slice(from, from + die.count);
        taken.set(die.sides, from + die.count);
        thrown.push({ count: die.count, sides: die.sides, results: actualResults, total: actualResults.reduce((sum, r) => sum + r, 0) });
    }
    // Fortune / misfortune: the two d20 thrown become the kept one (the total and the critical flags read that one)
    const split = splitSpellDamage(thrown, modifier, lastRoll.spellDamage);
    const rollsWithTotal = applyRollTwice(split.dice, lastRoll.rollTwice);
    let total = rollsWithTotal.reduce((sum, die) => sum + die.total, 0);

    if (!lastRoll.rollTwiceCancelled && lastRoll.weaponData?.attackMinD20 && /^1d20/i.test(lastRoll.formula.replace(/\s+/g, ''))) {
        const before = rollsWithTotal.find(r => r.sides === 20)?.total ?? 0;
        floorSingleD20(rollsWithTotal, lastRoll.weaponData.attackMinD20);
        total += (rollsWithTotal.find(r => r.sides === 20)?.total ?? 0) - before;
    }

    total += split.modifier;
    if (lastRoll.halved) total = halvedTotal(total, rollsWithTotal, lastRoll.unhalvedDice);
    if (lastRoll.doubled) {
        const undoubled = lastRoll.undoubledDice ?? 0;
        const extra = undoubled > 0 ? rollsWithTotal.slice(-undoubled).reduce((sum, die) => sum + die.total, 0) : 0;
        total = multipliedTotal(total, extra + (lastRoll.undoubledFlat ?? 0), lastRoll.damageFactor ?? 2);
    } else if (hasAttackMinimum(lastRoll.formula, lastRoll)) total = minimumDamage(total);

    // Check for natural crit success/failure on d20 rolls
    let isCritSuccess = false;
    let isCritFailure = false;
    const d20Roll = rollsWithTotal.find(r => r.sides === 20);
    if (d20Roll && d20Roll.results.length === 1) {
        if (d20Roll.results[0] >= (lastRoll.critOnNatural ?? 20)) isCritSuccess = true;
        if (d20Roll.results[0] === 1) isCritFailure = true;
    }

    // The new dice have no outcome yet: an earlier degree (of the provisional roll) no longer applies
    const { outcomeDegree: _previous, ...rest } = lastRoll;
    void _previous;
    // Replace the provisional spell results, retaining any fixed typed bonuses.
    const typed = split.extras.length ? { typedExtras: [...(lastRoll.typedExtras ?? []).slice(0, -split.extras.length), ...split.extras] } : {};
    return { ...rest, ...typed, rolls: rollsWithTotal, total, isCritSuccess, isCritFailure, landed: true };
}
