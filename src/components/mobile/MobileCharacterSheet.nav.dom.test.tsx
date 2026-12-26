// @vitest-environment happy-dom
/**
 * UX-L8 «Navigazione mobile» (S09, S10), DOM reale:
 * - S09: la scheda ricorda l'ultimo tab per personaggio (localStorage); un altro personaggio o uno senza classe parte da «Creazione»;
 *   con localStorage che lancia non c'e' nessun crash e la scheda resta usabile;
 * - S10: il tocco su un talento scelto apre un dettaglio in sola lettura (nome, descrizione) con «Modifica»; «Rimuovi» non c'e'
 *   nel dettaglio; «Modifica» chiude il dettaglio e chiama la scelta del piano (il selettore).
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import React, { act, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import type { Character, Pet } from '../../types';
import * as diceRollerModule from '../../hooks/useDiceRoller';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Sheet = typeof import('./MobileCharacterSheet').MobileCharacterSheet;
type Mod = {
    MobileCharacterSheet: Sheet;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    createEmptyCharacter: () => Character;
    en: Record<string, string>;
    featName: string;
    featId: string;
    storageKey: string;
    FeatsPanel: typeof import('../desktop/FeatsPanel').FeatsPanel;
    humanId: string;
    dwarfFeat: { id: string; name: string };
};
let m: Mod;
let container: HTMLDivElement;
let root: Root;

beforeAll(async () => {
    // Import in sequenza (vedi touchTargets.dom.test.tsx): in parallelo i cicli tra moduli possono non risolversi
    const types = await import('../../types');
    const sheet = await import('./MobileCharacterSheet');
    const lang = await import('../../hooks/useLanguage');
    const data = await import('../../data');
    const en = await import('../../i18n/en');
    const i18n = await import('../../data/i18n');
    const tabStorage = await import('../../utils/mobileSheetTab');
    const featsPanel = await import('../desktop/FeatsPanel');
    await i18n.loadContentTranslations();
    const dwarfFeat = data.getFeats().find(f => f.category === 'ancestry' && f.traits.some(tr => tr.toLowerCase() === 'dwarf'))!;
    const feat =data.getFeats().find(f => f.id === 'double-slice') ?? data.getFeats().find(f => f.description.length > 40)!;
    m = {
        MobileCharacterSheet: sheet.MobileCharacterSheet, LanguageProvider: lang.LanguageProvider,
        createEmptyCharacter: types.createEmptyCharacter as () => Character, en: en.en as Record<string, string>,
        featName: feat.name, featId: feat.id, storageKey: tabStorage.MOBILE_SHEET_TAB_STORAGE_KEY,
        FeatsPanel: featsPanel.FeatsPanel, humanId: data.ancestries.find(a => a.name === 'Human')!.id,
        dwarfFeat: { id: dwarfFeat.id, name: dwarfFeat.name },
    };
}, 300_000);

beforeEach(() => {
    // Il vero provider monta i dadi 3D: qui servono solo i pulsanti, il tiro e' un finto
    vi.spyOn(diceRollerModule, 'useDiceRoller').mockImplementation((() => ({ rollDice: vi.fn() })) as never);
    try { localStorage.clear(); localStorage.setItem('pf2e-language', 'en'); } catch { /* nessun localStorage */ }
    // Navigazione a linguette della classica, montata direttamente.
    localStorage.setItem('pf2e-mobile-ui', 'attuale');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
// happy-dom definisce `scrollIntoView`, `scrollBy`, `scrollWidth` e `scrollLeft` su `Element`, non su `HTMLElement`: con
// `vi.spyOn(HTMLElement.prototype, …)` il ripristino lascia su `HTMLElement.prototype` una proprieta' PROPRIA, e lo spy resta nel registro di
// vitest, quindi ogni `restoreAllMocks` successivo (anche di un altro file) la ricrea. Con `isolate: false` copre nei file dopo gli stub su
// `Element.prototype` (LevelSidebar.pending: `scrollIntoView` mai chiamato). Si ridefiniscono a mano e si rimette tutto com'era.
const restorers: Array<() => void> = [];
function overridePrototypeMember(key: string, descriptor: PropertyDescriptor): void {
    const before = Object.getOwnPropertyDescriptor(HTMLElement.prototype, key);
    Object.defineProperty(HTMLElement.prototype, key, { configurable: true, ...descriptor });
    restorers.push(() => {
        if (before) Object.defineProperty(HTMLElement.prototype, key, before);
        else Reflect.deleteProperty(HTMLElement.prototype, key);
    });
}
const restorePrototypeMembers = () => { while (restorers.length) restorers.pop()!(); };
const OWN_BEFORE = ['scrollIntoView', 'scrollBy', 'scrollWidth', 'scrollLeft'].filter(key => Object.prototype.hasOwnProperty.call(HTMLElement.prototype, key));
afterAll(() => {
    // il file non lascia proprietà nuove sul prototipo per i file successivi dello stesso worker
    expect(['scrollIntoView', 'scrollBy', 'scrollWidth', 'scrollLeft'].filter(key => Object.prototype.hasOwnProperty.call(HTMLElement.prototype, key))).toEqual(OWN_BEFORE);
});

afterEach(() => {
    vi.restoreAllMocks();
    restorePrototypeMembers();
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
    try { localStorage.clear(); } catch { /* nessun localStorage */ }
});

const hero = (id: string, withClass = true): Character => ({
    ...m.createEmptyCharacter(), id, name: `Hero ${id}`, classId: withClass ? 'some-class' : '', level: 2,
    feats: [{ featId: m.featId, level: 2, source: 'class' }],
} as unknown as Character);

type Choice = ComponentProps<Sheet>['sections'][number]['choices'][number];
const featChoice = (onClick: () => void): Choice => ({
    id: 'classFeat2-0', type: 'classFeat', label: 'feats.class', value: m.featName, featEntryIndex: 0, required: true, onClick,
});

