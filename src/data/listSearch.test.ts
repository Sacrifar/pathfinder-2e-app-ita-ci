import { beforeAll, expect, it } from 'vitest';
import { CONTENT_CATEGORIES, clearDatasetCache, getDataset } from '../components/browse/browseData';
import { searchLookup } from '../services/quickLookup';
import { filterBackgrounds } from '../utils/backgroundFilter';
import { buildLanguagePickerRows, filterLanguagePickerRows } from '../utils/languagePicker';
import { creatureNameMatches } from '../utils/summonLocalization';
import { getCreatureIndex } from './creatureIndex';
import { searchCreatures } from '../services/creatureSearch';
import { findFormerName, formerNameCategory, loadFormerNames, searchWithFormerNames } from './formerItalianNames';
import { loadContentTranslations } from './i18n';
import { catalogNameMatches } from './formerCatalogNames';
import { getRemasterOldNames } from './remasterAliases';
import { getTactics } from './tactics';
import { foldQuery, matchesText } from '../utils/searchText';
import { ancestries, backgrounds, classes } from './index';

beforeAll(async () => { await loadContentTranslations(); await loadFormerNames(); clearDatasetCache(); }, 120_000);

it.each([
    ['Forager', 'Foraggiatore', 'Foraggiere'],
    ['Chained Drained Troll', 'Troll Prosciugato Incatenato', 'Troll Risucchiato Incatenato'],
    ['Subaquatic Marauder', 'Predone Subacqueo', 'Razziatore Subacqueo'],
])('evocazioni e archivio GM ritrovano %s anche col nome precedente', async (name, former, current) => {
    const index = await getCreatureIndex();
    for (const query of [former, current, name]) {
        expect.soft(creatureNameMatches(name, query), query).toBe(true);
        expect.soft(searchCreatures(index, query, 'it').map(e => e.name), query).toContain(name);
    }
});

it('i nomi precedenti funzionano anche con filtri propri', () => {
    expect(filterBackgrounds(backgrounds, { query: 'Ammaliatore di Animali' }).map(b => b.name)).toContain('Animal Whisperer');
    expect(creatureNameMatches('Brine Shark', 'squalo di salamoia')).toBe(true);
    const rows = buildLanguagePickerRows({ fixed: [], takenElsewhere: [], language: 'it' });
    expect(filterLanguagePickerRows(rows, { search: 'demoniaco', rarity: 'all', hideKnown: false }).map(r => r.label)).toContain('Daimonico');
    expect(searchLookup('Cangiante', 'it', 500, findFormerName).results.map(r => r.name)).toContain('Changeling');
});

it.each(['it', 'en'])('Sfoglia e ricerca rapida %s trovano Appraiser’s Eye con apostrofo semplice', lang => {
    const find = lang === 'it' ? findFormerName : undefined;
    const q = "appraiser's";
    const found = ['feats', 'spells', 'equipment'].flatMap(category => searchWithFormerNames(
        getDataset(category as 'feats' | 'spells' | 'equipment').items, q, i => i.search.includes(q), formerNameCategory(category), find));
    expect(found.map(i => i.name)).toContain('Appraiser’s Eye');
    expect(searchLookup(q, lang, 50, find).results.map(i => i.name)).toContain('Appraiser’s Eye');
});

it.each(CONTENT_CATEGORIES)('%s mantiene ogni nome corrente, gli alias Remaster e le corrispondenze parziali', category => {
    const items = getDataset(category).items;
    expect(items.length).toBeGreaterThan(0);
    const missing = items.filter(i => {
        const old = category === 'feats' || category === 'equipment' || category === 'spells' ? getRemasterOldNames(category, i.name) : [];
        return [i.name, i.nameIt, ...old].some(n => n && !i.search.includes(foldQuery(n)));
    });
    expect(missing.map(i => i.name)).toEqual([]);
    for (const q of ['a', 'di', 'mag', 'arm', 'fire', "dell’", 'ità']) {
        const original = items.filter(i => [i.name, i.nameIt].some(n => n?.toLowerCase().includes(q)));
        const found = new Set(searchWithFormerNames(items, q, i => i.search.includes(foldQuery(q)), formerNameCategory(category), findFormerName));
        expect(original.filter(i => !found.has(i)).map(i => i.name), q).toEqual([]);
    }
});

it('classi, stirpi e background conservano i nomi EN e IT insieme ai nomi precedenti', () => {
    for (const [category, rows] of [['classes', classes], ['ancestries', ancestries], ['backgrounds', backgrounds]] as const) {
        for (const row of rows) {
            for (const name of [row.name, row.nameIt]) {
                if (name) expect(catalogNameMatches(category, row, name.toUpperCase()), name).toBe(true);
            }
        }
    }
    expect(catalogNameMatches('classes', classes.find(c => c.name === 'Psychic')!, 'Psico')).toBe(true);
    expect(catalogNameMatches('ancestries', ancestries.find(a => a.name === 'Fleshwarp')!, 'Carnedeforme')).toBe(true);
});

it('tattiche, lingue e creature mantengono le corrispondenze nelle due lingue', () => {
    const tactics = getTactics();
    expect(tactics.length).toBeGreaterThan(0);
    for (const tactic of tactics) {
        for (const q of [tactic.name, tactic.nameIt, tactic.description.slice(0, 20)]) {
            if (!q) continue;
            const found = searchWithFormerNames(tactics, q, t => matchesText(t.nameIt, q) || matchesText(t.description, q), 'actions', findFormerName);
            expect(found, q).toContain(tactic);
        }
    }
    const rows = buildLanguagePickerRows({ fixed: [], takenElsewhere: [], language: 'it' });
    for (const row of rows) {
        for (const search of [row.label, row.value]) {
            expect(filterLanguagePickerRows(rows, { search, rarity: 'all', hideKnown: false }), search).toContain(row);
        }
    }
    for (const query of ['Brine Shark', 'Squalo', 'Salamoia']) expect(creatureNameMatches('Brine Shark', query), query).toBe(true);
});
