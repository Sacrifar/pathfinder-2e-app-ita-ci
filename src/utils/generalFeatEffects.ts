/**
 * Sheet stats that only exist as ActiveEffectLike paths in the game data and had no model field:
 * dying limit (Diehard), recovery check DC (Toughness), rest healing multiplier (Fast Recovery),
 * invested items limit (Incredible Investiture, Thaumaturge's Investiture) and void healing (Revenant).
 * Computed from the active rules (ancestry, heritage, background, feats up to the character level, worn gear)
 * so feats are found by slug or Foundry id alike. Hefty Hauler (Bulk limits) is read by `getBulkLimitAddends`.
 */

import type { Character, GeneralFeatStats } from '../types';
import { getActiveRules, getReachedClassFeatures, buildSheetFacts, evaluateSheetPredicate, evaluateRuleNumber } from './activeRules';
import { evaluateFormula, type FormulaContext } from './formulaEvaluator';
import { getAbilityModifier } from './pf2e-math';

export const DEFAULT_DYING_MAX = 4;
export const DEFAULT_INVESTITURE_MAX = 10;
/** Base of the recovery check DC (10 + dying value) before any ActiveEffectLike rule. */
export const BASE_RECOVERY_DC = 10;

/** Foundry AELike priorities: multiply, then add/subtract, then downgrade, upgrade and override (an explicit `priority` wins). */
const MODE_PRIORITY: Record<string, number> = { multiply: 10, add: 20, subtract: 20, downgrade: 30, upgrade: 40, override: 50 };

export function defaultGeneralFeatStats(): GeneralFeatStats {
    return { dyingMax: DEFAULT_DYING_MAX, recoveryDcModifier: 0, restHealingMultiplier: 1, investitureMax: DEFAULT_INVESTITURE_MAX, negativeHealing: false };
}

type Mode = 'add' | 'subtract' | 'multiply' | 'upgrade' | 'downgrade' | 'override';

function combine(mode: string | undefined, current: number, value: number): number {
    switch (mode as Mode) {
        case 'add': return current + value;
        case 'subtract': return current - value;
        case 'multiply': return current * value;
        case 'upgrade': return Math.max(current, value);
        case 'downgrade': return Math.min(current, value);
        case 'override': return value;
        default: return current;
    }
}

/** Formula value with `@actor.system.abilities.<x>.mod` available (Thaumaturge's Investiture reads the Charisma modifier). */
function ruleNumber(value: unknown, character: Character): number | undefined {
    // evaluateRuleNumber has no abilities in context, so an ability formula would evaluate with a 0 modifier
    if (typeof value !== 'string' || !value.includes('abilities.')) return evaluateRuleNumber(value, character);
    const abilities = Object.fromEntries((['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map(a => {
        const score = character.abilityScores?.[a] ?? 10;
        return [a, { mod: getAbilityModifier(score), value: score }];
    }));
    const n = Number(evaluateFormula(value, { actor: { level: character.level, abilities, system: { abilities } } } as FormulaContext));
    return isNaN(n) ? undefined : n;
}

/** ActiveEffectLike rules of the character in Foundry's application order (priority, then declaration order). */
function orderedActiveEffectRules(character: Character): Array<Record<string, unknown>> {
    const priorityOf = (rule: Record<string, unknown>): number =>
        typeof rule.priority === 'number' ? rule.priority : MODE_PRIORITY[String(rule.mode)] ?? 20;
    return getActiveRules(character, ['ActiveEffectLike'])
        .map((entry, index) => ({ rule: entry.rule as Record<string, unknown>, index }))
        .sort((a, b) => priorityOf(a.rule) - priorityOf(b.rule) || a.index - b.index)
        .map(x => x.rule);
}

/** Nine Lives (Catfolk): `subtract @actor.conditions.dying.badge.value` on the recovery DC. */
function isDyingBadgeRecoveryRule(rule: Record<string, unknown>): boolean {
    return rule.path === 'system.attributes.dying.recoveryDC' && rule.mode === 'subtract'
        && typeof rule.value === 'string' && rule.value.includes('conditions.dying.badge.value');
}

