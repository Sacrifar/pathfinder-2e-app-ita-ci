import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from './i18n';
import { getActions, getFeats } from './pf2e-loader';

/**
 * Finisher (tratto, azioni e talenti dello Spadaccino) = «Finalizzatore» in italiano (GLOSSARIO-IT.md, già usato dall'etichetta del tratto e da
 * classFeatureNamesIt.ts). Prima gli stessi talenti usavano anche «Colpo di Grazia» (Bleeding, Dual, Stunning…) e «Finitore» (Illimitable, Impaling).
 * «Colpo di grazia» resta valido come espressione generica (killing / finishing blow) in talenti che NON hanno il tratto finisher (Orc Ferocity, Living for the Applause).
 * Traduzioni non ufficiali.
 */
const BAD = /colp[oi] di grazia|finitor[ei]/i;

describe('Finalizzatore: nessun talento o azione col tratto finisher usa «Colpo di Grazia» o «Finitore»', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    const finisherFeats = () => getFeats().filter(f => (f.traits ?? []).includes('finisher'));
    const finisherActions = () => getActions().filter(a => (a.traits ?? []).includes('finisher'));

    it('il censimento trova i talenti e le azioni col tratto (altrimenti il controllo e\' vuoto)', () => {
        expect(finisherFeats().length).toBeGreaterThanOrEqual(14);
        expect(finisherActions().length).toBeGreaterThanOrEqual(2);
    });

    it('i nomi italiani dei talenti col tratto finisher non usano «Colpo di Grazia» ne\' «Finitore»', () => {
        const bad = finisherFeats().filter(f => BAD.test(f.nameIt ?? '')).map(f => `${f.name}: ${f.nameIt}`);
        expect(bad).toEqual([]);
    });

    it('i nomi italiani delle azioni col tratto finisher non usano «Colpo di Grazia» ne\' «Finitore»', () => {
        const bad = finisherActions().filter(a => BAD.test(a.nameIt ?? '')).map(a => `${a.name}: ${a.nameIt}`);
        expect(bad).toEqual([]);
    });

    it('le descrizioni italiane dei talenti e delle azioni col tratto finisher non usano «Colpo di Grazia» ne\' «Finitore»', () => {
        const bad = [...finisherFeats(), ...finisherActions()].filter(x => BAD.test(x.descriptionIt ?? '')).map(x => x.name);
        expect(bad).toEqual([]);
    });

    it('i nomi seguono il glossario: Bleeding Finisher = Finalizzatore Sanguinante, Stunning = Stordente, Illimitable = Illimitato, Impaling = Trafiggente', () => {
        const nameIt = (en: string) => getFeats().find(f => f.name === en)?.nameIt;
        expect(nameIt('Bleeding Finisher')).toBe('Finalizzatore Sanguinante');
        expect(nameIt('Stunning Finisher')).toBe('Finalizzatore Stordente');
        expect(nameIt('Illimitable Finisher')).toBe('Finalizzatore Illimitato');
        expect(nameIt('Impaling Finisher')).toBe('Finalizzatore Trafiggente');
    });

    it('«Colpo di grazia» generico resta dove non si parla del finalizzatore (Incredible Ferocity, Living for the Applause)', () => {
        for (const name of ['Incredible Ferocity', 'Living for the Applause']) {
            const feat = getFeats().find(f => f.name === name)!;
            expect((feat.traits ?? []).includes('finisher'), name).toBe(false);
            expect(feat.descriptionIt ?? '', name).toMatch(/colp[oi] di grazia/i);
        }
    });
});
