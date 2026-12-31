import { describe, it, expect, beforeAll } from 'vitest';
import { ancestries, ancestryFeatureTranslations, getContentNameIt } from './index';
import { getAncestryFeatures } from './pf2e-loader';
import { ancestryFeatureDescriptionsIt as testi } from './ancestryFeatureDescriptionsIt';
import { loadContentTranslations } from './i18n';
import { it as itDict } from '../i18n/it';
import { buildLevelSections } from '../components/desktop/levelSections';
import { getFeatsByLevel } from '../utils/printLevels';
import { createEmptyCharacter } from '../types/character';

beforeAll(async () => { await loadContentTranslations(); });

/** Nomi di privilegi lasciati volutamente in inglese (nome proprio o già uguale in italiano), con il motivo. */
const WHITELIST: Record<string, string> = {};

describe('S17: privilegi di stirpe tradotti in italiano', () => {
    it('glossario e limiti di Repulsione e dei benefici dei non morti', () => {
        expect.soft(testi['Empathic Sense']).toContain('tratto Privo di intelletto');
        expect.soft(testi['Aquatic Adaptation']).toContain('talento generico');
        expect.soft(testi["Wanderer's Soul"]).toContain('incantatore principale');
        expect.soft(testi.Revulsion).toContain('avvicinarti volontariamente entro 3 m');
        expect.soft(testi['Basic Undead Benefits']).toContain('ucciderti automaticamente né aumentare automaticamente');
    });

    it('tutte le descrizioni delle stirpi hanno un testo italiano', () => {
        const features = ancestries.flatMap(a => a.levelFeatures);
        expect(features.length).toBeGreaterThanOrEqual(50);
        expect(features.filter(f => !f.descriptionIt || f.descriptionIt === f.description).map(f => f.name)).toEqual([]);
    });

    it('Piano e dettaglio mostrano il testo nella lingua scelta e la stampa ne riporta il titolo', () => {
        const selectedAncestry = ancestries.find(a => a.name === 'Dwarf')!;
        const character = { ...createEmptyCharacter(), ancestryId: selectedAncestry.id };
        for (const language of ['it', 'en'] as const) {
            const row = buildLevelSections({
                character, selectedAncestry, t: (k: string) => k, language, getName: (e: { name: string }) => e.name, choiceSummary: () => '',
                ancestryName: '', className: '', secondaryClassName: '', backgroundName: '', heritageName: '',
            } as unknown as Parameters<typeof buildLevelSections>[0]).flatMap(s => s.choices).find(r => r.id.startsWith('ancestryFeature-Clan Dagger'))!;
            const title = language === 'it' ? 'Pugnale del Clan' : 'Clan Dagger';
            expect(row.label).toBe(title);
            expect(row.description).toContain(language === 'it' ? 'gratuitamente' : 'for free');
            expect(getFeatsByLevel(character, language)[0].features).toContain(title);
        }
    });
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

    it('Morso appartiene al Kholo, i due privilegi draconici al Coboldo', () => {
        const kholo = ancestries.find(a => a.name === 'Kholo')!;
        expect(kholo.levelFeatures.find(f => f.name === 'Bite')?.nameIt).toBe('Morso');
        const kobold = ancestries.find(a => a.name === 'Kobold')!;
        const byName = (n: string) => kobold.levelFeatures.find(f => f.name === n);
        expect(byName('Bite')).toBeUndefined();
        expect(byName('Draconic Exemplar')?.nameIt).toBe('Esemplare Draconico');
        expect(byName('Draconic Benefactor')?.nameIt).toBe('Benefattore Draconico');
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