export function computeGeneralFeatStats(character: Character): GeneralFeatStats {
    const stats = defaultGeneralFeatStats();
    const facts = buildSheetFacts(character);
    // recovery DC rules are absolute (Defy Death `downgrade` 9, Toughness `subtract` 1): fold them over the real base of 10, not over a 0 delta
    let recoveryDc = BASE_RECOVERY_DC;
    for (const rule of orderedActiveEffectRules(character)) {
        const path = rule.path;
        if (typeof path !== 'string') continue;
        // Nine Lives (Catfolk): `subtract @actor.conditions.dying.badge.value` while dying = the dying value isn't added to the DC.
        // The rule depends on the dying value of the moment the check is made (it has no fixed number), so it is a flag read by getRecoveryCheckDC,
        // which folds the rules again in Foundry's order (the subtraction comes before any `downgrade`).
        if (isDyingBadgeRecoveryRule(rule)) {
            stats.recoveryIgnoresDying = true;
            continue;
        }
        if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        if (path === 'system.attributes.hp.negativeHealing') {
            if (rule.value === true && rule.mode === 'override') stats.negativeHealing = true;
            continue;
        }
        const mode = rule.mode as string | undefined;
        // Only evaluate formulas this reader owns. Skill choices need their own selection context.
        const apply = (current: number) => {
            const v = ruleNumber(rule.value, character);
            return v === undefined ? current : combine(mode, current, v);
        };
        if (path === 'system.attributes.dying.max') stats.dyingMax = apply(stats.dyingMax);
        else if (path === 'system.attributes.dying.recoveryDC') recoveryDc = apply(recoveryDc);
        else if (path === 'system.attributes.hp.recoveryMultiplier') stats.restHealingMultiplier = apply(stats.restHealingMultiplier);
        else if (path === 'system.attributes.hp.recoveryAddend') stats.restHealingAddend = apply(stats.restHealingAddend ?? 0);
        else if (path === 'system.resources.investiture.max') stats.investitureMax = apply(stats.investitureMax);
    }
    // Tough to Kill (Guardian) grants the Diehard general feat (dying 5), also when the feat is not in the list
    if (getReachedClassFeatures(character).some(f => f.slug === 'tough-to-kill')) stats.dyingMax = Math.max(stats.dyingMax, 5);
    stats.recoveryDcModifier = recoveryDc - BASE_RECOVERY_DC;
    return stats;
}

/** Recalculation step: store the stats on the character. */
export function applyGeneralFeatEffects(character: Character): Character {
    return { ...character, generalStats: computeGeneralFeatStats(character) };
}

/** Stats of a character that was never recalculated: the defaults. */
export function getGeneralFeatStats(character: Character): GeneralFeatStats {
    return character.generalStats ?? defaultGeneralFeatStats();
}

/** Recovery check DC for a given dying value (10 + dying, adjusted by Toughness / Defy Death / Mountain's Stoutness). */
export function getRecoveryCheckDC(character: Character, dyingValue: number): number {
    const stats = getGeneralFeatStats(character);
    if (!stats.recoveryIgnoresDying) return BASE_RECOVERY_DC + dyingValue + stats.recoveryDcModifier;
    // Nine Lives: Foundry subtracts the dying value from the sheet DC (priority 20, like add/subtract) BEFORE the downgrades (30)
    // of Defy Death / Mountain's Stoutness, and the check then adds the dying value back: fold the rules again for this dying value.
    const facts = buildSheetFacts(character);
    let recoveryDc = BASE_RECOVERY_DC;
    for (const rule of orderedActiveEffectRules(character)) {
        if (rule.path !== 'system.attributes.dying.recoveryDC') continue;
        if (isDyingBadgeRecoveryRule(rule)) { recoveryDc = combine('subtract', recoveryDc, dyingValue); continue; }
        if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        const v = ruleNumber(rule.value, character);
        if (v !== undefined) recoveryDc = combine(rule.mode as string | undefined, recoveryDc, v);
    }
    return recoveryDc + dyingValue;
}
