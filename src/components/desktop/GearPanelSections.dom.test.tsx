// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getGear, getShields, getWeapons, classes } from '../../data';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types';
import { GearPanel } from './GearPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

const storageKey = 'pf2e-gear-collapsed';
const item = (name: string, extra: Partial<EquippedItem> = {}) =>
    ({ id: 'test-' + name, instanceId: name, name, bulk: 0, ...extra } as EquippedItem);
const equipment = [item('Corda'), item('Mantello', { worn: true }), item('Sacco', { isContainer: true }), item('Libro', { containerId: 'Sacco' })];
let host: HTMLDivElement;
let root: Root;
const update = vi.fn();

beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});
afterEach(() => {
    act(() => root.unmount());
    host.remove();
    localStorage.clear();
    update.mockClear();
    vi.unstubAllGlobals();
});

function render(id = 'A', entries = equipment, touchControls = false, target = root, compactTools = false) {
    const character = { ...createEmptyCharacter(), id, classId: classes.find(c => c.name === 'Fighter')!.id, level: 8, equipment: entries } as Character;
    act(() => target.render(<LanguageProvider><DiceRollerProvider>
        <GearPanel character={character} onCharacterUpdate={update} onAddGear={() => undefined}
            touchControls={touchControls} compactTools={compactTools} />
    </DiceRollerProvider></LanguageProvider>));
}
const button = (label: string, scope = host) => {
    const found = Array.from(scope.querySelectorAll('button')).find(b => (b.getAttribute('aria-label') || b.textContent?.trim()) === label);
    expect(found, label).toBeDefined();
    return found!;
};
const click = (label: string) => act(() => button(label).click());
const row = (name: string) => Array.from(host.querySelectorAll<HTMLElement>('.gear-item')).find(r => r.querySelector('.gear-name')?.textContent?.trim() === name);
const drop = (name: string, target: string) => {
    const dataTransfer = new DataTransfer();
    // happy-dom ignores dataTransfer in the DragEvent constructor.
    const drag = (type: string) => Object.assign(new Event(type, { bubbles: true, cancelable: true }), { dataTransfer });
    act(() => { row(name)!.dispatchEvent(drag('dragstart')); });
    const header = button(target);
    const over = drag('dragover');
    act(() => { header.dispatchEvent(over); });
    expect(over.defaultPrevented).toBe(true);
    act(() => { header.dispatchEvent(drag('drop')); });
};

