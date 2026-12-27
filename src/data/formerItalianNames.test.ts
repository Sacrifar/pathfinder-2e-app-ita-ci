/** La ricerca coi nomi italiani di prima: la tabella generata, quella degli oggetti letta al contrario e l'ordine dei risultati. */
import { beforeAll, describe, expect, it } from 'vitest';
import { getActions, getArmor, getConditions, getFeats, getGear, getShields, getSpells, getWeapons } from './pf2e-loader';
import { FORMER_NAMES } from './generated/formerItalianNames.generated';
import { findFormerName, formerNameCategory, loadFormerNames, searchWithFormerNames } from './formerItalianNames';
import { loadContentTranslations } from './i18n';
import { FORMER_ITALIAN_ITEM_NAMES, findItemBySavedName, formerItalianNamesOfItem } from '../utils/formerItalianItemNames';

beforeAll(async () => { await loadContentTranslations(); await loadFormerNames(); }, 120_000);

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

describe('ordine dei risultati', () => {
    it('un nome di prima che oggi è di un altro oggetto mostra per primo quello di oggi', () => {
        const found = searchWithFormerNames(getWeapons(), 'Falcione', contains('Falcione'), 'equipment', findFormerName).map(w => w.name);
        expect(found[0]).toBe('Glaive');
        expect(found).toContain('Falchion');
        const flail = searchWithFormerNames(getWeapons(), 'mazzafrusto', contains('mazzafrusto'), 'equipment', findFormerName).map(w => w.name);
        expect(flail[0]).toBe('Flail');
        expect(flail.at(-1)).toBe('Morningstar');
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
