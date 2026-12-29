// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types/character';
import { CustomBuffModal } from './CustomBuffModal';
import { ActionsPanel } from './ActionsPanel';
import { AncestryBrowser } from './AncestryBrowser';
import { closeTopmostModalOnEscape, focusIntoOverlay, trapTabInTopModal } from '../../hooks/useEscapeToClose';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { TopBar } from './TopBar';
import { CraftingPanel } from './CraftingPanel';
import { editorFocus } from './editorSelection';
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
    const send = (type: string, key: string) => act(async () => {
        row.dispatchEvent(new KeyboardEvent(type, { key, bubbles: true }));
    });
    const selected = () => row.classList.contains('selected');
    await send('keydown', 'Enter');
    expect(selected()).toBe(true);
    await send('keyup', 'Enter');
    expect(selected()).toBe(true);
    await send('keydown', ' ');
    expect(selected()).toBe(true);
    await send('keyup', ' ');
    expect(selected()).toBe(false);
});

it('Spazio non passa alla riga appena aperta o raggiunta con Tab', async () => {
    await show(<AncestryBrowser onClose={vi.fn()} onSelect={vi.fn()} />);
    const [first, second] = host.querySelectorAll<HTMLElement>('.selection-list-item');
    const space = (type: string, repeat = false) => act(async () => {
        document.activeElement!.dispatchEvent(new KeyboardEvent(type, { key: ' ', repeat, bubbles: true }));
    });
    first.focus();
    await space('keyup');
    expect.soft(host.querySelector('.selected')).toBeNull();
    await space('keydown');
    second.focus();
    await space('keydown', true);
    await space('keyup');
    expect.soft(host.querySelector('.selected')).toBeNull();
    first.focus();
    await space('keyup');
    expect(host.querySelector('.selected')).toBeNull();
});

it.each(['nome', 'formula', 'progetto'])('Esc chiude la finestra %s senza salvare', async kind => {
    const update = vi.fn();
    if (kind === 'nome') {
        await show(<DiceRollerProvider><TopBar characterName="Ezren" className="Mago" level={10}
            onMenuClick={vi.fn()} onRestClick={vi.fn()} onNameChange={update} /></DiceRollerProvider>);
        await click(host.querySelector('.name-edit-btn')!);
    } else {
        await show(<CraftingPanel character={createEmptyCharacter()} onCharacterUpdate={update} />);
        if (kind === 'formula') await click(host.querySelector('[data-testid="add-formula"]')!);
        else {
            await click(host.querySelectorAll('.crafting-tab')[1]);
            await click([...host.querySelectorAll('button')].find(b => b.textContent?.includes('Nuovo progetto'))!);
        }
    }
    const field = host.querySelector(kind === 'nome' ? '[data-testid="character-name"]' :
        kind === 'formula' ? '[data-testid="formula-search"]' : 'select')!;
    expect(field).toBeTruthy();
    await act(async () => {
        expect(closeTopmostModalOnEscape({ key: 'Escape', defaultPrevented: false, target: field })).toBe(true);
    });
    expect(field.isConnected).toBe(false);
    expect(update).not.toHaveBeenCalled();
});

it('Dadi: Invio ripetuto trova il pannello, non un comando di tiro', () => {
    host.innerHTML = '<div class="dice-box-overlay"><div role="dialog" class="dice-box-panel"><button class="dice-box-close">×</button><button>d4</button></div></div>';
    expect(focusIntoOverlay(host.firstElementChild as HTMLElement)).toBe(true);
    expect(document.activeElement === host.querySelector('.dice-box-panel')).toBe(true);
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
        const feat = getFeatById(name.toLowerCase().replace(/ /g, '-'))!;
        return { featId: i % 2 ? feat.rawId! : feat.id, source: 'ancestry' as const, level: 1 };
    });
    await show(<ActionsPanel character={{ ...createEmptyCharacter(), feats }} onActionClick={vi.fn()} />);
    const rows = () => [...host.querySelectorAll('.action-name')].map(e => e.textContent);
    expect(rows()).toEqual(expect.arrayContaining(names));
    await click(host.querySelectorAll('.actions-filters')[1].querySelectorAll('button')[6]);
    for (const name of names) expect.soft(rows()).toContain(name);
});

it.each([false, true])('Editor: scorre solo il contenitore più interno al rilascio (annidato %s)', async nested => {
    const editor = <CustomBuffModal onSave={vi.fn()} onClose={vi.fn()} />;
    await show(nested ? <div className="modal-content" {...editorFocus}>{editor}</div> : editor);
    const body = host.querySelector<HTMLElement>('.modal-content > .cpm-editor')!.parentElement!;
    const bar = body.querySelector<HTMLElement>('.cpm-editor-actions')!;
    const description = body.querySelector('textarea')!;
    bar.getBoundingClientRect = () => new DOMRect(0, 700, 375, 112);
    description.getBoundingClientRect = () => new DOMRect(10, 682, 150, 44);
    description.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, pointerType: 'mouse' }));
    await act(async () => description.focus());
    expect.soft(body.scrollTop).toBe(0);
    document.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 }));
    expect(body.scrollTop).toBe(31);
    if (nested) expect(host.querySelector('.modal-content')!.scrollTop).toBe(0);
});
