import { describe, it, expect } from 'vitest';
import { classes, getFeatById } from '../data';
import { getSlotFeats, checkSlotFeatPrerequisites } from './featOffers';
import { getStylishTricksIncreases, getStylishTricksSkills, setStylishTricksIncrease } from './swashbucklerStylishTricks';
import { recalculateCharacter } from './characterRecalculator';
import { migrateCharacter, type Character } from '../types';
import swashbucklerFixture from './__fixtures__/char-swashbuckler-L4.json';

const skillRank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency;

describe('Swashbuckler Stylish Tricks (extra skill increase at 3rd / 7th / 15th level)', () => {
    const c = migrateCharacter(structuredClone(swashbucklerFixture) as Parameters<typeof migrateCharacter>[0]);

    it('S1: Wit restricts only the three extra skill slots, including preselected feats', () => {
        const titan = getFeatById('KxaYlC50zzHysJj8')!;
        const allowed = ['cat-fall', 'group-impression'].map(id => getFeatById(id)!);
        const wit = { ...c, classSpecializationId: '4lGhbEjlEoGP4scl', skills: c.skills.map(s =>
            s.name === 'Athletics' ? { ...s, proficiency: 'trained' as const } : s) };
        for (const level of [3, 7, 15, 2]) {
            const character = { ...wit, level };
            const options = { slotCategory: 'skill' as const, category: 'skill' as const, character, level };
            const feats = [...allowed, titan];
            expect.soft(getSlotFeats(feats, options)).toEqual(level === 2 ? feats : allowed);
            expect.soft(checkSlotFeatPrerequisites(titan, character, character, options).met).toBe(level === 2);
            expect(getSlotFeats(feats, { ...options, category: 'general', slotCategory: 'general' })).toContain(titan);
        }
        for (const classSpecializationId of ['battledancer', 'braggart', 'fencer', 'gymnast', 'rascal', 'wit']) {
            const character = { ...wit, classSpecializationId, level: 3 };
            const offered = getSlotFeats([allowed[0], titan], { character, slotCategory: 'skill', category: 'skill', level: 3 });
            expect(offered).toEqual(classSpecializationId === 'gymnast' ? [allowed[0], titan] : [allowed[0]]);
        }
        const saved = { ...wit, feats: [{ featId: titan.rawId!, level: 3, source: 'skill' as const }] };
        const low = recalculateCharacter({ ...saved, level: 2 });
        expect(recalculateCharacter({ ...low, level: 3 }).feats).toContainEqual(saved.feats[0]);
    });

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
