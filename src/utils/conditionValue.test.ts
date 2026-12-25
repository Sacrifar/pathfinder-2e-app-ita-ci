import { describe, it, expect } from 'vitest';
import { resolveConditionValue } from './conditionValue';

describe('resolveConditionValue', () => {
    it('ignores value for non-valued conditions', () => expect(resolveConditionValue(false, 3)).toBeUndefined());
    it('uses chosen value', () => expect(resolveConditionValue(true, 3)).toBe(3));
    it('defaults to 1 and clamps', () => {
        expect(resolveConditionValue(true)).toBe(1);
        expect(resolveConditionValue(true, 0)).toBe(1);
        expect(resolveConditionValue(true, 99)).toBe(9);
        expect(resolveConditionValue(true, NaN)).toBe(1);
    });
});