const mount = async (character: Character, choices: Choice[] = [], panels: ComponentProps<Sheet>['panels'] = {}) => {
    await act(async () => {
        root.render(<MemoryRouter><m.LanguageProvider><m.MobileCharacterSheet
            character={character} onCharacterUpdate={vi.fn()} onOpenSelection={vi.fn()} onMenuClick={vi.fn()} onClassClick={vi.fn()}
            onRest={vi.fn()} onAddCondition={vi.fn()} onAddBuff={vi.fn()} onSkillClick={vi.fn()}
            sections={[{ level: 2, choices }]} skills={[]} ac={10} perception={0} panels={panels}
        /></m.LanguageProvider></MemoryRouter>);
    });
};
const unmount = async () => { await act(async () => { root.unmount(); }); root = createRoot(container); };
const tabButton = (key: string) => [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(b => b.textContent === m.en[`mobileSheet.tab.${key}`])!;
const selectedTab = () => container.querySelector('[role="tab"][aria-selected="true"]')?.textContent;

it('nella classica il riordino resta autonomo anche con un solo oggetto', async () => {
    const character = hero('order');
    character.equipment = [{ id: 'rope', name: 'Rope', bulk: 0 } as Character['equipment'][number]];
    await mount(character);
    await act(async () => tabButton('gear').click());
    const order = container.querySelector<HTMLDetailsElement>('details.mobile-inventory-order');
    expect(order?.open).toBe(false);
    expect(order!.closest('.phone-gear-tools')).toBeNull();
    await act(async () => order!.querySelector('summary')!.click());
    expect(order!.open).toBe(true);
    expect(order!.querySelector('.mobile-stat-row')?.textContent).toContain('Rope');
});

describe('S09: tab ricordato per personaggio', () => {
    it('scelgo «Difesa», rimonto lo stesso personaggio: «Difesa»; un altro personaggio: «Creazione»', async () => {
        await mount(hero('a'));
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.build']);
        await act(async () => { tabButton('defense').click(); });
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.defense']);
        await unmount();
        await mount(hero('a'));
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.defense']);
        await unmount();
        await mount(hero('b'));
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.build']);
    });

    it('un personaggio senza classe parte da «Creazione» anche con un tab ricordato', async () => {
        localStorage.setItem(m.storageKey, JSON.stringify([['c', 'defense']]));
        await mount(hero('c', false));
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.build']);
        await unmount();
        await mount(hero('c'));
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.defense']);
    });

    it('un valore ricordato non valido o un JSON rovinato ripiegano su «Creazione»', async () => {
        localStorage.setItem(m.storageKey, JSON.stringify([['d', 'nonesiste']]));
        await mount(hero('d'));
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.build']);
        await unmount();
        localStorage.setItem(m.storageKey, '{rotto');
        await mount(hero('d'));
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.build']);
    });

    it('con localStorage che lancia: nessun crash e il cambio tab funziona per la visita', async () => {
        const boom = () => { throw new Error('storage bloccato'); };
        vi.stubGlobal('localStorage', { getItem: boom, setItem: boom, removeItem: boom, clear: boom, key: boom, length: 0 });
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        await mount(hero('e'));
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.build']);
        await act(async () => { tabButton('defense').click(); });
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.defense']);
    });

    it('la chiave resta limitata: oltre 30 personaggi si perdono i piu\' vecchi', async () => {
        const mod = await import('../../utils/mobileSheetTab');
        for (let i = 0; i < 45; i++) mod.rememberTab(`id-${i}`, 'defense');
        const entries = JSON.parse(localStorage.getItem(m.storageKey) || '[]') as string[][];
        expect(entries).toHaveLength(mod.MOBILE_SHEET_TAB_MAX_ENTRIES);
        expect(entries[entries.length - 1][0]).toBe('id-44');
        expect(entries[0][0]).toBe('id-15');
        mod.rememberTab('id-20', 'gear');
        const again = JSON.parse(localStorage.getItem(m.storageKey) || '[]') as string[][];
        expect(again).toHaveLength(mod.MOBILE_SHEET_TAB_MAX_ENTRIES);
        expect(again[again.length - 1]).toEqual(['id-20', 'gear']);
    });
});

describe('barra delle schede: indicazione di scorrimento (UX telefono-al-tavolo UX-01)', () => {
    // happy-dom non fa layout: larghezza della barra e posizione dello scorrimento si simulano
    let scrollLeft = 0;
    let scrollWidth = 979;
    const stubSizes = () => {
        const isNav = (el: Element) => el.classList.contains('mobile-sheet-tabs');
        vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) { return isNav(this) ? 375 : 0; });
        overridePrototypeMember('scrollWidth', { get(this: HTMLElement) { return isNav(this) ? scrollWidth : 0; } });
        overridePrototypeMember('scrollLeft', { get(this: HTMLElement) { return isNav(this) ? scrollLeft : 0; }, set() { /* happy-dom non scorre */ } });
    };
    beforeEach(() => { scrollLeft = 0; scrollWidth = 979; });
    const more = (side: 'left' | 'right') => container.querySelector<HTMLButtonElement>(`.mobile-tabs-more-${side}`);
    const nav = () => container.querySelector<HTMLElement>('.mobile-sheet-tabs')!;
    const fireScroll = async () => { await act(async () => { nav().dispatchEvent(new Event('scroll')); }); };

    it('con schede fuori vista a destra compare «›»; scorrendo compare anche «‹», in fondo «›» sparisce', async () => {
        stubSizes();
        await mount(hero('bar1'));
        expect(more('right')).not.toBeNull();
        expect(more('left')).toBeNull();
        expect(more('right')!.getAttribute('aria-label')).toBe(m.en['mobileSheet.tabsNext']);
        scrollLeft = 300; await fireScroll();
        expect(more('left')?.getAttribute('aria-label')).toBe(m.en['mobileSheet.tabsPrev']);
        expect(more('right')).not.toBeNull();
        scrollLeft = 604; await fireScroll();
        expect(more('right')).toBeNull();
        expect(more('left')).not.toBeNull();
    });

    it('se tutte le schede ci stanno non compare nessun pulsante', async () => {
        scrollWidth = 375;
        stubSizes();
        await mount(hero('bar2'));
        expect(more('left')).toBeNull();
        expect(more('right')).toBeNull();
    });

    it('il tocco su «›» fa scorrere la barra in avanti senza cambiare scheda; i pulsanti stanno fuori dal tablist', async () => {
        stubSizes();
        const scrollBy = vi.fn();
        overridePrototypeMember('scrollBy', { writable: true, value: scrollBy });
        await mount(hero('bar3'));
        await act(async () => { more('right')!.click(); });
        expect(scrollBy).toHaveBeenCalledTimes(1);
        expect((scrollBy.mock.calls[0][0] as ScrollToOptions).left).toBeGreaterThan(0);
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.build']);
        const tablist = container.querySelector('[role="tablist"]')!;
        expect([...tablist.children].every(child => child.getAttribute('role') === 'tab')).toBe(true);
        expect(more('right')!.closest('[role="tablist"]')).toBeNull();
    });

    it('la scheda ricordata viene portata in vista al montaggio', async () => {
        const shown: string[] = [];
        overridePrototypeMember('scrollIntoView', { writable: true, value: function (this: HTMLElement) { shown.push(this.textContent ?? ''); } });
        localStorage.setItem(m.storageKey, JSON.stringify([['bar4', 'about']]));
        await mount(hero('bar4'));
        expect(shown).toContain(m.en['mobileSheet.tab.about']);
    });

    it('le chiavi nuove esistono anche in italiano', async () => {
        const italian = (await import('../../i18n/it')).it as Record<string, string>;
        for (const key of ['mobileSheet.tabsPrev', 'mobileSheet.tabsNext']) {
            expect(m.en[key], key).toBeTruthy();
            expect(italian[key], key).toBeTruthy();
        }
    });
});

