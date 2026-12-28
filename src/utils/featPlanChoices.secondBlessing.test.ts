import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

// QA n252: le opzioni di Second Blessing erano in inglese («Blessed Armament»); i nomi sono quelli del modale delle benedizioni.
beforeAll(async () => { await loadContentTranslations(); });
const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
});
const champion = (): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Champion')!, level: 8,
    feats: [{ featId: 'second-blessing', level: 8, source: 'class' as const, slotType: 'class' as const, choices: [] }],
} as Character);

describe('Second Blessing (Campione)', () => {
    const optionLabels = (language: 'en' | 'it') => getFeatPlanChoices(champion(), labels(language)).flatMap(s => s.options.map(o => o.label));

    it('in italiano le tre benedizioni hanno i nomi del modale', () => {
        const names = optionLabels('it');
        expect(names).toEqual(expect.arrayContaining(['Armamento Benedetto', 'Scudo Benedetto', 'Rapidità Benedetta']));
        expect(names.join('|')).not.toMatch(/Blessed/);
    });

    it('in inglese restano i nomi inglesi', () => {
        expect(optionLabels('en')).toEqual(expect.arrayContaining(['Blessed Armament', 'Blessed Shield', 'Blessed Swiftness']));
    });
});
