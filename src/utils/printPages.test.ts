import { describe, it, expect, beforeAll, vi } from 'vitest';
import * as plan from './featPlanChoices';
import fs from 'node:fs';
import path from 'node:path';
import { loadContentTranslations } from '../data/i18n';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { DEITY_BLOCKS } from '../data/deityTranslations';
import { getClassIdByName } from '../data/classMetadata';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getBulkStatus } from './encumbrance';
import { buildPrintPage2, buildPrintPage3, htmlToPlainText } from './printPages';
import { clampLines, layoutActions, layoutInventory, layoutLevelTable, layoutPage2, INVENTORY_LINES_PER_COLUMN } from './printLayoutPages';
import { getPrintActions } from './printActions';
import { getAllArcaneSchools } from './wizardArcaneSchool';
import { getCurriculumChoices, selectCurriculumSpell } from './wizardSpellbook';
import { setTemporaryFeat } from './fighterCombatFlexibility';

const FIXTURES = path.resolve(__dirname, '../../scripts/qa/fixtures');
const load = (name: string): Character => {
    const raw = JSON.parse(fs.readFileSync(path.join(FIXTURES, name), 'utf8'));
    return prepareStoredCharacter(Array.isArray(raw) ? raw[0] : raw);
};

describe('pagine 2 e 3 della stampa: dati', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('due stampe identiche riusano il Piano, il cambio lingua lo ricostruisce', () => {
        const c = { ...load('utente-test1-investigator-L5.json'), name: 'cache stampa' };
        const build = vi.spyOn(plan, 'getFeatPlanChoices');
        try {
            const first = buildPrintPage2(c, 'it');
            expect(buildPrintPage2(c, 'it').levels).toEqual(first.levels);
            expect(build).toHaveBeenCalledTimes(1);
            buildPrintPage2(c, 'en');
            expect(build).toHaveBeenCalledTimes(2);
        } finally {
            build.mockRestore();
        }
    });

    it('Cinetista 20: la concessione lunga ha una riga propria, senza doppioni', () => {
        const c = { ...load('Q08-cinetista-body-of-air-L14.json'), level: 20 };
        const { levels, inventory } = buildPrintPage2(c, 'it');
        const { rows } = layoutPage2(levels, inventory).levels;
        for (const [level, child] of [[12, 'Trattamento Insolito'], [20, 'Consultare gli Spiriti']] as const) {
            const { right } = rows[level - 1];
            expect.soft(right.some(l => l.kind === 'features' && l.names.includes(child)), child).toBe(true);
            expect.soft(right.find(l => l.kind === 'slot' && l.slot.name.includes(child))).toBeUndefined();
        }
    });

    it('Ladro 20: con archetipo gratuito, scelte lunghe e inventario pieno la pagina conserva tutte le voci', () => {
        const c = { ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 20, variantRules: { ...createEmptyCharacter().variantRules!, freeArchetype: true } };
        const { levels, inventory } = buildPrintPage2(c, 'it');
        for (const row of levels) {
            for (const slot of row.slots) slot.name = 'Talento scelto (Sapienza del personaggio con un nome molto lungo)';
            row.freeFeats.push('Talento concesso al livello ' + row.level);
        }
        levels[18].freeFeats.push('Portamento Aristocratico');
        const group = buildPrintPage2(load('utente-test1-investigator-L5.json'), 'it').inventory.groups.find(g => g.items.length)!;
        const page = layoutPage2(levels, { ...inventory, groups: [{ ...group, items: Array(33).fill(group.items[0]) }] });
        expect(page.usedMm).toBeLessThanOrEqual(280);
        expect(page.inventory.hidden).toBe(0);
        expect(page.levels.rows.flatMap(r => [...r.left, ...r.right]).filter(l => l.kind === 'more')).toEqual([]);
        expect(page.levels.rows[18].right.flatMap(l => l.kind === 'features' ? l.names : [])).toContain('Portamento Aristocratico');
    });

    it.each([
        ['Druid', 'order_animal', 'Ordine Druidico', 'Ordine Animale'],
        ['Bard', 'muse_enigma', 'Muse', 'Enigmatica'],
        ['Rogue', 'racket_thief', 'Racket della Canaglia', 'Ladro'],
    ])('%s: la specializzazione è sul suo privilegio', (name, classSpecializationId, feature, pick) => {
        const c = { ...createEmptyCharacter(), classId: getClassIdByName(name)!, classSpecializationId };
        const features = buildPrintPage2(c, 'it').levels[0].features;
        expect(features.filter(f => f === feature || f.includes('(' + pick + ')'))).toEqual([`${feature} (${pick})`]);
    });

    it('Guerriero Leggendario e Sapienza Aggiuntiva non ripetono il nome', () => {
        const legend = buildPrintPage2(load('QFA-25-guerriero-della-leggenda-concesso-L3.json'), 'it');
        expect.soft(legend.levels[0].features).toContain('Guerriero Leggendario: debolezza maledetta ai danni taglienti');
        const lore = buildPrintPage2(load('stampa-molte-righe-L5.json'), 'it');
        expect.soft(lore.levels[0].freeFeats).toContain('Sapienza Aggiuntiva (Guerra)');
    });

    it('Mago: scuola sul privilegio, niente scelte curricolari nei livelli', () => {
        const school = getAllArcaneSchools().find(s => s.name.endsWith('Battle Magic'))!;
        const c = { ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, classSpecializationId: school.id };
        const choice = getCurriculumChoices(c)[0];
        const wizard = selectCurriculumSpell(c, choice, choice.options[0].id);
        expect(getCurriculumChoices(wizard)[0].value).toBeTruthy();
        const { features } = buildPrintPage2(wizard, 'it').levels[0];
        expect.soft(features.filter(f => /^Scuola arcana/i.test(f))).toEqual([expect.stringMatching(/^Scuola Arcana \(.+\)$/)]);
        expect.soft(features.join(', ')).not.toContain('Curricolare');
    });

    it('Guerriero: niente talento giornaliero fra le scelte dei livelli', () => {
        const c = setTemporaryFeat({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 9 }, 0, 'double-slice');
        expect(c.fighterFlexibility?.temporaryFeats[0].featId).toBeTruthy();
        const row = buildPrintPage2(c, 'en').levels[8];
        expect(row.features).toContain('Combat Flexibility');
        expect([...row.freeFeats, ...row.features].join(', ')).not.toContain('Double Slice');
    });

    it('htmlToPlainText: paragrafi, elenchi puntati, entita e tag', () => {
        expect(htmlToPlainText('<p>Una&nbsp;nota &amp; <strong>grassetto</strong></p><p>Seconda</p>')).toBe('Una nota & grassetto\nSeconda');
        expect(htmlToPlainText('<ul><li>uno</li><li>due</li></ul>')).toBe('• uno\n• due');
        expect(htmlToPlainText('a<br>b')).toBe('a\nb');
        expect(htmlToPlainText('')).toBe('');
    });

    it('Investigatore L5: ogni talento salvato (slug) compare al suo livello nella tabella, col nome del gioco', () => {
        const c = load('utente-test1-investigator-L5.json');
        const rows = buildPrintPage2(c, 'en').levels;
        const namesAt = (level: number) => rows[level - 1].slots.map(s => s.name);
        const expected: [string, number][] = [['natural-skill', 1], ['known-weaknesses', 1], ['toughness', 3], ['general-training', 5]];
        for (const [slug, level] of expected) {
            const name = getFeatById(slug)!.name;
            expect(namesAt(level), `${slug} al livello ${level}`).toContain(name);
        }
        // lo stesso talento salvato con l'_id Foundry compare uguale
        const raw = getFeatById('toughness')!;
        const byRawId: Character = { ...c, feats: c.feats.map(f => (f.featId === 'toughness' ? { ...f, featId: raw.rawId! } : f)) };
        expect(buildPrintPage2(byRawId, 'en').levels[2].slots.map(s => s.name)).toContain(raw.name);
    });

    it('Investigatore L5: ogni Sapienza e il talento scelto con Addestramento Generico si leggono una volta', () => {
        const { levels, inventory } = buildPrintPage2(load('utente-test1-investigator-L5.json'), 'it');
        const { rows } = layoutPage2(levels, inventory).levels;
        const names = rows.flatMap(r => [...r.left, ...r.right]).flatMap(l =>
            l.kind === 'slot' ? [l.slot.name] : l.kind === 'features' ? l.names : []);
        expect.soft(names).toContain('Abilità Naturale (Sapienza (T2), Sapienza (T3))');
        expect.soft(names).toContain('Addestramento Generico (Iniziativa Incredibile)');
        expect.soft(names.filter(n => n.includes('Iniziativa Incredibile'))).toHaveLength(1);
    });

    it('Investigatore L5: tutti gli oggetti dell\'inventario compaiono con l\'ingombro e il totale e\' quello del pannello', () => {
        const c = load('utente-test1-investigator-L5.json');
        const { inventory } = buildPrintPage2(c, 'en');
        const rows = inventory.groups.flatMap(g => g.items);
        expect(c.equipment.length).toBeGreaterThan(0);
        expect(rows).toHaveLength(c.equipment.filter(i => !i.temporaryOf).length);
        for (const r of rows) expect(r.bulkLabel).not.toBe('');
        expect(inventory.bulk.current).toBe(getBulkStatus(c).currentBulk);
        // il layout li porta tutti nelle colonne, senza «+N altri»
        const layout = layoutPage2(buildPrintPage2(c, 'en').levels, inventory);
        const keys = layout.inventory.columns.flat().flatMap(l => (l.kind === 'item' ? [l.row.key] : []));
        expect(keys.sort()).toEqual(rows.map(r => r.key).sort());
        expect(layout.inventory.hidden).toBe(0);
    });

    it('layoutPage2: l\'Investigatore (archetipo gratuito, molti talenti) entra in 280 mm senza «+N altri» nella tabella; l\'inventario prende lo spazio che resta', () => {
        const c = load('utente-test1-investigator-L5.json');
        const p2 = buildPrintPage2(c, 'it');
        const layout = layoutPage2(p2.levels, p2.inventory);
        expect(layout.usedMm).toBeLessThanOrEqual(280);
        const cuts = layout.levels.rows.flatMap(r => [...r.left, ...r.right]).filter(l => l.kind === 'more');
        expect(cuts).toEqual([]);
        // 2 oggetti: le colonne dell'inventario hanno comunque piu' righe del minimo (righe vuote da scrivere)
        expect(layout.inventory.columns[0].length).toBeGreaterThanOrEqual(8);
        expect(layout.inventory.columns[0].filter(l => l.kind === 'blank').length).toBeGreaterThan(0);
    });

    it('il Chierico L5 (nessun talento scelto): 20 righe, gli slot non scelti restano righe vuote da scrivere', () => {
        const c = load('G-chierico-L5.json');
        const levels = buildPrintPage2(c, 'it').levels;
        expect(levels).toHaveLength(20);
        // livello 3: slot generale vuoto (nome '') e aumento di abilita' da scegliere
        expect(levels[2].slots.some(s => s.type === 'general' && s.name === '')).toBe(true);
        expect(levels[2].skillIncrease).toBe('');
        // i privilegi di classe del livello 1 sono in italiano
        expect(levels[0].features.length).toBeGreaterThan(0);
        const table = layoutLevelTable(levels, 160);
        expect(table.rows).toHaveLength(20);
        expect(table.usedMm).toBeLessThanOrEqual(160);
    });

    it('pagina 3: campi della biografia, divinita\' e note in testo semplice; avatar solo se incorporato', () => {
        const c: Character = {
            ...load('G-chierico-L5.json'),
            deityId: 'deity-abadar',
            notes: '<p>Prima riga</p><ul><li>punto</li></ul>',
            biography: { age: '31', gender: 'F', pronouns: 'lei', allies: 'Gilda', avatarUrl: 'https://example.com/x.png' },
        };
        const p3 = buildPrintPage3(c, 'en');
        expect(p3.avatar).toBeUndefined();
        expect(p3.biography.genderPronouns).toBe('F · lei');
        expect(p3.biography.age).toBe('31');
        expect(p3.biography.allies).toBe('Gilda');
        expect(p3.notes).toBe('Prima riga\n• punto');
        expect(p3.deity?.name).toBe('Abadar');
        expect(p3.deity?.edicts).toContain('bring civilization');
        // in italiano editti e anatema sono quelli tradotti (stessa fonte del browser delle divinita'), non l'inglese
        const abadarIt = DEITY_BLOCKS.map(b => b.data['deity-abadar']).find(Boolean);
        expect(abadarIt?.edicts).toBeTruthy();
        const it3 = buildPrintPage3(c, 'it');
        expect(it3.deity?.edicts).toBe(abadarIt!.edicts);
        expect(it3.deity?.anathema).toBe(abadarIt!.anathema);
        expect(it3.deity?.edicts).not.toContain('bring civilization');
        const withData = buildPrintPage3({ ...c, biography: { avatarUrl: 'data:image/png;base64,AAAA' } }, 'en');
        expect(withData.avatar).toBe('data:image/png;base64,AAAA');
        // senza dati i riquadri sono vuoti
        const empty = buildPrintPage3(load('G-chierico-L5.json'), 'it');
        expect(empty.biography.appearance).toBe('');
        expect(empty.deity).toBeNull();
        expect(empty.notes).toBe('');
    });

    it('pagina 3: ogni azione di classe ha una riga con simbolo, tratti e testo troncato (Alchimista L5)', () => {
        const alchemist: Character = { ...createEmptyCharacter(), classId: getClassIdByName('Alchemist')!, level: 5 };
        const actions = getPrintActions(alchemist, 'en');
        expect(actions.length).toBeGreaterThan(0);
        const layout = layoutActions(actions);
        const shown = layout.rows.flat().map(b => b.row.id);
        expect(layout.hidden + shown.length).toBe(actions.length);
        expect(shown).toEqual(actions.map(a => a.id).slice(0, shown.length));
        for (const box of layout.rows.flat()) {
            expect(box.row.costLabel).not.toBe('');
            // il testo e' tagliato alle righe del riquadro (con «…» se ha tagliato)
            expect(box.lines).toBeLessThanOrEqual(layout.textLines);
        }
    });
});

