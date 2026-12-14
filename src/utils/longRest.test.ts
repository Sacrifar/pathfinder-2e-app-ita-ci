import { describe, it, expect } from 'vitest';
import { calculateLongRestHealing, applyLongRestHP, applyLongRestToHitPoints, expireTemporaryBuffs } from './longRest';
import { applyLongRestToConditions } from './conditionModifiers';

describe('long rest', () => {
    it('heals Con mod x level, min 1 x level', () => {
        expect(calculateLongRestHealing(16, 5)).toBe(15);
        expect(calculateLongRestHealing(8, 5)).toBe(5);
        expect(calculateLongRestHealing(10, 3)).toBe(3);
    });
    it('caps at max HP', () => {
        expect(applyLongRestHP(40, 45, 16, 5)).toBe(45);
        expect(applyLongRestHP(10, 45, 16, 5)).toBe(25);
    });
    it('keeps temporary HP on a long rest', () => {
        expect(applyLongRestToHitPoints({ current: 10, max: 45, temporary: 7 }, 16, 5)).toEqual({ current: 25, max: 45, temporary: 7 });
        expect(applyLongRestToHitPoints({ current: 10, max: 45 }, 16, 5).temporary).toBe(0);
    });
    it('expires buffs with a duration only', () => {
        const r = expireTemporaryBuffs([{ duration: 10 }, { duration: undefined }]);
        expect(r).toHaveLength(1);
    });
    it('reduces drained/doomed', () => {
        const r = applyLongRestToConditions([{ id: 'drained', value: 2 }, { id: 'doomed', value: 1 }]);
        expect(r).toEqual([{ id: 'drained', value: 1 }]);
    });
});
