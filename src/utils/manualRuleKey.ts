/**
 * Keys of the rules the player confirms by hand (`character.activeToggles`), in a leaf module (type imports only): the stored-sheet
 * migration reads them without depending on activeRules.ts and its import cycles. activeRules.ts re-exports them.
 */
import type { RuleSource, FoundryRuleElement } from './activeRules';

/** Prefix of the `activeToggles` entries that confirm one rule whose predicate the sheet cannot decide (target, roll context). */
export const MANUAL_RULE_PREFIX = 'rule:';

/** Stable key of a rule for `activeToggles` (source + a hash of what the rule says): survives reordering of the rule list. */
export function manualRuleKey(source: RuleSource, rule: FoundryRuleElement): string {
    // The AdjustStrike rules of one source that wait for the same condition (Ghost Hunter: the rune and the trait, both `target:trait:incorporeal`) are ONE confirmation
    const text = rule.key === 'AdjustStrike' ? JSON.stringify([rule.key, rule.predicate]) : JSON.stringify([rule.key, rule.type, rule.selector, rule.value, rule.predicate]);
    let h = 5381;
    for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
    return `${MANUAL_RULE_PREFIX}${source.kind}:${source.id}:${String(rule.key)}:${h.toString(36)}`;
}
