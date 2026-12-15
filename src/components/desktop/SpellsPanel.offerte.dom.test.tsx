// @vitest-environment happy-dom
/**
 * Banco di certificazione, lotto L3: gli incantesimi offerti dal browser e i posti del repertorio stanno in utils/spellOffers.ts.
 * Sulle fixture QA il pannello montato deve elencare gli stessi incantesimi della funzione (stesso ordine, stesso totale) e mostrare
 * per ogni rango le stesse caselle vuote.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createEmptyCharacter, migrateCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getClassArchetypeDedications } from '../../utils/classArchetypeDedication';
import { secondaryClassView } from '../../utils/secondaryClassView';
import { getFeats, getSpells } from '../../data/pf2e-loader';
import { getArchetypeEntries, getCantripsKnownLimit, getSpellsKnownLimits, getValidKnownSpellIds, groupSpellsByRank, buildSpellSlugIndex, resolveSpellSlug } from '../../utils/spellListData';
import { getSpontaneousHeightenedSpells } from '../../utils/spellHeightening';
import {
    DEFAULT_SPELL_BROWSER_FILTERS, getEmptySpellCount, getOfferedSpells, getRankSpellLimit, getSpellBrowserState,
    type SpellBrowserFilters, type SpellBrowserQuery,
} from '../../utils/spellOffers';
import * as languageModule from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { en } from '../../i18n/en';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const t = (key: string) => en[key] || key;
beforeAll(() => {
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ language: 'en', t })) as never);
    vi.spyOn(languageModule, 'useLocalizedName').mockImplementation((() => (e: { name: string }) => e.name) as never);
    vi.spyOn(languageModule, 'useLocalizedRawDescription').mockImplementation((() => () => '') as never);
});
afterAll(() => { vi.restoreAllMocks(); });

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); document.body.innerHTML = ''; });

const fixture = (file: string): Character =>
    recalculateCharacter(migrateCharacter(JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${file}.json`), 'utf8'))));

const monta = async (character: Character) => {
    act(() => root.unmount());
    root = createRoot(container);
    await act(async () => { root.render(<DiceRollerProvider><SpellsPanel character={character} onCharacterUpdate={() => { /* nulla */ }} /></DiceRollerProvider>); });
};
const clicca = async (element: Element | null | undefined) => {
    expect(element).toBeTruthy();
    await act(async () => { (element as HTMLElement).click(); });
};
const bottone = (selettore: string, testo: string) => [...document.querySelectorAll(selettore)].find(b => b.textContent?.trim() === testo);
const cerca = async (testo: string) => {
    const input = document.querySelector<HTMLInputElement>('.spell-browser-modal .search-input')!;
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, testo);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
};

const TRADIZIONI: Record<string, string> = { mine: t('spells.myTraditions'), all: t('spells.allTraditions') };
const impostaFiltri = async (filtri: SpellBrowserFilters) => {
    await clicca(filtri.rankFilter === 'all' ? document.querySelector('.rank-filters .filter-btn') : bottone('.rank-btn', filtri.rankFilter === 0 ? 'C' : String(filtri.rankFilter)));
    await clicca(bottone('.tradition-btn', TRADIZIONI[filtri.traditionFilter] ?? t('traditions.' + filtri.traditionFilter)));
    const completa = document.querySelector<HTMLInputElement>('.browser-full-list-toggle input');
    if (completa && completa.checked !== filtri.showFullList) await clicca(completa);
    await cerca(filtri.searchQuery);
};

const confronta = async (query: SpellBrowserQuery, filtri: SpellBrowserFilters) => {
    const offerti = getOfferedSpells(getSpells(), query, filtri);
    await impostaFiltri(filtri);
    expect([...document.querySelectorAll('.spell-item-name')].map(e => e.textContent)).toEqual(offerti.slice(0, 300).map(s => s.name));
    const nota = document.querySelector('.spell-list-note')?.textContent ?? '';
    expect(nota.includes(`300 / ${offerti.length}`)).toBe(offerti.length > 300);
    return offerti.length;
};

