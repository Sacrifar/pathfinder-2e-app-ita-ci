import { beforeAll, describe, expect, it } from 'vitest';
import { it as itDict } from './it';
import { contentTranslationFiles, loadContentTranslations } from '../data/i18n';

/** QA n240: testi corretti a mano (fix 5 e 9 del lotto fix-qa-n240-codice). */
describe('QA n240: testi', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('FL11, Fabbro delle Rune: «(poderosa / superiore / maggiore)», minuscolo come nella prosa, i gradi nell\'ordine striking / greater / major', () => {
        expect(itDict['runesmith.runicOpt']).toBe('Danno di Ottimizzazione Runica (poderosa / superiore / maggiore)');
    });

    it('FL8, Il Sangue Si Gela: la condizione Rallentato è maiuscola in tutti gli esiti', () => {
        const text = contentTranslationFiles.spell.descriptions['Oj36W4SwlVBMMdiX'];
        expect(text).toBeTruthy();
        expect(text).not.toMatch(/(?<![\p{L}{])rallentat[oaie] \d/u);
        expect(text).toContain('ed è Rallentato 1 finché i danni persistenti da freddo non terminano');
    });

    it('FL9, Poltergeist Pernicioso: «Le creature … diventando Spaventate 2» (la condizione concorda con il soggetto)', () => {
        expect(contentTranslationFiles.spell.descriptions['PtX16vbWzDehj8qc']).toContain('{Spaventate 2} in caso di fallimento');
    });
});
