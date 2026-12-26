/**
 * Un salvataggio vecchio con un incantesimo che i dati non hanno più («Produce Flame» in Sputo di Drago): la riga del piano torna da
 * compilare e la nota dice che cosa era salvato.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { getFeats } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { buildLevelSections } from './levelSections';

type Lang = 'it' | 'en';
const labels = (language: Lang) => {
    const d = (language === 'it' ? itDict : enDict) as Record<string, string>;
    return { language, t: (k: string) => d[k] ?? k, getName: (e: { name: string; nameIt?: string }) => (language === 'it' ? e.nameIt || e.name : e.name) };
};

beforeAll(async () => { await loadContentTranslations(); }, 60000);

describe('scelta di un incantesimo che i dati non hanno più', () => {
    it.each([['it', 'Salvato: Produrre Fiamma, non valido'], ['en', 'Saved: Produce Flame, not valid']] as const)(
        'riga del piano (%s): la nota dice che cosa era salvato', (language, note) => {
            const feat = getFeats().find(f => f.name === 'Dragon Spit')!;
            const character = { ...createEmptyCharacter(), level: 5,
                feats: [{ featId: feat.id, level: 1, source: 'ancestry', slotType: 'ancestry', choices: ['produce-flame'] }] } as Character;
            const rows = buildLevelSections({
                character, ...labels(language), choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null,
                backgroundName: '', heritageName: '', selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
                featPlanChoices: getFeatPlanChoices(character, labels(language)), onOpenSelection: () => {}, openChoiceModal: () => {},
            } as unknown as Parameters<typeof buildLevelSections>[0]).flatMap(section => section.choices);
            expect(rows.map(row => row.staleNote).filter(Boolean)).toEqual([note]);
        });
});