describe('sezioni dell’inventario', () => {
    it('mantiene la grafia dei tratti liberi accanto a una distanza riconosciuta', () => {
        render('A', [item('Disco', { custom: {
            description: '', level: 1, priceGp: 0, category: 'equipment', rarity: 'common',
            traits: ['Lancio 30', 'Disco di Ada'],
        } })]);
        act(() => host.querySelector<HTMLElement>('.gear-item')!.click());
        expect(Array.from(document.querySelectorAll('.item-traits .trait-badge'), badge => badge.textContent))
            .toEqual(['Lancio 9 m', 'Disco di Ada']);
    });

    it.each([
        ['Razor Disc', 'Scudo da lancio 6 m', 'Shield-Throw 20 ft'],
        ['War Javelin', 'Lancio 9 m', 'Thrown 30 ft'],
        ['Longbow', 'Parabola 9 m', 'Volley 30 ft'],
        ['Blunderbuss', 'Dispersione 3 m', 'Scatter 10 ft'],
    ])('il dettaglio di %s riposto indica la distanza con unità', (name, italian, english) => {
        const data = [...getShields(), ...getWeapons()].find(entry => entry.name === name)!;
        const entries = [item(name, { id: data.id, bulk: data.bulk })];
        for (const [language, label] of [['it', italian], ['en', english]]) {
            localStorage.setItem('pf2e-language', language);
            render('A', entries);
            act(() => host.querySelector<HTMLElement>('.gear-item')!.click());
            const labels = Array.from(document.querySelectorAll('.item-traits .trait-badge'), badge => badge.textContent);
            expect.soft(labels).toContain(label);
            act(() => root.render(null));
        }
    });

    it('con 40 oggetti la valuta si apre da sola anche dopo aver usato il riordino', () => {
        render('A', Array.from({ length: 40 }, (_, i) => item('Corda ' + i)), true, root, true);
        const toggle = () => act(() => host.querySelector<HTMLElement>('.phone-gear-tools > :first-child')!.click());
        toggle();
        const order = () => host.querySelector<HTMLDetailsElement>('details.mobile-inventory-order');
        expect(order()?.open).toBe(false);
        expect(host.querySelector('.currency-section')).toBeTruthy();
        act(() => order()!.querySelector('summary')!.click());
        expect(order()?.open).toBe(true);
        expect(order()!.querySelectorAll('.mobile-stat-row')).toHaveLength(40);
        toggle();
        toggle();
        expect(order()?.open).toBe(false);
    });

    it.each([0, 1])('con %i oggetti la nuova scheda omette il riordino anche dal riepilogo', n => {
        render('A', equipment.slice(0, n), true, root, true);
        const tools = host.querySelector<HTMLElement>('.phone-gear-tools')!;
        act(() => (tools.firstElementChild as HTMLElement).click());
        expect(tools.textContent).not.toContain('Riordina');
        expect(tools.querySelector('.mobile-inventory-order')).toBeNull();
        expect(tools.querySelector('.currency-section')).toBeTruthy();
    });

    it('nasconde le righe, mantiene conteggio e riferimento al corpo, riapre senza modificare il PG', () => {
        render();
        expect(row('Mantello')).toBeDefined();
        click('Chiudi Indossato');
        const closed = button('Apri Indossato');
        expect(closed.getAttribute('aria-expanded')).toBe('false');
        expect(closed.querySelector('.section-count')?.textContent).toBe('1');
        expect(document.getElementById(closed.getAttribute('aria-controls')!)?.hidden).toBe(true);
        expect(row('Mantello')).toBeUndefined();
        expect(row('Corda')).toBeDefined();
        click('Apri Indossato');
        expect(row('Mantello')).toBeDefined();
        expect(update).not.toHaveBeenCalled();
    });

    it('ricorda sezione e contenitore al rimontaggio e li separa al cambio di PG', () => {
        render();
        click('Apri Sacco');
        click('Chiudi Pronto');
        act(() => root.render(null));
        render('A', equipment, true);
        expect(row('Corda')).toBeUndefined();
        expect(row('Libro')).toBeDefined();
        render('B');
        expect(row('Corda')).toBeDefined();
        expect(row('Libro')).toBeUndefined();
        click('Chiudi Riposto');
        render('A');
        expect(row('Corda')).toBeUndefined();
        expect(row('Libro')).toBeDefined();
        click('Chiudi Sacco');
        render('B');
        expect(button('Apri Riposto').getAttribute('aria-expanded')).toBe('false');
        render('A');
        expect(row('Libro')).toBeUndefined();
        expect(update).not.toHaveBeenCalled();
    });

    it.each([null, '{', '{"A":{"collapsed":"ready","expanded":["Sacco"]}}'])('preferenza assente o guasta (%s), sezioni aperte e contenitori chiusi', raw => {
        if (raw) localStorage.setItem(storageKey, raw);
        localStorage.setItem('pf2e-language', 'en');
        render();
        for (const name of ['Worn', 'Ready', 'Stowed']) expect(button('Collapse ' + name).getAttribute('aria-expanded')).toBe('true');
        expect(row('Libro')).toBeUndefined();
        click('Collapse Ready');
        act(() => root.render(null));
        render();
        expect(row('Corda')).toBeUndefined();
    });

    it('chiude e apre insieme anche le attivazioni, lasciando invariati vendita e contenitori', () => {
        const skates = getGear().find(g => g.name === 'Gadget Skates')!;
        const entries = [...equipment, item(skates.name, { id: skates.id, worn: true, invested: true })];
        render('A', entries);
        expect(host.querySelector('.item-activation')).not.toBeNull();
        click('Chiudi Attivazioni degli oggetti');
        act(() => root.render(null));
        render('A', entries);
        expect(host.querySelector('.item-activation')).toBeNull();
        click('Apri Attivazioni degli oggetti');
        act(() => host.querySelector<HTMLButtonElement>('.gear-sell-toggle')!.click());
        expect(host.querySelector('.item-activation')).not.toBeNull();
        expect(host.querySelector('.gear-sell-body')).not.toBeNull();
        click('Apri Sacco');
        click('Chiudi tutto');
        expect(host.querySelector('.gear-item, .container-header, .item-activation')).toBeNull();
        expect(host.querySelector('.gear-sell-body')).not.toBeNull();
        click('Apri tutto');
        expect(host.querySelector('.item-activation')).not.toBeNull();
        expect(row('Libro')).toBeDefined();
        expect(host.querySelector('.gear-sell-body')).not.toBeNull();
    });

    it('due schede conservano le modifiche a sezioni e contenitori diversi', () => {
        render();
        // L'altra scheda ha chiuso Indossato e aperto il Sacco dopo il montaggio.
        localStorage.setItem(storageKey, JSON.stringify({ A: { collapsed: ['worn'], expanded: ['Sacco'] } }));
        click('Chiudi Pronto');
        act(() => root.render(null));
        render();
        expect(row('Mantello')).toBeUndefined();
        expect(row('Corda')).toBeUndefined();
        expect(row('Libro')).toBeDefined();
        // Entrambe chiedono di chiudere il Sacco. La seconda non deve riaprirlo.
        localStorage.setItem(storageKey, JSON.stringify({ A: { collapsed: [], expanded: [] } }));
        click('Chiudi Sacco');
        act(() => root.render(null));
        render();
        expect(row('Corda')).toBeDefined();
        expect(row('Libro')).toBeUndefined();
    });

    it('al clic scarta il Sacco eliminato nella seconda scheda anche se aperto solo nella prima', () => {
        const firstHost = document.createElement('div');
        const first = createRoot(firstHost);
        const expanded = () => JSON.parse(localStorage.getItem(storageKey)!).A.expanded;
        vi.stubGlobal('confirm', () => true);
        try {
            render('A', equipment, false, first);
            render();
            act(() => button('Apri Sacco', firstHost).click());
            expect(button('Chiudi Sacco', firstHost).getAttribute('aria-expanded')).toBe('true');
            expect(button('Apri Sacco').getAttribute('aria-expanded')).toBe('false');
            click('Elimina contenitore');
            render('A', update.mock.calls[0][0].equipment);
            expect(host.querySelector('.container-header')).toBeNull();
            expect(expanded()).toEqual(['Sacco']);
            click('Chiudi Pronto');
            expect.soft(expanded()).toEqual([]);
            click('Chiudi Indossato');
            expect.soft(expanded()).toEqual([]);
            act(() => root.render(null));
            render();
            expect(button('Apri Sacco').getAttribute('aria-expanded')).toBe('false');
        } finally {
            act(() => first.unmount());
        }
    });

    it('una scheda con inventario precedente non richiude un contenitore appena aggiunto altrove', () => {
        render('A', equipment.slice(0, 2));
        localStorage.setItem(storageKey, JSON.stringify({ A: { collapsed: [], expanded: ['Sacco'] } }));
        click('Chiudi Pronto');
        act(() => root.render(null));
        render();
        expect(row('Libro')).toBeDefined();
        expect(row('Corda')).toBeUndefined();
    });

    it('mantiene gli ultimi 30 PG e scarta i contenitori rimossi solo al clic', () => {
        const old = { collapsed: [], expanded: ['Sacco', 'Venduto'] };
        localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(Array.from({ length: 30 }, (_, i) => ['pg' + i, old]))));
        const read = () => JSON.parse(localStorage.getItem(storageKey)!);
        render('pg0');
        expect(read().pg0).toEqual(old);
        click('Chiudi Pronto');
        render('pg30');
        click('Chiudi Pronto');
        expect(read().pg0.expanded).toEqual(['Sacco']);
        expect(Object.keys(read())).toHaveLength(30);
        expect(read().pg1).toBeUndefined();
        expect(read().pg30.collapsed).toEqual(['ready']);
    });

    it('esclude tutti i discendenti dal rilascio diretto, su Riposto e dal selettore anche con riferimenti legacy', () => {
        const entries = [item('A', { isContainer: true }), item('B', { isContainer: true, containerId: 'test-A' }),
            item('C', { isContainer: true, containerId: 'B' })];
        render('A', entries);
        drop('A', 'Apri C');
        click('Chiudi Riposto');
        drop('A', 'Apri Riposto');
        expect(update).not.toHaveBeenCalled();
        render('A', entries, true);
        expect(row('A')!.querySelector('option[value^="container:"]')).toBeNull();
    });

    it('numera gli omonimi prima di escludere lo zaino trascinato anche sul touch', () => {
        const entries = ['A', 'B', 'C'].map(instanceId => item('Zaino', { instanceId, isContainer: true }));
        render('A', entries);
        drop('Zaino', 'Chiudi Riposto');
        click('Zaino · 2');
        expect(update.mock.calls[0][0].equipment[0].containerId).toBe('B');
        expect(button('Apri Zaino · 3')).toBeDefined();
        render('A', entries, true);
        expect(row('Zaino')!.querySelector('option[value="container:C"]')?.textContent).toContain('Zaino · 3');
    });

    it('trascina sull’intestazione chiusa e aggiorna il conteggio senza riaprirla', () => {
        render();
        click('Chiudi Indossato');
        drop('Corda', 'Apri Indossato');
        expect(update).toHaveBeenCalledTimes(1);
        const next = update.mock.calls[0][0] as Character;
        expect(next.equipment[0].worn).toBe(true);
        render('A', next.equipment);
        expect(button('Apri Indossato').querySelector('.section-count')?.textContent).toBe('2');
        click('Apri Indossato');
        expect(row('Corda')).toBeDefined();
    });

    it('ripone nell’unico contenitore valido dal titolo chiuso', () => {
        render();
        click('Chiudi Riposto');
        drop('Corda', 'Apri Riposto');
        expect(update.mock.calls[0][0].equipment[0].containerId).toBe('Sacco');
    });

    it('con più contenitori attende la scelta prima di riporre', () => {
        render('A', [...equipment, item('Borsa', { isContainer: true })]);
        click('Chiudi Riposto');
        drop('Corda', 'Apri Riposto');
        expect(update).not.toHaveBeenCalled();
        click('Borsa');
        expect(update.mock.calls[0][0].equipment[0].containerId).toBe('Borsa');
    });

    it('il selettore touch sposta anche se sezione e contenitore sono chiusi', () => {
        render('A', equipment, true);
        click('Chiudi Riposto');
        const select = row('Corda')!.querySelector('select')!;
        act(() => {
            select.value = 'container:Sacco';
            select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        const next = update.mock.calls[0][0] as Character;
        expect(next.equipment[0].containerId).toBe('Sacco');
        render('A', next.equipment, true);
        click('Apri Riposto');
        click('Apri Sacco');
        expect(row('Corda')).toBeDefined();
    });

    it('rivaluta i discendenti mentre la scelta di Riposto è aperta', () => {
        const containers = ['A', 'B', 'C', 'D'].map(name => item(name, { isContainer: true }));
        render('A', containers);
        drop('A', 'Chiudi Riposto');
        expect(button('C')).toBeDefined();
        render('A', [containers[0], { ...containers[1], containerId: 'A' },
            { ...containers[2], containerId: 'test-B' }, containers[3]]);
        expect([...host.querySelectorAll('.gear-stow-choice button')].map(b => b.textContent)).toEqual(['D', 'Annulla']);
        click('D');
        expect(update.mock.calls[0][0].equipment[0].containerId).toBe('D');
    });
});
