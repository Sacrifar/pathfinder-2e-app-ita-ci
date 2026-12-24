import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { en } from '../i18n/en';
import { getFeatPlanChoices } from './featPlanChoices';
import { featHasPlanChildren } from './featPlanChoicePreview';
import { recalculateCharacter } from './characterRecalculator';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = { language: 'en', t: key => (en as Record<string, string>)[key] || key, getName: entity => entity.name };
const withFeats = (feats: Character['feats']): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 4, feats,
});

describe('getFeatPlanChoices onlyEntryIndex', () => {
    const character = withFeats([
        { featId: 'natural-skill', level: 1, source: 'ancestry', slotType: 'ancestry' },
        { featId: 'assurance', level: 2, source: 'skill', slotType: 'skill' },
        { featId: 'additional-lore', level: 3, source: 'general', slotType: 'general' },
    ]);
    const ids = (slots: ReturnType<typeof getFeatPlanChoices>) => slots.map(s => `${s.id}|${s.options.length}|${s.value}`);

    it('restricted to one entry = the full plan filtered on that entry (same ids, options and values)', () => {
        const full = getFeatPlanChoices(character, labels);
        expect(full.length).toBeGreaterThan(0);
        character.feats.forEach((_, index) => {
            const only = getFeatPlanChoices(character, labels, index);
            expect(ids(only)).toEqual(ids(full.filter(s => s.parentId === `feat-${index}`)));
        });
    });
    it('featHasPlanChildren: a feat with a choice is true, one without is false; owned or not', () => {
        const base = withFeats([]);
        expect(featHasPlanChildren('natural-skill', base, labels)).toBe(true);
        expect(featHasPlanChildren('toughness', base, labels)).toBe(false);
        expect(featHasPlanChildren('natural-skill', character, labels)).toBe(true);
    });
});
