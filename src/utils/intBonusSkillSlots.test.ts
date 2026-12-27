import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import { createEmptyCharacter } from '../types';
import { getIntBonusSkillSlots } from './recalcAbilitiesSkills';
import { recalculateCharacter } from './characterRecalculator';

function withInt(baseInt: number, levelUp: Record<number, Array<'int' | 'str'>>, level = 10): Character {
    const empty = createEmptyCharacter();
    return { ...empty, level, abilityBaseScores: { int: baseInt }, abilityBoosts: { ...empty.abilityBoosts, levelUp } } as Character;
}

describe('getIntBonusSkillSlots (half boosts at 18+ do not raise the modifier)', () => {
    it('gives a skill for a full boost below 18 and none for the half boost that follows', () => {
        const ch = withInt(16, { 5: ['int'], 10: ['int'] });
        expect(getIntBonusSkillSlots(ch, 5)).toBe(1); // 16 -> 18, modifier +3 -> +4
        expect(getIntBonusSkillSlots(ch, 10)).toBe(0); // 18 -> 19, modifier stays +4
    });
    it('gives the skill on the second half boost, when the modifier really rises', () => {
        const ch = withInt(18, { 5: ['int'], 10: ['int'] });
        expect(getIntBonusSkillSlots(ch, 5)).toBe(0); // 18 -> 19
        expect(getIntBonusSkillSlots(ch, 10)).toBe(1); // 19 -> 20, modifier +4 -> +5
    });
    it('is zero without an Intelligence boost at that level and at level 1', () => {
        const ch = withInt(10, { 5: ['str'] });
        expect(getIntBonusSkillSlots(ch, 5)).toBe(0);
        expect(getIntBonusSkillSlots(ch, 1)).toBe(0);
    });
    it('does not train the pick paid by a half boost, but keeps it stored', () => {
        const ch = recalculateCharacter({ ...withInt(18, { 5: ['int'] }, 5), intBonusSkills: { 5: ['Arcana'] } });
        expect(ch.intBonusSkills[5]).toEqual(['Arcana']);
        expect(ch.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('untrained');
        const full = recalculateCharacter({ ...withInt(16, { 5: ['int'] }, 5), intBonusSkills: { 5: ['Arcana'] } });
        expect(full.skills.find(s => s.name === 'Arcana')?.proficiency).toBe('trained');
    });
});
