/**
 * Flat bonus to PERSISTENT damage of a type (Burn It!: «a +1 status bonus to any persistent fire damage you deal»): never in the direct damage (recalcModifiers
 * `isPersistentOrSplashFlatDamage`), it is added to the persistent roll itself, once: on the normal button, and on the critical / triple ones BEFORE the multiplication
 * (dice + bonus, then ×2 / ×3), never on a type the rule does not name. Status bonuses of the same slug do not stack: the highest applies.
 */
import type { Character } from '../types';
import { buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, getActiveRules } from './activeRules';

/** The bonus to persistent damage of this type (0 when none) */
export function getPersistentDamageBonus(character: Character, damageType: string): number {
    return persistentBonusFromRules(character, getActiveRules(character, ['FlatModifier']), damageType);
}

/** The same from a given list of active rules (the sheet's facts decide each predicate) */
export function persistentBonusFromRules(character: Character, rules: ReadonlyArray<{ rule: Record<string, unknown>; selections?: unknown }>, damageType: string): number {
    let best = 0;
    const facts = buildSheetFacts(character);
    for (const ar of rules as ReturnType<typeof getActiveRules>) {
        const rule = ar.rule;
        if (rule.damageCategory !== 'persistent' || typeof rule.damageType !== 'string') continue;
        if (rule.damageType.toLowerCase() !== damageType.toLowerCase()) continue;
        // A rule whose predicate does not hold on the sheet now (Relentless Reaction: only with Retributive Strike) gives nothing
        if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        const selectors = [rule.selector, (rule as { selectors?: unknown }).selectors].flat().filter((s): s is string => typeof s === 'string');
        if (!selectors.includes('damage') && !selectors.includes('strike-damage') && !selectors.includes('spell-damage')) continue;
        const value = typeof rule.value === 'number' || typeof rule.value === 'string' ? evaluateRuleNumber(rule.value as string | number, character, ar.selections) : undefined;
        if (typeof value === 'number' && value > best) best = value;
    }
    return best;
}

/** «2d4» + 1 → «2d4+1» (a plain number «4» → «5»); no bonus: the formula as it is */
export function addPersistentBonus(formula: string, bonus: number): string {
    if (!bonus) return formula;
    if (/^\d+$/.test(formula.trim())) return String(parseInt(formula, 10) + bonus);
    return `${formula}+${bonus}`;
}

/** A spell's damage formula («2d6 fire + 2d4 persistent fire»): the bonus goes into each persistent piece; null / undefined / a formula without one stay as they are */
export function withPersistentBonuses<T extends string | null | undefined>(character: Character, damage: T): T {
    if (!damage || !/\bpersistent\b/i.test(damage)) return damage;
    return damage.split(/\s+\+\s+/).map(part => addPersistentBonusToDamageText(character, part)).join(' + ') as T;
}

/** A spell's persistent line («2d6 persistent fire») with the character's bonus for that type in its formula */
export function addPersistentBonusToDamageText(character: Character, damage: string): string {
    const m = /^(\S+)\s+persistent\s+([a-z]+)\b/i.exec(damage.trim());
    if (!m) return damage;
    const bonus = getPersistentDamageBonus(character, m[2]);
    return bonus ? damage.replace(m[1], addPersistentBonus(m[1], bonus)) : damage;
}
