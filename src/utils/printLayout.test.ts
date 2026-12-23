import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { loadContentTranslations } from '../data/i18n';
import type { Character } from '../types';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { buildPrintPage1 } from './printSheet';
import { clipList, fitStrikes, layoutPage1, PRINT_BODY_MM, PRINT_MORE_LINE_MM, strikeRowHeight } from './printLayout';
import type { PrintStrikeRow } from './printStrikes';

function strike(n: number, kind: 'melee' | 'ranged', extra: Partial<PrintStrikeRow> = {}): PrintStrikeRow {
    return {
        key: `${kind}-${n}`, id: `w${n}`, name: `Arma ${n}`, kind, attackWithMAP: '+7/+3/-1', attackBonus: 7, damage: '1d8 tagliente',
        traits: [], critSpecEffect: null, critSpecEnabled: false, notes: [], persistentNotes: [], ...extra,
    };
}
const rows = (count: number, kind: 'melee' | 'ranged') => Array.from({ length: count }, (_, i) => strike(i, kind));

describe('clipList', () => {
    it('tiene gli elementi che stanno nel limite e conta gli altri', () => {
        expect(clipList(['aa', 'bb', 'cc', 'dd'], 8, s => s.length)).toEqual({ items: ['aa', 'bb'], hidden: 2 });
        // "aa, bb, cc" = 10 caratteri: sopra 8
        expect(clipList(['aa', 'bb', 'cc'], 10, s => s.length).hidden).toBe(0);
    });
    it('il primo elemento resta sempre, anche se da solo supera il limite', () => {
        expect(clipList(['molto-lungo', 'x'], 4, s => s.length)).toEqual({ items: ['molto-lungo'], hidden: 1 });
        expect(clipList<string>([], 4, s => s.length)).toEqual({ items: [], hidden: 0 });
    });
});

describe('fitStrikes (righe adattive dei Colpi)', () => {
    it('con spazio per tutto: nessuna riga nascosta e vuote di riempimento fino al minimo (3 mischia, 2 distanza)', () => {
        const r = fitStrikes(rows(1, 'melee'), [], 100);
        expect(r.melee).toMatchObject({ hidden: 0, blanks: 2 });
        expect(r.melee.rows).toHaveLength(1);
        expect(r.ranged).toMatchObject({ hidden: 0, blanks: 2 });
    });

    it('le righe vuote si fermano quando lo spazio finisce', () => {
        // 7 mm a riga: una riga di mischia e una sola vuota (14 mm)
        const r = fitStrikes(rows(1, 'melee'), [], 14);
        expect(r.melee.blanks).toBe(1);
        expect(r.ranged.blanks).toBe(0);
    });

    it('troppe armi: nessuna riga sparisce senza «+N»; ogni tipo tiene almeno la prima e il totale rientra nel budget', () => {
        const melee = rows(8, 'melee');
        const ranged = rows(4, 'ranged');
        const budget = 50;
        const r = fitStrikes(melee, ranged, budget);
        expect(r.melee.rows.length + r.melee.hidden).toBe(8);
        expect(r.ranged.rows.length + r.ranged.hidden).toBe(4);
        expect(r.melee.hidden).toBeGreaterThan(0);
        expect(r.ranged.hidden).toBeGreaterThan(0);
        expect(r.ranged.rows.length).toBeGreaterThanOrEqual(1);
        expect(r.melee.blanks + r.ranged.blanks).toBe(0);
        const used = [...r.melee.rows, ...r.ranged.rows].reduce((s, x) => s + strikeRowHeight(x), 0)
            + (r.melee.hidden > 0 ? PRINT_MORE_LINE_MM : 0) + (r.ranged.hidden > 0 ? PRINT_MORE_LINE_MM : 0);
        expect(used).toBeLessThanOrEqual(budget);
        // le righe tenute sono le prime dell'elenco
        expect(r.melee.rows.map(x => x.key)).toEqual(melee.slice(0, r.melee.rows.length).map(x => x.key));
    });

    it('una riga con tratti e nome lungo e\' piu\' alta di una riga semplice', () => {
        const simple = strikeRowHeight(strike(1, 'melee'));
        const long = strikeRowHeight(strike(2, 'melee', { name: '+3 Colpitore Supremo Vorpal Callooh Callay', traits: ['Artefatto', 'Magico', 'Versatile P'] }));
        expect(simple).toBe(7);
        expect(long).toBeGreaterThan(simple);
    });

    // La pagina ha altezza fissa e `overflow: hidden`: il testo della specializzazione critica stampato sotto la riga va contato
    it.each([[0, 7], [40, 1.4 + 3.5 + 3.2], [200, 1.4 + 3.5 + 4 * 3.2]])('specializzazione critica di %i caratteri: riga di %f mm', (chars, mm) => {
        expect(strikeRowHeight(strike(1, 'melee', { critSpecEffect: chars ? 'x'.repeat(chars) : null }))).toBeCloseTo(Math.max(7, mm), 5);
    });

    it('con la specializzazione critica su tutte le armi ne entrano di meno e le altre vanno in «+N», mai oltre il budget', () => {
        const long = rows(8, 'melee').map(r => ({ ...r, critSpecEffect: 'x'.repeat(200) }));
        const fit = fitStrikes(long, [], 60);
        expect(fit.melee.rows.length).toBeLessThan(fitStrikes(rows(8, 'melee'), [], 60).melee.rows.length);
        expect(fit.melee.rows.length + fit.melee.hidden).toBe(8);
        expect(fit.melee.rows.reduce((s, r) => s + strikeRowHeight(r), 0) + PRINT_MORE_LINE_MM).toBeLessThanOrEqual(60);
    });

    it('con budget quasi nullo tutto va in «+N» e nulla va perso', () => {
        const r = fitStrikes(rows(3, 'melee'), rows(2, 'ranged'), 5);
        expect(r.melee.rows.length + r.melee.hidden).toBe(3);
        expect(r.ranged.rows.length + r.ranged.hidden).toBe(2);
        expect(r.melee.hidden + r.ranged.hidden).toBeGreaterThan(0);
    });
});

