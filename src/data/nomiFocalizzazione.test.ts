import { beforeAll, describe, expect, it } from 'vitest';
import { en as enDict } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { loadContentTranslations } from './i18n';
import featsIt from './i18n/feats.it.json';
import { druidFeatTranslations, featTranslations, getContentNameIt, rangerFeatTranslations } from './translations';

/** T18: nei nomi italiani «Focus» è «Focalizzazione» (rese approvate in docs/report/proposte-nomi-fix.md). */
describe('nomi italiani con la Focalizzazione (T18)', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it.each([
        ['Link Focus', 'Collegare la Focalizzazione'],
        ['Linked Focus', 'Focalizzazione Collegata'],
        ['Warden\'s Focus', 'Focalizzazione del Guardiano'],
        ['Devoted Focus', 'Focalizzazione Devota'],
        ['Retributive Focus', 'Focalizzazione Retributiva'],
        ['Revelation\'s Focus', 'Focalizzazione della Rivelazione'],
    ])('%s si legge «%s»', (name, nameIt) => {
        expect(getContentNameIt('feat', name)).toBe(nameIt);
    });

    it.each([
        ['Fortify Focus', 'Rafforzare la Focalizzazione'],
        ['Change Tradition Focus', 'Cambiare Tradizione della Focalizzazione'],
    ])('l\'azione %s si legge «%s»', (name, nameIt) => {
        expect(getContentNameIt('action', name)).toBe(nameIt);
    });

    it('i talenti con la resa nelle tabelle scritte a mano, e la descrizione che cita Shared Focus', () => {
        expect(featTranslations['Shared Focus']?.nameIt ?? druidFeatTranslations['Shared Focus']?.nameIt).toBe('Focalizzazione Condivisa');
        expect(druidFeatTranslations['Primal Focus']?.nameIt ?? featTranslations['Primal Focus']?.nameIt).toBe('Focalizzazione Primordiale');
        const descrizione = (featsIt.descriptions as Record<string, string>).fCHB8wNlr5q0THRG;
        expect(descrizione).toContain('Focalizzazione Condivisa');
        expect(descrizione).not.toContain('Focus Condiviso');
    });

    it('le tabelle scritte a mano dicono lo stesso nome', () => {
        expect(featTranslations['Amp Focus']?.nameIt).toBe('Amplificare la Focalizzazione');
        expect(rangerFeatTranslations['Warden\'s Focus']?.nameIt).toBe('Focalizzazione del Guardiano');
    });

    it('le frasi dell\'interfaccia che li citano non dicono più «Focus»', () => {
        expect(itDict['wizard.drainBondedItem.curriculum']).toContain('Focalizzazione Collegata {current}/{max}');
        expect(itDict['rest.psychicRefocusOnly']).toContain('Amplificare la Focalizzazione');
        expect(itDict['wizard.drainBondedItem.curriculum'] + itDict['rest.psychicRefocusOnly']).not.toMatch(/\bFocus\b/);
    });

    // In italiano «PF» sono solo i Punti Ferita: la focalizzazione si scrive per esteso
    it('nessuna frase sui Punti Focalizzazione li abbrevia in «PF»', () => {
        const focus = Object.entries(enDict).filter(([, en]) => /\bFP\b|Focus Point/i.test(en) && !/\bHP\b|Hit Point/i.test(en)).map(([key]) => key);
        expect(focus.length).toBeGreaterThan(20);
        expect(focus.filter(key => /\bPF\b/.test((itDict as Record<string, string>)[key] ?? ''))).toEqual([]);
    });

    // E i Punti Ferita sono sempre «PF» (glossario), mai «PV»
    it('nessuna voce scrive «PV» per i Punti Ferita', () => {
        expect(Object.entries(itDict as Record<string, string>).filter(([, text]) => /\bPV\b/.test(text)).map(([key]) => key)).toEqual([]);
    });
});
