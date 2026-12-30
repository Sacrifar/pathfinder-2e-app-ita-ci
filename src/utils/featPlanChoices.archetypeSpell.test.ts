import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { loadContentTranslations } from '../data/i18n';
import { getContentNameIt } from '../data/translations';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    getName: entity => language === 'it' ? (getContentNameIt('spell', entity.name) ?? entity.nameIt ?? entity.name) : entity.name,
});

describe('archetype "learn either X or Y focus spell" picks are localized', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('Seeker of Truths offers Italian spell names in IT and English ones in EN', () => {
        const feat = getFeats().find(f => f.name === 'Seeker of Truths')!;
        const character = {
            ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 8,
            feats: [{ featId: feat.rawId || feat.id, level: 4, source: 'class' as const }],
        };
        const optionLabels = (language: 'en' | 'it') => getFeatPlanChoices(character, labels(language))
            .flatMap(slot => slot.options.map(o => o.label));
        expect(optionLabels('en')).toEqual(expect.arrayContaining(['Scholarly Recollection', 'Whispering Quiet', 'Word of Truth']));
        expect(optionLabels('it')).toEqual(expect.arrayContaining(['Ricordo Erudito', 'Silenzio Sussurrante', 'Parola di Verità']));
        expect(optionLabels('it')).not.toContain('Scholarly Recollection');
    });
});
