import { describe, it, expect } from 'vitest';
import { classes } from '../data';
import { getStylishTricksIncreases, getStylishTricksSkills, setStylishTricksIncrease } from './swashbucklerStylishTricks';
import { recalculateCharacter } from './characterRecalculator';
import { migrateCharacter, type Character } from '../types';
import swashbucklerFixture from './__fixtures__/char-swashbuckler-L4.json';

const skillRank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency;

describe('Swashbuckler Stylish Tricks (extra skill increase at 3rd / 7th / 15th level)', () => {
    const c = migrateCharacter(structuredClone(swashbucklerFixture) as Parameters<typeof migrateCharacter>[0]);

    it('only allows Acrobatics and the style skill', () => {
        expect(c.classId).toBe(classes.find(k => k.name === 'Swashbuckler')!.id);
        expect(getStylishTricksSkills(c)).toEqual(['Acrobatics', 'Intimidation']);
    });

    it('the stored sheet has the extra increase spent on Acrobatics / style skill', () => {
        expect(c.swashbucklerStylishTricks?.[0]).toMatch(/^(Acrobatics|Intimidation)$/);
        expect(skillRank(c, 'Acrobatics')).toBe('expert');
        expect(skillRank(c, 'Intimidation')).toBe('expert');    });

    it('applies the extra increase from the 3rd level, keeps the pick below it (builder mode) and rejects other skills', () => {
        const picked = recalculateCharacter(setStylishTricksIncrease({ ...c, skillIncreases: {}, level: 3 }, 0, 'Intimidation'));
        expect(getStylishTricksIncreases(picked)).toEqual([{ skill: 'Intimidation', level: 3 }]);
        expect(skillRank(picked, 'Intimidation')).toBe('expert');
        const low = recalculateCharacter({ ...picked, level: 2 });
        expect(getStylishTricksIncreases(low)).toEqual([]);
        expect(skillRank(low, 'Intimidation')).toBe('trained');
        expect(getStylishTricksIncreases(setStylishTricksIncrease(picked, 0, 'Athletics'))).toEqual([]);
    });
});