describe('S10: tocco su un talento in mobile', () => {
    it('R33 il contatore porta al doppione anche se la casella ha già il talento', async () => {
        await mount(hero('duplicate'), [{ ...featChoice(vi.fn()), invalidDuplicate: true }]);
        const counter = container.querySelector<HTMLButtonElement>('.mobile-pending-choices')!;
        expect(counter.textContent).toContain(m.en['builder.choicesToMakeOne']);
        await act(async () => { counter.click(); });
        expect(document.activeElement).toBe(featRow());
    });
    const modalText = () => document.querySelector('.detail-modal')?.textContent ?? '';
    const featRow = () => [...container.querySelectorAll<HTMLButtonElement>('button.mobile-build-choice')].find(b => b.textContent?.includes(m.featName))!;

    it('il tocco apre un dettaglio in sola lettura con nome, descrizione e «Modifica», senza «Rimuovi»', async () => {
        const open = vi.fn();
        await mount(hero('f'), [featChoice(open)]);
        await act(async () => { featRow().click(); });
        expect(open).not.toHaveBeenCalled();
        expect(document.querySelector('.detail-modal h2')?.textContent).toBe(m.featName);
        expect(document.querySelector('.detail-modal .action-full-description')?.textContent?.trim().length).toBeGreaterThan(10);
        const buttons = [...document.querySelectorAll<HTMLButtonElement>('.detail-modal button')].map(b => b.textContent);
        expect(buttons).toContain(m.en['actions.edit']);
        expect(modalText()).not.toContain(m.en['actions.remove']);
    });

    it('«Modifica» chiude il dettaglio e apre il selettore attuale (la scelta del piano)', async () => {
        const open = vi.fn();
        await mount(hero('g'), [featChoice(open)]);
        await act(async () => { featRow().click(); });
        const edit = [...document.querySelectorAll<HTMLButtonElement>('.detail-modal button')].find(b => b.textContent === m.en['actions.edit'])!;
        await act(async () => { edit.click(); });
        expect(open).toHaveBeenCalledTimes(1);
        expect(document.querySelector('.detail-modal')).toBeNull();
    });

    it('uno slot vuoto, una sotto-scelta e un talento regalato aprono la scelta come prima (niente dettaglio)', async () => {
        const slot = vi.fn(), child = vi.fn(), free = vi.fn();
        await mount(hero('h'), [
            { ...featChoice(slot), id: 'classFeat4-0', value: '', featEntryIndex: -1 },
            { ...featChoice(child), id: 'plan-choice', parentId: 'classFeat2-0' },
            { ...featChoice(free), id: 'freeFeat-x-2' },
        ]);
        const rows = [...container.querySelectorAll<HTMLButtonElement>('button.mobile-build-choice')];
        await act(async () => { rows.forEach(row => row.click()); });
        expect(slot).toHaveBeenCalledTimes(1);
        expect(child).toHaveBeenCalledTimes(1);
        expect(free).toHaveBeenCalledTimes(1);
        expect(document.querySelector('.detail-modal')).toBeNull();
    });
});

