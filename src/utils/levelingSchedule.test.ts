import { describe, expect, it } from 'vitest';
import { getAllFeatSlotsUpToLevel } from './levelingSchedule';
import { getClassIdByName } from '../data/classMetadata';

const skillLevels = (classId?: string) => getAllFeatSlotsUpToLevel(20, undefined, classId).filter(s => s.type === 'skill').map(s => s.level);

describe('feat schedule per class', () => {
    it('Rogue gets a skill feat at level 1 and every level', () => {
        expect(skillLevels(getClassIdByName('Rogue')!)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    });
    it('other classes keep skill feats at even levels', () => {
        expect(skillLevels(getClassIdByName('Fighter')!)).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
        expect(skillLevels()).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
    });
});