const F = DEFAULT_SPELL_BROWSER_FILTERS;
const FILTRI: SpellBrowserFilters[] = [
    F,
    { ...F, rankFilter: 1 },
    { ...F, rankFilter: 0 },
    { ...F, rankFilter: 3, traditionFilter: 'all' },
    { ...F, traditionFilter: 'primal', searchQuery: 'fire' },
    { ...F, searchQuery: 'heal' },
    { ...F, showFullList: true },
];

const base = (character: Character): SpellBrowserQuery => ({
    character, activeSubTab: 'class', browserTarget: 'class', browserArchetypeSlug: null,
    browserSlotRank: null, browserSlotIndex: null, browserSlotAlt: false, browserMiraculous: false,
});

describe('SpellsPanel e utils/spellOffers: stesso elenco nel browser', () => {
    it.each([
        'QFA-14-bardo-spenti-L10', 'Q12-bardo-composizioni-L20', 'SS1-bardo-incantesimi-sacri-L8', 'Q13-chierico-fonte-divina-L12',
        'Q21-mago-bastone-del-fuoco-L5', 'DD1-guerriero-dedizione-chierico-L2',
    ])('«Aggiungi incantesimo» (%s)', async file => {
        const character = fixture(file);
        await monta(character);
        await clicca(bottone('.spell-actions-row .spell-action-btn', `+ ${t('actions.addSpell')}`));
        let totale = 0;
        for (const filtri of FILTRI) totale += await confronta(base(character), filtri);
        expect(totale).toBeGreaterThan(0);
    }, 120_000);

    it.each([
        'Q13-chierico-fonte-divina-L12', 'Q21-mago-bastone-del-fuoco-L5', 'Q52-mago-guerra-master-spotter-L14', 'SS2-mago-incantesimi-sacri-L8',
    ])('slot preparato, primo e ultimo libero di un rango (%s)', async file => {
        const character = fixture(file);
        for (const quale of ['primo', 'ultimo'] as const) {
            await monta(character);
            const gruppi = [...document.querySelectorAll('.spell-rows')].filter(g => g.querySelector(':scope > .spell-row.placeholder'));
            expect(gruppi.length, 'nessuno slot libero nella fixture').toBeGreaterThan(0);
            const gruppo = gruppi[gruppi.length - 1];
            const righe = [...gruppo.querySelectorAll(':scope > .spell-row')];
            const liberi = righe.filter(r => r.classList.contains('placeholder'));
            const riga = quale === 'primo' ? liberi[0] : liberi[liberi.length - 1];
            const rango = Number(gruppo.id.replace('spell-rank-rows-', ''));
            await clicca(riga);
            const query: SpellBrowserQuery = { ...base(character), browserSlotRank: rango, browserSlotIndex: righe.indexOf(riga) };
            let totale = 0;
            for (const filtri of FILTRI) totale += await confronta(query, filtri);
            expect(totale).toBeGreaterThan(0);
        }
    }, 120_000);

    it('voce d\'archetipo (Mago della Q21 con la Dedizione del Chierico)', async () => {
        const mago = fixture('Q21-mago-bastone-del-fuoco-L5');
        const dedizione = getFeats().find(f => f.id === 'cleric-dedication')!;
        const character = recalculateCharacter({
            ...mago,
            variantRules: { ...mago.variantRules, freeArchetype: true },
            feats: [...mago.feats, { featId: dedizione.id, level: 2, source: 'class', slotType: 'archetype' }],
        } as Character);
        const voce = getArchetypeEntries(character.spellcasting).find(e => !e.readOnly)!;
        expect(voce, 'nessuna voce d\'archetipo').toBeTruthy();
        await monta(character);
        await clicca(document.querySelector('.archetype-spellcasting-section .spell-action-btn'));
        const query: SpellBrowserQuery = { ...base(character), browserTarget: 'archetype', browserArchetypeSlug: voce.archetypeSlug };
        for (const filtri of [F, { ...F, rankFilter: 1 as const }, { ...F, traditionFilter: 'all', searchQuery: 'heal' }]) {
            expect(await confronta(query, filtri)).toBeGreaterThan(0);
        }
    }, 120_000);

    it('seconda classe (Classe Doppia, DC1): il browser lavora sulla vista della seconda classe', async () => {
        const character = fixture('DC1-mago-chierico-L5');
        const vista = secondaryClassView(character)!;
        expect(vista).toBeTruthy();
        await monta(character);
        await clicca(document.querySelector('[data-testid="secondary-class-subtab"]'));
        await clicca(bottone('.spell-actions-row .spell-action-btn', `+ ${t('actions.addSpell')}`));
        for (const filtri of [F, { ...F, rankFilter: 2 as const }]) {
            expect(await confronta(base(vista), filtri)).toBeGreaterThan(0);
        }
    }, 120_000);

    it('Furia di Sangue con un trucchetto senza tiro: per l\'ultimo restano solo quelli con tiro per colpire', async () => {
        const archetipo = getClassArchetypeDedications().find(e => e.featureName === 'Bloodrager')!;
        const vuoto = createEmptyCharacter();
        const barbaro = recalculateCharacter({ ...vuoto, classId: archetipo.classId, level: 4, classSpecializationId: 'instinct_bloodrager', variantRules: { ...vuoto.variantRules, freeArchetype: true } } as Character);
        const semplice = getSpells().find(s => s.rank === 0 && s.traditions.includes('arcane') && !s.traits.includes('attack'))!;
        const character = recalculateCharacter({ ...barbaro, spellcasting: { ...barbaro.spellcasting!, knownSpells: [semplice.id] } } as Character);
        expect(getSpellBrowserState(base(character)).bloodragerCantripMustAttack).toBe(true);
        await monta(character);
        await clicca(bottone('.spell-actions-row .spell-action-btn', `+ ${t('actions.addSpell')}`));
        expect(document.querySelector('[data-testid="bloodrager-cantrip-filter"]')).toBeTruthy();
        await confronta(base(character), { ...F, rankFilter: 0 });
        expect(getOfferedSpells(getSpells(), base(character), { ...F, rankFilter: 0 }).every(s => s.traits.includes('attack'))).toBe(true);
    }, 120_000);

    it('riti (O3S5)', async () => {
        const character = fixture('O3S5-mago-un-rito-L5');
        await monta(character);
        await clicca(bottone('.subtab-btn', t('tabs.rituals')));
        await clicca(document.querySelector('.rituals-header .spell-action-btn'));
        for (const filtri of [F, { ...F, searchQuery: 'a' }]) {
            expect(await confronta({ ...base(character), activeSubTab: 'rituals' }, filtri)).toBeGreaterThan(0);
        }
    }, 120_000);
});