describe('S10 correttivo: tab «Talenti» della scheda mobile', () => {
    const featItem = () => [...container.querySelectorAll<HTMLElement>('.feat-item')].find(el => el.textContent?.includes(m.featName))!;
    const detailButtons = () => [...document.querySelectorAll<HTMLButtonElement>('.detail-modal button')];
    const mountFeats = async (character: Character, onFeatClick: () => void, detailFirst = true) => {
        await mount(character, [], { feats: <m.FeatsPanel character={character} hideBrowse detailFirst={detailFirst} onFeatClick={onFeatClick} /> });
        await act(async () => { tabButton('feats').click(); });
    };

    it('il tocco su un talento apre il dettaglio con nome e «Modifica», senza «Rimuovi»; il selettore non si apre', async () => {
        const open = vi.fn();
        await mountFeats(hero('t1'), open);
        await act(async () => { featItem().click(); });
        expect(open).not.toHaveBeenCalled();
        expect(document.querySelector('.detail-modal h2')?.textContent).toBe(m.featName);
        expect(document.querySelector('.detail-modal .action-full-description')?.textContent?.trim().length).toBeGreaterThan(10);
        expect(detailButtons().map(b => b.textContent)).toContain(m.en['actions.edit']);
        expect(document.querySelector('.detail-modal')?.textContent).not.toContain(m.en['actions.remove']);
    });

    it('«Modifica» chiude il dettaglio e apre il selettore per quello slot (featId e livello del talento)', async () => {
        const open = vi.fn();
        await mountFeats(hero('t2'), open);
        await act(async () => { featItem().click(); });
        await act(async () => { detailButtons().find(b => b.textContent === m.en['actions.edit'])!.click(); });
        expect(open).toHaveBeenCalledTimes(1);
        expect(open).toHaveBeenCalledWith(expect.objectContaining({ featId: m.featId, level: 2 }));
        expect(document.querySelector('.detail-modal')).toBeNull();
    });

    it('desktop (senza detailFirst): il tocco apre subito il selettore, nessun dettaglio', async () => {
        const open = vi.fn();
        await mountFeats(hero('t3'), open, false);
        await act(async () => { featItem().click(); });
        expect(open).toHaveBeenCalledTimes(1);
        expect(document.querySelector('.detail-modal')).toBeNull();
    });

    it('la nota della riga («non valido…») compare come sottotitolo del dettaglio', async () => {
        const character = { ...hero('t4'), ancestryId: m.humanId, feats: [{ featId: m.dwarfFeat.id, level: 1, source: 'ancestry' }] } as unknown as Character;
        await mountFeats(character, vi.fn());
        const item = [...container.querySelectorAll<HTMLElement>('.feat-item')].find(el => el.textContent?.includes(m.dwarfFeat.name))!;
        await act(async () => { item.click(); });
        expect(document.querySelector('.detail-modal .modal-subtitle')?.textContent).toBe(m.en['builder.invalidAncestryFeat']);
    });
});

