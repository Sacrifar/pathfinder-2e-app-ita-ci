/** La ricerca coi nomi italiani di prima: la tabella generata, quella degli oggetti letta al contrario e l'ordine dei risultati. */
import { createHash } from 'node:crypto';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { getActions, getArmor, getConditions, getFeats, getGear, getShields, getSpells, getWeapons } from './pf2e-loader';
import { FORMER_NAMES } from './generated/formerItalianNames.generated';
import { findFormerName, formerNameCategory, formerNameNote, isFoundInItalian, loadFormerNames, searchCatalog, searchWithFormerNames } from './formerItalianNames';
import { loadContentTranslations } from './i18n';
import { clearDatasetCache, getDataset } from '../components/browse/browseData';
import { searchLookup } from '../services/quickLookup';
import { searchTreasureCatalog, treasureCatalog } from '../utils/treasureItems';
import { FORMER_ITALIAN_ITEM_NAMES, findItemBySavedName, formerItalianNamesOfItem } from '../utils/formerItalianItemNames';

beforeAll(async () => { await loadContentTranslations(); await loadFormerNames(); clearDatasetCache(); }, 120_000);

const items = () => [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()];
const lines = (category: keyof typeof FORMER_NAMES) => FORMER_NAMES[category].trim().split('\n').map(line => line.split('|') as [string, string]);
const contains = (query: string) => (item: { name: string; nameIt?: string }) =>
    [item.name, item.nameIt ?? ''].some(name => name.toLowerCase().includes(query.toLowerCase()));

describe('tabella dei nomi italiani di prima', () => {
    it.each([
        ['spells', () => getSpells(), 250],
        ['feats', () => getFeats(), 800],
        ['actions', () => getActions(), 40],
        ['conditions', () => getConditions(), 8],
    ] as const)('%s: ogni nome di prima trova la voce di oggi, che ha un altro nome', (category, load, atLeast) => {
        const byName = new Map((load() as { name: string; nameIt?: string }[]).map(item => [item.name, item]));
        const rows = lines(category);
        expect(rows.length).toBeGreaterThanOrEqual(atLeast);
        const listed = rows.filter(([, english]) => byName.has(english));
        expect(listed.length).toBeGreaterThanOrEqual(atLeast);
        for (const [former, english] of listed) {
            const item = byName.get(english)!;
            expect(item.nameIt, former).not.toBe(former);
            // Un nome di prima contenuto in quello di oggi si trova già da solo
            expect(contains(former)(item) || findFormerName(category, item, former) !== undefined, `${former} → ${english}`).toBe(true);
        }
    });

    it('oggetti: la ricerca legge la stessa tabella delle schede salvate, in tutti e due i versi', () => {
        const all = items();
        let checked = 0;
        for (const item of all) {
            for (const former of formerItalianNamesOfItem(item)) {
                const saved = findItemBySavedName(all, former)?.name;
                const sharers = FORMER_ITALIAN_ITEM_NAMES.get(former) ?? [];
                expect(saved === item.name || sharers.includes(item.name), `${former} → ${item.name}, la scheda trova ${saved}`).toBe(true);
                checked += 1;
            }
        }
        expect(checked).toBeGreaterThan(500);
        const found = new Set(all.flatMap(item => [...formerItalianNamesOfItem(item)]));
        const catalog = new Set(all.map(item => item.name));
        for (const [former, english] of FORMER_ITALIAN_ITEM_NAMES) {
            if (english.some(name => catalog.has(name))) expect(found.has(former), former).toBe(true);
        }
    });
});