describe('SpellsPanel e utils/spellOffers: stessi posti del repertorio', () => {
    it.each(['QFA-14-bardo-spenti-L10', 'Q12-bardo-composizioni-L20', 'QLV-04-bardo-L4', 'SS1-bardo-incantesimi-sacri-L8'])('%s', async file => {
        const character = fixture(file);
        await monta(character);
        const tutti = getSpells();
        const indice = buildSpellSlugIndex(tutti);
        const noti = getValidKnownSpellIds(character, tutti);
        const perRango = groupSpellsByRank(noti, slug => resolveSpellSlug(indice, slug));
        const limiti = getSpellsKnownLimits(character, tutti);
        const gruppi = [...document.querySelectorAll('.spell-rows')];
        expect(gruppi.length).toBeGreaterThan(0);
        for (const gruppo of gruppi) {
            const rango = Number(gruppo.id.replace('spell-rank-rows-', ''));
            const limite = rango === 0 ? getCantripsKnownLimit(character) : getRankSpellLimit(character, rango, limiti);
            const potenziati = rango === 0 ? [] : getSpontaneousHeightenedSpells(character, noti.map(id => resolveSpellSlug(indice, id)).filter(s => !!s) as never, rango);
            expect(gruppo.querySelectorAll(':scope > .spell-row.placeholder').length, `rango ${rango}`)
                .toBe(getEmptySpellCount(character, rango, limite, (perRango[rango] ?? []).length, potenziati));
        }
        expect(getArchetypeEntries(character.spellcasting)).toEqual([]);
    }, 120_000);
});