describe('UX-L8 basse B: dettaglio dal tab «Talenti»', () => {
    const subtitle = () => document.querySelector('.detail-modal .modal-subtitle')?.textContent;
    const rowByName = (name: string) => [...container.querySelectorAll<HTMLElement>('.feat-item')].find(el => el.textContent?.includes(name))!;
    const featRow = () => [...container.querySelectorAll<HTMLButtonElement>('button.mobile-build-choice')].find(b => b.textContent?.includes(m.featName))!;
    // Per id (non per etichetta): vale anche con l'interfaccia in italiano
    const featsTab = () => [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(b => b.id.endsWith('-feats'))!;
    const mountFeats = async (character: Character) => {
        await mount(character, [], { feats: <m.FeatsPanel character={character} hideBrowse detailFirst onFeatClick={vi.fn()} /> });
        await act(async () => { featsTab().click(); });
    };

    it('il dettaglio aperto dal tab Talenti non sta dentro .mobile-sheet-track (l\'overlay copre lo schermo, lo swipe non lo tocca)', async () => {
        await mount(hero('b1'), [], { feats: <m.FeatsPanel character={hero('b1')} hideBrowse detailFirst onFeatClick={vi.fn()} /> });
        await act(async () => { tabButton('feats').click(); });
        await act(async () => { rowByName(m.featName).click(); });
        const modal = document.querySelector('.detail-modal');
        expect(modal).not.toBeNull();
        expect(container.querySelector('.mobile-sheet-track')).not.toBeNull();
        expect(modal!.closest('.mobile-sheet-track')).toBeNull();
        // un solo dettaglio, quello del foglio (il pannello non ne disegna uno proprio)
        expect(document.querySelectorAll('.detail-modal')).toHaveLength(1);
    });

    it('talento d\'archetipo con Archetipo Libero spento: il sottotitolo porta la nota d\'inattivita\' (en)', async () => {
        const character = { ...hero('b2'), feats: [{ featId: m.featId, level: 2, source: 'class', slotType: 'archetype' }] } as unknown as Character;
        await mountFeats(character);
        await act(async () => { rowByName(m.featName).click(); });
        expect(subtitle()).toBe(m.en['feats.inactiveFreeArchetype']);
    });

    it('talento d\'archetipo con Archetipo Libero spento: il sottotitolo porta la nota d\'inattivita\' (it)', async () => {
        localStorage.setItem('pf2e-language', 'it');
        const it = (await import('../../i18n/it')).it as Record<string, string>;
        const character = { ...hero('b3'), feats: [{ featId: m.featId, level: 2, source: 'class', slotType: 'archetype' }] } as unknown as Character;
        await mountFeats(character);
        const row = [...container.querySelectorAll<HTMLElement>('.feat-item')][0];
        await act(async () => { row.click(); });
        expect(subtitle()).toBe(it['feats.inactiveFreeArchetype']);
        expect(subtitle()).not.toBe(m.en['feats.inactiveFreeArchetype']);
    });

    it('con Archetipo Libero attivo la nota d\'inattivita\' non compare', async () => {
        const character = { ...hero('b4'), variantRules: { freeArchetype: true }, feats: [{ featId: m.featId, level: 2, source: 'class', slotType: 'archetype' }] } as unknown as Character;
        await mountFeats(character);
        await act(async () => { rowByName(m.featName).click(); });
        expect(subtitle()).toBeUndefined();
    });

    it('le sotto-scelte del talento stanno nel sottotitolo insieme alle note', async () => {
        const character = { ...hero('b5'), feats: [{ featId: 'assurance', level: 2, source: 'skill', choices: ['Athletics'] }] } as unknown as Character;
        await mountFeats(character);
        await vi.waitFor(() => expect(container.querySelector('.feat-choices')?.textContent).toMatch(/\(.+\)/));
        const choices = container.querySelector('.feat-choices')!.textContent!.replace(/^\(|\)$/g, '');
        await act(async () => { container.querySelector<HTMLElement>('.feat-item')!.click(); });
        expect(subtitle()).toBe(choices);
    });

    it('stirpe diversa + talento d\'archetipo inattivo: entrambe le note, nell\'ordine della riga', async () => {
        const character = { ...hero('b6'), ancestryId: m.humanId, feats: [{ featId: m.dwarfFeat.id, level: 1, source: 'ancestry', slotType: 'archetype' }] } as unknown as Character;
        await mountFeats(character);
        await act(async () => { rowByName(m.dwarfFeat.name).click(); });
        expect(subtitle()).toBe(`${m.en['builder.invalidAncestryFeat']} · ${m.en['feats.inactiveFreeArchetype']}`);
    });

    it('riga del piano con stirpe non valida + dedica mancante: il sottotitolo le mostra entrambe', async () => {
        const value = `${m.featName} (${m.en['builder.invalidAncestryFeat']}) (${m.en['feats.unmetDedicationShort']})`;
        await mount(hero('b7'), [{ ...featChoice(vi.fn()), value, valueFlags: ['warning'] }]);
        await act(async () => { featRow().click(); });
        expect(subtitle()).toBe(`${m.en['builder.invalidAncestryFeat']} · ${m.en['feats.unmetDedicationShort']}`);
    });

    it('riga del piano con una sola nota: nel sottotitolo c\'e\' solo quella', async () => {
        const value = `${m.featName} (${m.en['feats.unmetDedicationShort']})`;
        await mount(hero('b8'), [{ ...featChoice(vi.fn()), value, valueFlags: ['warning'] }]);
        await act(async () => { featRow().click(); });
        expect(subtitle()).toBe(m.en['feats.unmetDedicationShort']);
    });
});

describe('UX-L8 basse B correttivo: dettaglio aperto che segue il personaggio', () => {
    const subtitle = () => document.querySelector('.detail-modal .modal-subtitle')?.textContent;
    const archetypeHero = (freeArchetype: boolean) => ({
        ...hero('c1'), variantRules: { freeArchetype },
        feats: [{ featId: m.featId, level: 2, source: 'class', slotType: 'archetype' }],
    } as unknown as Character);
    const mountFeats = async (character: Character) => {
        await mount(character, [], { feats: <m.FeatsPanel character={character} hideBrowse detailFirst onFeatClick={vi.fn()} /> });
    };

    it('Archetipo Libero acceso/spento col dettaglio aperto: il sottotitolo si aggiorna senza richiudere', async () => {
        await mountFeats(archetypeHero(false));
        await act(async () => { tabButton('feats').click(); });
        await act(async () => { container.querySelector<HTMLElement>('.feat-item')!.click(); });
        expect(subtitle()).toBe(m.en['feats.inactiveFreeArchetype']);
        await mountFeats(archetypeHero(true));
        expect(document.querySelector('.detail-modal')).not.toBeNull();
        expect(subtitle()).toBeUndefined();
        await mountFeats(archetypeHero(false));
        expect(subtitle()).toBe(m.en['feats.inactiveFreeArchetype']);
        expect(document.querySelectorAll('.detail-modal')).toHaveLength(1);
    });

    it('chiuso il dettaglio, un cambio del personaggio non lo riapre', async () => {
        await mountFeats(archetypeHero(false));
        await act(async () => { tabButton('feats').click(); });
        await act(async () => { container.querySelector<HTMLElement>('.feat-item')!.click(); });
        expect(document.querySelector('.detail-modal')).not.toBeNull();
        const close = document.querySelector<HTMLButtonElement>('.detail-modal .modal-close');
        await act(async () => { close!.click(); });
        expect(document.querySelector('.detail-modal')).toBeNull();
        await mountFeats(archetypeHero(true));
        expect(document.querySelector('.detail-modal')).toBeNull();
    });

    it('il talento tolto dal personaggio col dettaglio aperto: il dettaglio si chiude', async () => {
        await mountFeats(archetypeHero(false));
        await act(async () => { tabButton('feats').click(); });
        await act(async () => { container.querySelector<HTMLElement>('.feat-item')!.click(); });
        expect(document.querySelector('.detail-modal')).not.toBeNull();
        await mountFeats({ ...archetypeHero(false), feats: [] });
        expect(document.querySelector('.detail-modal')).toBeNull();
    });
});

describe('UX-L8 basse B correttivo: lo swipe non rimonta il pannello vicino', () => {
    const mounts: string[] = [];
    const unmounts: string[] = [];
    afterEach(() => { vi.unstubAllGlobals(); });
    const Probe = ({ name }: { name: string }) => {
        React.useEffect(() => { mounts.push(name); return () => { unmounts.push(name); }; }, [name]);
        return <p data-probe={name}>{name}</p>;
    };
    const touch = (target: Element, type: 'touchstart' | 'touchmove' | 'touchend', x: number) => {
        const event = new Event(type, { bubbles: true, cancelable: true }) as Event & { touches: unknown[]; changedTouches: unknown[] };
        const point = { clientX: x, clientY: 100 };
        event.touches = type === 'touchend' ? [] : [point];
        event.changedTouches = [point];
        target.dispatchEvent(event);
    };

    it('dopo uno swipe completato il pannello che era accanto diventa attivo: stesso nodo DOM, un solo montaggio, nessuno smontaggio', async () => {
        mounts.length = 0; unmounts.length = 0;
        // Senza animazione: lo scorrimento si chiude subito; il foglio ha larghezza 0 in happy-dom, quindi la si simula
        vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() }));
        vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(360);
        const panels = Object.fromEntries(['offense', 'gear', 'spells', 'pets', 'form', 'feats', 'actions', 'about'].map(k => [k, <Probe key={k} name={k} />]));
        await mount(hero('sw1'), [], panels);
        const tabKeys = () => [...container.querySelectorAll<HTMLElement>('[role="tab"]')].map(b => b.id.replace(/^.*-(?=[a-z]+$)/, ''));
        const keys = tabKeys();
        const start = keys.find((k, i) => k in panels && k !== 'about' && keys[i + 1] in panels)!;
        const next = keys[keys.indexOf(start) + 1];
        await act(async () => { container.querySelector<HTMLButtonElement>(`[role="tab"][id$="-${start}"]`)!.click(); });
        expect(container.querySelector(`[data-probe="${next}"]`)).toBeNull();
        const viewport = container.querySelector('.mobile-sheet-viewport')!;
        await act(async () => { touch(viewport, 'touchstart', 300); touch(viewport, 'touchmove', 200); });
        const peekNode = container.querySelector(`[data-probe="${next}"]`);
        expect(peekNode).not.toBeNull();
        expect(mounts.filter(n => n === next)).toHaveLength(1);
        await act(async () => { touch(viewport, 'touchend', 100); });
        expect(container.querySelector('[role="tab"][aria-selected="true"]')?.id.endsWith(`-${next}`)).toBe(true);
        // Il pannello vicino e' ora quello attivo: stesso nodo, niente smontaggio, niente secondo montaggio
        expect(container.querySelector(`[data-probe="${next}"]`)).toBe(peekNode);
        expect(container.querySelector('.mobile-sheet-content:not(.mobile-sheet-peek) [data-probe]')?.getAttribute('data-probe')).toBe(next);
        expect(mounts.filter(n => n === next)).toHaveLength(1);
        expect(unmounts.filter(n => n === next)).toHaveLength(0);
    });
});

