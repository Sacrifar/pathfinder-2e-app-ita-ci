/**
 * Leaf module of the rule-value helpers (no import of activeRules / classFeatureChoices / customEffects): resolving a
 * `{item|flags.system.rulesSelections.<flag>}` reference, evaluating a rule `value` as a number, and the "worn / invested"
 * check. They live here (and are re-exported by activeRules.ts, so existing imports keep working) because customEffects.ts
 * needs them while activeRules.ts sits in a long import cycle (activeRules -> classFeatureChoices -> graveSpellEffects ->
 * innateSpellStats -> customEffects): importing them from here keeps customEffects out of that cycle (audit L8, BF9).
 */

import type { Character } from '../types';
import { evaluateFormula, buildCharacterContext } from './formulaEvaluator';
import { defaultChoiceFlag } from './choiceFlag';

/** Parts of a rule that only name it: a reference there changes nothing (Sprite's Spark takes its label from the pick) */
const RULE_NAME_KEYS = new Set(['label', 'img', 'text', 'title', 'prompt']);

/**
 * A rule that reads ChoiceSet picks of its OWN feat (`{item|flags…rulesSelections.<flag>}` in a selector, a type, a predicate, a damage
 * type…) none of which the sheet holds yet: it has no target, so it neither applies nor shows. One pick is enough when a rule reads two
 * (Mated Birds in Paired Flight: the second ikon has a box only in the «pair» mode). Picks of the daily preparations
 * (RollOption suboptions, with their defaults) and `{actor|…}` references are not ChoiceSet picks and do not count.
 */
export function featRuleAwaitsPick(rule: unknown, feat: { name: string; rules?: unknown } | undefined, selections: Record<string, unknown>): boolean {
    if (!feat || !Array.isArray(feat.rules)) return false;
    const ownFlags = new Set((feat.rules as Array<{ key?: string; flag?: unknown }>)
        .filter(r => r?.key === 'ChoiceSet')
        .map(r => (typeof r.flag === 'string' ? r.flag : defaultChoiceFlag(feat.name))));
    if (ownFlags.size === 0) return false;
    const text = JSON.stringify(rule, (key, value) => (RULE_NAME_KEYS.has(key) ? undefined : value));
    const own = [...(text ?? '').matchAll(/\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([\w.-]+)\}/g)].filter(([, path]) => ownFlags.has(path.split('.')[0]));
    return own.length > 0 && own.every(([reference]) => {
        const picked = resolveSelectionRef(reference, selections);
        return picked === undefined || picked === '' || (typeof picked === 'string' && picked.includes('{'));
    });
}

export function isItemActive(item: { worn?: boolean; invested?: boolean }, traits: string[] | undefined): boolean {
    if (!item.worn && !item.invested) return false;
    // Items with the invested trait only work while invested
    if ((traits || []).some(t => t.toLowerCase() === 'invested') && !item.invested) return false;
    return true;
}

/**
 * The rules of a piece of gear that work where this copy is: all of them in use (`isItemActive`); only carried (stowed included), those whose text
 * asks no more than that (`sheetCarry: 'carried'`, errataSystem GEAR_CARRY_RULES), never for an item with the invested trait that is not invested.
 */
export function gearRulesWhereItIs<R extends object>(item: { worn?: boolean; invested?: boolean }, gear: { rules?: R[]; traits?: string[] }): R[] {
    const rules = gear.rules ?? [];
    if (isItemActive(item, gear.traits)) return rules;
    if (!item.invested && (gear.traits || []).some(t => t.toLowerCase() === 'invested')) return [];
    return rules.filter(rule => (rule as { sheetCarry?: unknown }).sheetCarry === 'carried');
}

export const SELECTION_REF = /^\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([\w.-]+)\}$/;

/**
 * Resolve `{item|flags.system.rulesSelections.<flag>[.<prop>]}` against the source's
 * ChoiceSet selections. Other strings are returned unchanged; an unmade choice gives undefined.
 */
export function resolveSelectionRef(value: unknown, selections: Record<string, unknown>): unknown {
    if (typeof value !== 'string') return value;
    const m = value.match(SELECTION_REF);
    if (!m) return value;
    const [flag, ...props] = m[1].split('.');
    let v: unknown = selections[flag];
    for (const prop of props) v = v && typeof v === 'object' ? (v as Record<string, unknown>)[prop] : undefined;
    return v;
}

/**
 * Numeric value of a rule `value`/`range`: numbers, numeric strings and formulas
 * (`@actor.level`, `@actor.system.movement.speeds.land.value`, ternary/max/floor).
 * Returns undefined when the value can't be resolved (unmade choice, non-numeric).
 */
export function evaluateRuleNumber(
    value: unknown,
    character: Character,
    selections: Record<string, unknown> = {},
    extra: { speeds?: Record<string, number>; flags?: Record<string, unknown>; timesTaken?: number } = {}
): number | undefined {
    const v = resolveSelectionRef(value, selections);
    if (typeof v === 'number') return v;
    if (typeof v !== 'string' || v.trim() === '' || v.includes('{')) return undefined;
    const n = Number(v);
    if (!isNaN(n)) return n;
    // Plain strings ("elf", "fire", "animal-companion") are not formulas: no number to give.
    if (!/[@(]/.test(v) && !/^[\d+\-*/%.\s]+$/.test(v)) return undefined;
    const context = buildCharacterContext(character, { selections, speeds: extra.speeds, flags: extra.flags, timesTaken: extra.timesTaken ?? 1 });
    const r = Number(evaluateFormula(v, context));
    return isNaN(r) ? undefined : r;
}
