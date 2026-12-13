import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as it_ } from '../i18n/it';
import { countLabel, importButtons, pluralForm } from './gmEnclibLabels';

const tIt = (key: string) => it_[key] ?? key;
const tEn = (key: string) => en[key] ?? key;

describe('pluralForm', () => {
    it('1 e` singolare; 0 e 2 sono plurali', () => {
        expect(pluralForm(0)).toBe('other');
        expect(pluralForm(1)).toBe('one');
        expect(pluralForm(2)).toBe('other');
    });
});

describe('countLabel (libreria incontri)', () => {
    it('pericoli: forme corrette in italiano per 0, 1, 2', () => {
        expect(countLabel(tIt, 'gm.enclib.n.hazards', 0)).toBe('0 pericoli');
        expect(countLabel(tIt, 'gm.enclib.n.hazards', 1)).toBe('1 pericolo');
        expect(countLabel(tIt, 'gm.enclib.n.hazards', 2)).toBe('2 pericoli');
    });

    it('creature: forme corrette in italiano e in inglese', () => {
        expect(countLabel(tIt, 'gm.enclib.n.creatures', 1)).toBe('1 creatura');
        expect(countLabel(tIt, 'gm.enclib.n.creatures', 3)).toBe('3 creature');
        expect(countLabel(tEn, 'gm.enclib.n.creatures', 1)).toBe('1 creature');
        expect(countLabel(tEn, 'gm.enclib.n.creatures', 0)).toBe('0 creatures');
        expect(countLabel(tEn, 'gm.enclib.n.hazards', 1)).toBe('1 hazard');
        expect(countLabel(tEn, 'gm.enclib.n.hazards', 2)).toBe('2 hazards');
    });

    it('sostituisce anche le altre variabili e gli accordi del participio', () => {
        expect(countLabel(tIt, 'gm.enclib.droppedHazards', 1, { max: 20 })).toBe('1 pericolo lasciato fuori: una sessione ne tiene al massimo 20.');
        expect(countLabel(tIt, 'gm.enclib.droppedHazards', 2, { max: 20 })).toBe('2 pericoli lasciati fuori: una sessione ne tiene al massimo 20.');
        expect(countLabel(tIt, 'gm.enclib.backup.overLimit', 1, { max: 50 })).toContain('1 incontro del file non entra');
        expect(countLabel(tIt, 'gm.enclib.backup.skipped', 1)).toBe('1 voce rovinata nel file è stata saltata.');
    });

    it('ogni chiave a plurale ha .one e .other in entrambe le lingue', () => {
        const bases = new Set<string>();
        for (const dict of [it_, en] as Record<string, string>[]) {
            for (const key of Object.keys(dict)) {
                const m = /^(gm\.enclib\..+)\.(one|other)$/.exec(key);
                if (m) bases.add(m[1]);
            }
        }
        expect(bases.size).toBeGreaterThan(0);
        for (const base of bases) {
            for (const form of ['one', 'other']) {
                expect((it_ as Record<string, string>)[`${base}.${form}`], `it ${base}.${form}`).toBeTruthy();
                expect((en as Record<string, string>)[`${base}.${form}`], `en ${base}.${form}`).toBeTruthy();
            }
        }
    });
});

describe('importButtons', () => {
    it('con 0 nuovi il pulsante «solo i nuovi» non c`e`', () => {
        expect(importButtons(0, 0)).toEqual({ importNew: false, overwrite: false });
        expect(importButtons(0, 2)).toEqual({ importNew: false, overwrite: true });
    });

    it('con nuovi e diversi ci sono entrambi', () => {
        expect(importButtons(1, 0)).toEqual({ importNew: true, overwrite: false });
        expect(importButtons(3, 1)).toEqual({ importNew: true, overwrite: true });
    });
});
