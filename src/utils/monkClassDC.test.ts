import { describe, expect, it } from 'vitest';
import { calculateClassDC } from './classProficiency';
import { getClassIdByName } from '../data/classMetadata';
import type { Character } from '../types/character';

const monk = (level: number) => ({
    classId: getClassIdByName('Monk'), level,
    abilityScores: { str: 10, dex: 20, con: 10, int: 10, wis: 10, cha: 10 },
    classKeyAbility: 'dex', feats: [],
} as unknown as Character);

describe('Monk class DC', () => {
    it('is trained below 9, expert from 9 (Monk Expertise), master at 17', () => {
        expect(calculateClassDC(monk(8), ['str', 'dex'])!.value).toBe(10 + 5 + 8 + 2);
        expect(calculateClassDC(monk(10), ['str', 'dex'])!.value).toBe(10 + 5 + 10 + 4);
        expect(calculateClassDC(monk(17), ['str', 'dex'])!.value).toBe(10 + 5 + 17 + 6);
    });
});
