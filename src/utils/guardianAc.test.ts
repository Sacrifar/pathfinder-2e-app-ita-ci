import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getArmor } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getAC } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';

const guardian = classes.find(c => c.name === 'Guardian')!;
const fullPlate = () => getArmor().find(a => a.name === 'Full Plate')!;
const build = (level: number): Character => {
    const fp = fullPlate();
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: guardian.id, level, equippedArmor: fp.id,
        abilityScores: { str: 18, dex: 16, con: 14, int: 10, wis: 12, cha: 10 },
        armorClass: { base: 10, proficiency: 'trained', itemBonus: 0, acBonus: fp.acBonus, dexCap: fp.dexCap },
    } as Character);
};

// Battlecry! Guardian: unbreakable expertise (L5, medium/heavy expert), unbreakable mastery (L11, master).
describe('Guardian AC with Full Plate', () => {
    it('L11: 10 + level 11 + master 6 + armor 6 + Dex cap 0 = 33 (the check/speed penalties do not touch AC)', () => {
        const c = build(11);
        expect(c.armorClass.proficiency).toBe('master');
        expect(getAC(c, calculateConditionPenalties([]))).toBe(33);
    });
    it('L5 expert = 10 + 5 + 4 + 6 = 25; L4 trained = 10 + 4 + 2 + 6 = 22', () => {
        expect(getAC(build(5), calculateConditionPenalties([]))).toBe(25);
        expect(getAC(build(4), calculateConditionPenalties([]))).toBe(22);
    });
});
