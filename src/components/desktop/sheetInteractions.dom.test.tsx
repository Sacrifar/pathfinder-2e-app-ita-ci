// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types/character';
import { CustomBuffModal } from './CustomBuffModal';
import { ActionsPanel } from './ActionsPanel';
import { AncestryBrowser } from './AncestryBrowser';
import { trapTabInTopModal } from '../../hooks/useEscapeToClose';
import { getFeatById } from '../../data/pf2e-loader';

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});
afterEach(() => {
    act(() => root.unmount());
    host.remove();
    localStorage.clear();
    vi.unstubAllGlobals();
});
const show = (el: React.ReactNode) => act(async () => root.render(<LanguageProvider>{el}</LanguageProvider>));
const click = (el: Element) => act(async () => (el as HTMLElement).click());

it('Stirpe: la riga raggiungibile con Tab risponde a Invio e Spazio', async () => {
    await show(<AncestryBrowser onClose={vi.fn()} onSelect={vi.fn()} />);
    const row = host.querySelector<HTMLElement>('.selection-list-item')!;
    expect.soft(row.tabIndex).toBe(0);
    row.focus();
    for (const key of ['Enter', ' ']) {
        await act(async () => { row.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })); });
        expect.soft(row.classList.contains('selected')).toBe(key === 'Enter');
    }
});

it('Dadi: Tab sull’ultimo pulsante torna al primo', () => {
    host.innerHTML = '<div class="dice-box-overlay"><div class="dice-box-panel"><button>Chiudi</button><button>d20</button></div></div>';
    const [first, last] = host.querySelectorAll('button');
    last.focus();
    const event = new KeyboardEvent('keydown', { key: 'Tab', cancelable: true });
    last.dispatchEvent(event);
    expect(trapTabInTopModal(event)).toBe(true);
    expect(document.activeElement === first).toBe(true);
});

it('Movimento include il salto verticale, il tuffo e il passo descritto dopo i requisiti', async () => {
    localStorage.setItem('pf2e-language', 'en');
    const names = ['One-Toed Hop', 'Perfect Dive', 'Scampering Sabotage'];
    const feats = names.map((name, i) => {
        const feat = getFeatById(name.toLowerCase().replaceAll(' ', '-'))!;
        return { featId: i % 2 ? feat.rawId! : feat.id, source: 'ancestry' as const, level: 1 };
    });
    await show(<ActionsPanel character={{ ...createEmptyCharacter(), feats }} onActionClick={vi.fn()} />);
    const rows = () => [...host.querySelectorAll('.action-name')].map(e => e.textContent);
    expect(rows()).toEqual(expect.arrayContaining(names));
    await click(host.querySelectorAll('.actions-filters')[1].querySelectorAll('button')[6]);
    for (const name of names) expect.soft(rows()).toContain(name);
});

it('Editor: durante la selezione del testo il campo resta sotto il puntatore fino al rilascio', async () => {
    await show(<CustomBuffModal onSave={vi.fn()} onClose={vi.fn()} />);
    const body = host.querySelector<HTMLElement>('.modal-content')!;
    const bar = body.querySelector<HTMLElement>('.cpm-editor-actions')!;
    const description = body.querySelector('textarea')!;
    bar.getBoundingClientRect = () => new DOMRect(0, 700, 375, 112);
    description.getBoundingClientRect = () => new DOMRect(10, 682, 150, 44);
    description.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, pointerType: 'mouse' }));
    await act(async () => description.focus());
    expect.soft(body.scrollTop).toBe(0);
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
    expect(body.scrollTop).toBe(31);
});
