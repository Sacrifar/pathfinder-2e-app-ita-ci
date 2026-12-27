// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InitiativeEntry } from '../../services/gmSessionLogic';

/* QA #308: sul telefono il riquadro PF e' sovrapposto come sul desktop (non occupa spazio: aprendo e chiudendo nessuna riga si sposta),
 * si apre sopra la barra se sotto finirebbe dietro la barra in basso, e un tocco fuori lo chiude. */
vi.mock('../../utils/initiativeSkill', () => ({ getInitiativeSkillName: (id: string) => id }));
vi.mock('../../utils/rollLabel', () => ({ localizedRollLabel: (roll: { label: string }) => roll.label }));
vi.mock('../../hooks/useLanguage', () => {
    const t = (key: string) => key;
    const value = { language: 'it', t };
    return { useLanguage: () => value };
});
vi.mock('../../styles/gm-session.css', () => ({}));

import { SessionPanel } from './SessionPanel';
import { placeHpPopover } from '../../utils/hpPopoverPlacement';

let root: Root;
let host: HTMLDivElement;
let phone = true;
const extra: HTMLElement[] = [];
const scrolled: ScrollToOptions[] = [];

beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    phone = true;
    scrolled.length = 0;
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: phone && query.includes('767.98px'), addEventListener() {}, removeEventListener() {} }));
    vi.stubGlobal('innerWidth', 375);
    vi.stubGlobal('innerHeight', 812);
    vi.stubGlobal('scrollBy', (options: ScrollToOptions) => { scrolled.push(options); });
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});
afterEach(() => {
    act(() => root.unmount());
    host.remove();
    extra.splice(0).forEach(node => node.remove());
    vi.unstubAllGlobals();
});

const rect = (top: number, height: number, left = 22, width = 248) => ({ top, height, bottom: top + height, left, width, right: left + width }) as DOMRect;
/** A bar cell with its box below (146 px high), the sticky turn bar ending at y 180 and the fixed bottom bar starting at y 752. */
const scene = (cellTop: number, left = 22) => {
    const add = (className: string, top: number, height: number) => {
        const node = document.createElement('div');
        node.className = className;
        node.getBoundingClientRect = () => rect(top, height, 0, 375);
        document.body.appendChild(node);
        extra.push(node);
        return node;
    };
    add('gm-tracker-bar', 44, 136);
    add('gm-mobile-bar', 752, 60);
    const cell = add('gm-hp-cell', cellTop, 36);
    const box = document.createElement('span');
    cell.appendChild(box);
    // The box follows its styles: below the cell by default, above it with `bottom` set, shifted by `left`
    box.getBoundingClientRect = () => rect(box.style.bottom ? cellTop - 4 - 146 : cellTop + 40, 146, left + (Number.parseFloat(box.style.left) || 0));
    return box;
};

describe('posizione del riquadro PF sul telefono', () => {
    it('con posto sotto resta sotto la barra', () => {
        const box = scene(300);
        placeHpPopover(box);
        expect([box.style.top, box.style.bottom, box.style.left]).toEqual(['', '', '']);
        expect(scrolled).toEqual([]);
    });

    it('se sotto finirebbe dietro la barra in basso si apre sopra, senza scorrere', () => {
        const box = scene(660);
        placeHpPopover(box);
        expect([box.style.top, box.style.bottom]).toEqual(['auto', 'calc(100% + 4px)']);
        expect(scrolled).toEqual([]);
    });

    it('se non c\'e\' posto ne\' sotto ne\' sopra scorre del minimo (subito, non in modo animato)', () => {
        vi.stubGlobal('innerHeight', 420);
        const box = scene(250);
        extra[1].getBoundingClientRect = () => rect(360, 60, 0, 375);
        placeHpPopover(box);
        expect(box.style.bottom).toBe('');
        expect(scrolled).toEqual([{ top: 250 + 40 + 146 + 4 - 360, behavior: 'instant' }]);
    });

    it('se uscirebbe a destra si sposta a sinistra quanto serve', () => {
        const box = scene(300, 180);
        placeHpPopover(box);
        expect(box.style.left).toBe(`${375 - 8 - (180 + 248)}px`);
    });

    it('passando al desktop (telefono ruotato) gli stili messi sul telefono spariscono', () => {
        const box = scene(660, 180);
        placeHpPopover(box);
        expect([box.style.top, box.style.bottom, box.style.left]).not.toEqual(['', '', '']);
        phone = false;
        placeHpPopover(box);
        expect([box.style.top, box.style.bottom, box.style.left]).toEqual(['', '', '']);
    });

    it('sul desktop non tocca niente', () => {
        phone = false;
        const box = scene(700, 600);
        placeHpPopover(box);
        expect([box.style.top, box.style.bottom, box.style.left]).toEqual(['', '', '']);
        expect(scrolled).toEqual([]);
    });
});

