import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = { language: 'en', t: key => en[key] || key, getName: entity => entity.name };

// Rogue Dedication taken at level 2 grants a skill feat: it can never be above level 2, whatever the current level.
const withRogueDedication = (level: number): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
    feats: [{ featId: 'rogue-dedication', level: 2, source: 'class' as const, slotType: 'class' as const }],
} as Character);

const skillFeatOptions = (character: Character) =>
    getFeatPlanChoices(character, labels).find(s => s.id.includes('skillFeat'))?.options.map(o => o.value) ?? [];

describe('Sub-choices of a feat: options bounded by the level of the slot, not the current level', () => {
    it('Rogue Dedication taken at level 2, character at level 10: no skill feat above level 2', () => {
        const options = skillFeatOptions(withRogueDedication(10));
        expect(options.length).toBeGreaterThan(0);
        expect(options.filter(id => (getFeatById(id)?.level ?? 99) > 2)).toEqual([]);
    });

    it('lowering to level 2 and raising again leaves the options unchanged', () => {
        const at10 = skillFeatOptions(withRogueDedication(10));
        const at2 = skillFeatOptions(withRogueDedication(2));
        expect(at2).toEqual(at10);
        expect(skillFeatOptions(withRogueDedication(10))).toEqual(at10);
    });

    it('a saved pick is kept when the character level changes', () => {
        const pick = skillFeatOptions(withRogueDedication(2))[0];
        expect(pick).toBeTruthy();
        const saved = setFeatPlanChoice(withRogueDedication(2), 0, 'skillFeat', pick);
        for (const level of [2, 6, 10, 2]) {
            const slot = getFeatPlanChoices({ ...saved, level }, labels).find(s => s.id.includes('skillFeat'));
            expect(slot?.value).toBe(pick);
        }
    });
});
