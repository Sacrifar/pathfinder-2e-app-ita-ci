import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSessionCharacterStats } from './gmSessionCharacter';

describe('session character values', () => {
    const character = () => ({
        ...createEmptyCharacter(),
        name: 'Fighter',
        level: 3,
        classId: getClassIdByName('Fighter')!,
        classKeyAbility: 'str' as const,
        classDCProficiency: 'trained' as const,
        abilityScores: { str: 18, dex: 16, con: 14, int: 10, wis: 12, cha: 10 },
        armorClass: { base: 10, proficiency: 'trained' as const, itemBonus: 0 },
        saves: { fortitude: 'trained' as const, reflex: 'expert' as const, will: 'trained' as const },
        conditions: [{ id: 'frightened', value: 1 }],
    });
    it('a sheet without a name publishes an empty name (FL-A3): the reader translates it; a named one its own name', () => {
        expect(getSessionCharacterStats({ ...character(), name: '  ' }).characterName).toBe('');
        expect(getSessionCharacterStats({ ...character(), name: '' }).characterName).toBe('');
        expect(getSessionCharacterStats(character()).characterName).toBe('Fighter');
    });
    it('publishes Dexterity, AC, class DC and save DCs including conditions', () => {
        const c = character();
        const stats = getSessionCharacterStats(c);
        expect(stats).toMatchObject({ dex: 3, ac: 17, fortitudeDC: 16, reflexDC: 19, willDC: 15 });
        expect(stats.classDC[0]).toEqual({ classType: 'Fighter', value: 18 });
        expect(c.conditions).toEqual([{ id: 'frightened', value: 1 }]);
    });
    it('publishes the character level (the GM derives the party level from it)', () => {
        expect(getSessionCharacterStats(character()).level).toBe(3);
        expect(getSessionCharacterStats({ ...character(), level: 7 }).level).toBe(7);
    });
    it('reflects changed sheet values and proficiency-without-level', () => {
        const c = character();
        const stats = getSessionCharacterStats({ ...c, variantRules: { ...c.variantRules!, proficiencyWithoutLevel: true } });
        expect(stats).toMatchObject({ dex: 3, ac: 14, fortitudeDC: 13, reflexDC: 16, willDC: 12 });
        expect(stats.classDC[0].value).toBe(15);
    });
});