const monster = (id: string, order: number): InitiativeEntry => ({ id, name: id, total: 30 - order, isMonster: true, dex: 2, order, hp: { value: 6, max: 6, temp: 0 } });
const mount = () => act(() => root.render(
    <SessionPanel entries={[monster('a', 0), monster('b', 1)]} currentTurn="a" round={1} gm onTurn={() => undefined} rolls={[]} secretRollIds={[]}
        onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} onStats={() => undefined} />,
));
const bars = () => [...host.querySelectorAll<HTMLButtonElement>('.gm-hp-bar')];
const open = () => bars().map(bar => bar.getAttribute('aria-expanded'));
const click = (element: Element) => act(() => { element.dispatchEvent(new MouseEvent('click', { bubbles: true })); });

describe('tocco fuori dal riquadro PF sul telefono', () => {
    it('un tocco fuori lo chiude', () => {
        mount();
        click(bars()[0]);
        click(host.querySelector('.gm-combatant-name')!);
        expect(open()).toEqual(['false', 'false']);
    });

    const withChevrons = () => act(() => root.render(
        <SessionPanel entries={[monster('a', 0), monster('b', 1)]} currentTurn="a" round={1} gm onTurn={() => undefined} rolls={[]} secretRollIds={[]}
            onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} onStats={() => undefined} onRemoveMonster={() => undefined} />,
    ));
    const secondToggle = () => host.querySelectorAll<HTMLButtonElement>('.gm-row-toggle')[1];

    // Revisione di #309: il tocco passa sempre. Sul telefono il nome e il vuoto di una riga sono la freccetta stesa sulla riga
    it('un tocco sul nome di un\'altra riga (la freccetta la copre tutta) chiude il riquadro e apre quella riga', () => {
        withChevrons();
        click(bars()[0]);
        click(secondToggle());
        expect(open()).toEqual(['false', 'false']);
        expect(secondToggle().getAttribute('aria-expanded')).toBe('true');
    });

    it('da tastiera, Invio sulla freccetta di un\'altra riga la apre (clic sintetico, detail 0)', () => {
        withChevrons();
        click(bars()[0]);
        const event = new MouseEvent('click', { bubbles: true, cancelable: true, detail: 0 });
        act(() => { secondToggle().dispatchEvent(event); });
        expect(event.defaultPrevented).toBe(false);
        expect(secondToggle().getAttribute('aria-expanded')).toBe('true');
        expect(open()).toEqual(['false', 'false']);
    });

    it('sul telefono il campo prende il fuoco senza far scorrere la pagina; sul desktop il browser lo porta in vista come prima', () => {
        const options: unknown[] = [];
        const openAndRead = () => {
            mount();
            const field = host.querySelector<HTMLInputElement>('.gm-hp-popover input')!;
            field.focus = (value?: FocusOptions) => { options.push(value); };
            click(bars()[0]);
            click(bars()[0]);
        };
        openAndRead();
        phone = false;
        click(bars()[0]);
        expect(options).toEqual([{ preventScroll: true }, { preventScroll: false }]);
    });

    it('un tocco dentro il riquadro lo lascia aperto', () => {
        mount();
        click(bars()[0]);
        click(host.querySelector('.gm-hp-popover input')!);
        expect(open()).toEqual(['true', 'false']);
    });

    it('il tocco su un\'altra barra chiude il primo e apre il nuovo; sulla stessa lo chiude', () => {
        mount();
        click(bars()[0]);
        click(bars()[1]);
        expect(open()).toEqual(['false', 'true']);
        click(bars()[1]);
        expect(open()).toEqual(['false', 'false']);
    });

    it('sul desktop il clic fuori non lo chiude (invariato)', () => {
        phone = false;
        mount();
        click(bars()[0]);
        click(host.querySelector('.gm-combatant-name')!);
        expect(open()).toEqual(['true', 'false']);
    });
});

describe('CSS del riquadro PF sul telefono', () => {
    const css = (file: string) => readFileSync(resolve(__dirname, '../../styles', file), 'utf8');

    it('non e\' piu\' nel flusso e non cambia la disposizione della riga quando e\' aperto', () => {
        expect(css('gm-session.css')).not.toMatch(/\.gm-hp-popover \{[^}]*position: static/);
        expect(css('gm-mobile.css')).not.toMatch(/:has\(\.gm-hp-popover:not\(\[hidden\]\)\)/);
    });
});
