import { describe, expect, it } from 'vitest';
import { getConditions } from '../data';
import { getConditionSlug } from './conditionModifiers';
import { isBeneficialCondition } from './conditionClassification';

describe('isBeneficialCondition', () => {
    it('identifies the beneficial conditions available in the browser', () => {
        const beneficial = getConditions()
            .map(condition => getConditionSlug(condition.id))
            .filter(isBeneficialCondition)
            .sort();

        expect(beneficial).toEqual([
            'concealed', 'friendly', 'helpful', 'hidden',
            'invisible', 'quickened', 'undetected', 'unnoticed',
        ]);
    });

    it.each(['dying', 'frightened', 'off-guard', 'prone', 'hostile', 'observed', 'indifferent', 'fortunate', '', 'unknown'])(
        'does not mark harmful, neutral or unknown slug "%s" as beneficial',
        slug => expect(isBeneficialCondition(slug)).toBe(false),
    );
});