describe('la tabella generata è quella attesa', () => {
    /**
     * Righe e impronta di ogni categoria. Rossa? La tabella è cambiata, a mano o rigenerata. Dopo un lotto di nomi nuovi:
     * 1. aggiungi il commit del lotto a SNAPSHOTS in `scripts/generate-former-names.mjs`;
     * 2. `npm run generate:former-names` (serve la storia di git completa): riscrive la tabella e stampa le quattro righe qui sotto;
     * 3. copiale qui e guarda il diff della tabella.
     */
    const EXPECTED = {
        spells: '293 423933b81d5a5cfb',
        feats: '900 a6ce617db767bd11',
        actions: '55 f92dc87f9c776aa5',
        conditions: '8 5c3a0a9503ed7d84',
    };

    it('conteggi e impronte', () => {
        const actual = Object.fromEntries(Object.entries(FORMER_NAMES).map(([category, table]) => {
            const text = table.trim();
            return [category, `${text.split('\n').length} ${createHash('sha256').update(text).digest('hex').slice(0, 16)}`];
        }));
        expect(actual, 'tabella diversa: vedi il commento di EXPECTED per rigenerarla').toEqual(EXPECTED);
    });
});

describe('nomi diversi solo per un accento o un apostrofo', () => {
    const quick = (query: string) => searchLookup(query, 'it', 50, findFormerName).results.map(r => r.name);

    it('il catalogo mette Bastone e Staff prima dei prefissi e delle corrispondenze parziali', () => {
        for (const q of [' Bastone ', 'Staff']) {
            const results = searchCatalog(getWeapons(), q, contains(q.trim().toLowerCase()), 'equipment', findFormerName).slice(0, 50);
            expect(results[0].name).toBe('Staff');
            const prefixes = results.map(w => [w.name, w.nameIt].some(n => n?.toLowerCase().startsWith(q.trim().toLowerCase())));
            expect(prefixes[1]).toBe(true);
            expect(prefixes).toEqual([...prefixes].sort().reverse());
        }
    });

    it('Faerie Fire e Revealing Light si distinguono nella scelta italiana', () => {
        const names = ['Faerie Fire', 'Revealing Light'].map(name => getSpells().find(s => s.name === name)?.nameIt);
        expect(names).toEqual(['Luminescenza', 'Luce Rivelatrice']);
    });

    it('Luce Rivelatrice trova il nome attuale e quello precedente una volta ciascuno', () => {
        const query = 'Luce Rivelatrice';
        const found = searchCatalog(getSpells(), query, contains(query), 'spells', findFormerName);
        expect(found.map(s => s.name)).toEqual(['Revealing Light', 'Faerie Fire']);
    });

    it('«Bastone Bo» trova «Bastone Bō», senza nota: è lo stesso nome', () => {
        const found = searchWithFormerNames(getWeapons(), 'bastone bo', contains('bastone bo'), 'equipment', findFormerName);
        expect(found[0].name).toBe('Bo Staff');
        expect(found.map(w => w.name)).toContain('Dragonscale Bo Staff');
        expect(formerNameNote(findFormerName, 'equipment', found[0], 'bastone bo')).toBeUndefined();
        expect(quick('bastone bo')[0]).toBe('Bo Staff');
    });

    it('ogni nome di prima trova la sua voce anche senza accenti e con l\'apostrofo curvo, negli elenchi e nella ricerca rapida', () => {
        const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        const curly = (text: string) => text.replace(/'/g, '’');
        const lost: string[] = [];
        for (const [category, load] of [['spells', getSpells], ['feats', getFeats]] as const) {
            const byName = new Map((load() as { name: string; nameIt?: string }[]).map(item => [item.name, item]));
            for (const [former, english] of lines(category)) {
                const item = byName.get(english);
                if (!item) continue;
                for (const query of new Set([former, plain(former), curly(former)])) {
                    if (searchWithFormerNames([item], query, contains(query), category, findFormerName).length === 0) lost.push(query);
                }
            }
        }
        for (const weapon of getWeapons()) {
            for (const former of formerItalianNamesOfItem(weapon)) {
                for (const query of new Set([former, plain(former), curly(former)])) {
                    if (searchWithFormerNames([weapon], query, contains(query), 'equipment', findFormerName).length === 0) lost.push(query);
                }
            }
        }
        expect(lost).toEqual([]);
        expect(quick('respirare sott’acqua')).toContain('Water Breathing');
        expect(quick('familiarita con le armi gnome')).toContain('Gnome Weapon Familiarity');
    });
});

describe('senza accenti o con l\'apostrofo curvo si trovano tutte le voci di oggi, anche quelle senza un nome di prima', () => {
    type Row = { name: string; nameIt?: string };
    const plain = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const LISTS = [['equipment', items], ['spells', getSpells], ['feats', getFeats], ['actions', getActions]] as const;

    it.each([
        ['feats', 'familiarita', 32], ['feats', 'furtivita', 9], ['equipment', 'elettricita', 11], ['spells', 'verita', 5],
    ] as const)('%s: «%s», %i voci', (category, query, count) => {
        const list = LISTS.find(([name]) => name === category)![1]() as Row[];
        const names = searchWithFormerNames(list, query, contains(query), category, findFormerName).filter(i => plain(i.nameIt ?? '').includes(query));
        expect(names).toHaveLength(count);
    });

    it('ogni parola con l\'accento dei nomi di oggi, in ogni elenco, nella ricerca rapida e in inglese', () => {
        const partial: string[] = [];
        for (const [category, load] of LISTS) {
            const list = load() as Row[];
            const folded = list.map(item => `${plain(item.name)}\n${plain(item.nameIt ?? '')}`);
            const words = new Set(list.flatMap(item => (item.nameIt ?? '').toLowerCase().split(/[^\p{L}]+/u)).filter(word => word.length > 2 && plain(word) !== word));
            expect(words.size, category).toBeGreaterThan(5);
            for (const word of words) {
                const query = plain(word);
                const found = new Set(searchWithFormerNames(list, query, contains(query), category, findFormerName));
                if (list.some((item, i) => folded[i].includes(query) && !found.has(item))) partial.push(`${category}: ${query}`);
                // The same names must be findable without accents even without the Italian former-name table.
                const english = new Set(searchWithFormerNames(list, query, contains(query), category));
                if (list.some((item, i) => folded[i].includes(query) && !english.has(item))) partial.push(`${category}, inglese: ${query}`);
            }
        }
        expect(partial).toEqual([]);
        const quick = searchLookup('familiarita', 'it', 5000, findFormerName).results;
        expect(quick.filter(r => r.category === 'feats')).toHaveLength(32);
        expect(searchLookup('familiarita', 'en', 5000).results.filter(r => r.category === 'feats')).toHaveLength(32);
        // Anche i lignaggi nella ricerca rapida seguono la stessa regola
        const heritages = getDataset('heritages').items.filter(h => plain(h.nameIt ?? '') !== (h.nameIt ?? '').toLowerCase());
        expect(heritages.length).toBeGreaterThan(0);
        for (const h of heritages) expect(searchLookup(plain(h.nameIt!), 'it', 5000, findFormerName).results.map(r => r.name), h.nameIt).toContain(h.name);
    });

    it('un elenco che cerca solo nel nome mostrato non riceve voci per il nome inglese', () => {
        const list: Row[] = [{ name: 'Unique café bomb', nameIt: 'Ampolla caffè' }, { name: 'Unique without translation' }];
        const onlyShown = (query: string) => (item: Row) => (item.nameIt ?? item.name).toLowerCase().includes(query);
        const search = (query: string) => searchWithFormerNames(list, query, onlyShown(query), 'equipment', findFormerName, 'shown');
        expect(search('unique')).toEqual([list[1]]);
        expect(search('cafe')).toEqual([]);
        expect(search('caffe')).toEqual([list[0]]);
        expect(isFoundInItalian(findFormerName, 'equipment', list[0], 'unique')).toBe(false);
        expect(isFoundInItalian(findFormerName, 'equipment', list[0], 'caffe')).toBe(true);
    });

    it('i nomi senza accenti si preparano una volta sola, non a ogni lettera', () => {
        const spells = getSpells();
        const search = (query: string) => searchWithFormerNames(spells, query, contains(query), 'spells', findFormerName);
        search('ver');
        const normalize = vi.spyOn(String.prototype, 'normalize');
        search('veri');
        const calls = normalize.mock.calls.length;
        normalize.mockRestore();
        expect(calls).toBeLessThan(spells.length / 10);
    });
});

describe('ordine dei risultati', () => {
    it.each(['lam', 'sto', 'mar', 'pres', 'ric', 'men', 'can', 'fal'])('«%s»: chi il filtro di oggi prende già resta al suo posto, il nome di prima aggiunge solo la nota', query => {
        const filter = (item: { name: string; nameIt?: string; traits: string[] }) => contains(query)(item) || item.traits.some(t => t.toLowerCase().includes(query));
        for (const [category, list] of [['equipment', getWeapons()], ['feats', getFeats()], ['spells', getSpells()]] as const) {
            const today = (list as { name: string; nameIt?: string; traits: string[] }[]).filter(filter);
            const found = searchWithFormerNames(list as typeof today, query, filter, category, findFormerName);
            expect(found.slice(0, today.length).map(i => i.name), category).toEqual(today.map(i => i.name));
        }
        // Ricerca rapida: con i nomi di prima le righe di sempre restano nello stesso ordine
        const before = searchLookup(query, 'it', 5000).results.map(r => r.name);
        expect(searchLookup(query, 'it', 5000, findFormerName).results.slice(0, before.length).map(r => r.name)).toEqual(before);
    });

    it('una voce trovata per un tratto tiene il posto e ha la nota', () => {
        const items = [
            { name: 'Z', nameIt: 'Zeta', traits: ['stoccata'] }, { name: 'Rapier', nameIt: 'Spada da Lato', traits: ['stoccata'] }, { name: 'Y', nameIt: 'Stoccafisso', traits: [] },
        ];
        const filter = (item: typeof items[number]) => contains('stocc')(item) || item.traits.some(t => t.includes('stocc'));
        expect(searchWithFormerNames(items, 'stocc', filter, 'equipment', findFormerName)).toEqual(items);
        expect(formerNameNote(findFormerName, 'equipment', items[1], 'stocc')).toBe('Stocco');
    });

    it('tesoro del GM: il nome esatto viene per primo, poi chi comincia così', () => {
        const names = searchTreasureCatalog(treasureCatalog(), 'Mazzafrusto', findFormerName).map(e => e.nameIt);
        expect(names[0]).toBe('Mazzafrusto');
        expect(searchTreasureCatalog(treasureCatalog(), 'bastone bo', findFormerName)[0].name).toBe('Bo Staff');
    });

    it('un nome di prima che oggi è di un altro oggetto mostra per primo quello di oggi', () => {
        const found = searchWithFormerNames(getWeapons(), 'Falcione', contains('Falcione'), 'equipment', findFormerName).map(w => w.name);
        expect(found[0]).toBe('Glaive');
        expect(found).toContain('Falchion');
        const flail = searchWithFormerNames(getWeapons(), 'mazzafrusto', contains('mazzafrusto'), 'equipment', findFormerName).map(w => w.name);
        expect(flail[0]).toBe('Flail');
        expect(flail[flail.length - 1]).toBe('Morningstar');
    });

    it('chi si trova coi nomi di oggi, inglese compreso, viene prima e non ha la nota', () => {
        const spells = getSpells();
        const found = searchWithFormerNames(spells, 'charm', contains('charm'), 'spells', findFormerName);
        const charm = found.find(s => s.name === 'Charm')!;
        expect(findFormerName('spells', charm, 'charm')).toBeUndefined();
        expect(findFormerName('spells', charm, 'Ammaliamento')).toBe('Ammaliamento');
        expect(findFormerName('spells', charm, '  AMMALIAMENTO ')).toBe('Ammaliamento');
    });

    it('sotto le tre lettere, senza cercatore (inglese) o senza risultati di prima l\'elenco è quello del filtro', () => {
        const weapons = getWeapons();
        for (const [query, find] of [['fa', findFormerName], ['falcione', undefined], ['', findFormerName], ['spada', undefined]] as const) {
            expect(searchWithFormerNames(weapons, query, contains(query), 'equipment', find)).toEqual(weapons.filter(contains(query)));
        }
    });

    it('le categorie di /browse senza nomi di prima non si cercano', () => {
        expect(formerNameCategory('deities')).toBeUndefined();
        expect(formerNameCategory('spells')).toBe('spells');
    });
});
