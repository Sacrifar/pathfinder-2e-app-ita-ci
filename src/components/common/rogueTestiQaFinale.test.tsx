/**
 * QA finale sul Ladro: FL4 (la scelta del Racket nel piano si chiamava «Specializzazione» in italiano) e FL-B2 (la spunta della
 * Debilitazione Critica sull'arma diceva «solo critico» due volte). Qui la riga resa davvero e le righe del piano.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getClassIdByName } from '../../data/classMetadata';
import { LanguageProvider } from '../../hooks/useLanguage';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { getFeaturePlanChoices } from '../../utils/featurePlanChoices';
import { getDebilitatingStrikeModifiers } from '../../utils/rogueDebilitations';
import { OptionalModifierTicks } from './OptionalModifierTicks';

let stored = 'it';
beforeEach(() => { stored = 'it'; vi.stubGlobal('localStorage', { getItem: () => stored, setItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); });

const critica = (): Character => ({
    ...createEmptyCharacter(), level: 12, classId: getClassIdByName('Rogue')!,
    classSpecializationId: 'racket_thief', rogueDebilitations: ['critical'],
    feats: [{ featId: 'critical-debilitation', level: 10, source: 'class', slotType: 'class' }],
});
const riga = (lang: 'it' | 'en') => {
    stored = lang;
    return renderToStaticMarkup(<LanguageProvider><OptionalModifierTicks mods={getDebilitatingStrikeModifiers(critica())} /></LanguageProvider>);
};

describe('FL-B2: Debilitazione Critica sull\'arma, una sola indicazione del «solo critico»', () => {
    it('in italiano', () => {
        const testo = riga('it');
        expect(testo).toMatch(/Debilitazione Critica – Tempra CD \d+/);
        expect(testo).toContain('Paralizzato');
        expect(testo).toContain('[Solo sul colpo critico]');
        expect(testo.match(/critico/gi)).toHaveLength(1);
    });

    it('in inglese', () => {
        const testo = riga('en');
        expect(testo).toMatch(/Critical Debilitation – Fortitude DC \d+/);
        expect(testo).toContain('Paralyzed');
        expect(testo).toContain('[Only on a critical hit]');
        expect(testo.replace('Critical Debilitation', '').match(/critical/gi)).toHaveLength(1);
    });
});

describe('FL4: la scelta del Racket nel piano ha il nome della finestra del Ladro', () => {
    const righe = (character: Character, language: 'it' | 'en') => {
        const dizionario: Record<string, string> = language === 'it' ? italian : en;
        return getFeaturePlanChoices(character, {
            t: key => dizionario[key] || key,
            language,
            getName: (e: { name: string; nameIt?: string }) => language === 'it' && e.nameIt ? e.nameIt : e.name,
        });
    };
    const ladro: Character = { ...createEmptyCharacter(), level: 1, classId: getClassIdByName('Rogue')! };
    const guerrieroLadro: Character = {
        ...createEmptyCharacter(), level: 1, classId: getClassIdByName('Fighter')!, secondaryClassId: getClassIdByName('Rogue')!,
        variantRules: { ...createEmptyCharacter().variantRules, dualClass: true },
    };

    for (const language of ['it', 'en'] as const) {
        it(`prima e seconda classe (${language})`, () => {
            const nomeInFinestra = (language === 'it' ? italian : en)['rogue.racket'];
            expect(righe(ladro, language).find(r => r.id === 'classSpecialization')?.label).toBe(nomeInFinestra);
            expect(righe(guerrieroLadro, language).find(r => r.id === 'secondaryClassSpecialization')?.label).toBe(nomeInFinestra);
        });
    }
});
