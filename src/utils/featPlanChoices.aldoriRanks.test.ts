import { describe, expect, it, vi } from 'vitest';
import { recalculateCharacter } from './characterRecalculator';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = {
    language: 'it',
    t: key => italian[key] || en[key] || key,
    getName: entity => entity.nameIt || entity.name,
};

const build = (extra: Partial<ReturnType<typeof createEmptyCharacter>> = {}) => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 4,
    feats: [{ featId: 'aldori-duelist-dedication', level: 2, source: 'class' as const }],
    ...extra,
});

describe('Aldori Duelist Dedication: Acrobatics / Athletics choice', () => {
    it('scelta ancora aperta: non valuta un grado non disponibile', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        try {
            const c = recalculateCharacter(build());
            getFeatPlanChoices(c, labels);
            expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('rulesSelections.skill.rank'));
        } finally { warn.mockRestore(); }
    });
    it('offers each skill once (not four options with repeated labels)', () => {
        const slot = getFeatPlanChoices(build(), labels).find(s => s.options.some(o => /slug/.test(o.value)));
        expect(slot).toBeDefined();
        const names = slot!.options.map(o => o.label);
        expect(names).toEqual(['Acrobazia', 'Atletica']);
        expect(new Set(names).size).toBe(names.length);
    });
});

describe('class trait tags', () => {
    it('Exemplar has an Italian class tag', async () => {
        const { traitNameIt } = await import('./traitLabel');
        expect(traitNameIt('exemplar')).toBe('Esemplare');
    });
});
