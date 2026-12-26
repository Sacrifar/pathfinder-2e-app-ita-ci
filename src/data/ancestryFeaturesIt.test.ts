import { describe, it, expect, beforeAll } from 'vitest';
import { ancestries, ancestryFeatureTranslations, getContentNameIt } from './index';
import { getAncestryFeatures } from './pf2e-loader';
import { loadContentTranslations } from './i18n';
import { it as itDict } from '../i18n/it';

beforeAll(async () => { await loadContentTranslations(); });

/** Nomi di privilegi lasciati volutamente in inglese (nome proprio o già uguale in italiano), con il motivo. */
const WHITELIST: Record<string, string> = {};

describe('S17: privilegi di stirpe tradotti in italiano', () => {
    it('ogni nome in ancestry-features ha nameIt (o è in whitelist con motivo)', () => {
        const missing: string[] = [];
        for (const f of getAncestryFeatures()) {
            const it = ancestryFeatureTranslations[f.name]?.nameIt ?? getContentNameIt('feat', f.name);
            if (!it && !WHITELIST[f.name]) missing.push(`${f.ancestrySlug}/${f.name}`);
        }
        expect(missing).toEqual([]);
    });

    it('le voci della whitelist hanno un motivo', () => {
        for (const [name, reason] of Object.entries(WHITELIST)) expect(reason, name).toBeTruthy();
    });

    it('Bite, Draconic Exemplar e Draconic Benefactor del Coboldo non restano in inglese', () => {
        const kobold = ancestries.find(a => a.name === 'Kobold')!;
        const byName = (n: string) => kobold.levelFeatures.find(f => f.name === n);
        expect(byName('Bite')?.nameIt).toBe('Morso');
        expect(byName('Draconic Exemplar')?.nameIt).toBe('Esemplare Draconico');
        expect(byName('Draconic Benefactor')?.nameIt).toBe('Benefattore Draconico');
        for (const n of ['Bite', 'Draconic Exemplar', 'Draconic Benefactor']) {
            expect(byName(n)?.nameIt).not.toBe(n);
        }
    });

    it('nessun nome italiano è identico all\'inglese (tranne i nomi propri in whitelist)', () => {
        for (const f of getAncestryFeatures()) {
            const it = ancestryFeatureTranslations[f.name]?.nameIt;
            if (it && !WHITELIST[f.name]) expect(it, f.name).not.toBe(f.name);
        }
    });
});

describe('S25: famiglia Polymath = Polimata (come la musa)', () => {
    it('copertura: tutti i privilegi di stirpe del loader (almeno 55: i file json in ancestry-features, _folders escluso)', () => {
        expect(getAncestryFeatures().length).toBeGreaterThanOrEqual(55);
    });

    it('nessun nome IT contiene «Poligrafo», «Polimath», «Polimatta» o «Poliedrico»', () => {
        const names: string[] = [];
        for (const [en, v] of Object.entries(ancestryFeatureTranslations)) names.push(en + ' ' + v.nameIt);
        for (const key of Object.keys(itDict)) {
            if (/polymath/i.test(key)) names.push(String((itDict as Record<string, string>)[key]));
        }
        for (const n of ['Eclectic Polymath', 'Esoteric Polymath', 'Impossible Polymath', 'Ultimate Polymath']) {
            const it = getContentNameIt('feat', n);
            if (it) names.push(it);
        }
        for (const n of names) expect(n).not.toMatch(/poligraf|polimath|polimatta|poliedric/i);
    });

    it('i nomi della famiglia sono coerenti', () => {
        expect(getContentNameIt('feat', 'Eclectic Polymath')).toBe('Sapiente Eclettico');
        expect(getContentNameIt('feat', 'Esoteric Polymath')).toBe('Cultore dell\'Esoterismo');
        expect(getContentNameIt('feat', 'Impossible Polymath')).toBe('Studioso dell\'Impossibile');
        expect(getContentNameIt('feat', 'Ultimate Polymath')).toBe('Supremo Eclettismo');
        expect((itDict as Record<string, string>)['esotericPolymath.title']).toBe('Cultore dell\'Esoterismo');
    });

    it('Head Gem, Eyes in Back, Empathic Sense: nomi corretti', () => {
        expect(ancestryFeatureTranslations['Head Gem']?.nameIt).toBe('Gemma della Fronte');
        expect(ancestryFeatureTranslations['Eyes in Back']?.nameIt).toBe('Occhi Dietro la Testa');
        expect(ancestryFeatureTranslations['Empathic Sense']?.nameIt).toBe('Senso Empatico');
    });
});
