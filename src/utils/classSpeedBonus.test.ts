import { describe, expect, it } from 'vitest';
import { getClassSpeedBonus, getIncredibleMovementBonus } from './classSpeedBonus';
import { getClassIdByName } from '../data/classMetadata';

describe('Monk Incredible Movement', () => {
    it('follows 10 ft at 3, +5 per 4 levels', () => {
        expect([1, 2, 3, 6, 7, 10, 11, 15, 19].map(getIncredibleMovementBonus)).toEqual([0, 0, 10, 10, 15, 15, 20, 25, 30]);
    });
    it('applies only to unarmored monks', () => {
        const monk = { classId: getClassIdByName('Monk') as string, level: 10 };
        expect(getClassSpeedBonus(monk, false)).toBe(15);
        expect(getClassSpeedBonus(monk, true)).toBe(0);
        expect(getClassSpeedBonus({ classId: getClassIdByName('Fighter') as string, level: 10 }, false)).toBe(0);
    });
});
