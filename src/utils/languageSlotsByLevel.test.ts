import { describe, it, expect } from 'vitest';
import horatioFixture from './__fixtures__/char-investigator-L20.json';
import { migrateCharacter } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { getLanguageChoices } from './recalcMovementSenses';

describe('language slots by level (Horatio: Human, Int 22, Multilingual at 3, Society legendary at 20)', () => {
    const c: any = migrateCharacter(structuredClone(horatioFixture) as Parameters<typeof migrateCharacter>[0]);

    it('current level counts Int, Human, Multilingual and the legendary Society bonus', () => {
        expect(c.level).toBe(20);
        expect(getLanguageChoices(c).totalSlots).toBe(11);
    });

    it('past levels do not anticipate the Society rank gained later', () => {
        const at5 = getLanguageChoices(c, 5);
        expect(at5.totalSlots).toBe(7); // Int 19 (+4) + Human 1 + Multilingual 2
        expect(at5.fixedLanguages).toEqual(['Common']);
        // Before Multilingual: Human 1 + Int 16 (+3), the score the sheet has at 2nd level (18 only with the boost of the 5th)
        const at2 = recalculateCharacter({ ...c, level: 2 });
        expect(at2.abilityScores.int).toBe(16);
        expect(getLanguageChoices(at2).totalSlots).toBe(4);
        expect(getLanguageChoices(c, 2).totalSlots).toBe(4);
    });

    it('slot count never decreases going up and ends at the current total', () => {
        const totals = Array.from({ length: 20 }, (_, i) => getLanguageChoices(c, i + 1).totalSlots);
        for (let i = 1; i < totals.length; i++) expect(totals[i]).toBeGreaterThanOrEqual(totals[i - 1]);
        expect(totals[19]).toBe(11);
    });
});
