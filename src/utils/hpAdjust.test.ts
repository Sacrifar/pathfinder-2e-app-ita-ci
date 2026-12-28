import { describe, expect, it } from 'vitest';
import { applyHPDelta } from './hpAdjust';

describe('applyHPDelta', () => {
    it('lets temporary HP absorb damage first', () => {
        expect(applyHPDelta({ current: 20, max: 30, temporary: 5 }, -8)).toEqual({ current: 17, temporary: 0 });
        expect(applyHPDelta({ current: 20, max: 30, temporary: 5 }, -3)).toEqual({ current: 20, temporary: 2 });
    });
    it('caps healing at max and damage at zero', () => {
        expect(applyHPDelta({ current: 28, max: 30, temporary: 0 }, 10).current).toBe(30);
        expect(applyHPDelta({ current: 4, max: 30, temporary: 0 }, -10).current).toBe(0);
    });
});