// A window drawn from a tab panel: React hands its touches to the sheet's swipe even when it is on the page body
describe('uno swipe dentro una finestra non cambia tab', () => {
    afterEach(() => { vi.unstubAllGlobals(); });
    const touch = (target: Element, type: 'touchstart' | 'touchmove' | 'touchend', x: number) => {
        const event = new Event(type, { bubbles: true, cancelable: true }) as Event & { touches: unknown[]; changedTouches: unknown[] };
        const point = { clientX: x, clientY: 100 };
        event.touches = type === 'touchend' ? [] : [point];
        event.changedTouches = [point];
        target.dispatchEvent(event);
    };
    const windows = () => <>
        <p data-swipe="page">page</p>
        <div className="modal-overlay"><p data-swipe="inline">inline</p></div>
        <div className="hp-modal-overlay"><p data-swipe="hp">hp</p></div>
        {createPortal(<div className="modal-overlay"><p data-swipe="portal">portal</p></div>, document.body)}
        {createPortal(<p data-swipe="bare">portal without the overlay class</p>, document.body)}
    </>;

    it.each([
        ['page', true],
        ['portal', false],
        ['bare', false],
        ['inline', false],
        ['hp', false],
    ])('swipe su «%s»: cambia tab = %s', async (where, changes) => {
        // Senza animazione: lo scorrimento si chiude subito; il foglio ha larghezza 0 in happy-dom, quindi la si simula
        vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() }));
        vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(360);
        await mount(hero(`sw-${where}`), [], { gear: windows() });
        await act(async () => { tabButton('gear').click(); });
        const selected = () => container.querySelector('[role="tab"][aria-selected="true"]')!.id;
        const before = selected();
        const target = document.querySelector(`[data-swipe="${where}"]`)!;
        await act(async () => { touch(target, 'touchstart', 300); touch(target, 'touchmove', 200); });
        // While the finger is down too: a sheet that followed it and then sprang back would end on the same tab
        expect(container.querySelector<HTMLElement>('.mobile-sheet-track')!.style.transform !== '').toBe(changes);
        await act(async () => { touch(target, 'touchend', 100); });
        expect(selected() !== before).toBe(changes);
        if (!changes) expect(document.querySelector(`[data-swipe="${where}"]`)).toBe(target);
    });

    // The windows the tab panels draw inside themselves, with a `position: fixed` style and no overlay class: the real ones
    describe('nelle finestre in linea dei pannelli veri', () => {
        type Panel = React.FC<{ character: Character; onCharacterUpdate: (c: Character) => void }>;
        let PetsPanel: Panel;
        let ResourcesPanel: Panel;
        let CraftingPanel: Panel;
        let backStack: typeof import('../../hooks/useBackToClose').backToCloseCore;
        beforeAll(async () => {
            PetsPanel = (await import('../desktop/PetsPanel')).PetsPanel as Panel;
            ResourcesPanel = (await import('../desktop/ResourcesPanel')).ResourcesPanel as Panel;
            CraftingPanel = (await import('../desktop/CraftingPanel')).CraftingPanel as Panel;
            backStack = (await import('../../hooks/useBackToClose')).backToCloseCore;
        }, 300_000);

        // Each case ends with its window open, and `useBackToClose` lets go of its entry on a timer: wait for it before the next one
        afterEach(async () => {
            await unmount();
            await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
            expect(backStack.depth()).toBe(0);
        });

        it.each<[string, () => Panel, string[], string]>([
            ['aggiunta di un compagno', () => PetsPanel, ['+ Add familiar or companion'], 'pets.selectType'],
            ['abilità del famiglio', () => PetsPanel, ['Edit'], 'pets.familiar.abilities'],
            ['nuova risorsa', () => ResourcesPanel, ['+ Add'], 'resources.addResource'],
            ['nuova formula', () => CraftingPanel, ['+ Add Formula'], 'crafting.addFormula'],
            ['nuovo progetto', () => CraftingPanel, ['Crafting Projects', '+ New Project'], 'crafting.newProject'],
        ])('%s: lo swipe cambia tab dal pannello, non dalla finestra aperta', async (name, panel, buttons, titleKey) => {
            vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() }));
            vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(360);
            const familiar: Pet = { id: 'fam', name: 'Nyx', type: 'familiar', data: { abilities: [], selectedAbilities: [], masterAbilitiesCount: 2, familiarAbilitiesCount: 0 } };
            const character: Character = { ...hero(`sw-${name}`), pets: [familiar] };
            const Panel = panel();
            await mount(character, [], { gear: <Panel character={character} onCharacterUpdate={vi.fn()} /> });
            await act(async () => { tabButton('gear').click(); });

            const selected = () => container.querySelector('[role="tab"][aria-selected="true"]')!.id;
            const button = (label: string) => {
                const found = [...container.querySelectorAll('button')].find(b => b.textContent?.trim() === label || b.getAttribute('aria-label') === label);
                expect(found, label).toBeDefined();
                return found!;
            };
            const titles = () => [...container.querySelectorAll('h3')].filter(h => h.textContent?.trim() === m.en[titleKey]);
            /** Swipes from `target` and says whether the sheet followed the finger */
            const swipe = async (target: Element) => {
                await act(async () => { touch(target, 'touchstart', 300); touch(target, 'touchmove', 200); });
                const followed = container.querySelector<HTMLElement>('.mobile-sheet-track')!.style.transform !== '';
                await act(async () => { touch(target, 'touchend', 100); });
                return followed;
            };
            const before = selected();

            // Window closed: the same panel swipes as usual
            expect(await swipe(button(buttons[0]))).toBe(true);
            expect(selected()).not.toBe(before);
            await act(async () => { tabButton('gear').click(); });

            expect(titles()).toHaveLength(0);
            for (const label of buttons) await act(async () => { button(label).click(); });
            expect(titles()).toHaveLength(1);
            const [title] = titles();
            expect(await swipe(title)).toBe(false);
            expect(selected()).toBe(before);
            expect(title.isConnected).toBe(true);
        });
    });
});