const FIXTURES = path.resolve(__dirname, '../../scripts/qa/fixtures');
function loadFixture(file: string): Character {
    const raw = JSON.parse(fs.readFileSync(path.join(FIXTURES, file), 'utf8'));
    return prepareStoredCharacter(Array.isArray(raw) ? raw[0] : raw);
}

describe('layoutPage1 con personaggi reali', () => {
    let cleric: Character;
    let many: Character;
    beforeAll(async () => {
        await loadContentTranslations();
        cleric = loadFixture('G-chierico-L5.json');
        many = loadFixture('stampa-molte-righe-L5.json');
    });

    it('Chierico L5 (pochi dati): niente «+N», righe vuote di riempimento (2 di mischia, 2 di distanza)', () => {
        const layout = layoutPage1(buildPrintPage1(cleric, 'it'));
        expect(layout.skills.hidden).toBe(0);
        expect(layout.strikes.melee).toMatchObject({ hidden: 0, blanks: 2 });
        expect(layout.strikes.ranged).toMatchObject({ hidden: 0, blanks: 2 });
        expect(layout.rightUsedMm).toBeLessThanOrEqual(PRINT_BODY_MM);
    });

    it('PG con 13 Colpi e 4 Sapienze: ogni riga c\'e\' oppure e\' contata in «+N», e la colonna rientra nella pagina', () => {
        for (const language of ['en', 'it'] as const) {
            const data = buildPrintPage1(many, language);
            expect(data.strikes.melee.length + data.strikes.ranged.length).toBeGreaterThanOrEqual(10);
            expect(data.skills.filter(s => s.isLore).length).toBe(4);
            const layout = layoutPage1(data);
            expect(layout.skills.items.length + layout.skills.hidden).toBe(data.skills.length);
            expect(layout.strikes.melee.rows.length + layout.strikes.melee.hidden).toBe(data.strikes.melee.length);
            expect(layout.strikes.ranged.rows.length + layout.strikes.ranged.hidden).toBe(data.strikes.ranged.length);
            // se qualcosa e' stato tolto, il riquadro lo dichiara (hidden > 0) e non resta nessuna riga vuota di riempimento
            const hiddenStrikes = layout.strikes.melee.hidden + layout.strikes.ranged.hidden;
            expect(hiddenStrikes).toBeGreaterThan(0);
            expect(layout.strikes.melee.blanks + layout.strikes.ranged.blanks).toBe(0);
            expect(layout.rightUsedMm).toBeLessThanOrEqual(PRINT_BODY_MM);
        }
    });

    it('troppe Sapienze (40 abilita): quelle in fondo cadono in «+N», il totale torna e ai Colpi resta il minimo', () => {
        const data = buildPrintPage1(cleric, 'en');
        const extra = Array.from({ length: 24 }, (_, i) => ({ ...data.skills[0], key: `lore-${i}`, name: `Sapienza numero ${i}`, isLore: true }));
        const layout = layoutPage1({ ...data, skills: [...data.skills, ...extra] });
        expect(layout.skills.hidden).toBeGreaterThan(0);
        expect(layout.skills.items.length + layout.skills.hidden).toBe(40);
        expect(layout.skills.items.map(s => s.key)).toEqual([...data.skills, ...extra].slice(0, layout.skills.items.length).map(s => s.key));
        expect(layout.rightUsedMm).toBeLessThanOrEqual(PRINT_BODY_MM);
        // la riga del Pugno resta sempre
        expect(layout.strikes.melee.rows.length + layout.strikes.melee.hidden).toBe(1);
    });

    // Il minimo riservato ai Colpi segue l'altezza vera della prima riga: col testo del critico supera i 7 mm
    it.each([1, 3])('troppe Sapienze e %i Colpi per tipo col testo del critico: il primo di ogni tipo si stampa', count => {
        const data = buildPrintPage1(cleric, 'it');
        const extra = Array.from({ length: 24 }, (_, i) => ({ ...data.skills[0], key: `lore-${i}`, name: `Sapienza numero ${i}`, isLore: true }));
        const crit = (kind: 'melee' | 'ranged') => rows(count, kind).map(r => ({ ...r, traits: ['agile', 'precisione'], critSpecEffect: 'x'.repeat(150) }));
        const layout = layoutPage1({ ...data, skills: [...data.skills, ...extra], strikes: { ...data.strikes, melee: crit('melee'), ranged: crit('ranged') } });
        expect(layout.strikes.melee.rows.length).toBeGreaterThanOrEqual(1);
        expect(layout.strikes.ranged.rows.length).toBeGreaterThanOrEqual(1);
        expect(layout.skills.hidden).toBeGreaterThan(0);
        expect(layout.rightUsedMm).toBeLessThanOrEqual(PRINT_BODY_MM);
    });

    it('le abilita\' tolte sono sempre le ultime dell\'elenco (le Sapienze in fondo), mai in mezzo', () => {
        const data = buildPrintPage1(many, 'en');
        const layout = layoutPage1(data);
        expect(layout.skills.items.map(s => s.key)).toEqual(data.skills.slice(0, layout.skills.items.length).map(s => s.key));
    });
});
