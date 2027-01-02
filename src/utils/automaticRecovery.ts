/**
 * «You automatically succeed at flat checks to recover from persistent bleed damage» (Ichthyosis Mutagen): a degree adjustment of the
 * recovery check that turns a failure into a success. persistentRecovery.ts shows that damage type as an automatic success.
 */
import type { Character } from '../types/character';
import { getActiveRules, type ActiveRule } from './activeRules';

/** A degree adjustment that turns a failed recovery check into a success: read here, never a row of the situational panel */
export const isAutomaticRecoveryRule = (rule: Record<string, unknown>): boolean =>
    rule.key === 'AdjustDegreeOfSuccess' && rule.selector === 'pd-recovery-check' && (rule.adjustment as { failure?: unknown } | undefined)?.failure === 'to-success';

export function automaticRecoveryRules(character: Character): ActiveRule[] {
    return getActiveRules(character, ['AdjustDegreeOfSuccess']).filter(ar => isAutomaticRecoveryRule(ar.rule as Record<string, unknown>));
}