describe('pagine 2 e 3 della stampa: capienza', () => {
    it('clampLines: taglia a righe fisse con «…», a capo espliciti compresi, e non tocca un testo che sta', () => {
        expect(clampLines('breve', 2, 20)).toEqual({ text: 'breve', clipped: false });
        const long = 'parola '.repeat(40).trim();
        const out = clampLines(long, 2, 20);
        expect(out.clipped).toBe(true);
        expect(out.text.endsWith('…')).toBe(true);
        expect(out.text.length).toBeLessThanOrEqual(40);
        // tre paragrafi su due righe: il terzo non entra
        const para = clampLines('uno\ndue\ntre', 2, 20);
        expect(para.text.split('\n')).toHaveLength(2);
        expect(para.text.endsWith('…')).toBe(true);
    });

    it('layoutInventory: oltre la capienza l\'ultima riga e\' «+N altri» e il conto torna; un\'intestazione non resta sola', () => {
        const mk = (n: number, prefix: string) => Array.from({ length: n }, (_, i) => ({ key: `${prefix}${i}`, name: `${prefix}${i}`, quantity: 1, bulkLabel: 'L', invested: false }));
        const inv = {
            groups: [
                { id: 'held' as const, items: mk(3, 'h') },
                { id: 'worn' as const, items: mk(30, 'w') },
                { id: 'other' as const, items: mk(30, 'o') },
            ],
            bulk: { current: 0, encumberedAfter: 5, max: 10, label: '0' },
            invested: { count: 0, max: 10 },
            wealth: { cp: 0, sp: 0, gp: 0, pp: 0, totalGp: 0 },
        };
        const layout = layoutInventory(inv);
        const [a, b] = layout.columns;
        expect(a).toHaveLength(INVENTORY_LINES_PER_COLUMN);
        expect(b).toHaveLength(INVENTORY_LINES_PER_COLUMN);
        const shownItems = [...a, ...b].filter(l => l.kind === 'item').length;
        expect(shownItems + layout.hidden).toBe(63);
        expect(layout.hidden).toBeGreaterThan(0);
        expect(b[b.length - 1]).toEqual({ kind: 'more', hidden: layout.hidden });
        // mai un'intestazione come ultima riga della prima colonna
        expect(a[a.length - 1].kind).not.toBe('group');
    });

    it('layoutLevelTable: se lo spazio non basta si accorciano le righe piu\' alte con «+N altri», le altre restano intere', () => {
        const slot = (n: number) => Array.from({ length: n }, (_, i) => ({ type: 'general', custom: false, name: `Talento ${i}` }));
        const levels = Array.from({ length: 20 }, (_, i) => ({
            level: i + 1, abilityBoost: false, slots: slot(i === 0 ? 7 : 2), freeFeats: [], features: [],
        }));
        const roomy = layoutLevelTable(levels, 400);
        expect(roomy.rows[0].left).toHaveLength(7);
        const tight = layoutLevelTable(levels, 20 * 8.2 + 4.2);
        expect(tight.usedMm).toBeLessThanOrEqual(20 * 8.2 + 4.2 + 0.01);
        const first = tight.rows[0].left;
        expect(first[first.length - 1]).toMatchObject({ kind: 'more' });
        const shownSlots = first.filter(l => l.kind === 'slot').length;
        expect((first[first.length - 1] as { hidden: number }).hidden + shownSlots).toBe(7);
        expect(tight.rows[1].left).toHaveLength(2);
    });
});