describe('SF2 F1: la tab gia\' attiva non rigioca lo slide', () => {
    const panelClass = () => container.querySelector('[role="tabpanel"]')!.className;
    const slideClass = () => panelClass().split(/\s+/).filter(c => c.startsWith('mobile-slide-'));
    const typeLevel = async (value: string) => {
        const input = container.querySelector<HTMLInputElement>('input[aria-label="Level"]')!;
        await act(async () => {
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
            setter.call(input, value);
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
    };

    it('primo render: nessuna classe di slide; toccare la tab attiva e poi cambiare lo stato non ne aggiunge', async () => {
        await mount(hero('f1a'));
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.build']);
        expect(slideClass()).toEqual([]);
        await act(async () => { tabButton('build').click(); });
        await typeLevel('5');
        expect(container.querySelector<HTMLInputElement>('input[aria-label="Level"]')!.value).toBe('5');
        expect(slideClass()).toEqual([]);
    });

    it('dopo un cambio tab vero (slide «next») toccare la tab attiva non inverte la direzione', async () => {
        await mount(hero('f1b'));
        await act(async () => { tabButton('defense').click(); });
        expect(slideClass()).toEqual(['mobile-slide-next']);
        await act(async () => { tabButton('defense').click(); });
        expect(slideClass()).toEqual(['mobile-slide-next']);
        // Un ri-render qualunque (il personaggio cambia): il ref di direzione e' letto qui
        await mount(hero('f1b'));
        expect(slideClass()).toEqual(['mobile-slide-next']);
        await act(async () => { tabButton('defense').click(); });
        await mount(hero('f1b'));
        expect(slideClass()).toEqual(['mobile-slide-next']);
    });

    it('cambio vero subito dopo un tocco sulla tab attiva: slide nella direzione giusta (next poi prev)', async () => {
        await mount(hero('f1c'));
        await act(async () => { tabButton('build').click(); });
        await act(async () => { tabButton('skills').click(); });
        expect(slideClass()).toEqual(['mobile-slide-next']);
        await act(async () => { tabButton('defense').click(); });
        expect(slideClass()).toEqual(['mobile-slide-prev']);
    });

    it('tastiera: Home sulla prima tab (gia\' attiva) non anima; freccia destra anima in avanti', async () => {
        await mount(hero('f1d'));
        const key = async (target: HTMLElement, name: string) => { await act(async () => { target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true })); }); };
        await key(tabButton('build'), 'Home');
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.build']);
        await mount(hero('f1d'));
        expect(slideClass()).toEqual([]);
        await key(tabButton('build'), 'ArrowRight');
        expect(slideClass()).toEqual(['mobile-slide-next']);
        await key(tabButton('defense'), 'Home');
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.build']);
        expect(slideClass()).toEqual(['mobile-slide-prev']);
    });
});

describe('SF2 F1 correttivo: una tab che sparisce o ricompare non eredita la direzione dello slide', () => {
    const slideClass = () => container.querySelector('[role="tabpanel"]')!.className.split(/\s+/).filter(c => c.startsWith('mobile-slide-'));
    const withSpells = (id: string, on: boolean) => ({
        ...hero(id), spellcasting: { ...(hero(id).spellcasting ?? {}), rituals: on ? [{ id: 'r1' }] : [] },
    } as unknown as Character);

    it('Creazione → Incantesimi (slide next); l\'ultimo incantesimo sparisce: ripiego su Creazione senza slide; ricompare: nessuno slide', async () => {
        await mount(withSpells('f1e', true));
        await act(async () => { tabButton('spells').click(); });
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.spells']);
        expect(slideClass()).toEqual(['mobile-slide-next']);
        await mount(withSpells('f1e', false));
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.build']);
        expect(slideClass()).toEqual([]);
        await mount(withSpells('f1e', true));
        expect(selectedTab()).toBe(m.en['mobileSheet.tab.spells']);
        expect(slideClass()).toEqual([]);
        // un cambio vero dopo il ripiego anima di nuovo
        await act(async () => { tabButton('defense').click(); });
        expect(slideClass()).toEqual(['mobile-slide-prev']);
    });
});

