/**
 * The modifiers that count on a statistic. With `beforeCircumstanceAndStatus` the circumstance and status ones are left out, bonuses and
 * penalties alike: a pet or familiar uses its owner's AC and save modifiers "before applying circumstance or status bonuses or penalties"
 * (Player Core p. 259). Item and untyped modifiers stay.
 */
import type { BonusType } from '../types/character';
import type { ConditionPenaltyParts } from './conditionModifiers';

export interface BeforeCircumstanceAndStatus {
    beforeCircumstanceAndStatus?: boolean;
}

export function modifierPool<T extends { type: BonusType }>(
    buffs: T[] | undefined,
    penalty: ConditionPenaltyParts,
    options?: BeforeCircumstanceAndStatus
): { buffs: T[] | undefined; penalty: ConditionPenaltyParts } {
    if (!options?.beforeCircumstanceAndStatus) return { buffs, penalty };
    return {
        buffs: buffs?.filter(b => b.type !== 'circumstance' && b.type !== 'status'),
        penalty: { status: 0, other: 0, untyped: penalty.untyped },
    };
}