describe('FL-2: i rituali si raggiungono anche sul telefono', () => {
    const withSkill = (id: string, proficiency: string) => ({ ...hero(id), skills: [{ name: 'Arcana', proficiency }] } as unknown as Character);

    it('chi non ha incantesimi ma è addestrato in Arcano (come il Rituali del desktop) trova «Incantesimi» → Rituali', async () => {
        await mount(withSkill('f2a', 'trained'));
        expect(tabButton('spells')).toBeTruthy();
    });

    it('chi non è addestrato in nessuna abilità dei riti e non ha incantesimi non vede la scheda', async () => {
        await mount(withSkill('f2b', 'untrained'));
        expect(tabButton('spells')).toBeUndefined();
    });
});

describe('UX-L8 basse B: DesktopCharacterLayout passa detailFirst solo al ramo mobile', () => {
    it('detailFirst compare su un solo FeatsPanel, quello della proprieta\' `feats` dei pannelli mobile; l\'altro (desktop) non lo riceve', async () => {
        // Analisi dell'albero JSX (non una regex sul sorgente: i `/>` interni alle props la spezzerebbero)
        const ts = await import('typescript');
        const { readFileSync } = await import('node:fs');
        // Il pannello del desktop vive in SheetTabContent (estratto dal layout): si guardano entrambi i file
        const files = ['src/components/desktop/DesktopCharacterLayout.tsx', 'src/components/desktop/SheetTabContent.tsx'];
        const sourceFiles = files.map(file => ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
        let sourceFile = sourceFiles[0];
        const usages: { attrs: string[]; mobileFeatsProperty: boolean }[] = [];
        const visit = (node: import('typescript').Node) => {
            if ((ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) && node.tagName.getText(sourceFile) === 'FeatsPanel') {
                const attrs = node.attributes.properties.map(p => (ts.isJsxAttribute(p) ? p.name.getText(sourceFile) : '...spread'));
                const parent = node.parent;
                const holder = ts.isJsxElement(parent) ? parent.parent : parent;
                usages.push({ attrs, mobileFeatsProperty: ts.isPropertyAssignment(holder) && holder.name.getText(sourceFile) === 'feats' });
            }
            ts.forEachChild(node, visit);
        };
        for (const sf of sourceFiles) { sourceFile = sf; visit(sf); }
        expect(usages.length).toBeGreaterThanOrEqual(2);
        const withDetailFirst = usages.filter(u => u.attrs.includes('detailFirst'));
        expect(withDetailFirst).toHaveLength(1);
        expect(withDetailFirst[0].mobileFeatsProperty).toBe(true);
        const desktop = usages.filter(u => !u.attrs.includes('detailFirst'));
        expect(desktop.length).toBeGreaterThanOrEqual(1);
        expect(desktop.some(u => u.attrs.includes('character'))).toBe(true);
    });
});

describe('basse L-c: due copie dello stesso talento nel dettaglio', () => {
    const subtitle = () => document.querySelector('.detail-modal .modal-subtitle')?.textContent;
    const assurance = (choice: string) => ({ featId: 'assurance', level: 2, source: 'skill', choices: [choice] });
    const withFeats = (feats: unknown[]) => ({ ...hero('lc'), feats }) as unknown as Character;
    const render = async (character: Character) => {
        await mount(character, [], { feats: <m.FeatsPanel character={character} hideBrowse detailFirst onFeatClick={vi.fn()} /> });
    };
    const labelOf = (index: number) => container.querySelectorAll('.feat-item')[index]?.querySelector('.feat-choices')?.textContent?.replace(/^\(|\)$/g, '');

    it('apro la seconda Assurance (Furtività) e il personaggio si aggiorna con un talento in testa: il dettaglio resta sulla seconda', async () => {
        await render(withFeats([assurance('Athletics'), assurance('Stealth')]));
        await act(async () => { tabButton('feats').click(); });
        await vi.waitFor(() => expect(labelOf(1)).toBeTruthy());
        const first = labelOf(0)!;
        const second = labelOf(1)!;
        expect(first).not.toBe(second);
        await act(async () => { container.querySelectorAll<HTMLElement>('.feat-item')[1].click(); });
        expect(subtitle()).toBe(second);
        // altro oggetto personaggio: un talento in piu' prima delle due copie sposta gli indici; l'ordine delle due copie si inverte
        await render(withFeats([{ featId: m.featId, level: 1, source: 'class' }, assurance('Stealth'), assurance('Athletics')]));
        await vi.waitFor(() => expect(subtitle()).toBe(second));
        expect(subtitle()).not.toBe(first);
    });

    it('se la voce aperta sparisce (le due copie restano uguali tra loro e una viene tolta tra le altre): il dettaglio si chiude, non mostra un\'altra copia', async () => {
        await render(withFeats([assurance('Athletics'), assurance('Stealth')]));
        await act(async () => { tabButton('feats').click(); });
        await vi.waitFor(() => expect(labelOf(1)).toBeTruthy());
        await act(async () => { container.querySelectorAll<HTMLElement>('.feat-item')[1].click(); });
        expect(document.querySelector('.detail-modal')).not.toBeNull();
        await render(withFeats([assurance('Athletics')]));
        await vi.waitFor(() => expect(document.querySelector('.detail-modal')).toBeNull());
    });
});
