// @vitest-environment happy-dom
/**
 * The windows of a minion's card opened over a class window (ranger, druid, inventor…): one Esc closes the window on top only, and one
 * «back» of the phone closes one window, leaving no entry behind. Real DOM events, with the page's Esc handler mounted as in App.tsx.
 */
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types/character';
import { backToCloseCore } from '../../hooks/useBackToClose';
import { tabbablesIn, useEscapeToClose } from '../../hooks/useEscapeToClose';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DetailModal } from './DetailModal';
import { MinionEffects } from './MinionEffects';

// Put back after the file: the worker is shared with others (`isolate: false`)
const scope = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
let actBefore: boolean | undefined;
beforeAll(() => { actBefore = scope.IS_REACT_ACT_ENVIRONMENT; scope.IS_REACT_ACT_ENVIRONMENT = true; });
afterAll(() => { scope.IS_REACT_ACT_ENVIRONMENT = actBefore; });

const nature = { level: 5, mindless: false, speaks: false, immunities: [] };
const CLASS_WINDOW = '.detail-modal';
const WINDOWS = { condition: ['+ Condizione', '.condition-browser-modal'], effect: ['+ Effetto', '.buff-browser-modal'] } as const;
type Kind = keyof typeof WINDOWS;

let host: HTMLDivElement;
let root: Root;
/** A fake of the browser's history, so that «back» and the entries the windows push can be counted */
let entries: unknown[];
let index: number;
let popstateDelay = 0;
/** Entries pushed and «back» asked for so far, and the «back» whose popstate has not come yet */
let moves = 0;
let backsWaiting = 0;

const EscapeHandler = () => { useEscapeToClose(); return null; };

function Sheet({ escape, name = 'Lupo' }: { escape: boolean; name?: string }) {
    const [open, setOpen] = useState(false);
    const [character, setCharacter] = useState<Character>(() => ({ ...createEmptyCharacter(), level: 5 }));
    return (
        <>
            {escape && <EscapeHandler />}
            <button type="button" data-open-class onClick={() => setOpen(true)}>Classe</button>
            <DetailModal isOpen={open} onClose={() => setOpen(false)} title="Compagno animale">
                <MinionEffects character={character} onCharacterUpdate={setCharacter} minionId="wolf" nature={nature} name={name} />
            </DetailModal>
        </>
    );
}

/**
 * Lets the timers run (focus, release of the «back» entries, popstate) and the renders that follow. In rounds: React renders at the end
 * of an `act`, so the timers an unmount starts (the release, then its popstate) belong to the next one. It ends after three rounds in a
 * row in which the history has not moved and no «back» is still waiting for its popstate.
 */
const settle = async () => {
    for (let quiet = 0; quiet < 3;) {
        const before = moves;
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
        quiet = moves === before && backsWaiting === 0 ? quiet + 1 : 0;
    }
};
const click = async (element: Element) => { await act(async () => { (element as HTMLElement).click(); }); await settle(); };
const byText = (label: string) => [...document.querySelectorAll('button')].find(b => b.textContent === label)!;
const find = (selector: string) => document.querySelector<HTMLElement>(selector);
const back = async () => { await act(async () => { window.history.back(); }); await settle(); };
const escape = async (target: Element) => {
    await act(async () => { target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
    await settle();
};

/** The sheet, then the class window, then a window of the minion: in this order, as a player does */
const openOver = async (kind: Kind, { escapeHandler = true, name = 'Lupo' } = {}) => {
    await act(async () => { root.render(<LanguageProvider><Sheet escape={escapeHandler} name={name} /></LanguageProvider>); });
    await click(document.querySelector('[data-open-class]')!);
    const before = index;
    // As with a mouse: the button takes the focus, so it is recorded as the one that opened the window (`click()` alone does not)
    await act(async () => { byText(WINDOWS[kind][0]).focus(); });
    await click(byText(WINDOWS[kind][0]));
    expect(find(WINDOWS[kind][1])).not.toBeNull();
    return before;
};

// Own properties set and removed by hand: `vi.spyOn` on an inherited member can leave one behind, and the history is shared by the
// files of the same worker (`isolate: false`)
const restorers: Array<() => void> = [];
const override = (key: 'state' | 'pushState' | 'back', descriptor: PropertyDescriptor) => {
    const before = Object.getOwnPropertyDescriptor(window.history, key);
    Object.defineProperty(window.history, key, { configurable: true, ...descriptor });
    restorers.push(() => {
        if (before) Object.defineProperty(window.history, key, before);
        else Reflect.deleteProperty(window.history, key);
    });
};

beforeEach(() => {
    expect(backToCloseCore.depth()).toBe(0);
    localStorage.setItem('pf2e-language', 'it');
    entries = [null];
    index = 0;
    popstateDelay = 0;
    override('state', { get: () => entries[index] });
    override('pushState', { value: (state: unknown) => { entries.splice(index + 1); entries.push(state); index += 1; moves += 1; } });
    // As in a browser, «back» moves later: the state is still the old one until the popstate
    override('back', {
        value: () => {
            moves += 1;
            backsWaiting += 1;
            setTimeout(() => {
                backsWaiting -= 1;
                if (index === 0) return;
                index -= 1;
                window.dispatchEvent(new PopStateEvent('popstate', { state: entries[index] }));
            }, popstateDelay);
        },
    });
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});

afterEach(async () => {
    act(() => root.unmount());
    await settle();
    // Read before the reset, which would hide a window that stayed registered
    const left = backToCloseCore.depth();
    backToCloseCore.reset();
    while (restorers.length) restorers.pop()!();
    host.remove();
    localStorage.clear();
    expect(left, '«back» entries left after the unmount').toBe(0);
});

const rows = () => [...document.querySelectorAll<HTMLElement>('.condition-browser-modal [role="option"]')];
const rowNamed = (label: string) => rows().find(row => row.textContent === label)!;
/** The rows Tab stops on: one, the way into the list */
const tabStops = () => rows().filter(row => row.tabIndex === 0);
const press = async (target: Element, key: string) => {
    await act(async () => { target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};
const type = async (input: Element, value: string) => {
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    await act(async () => { setValue.call(input, value); input.dispatchEvent(new Event('input', { bubbles: true })); });
};

describe('the windows with the keyboard and a screen reader', () => {
    it.each(['Enter', ' '])('a condition is reached with Tab and the arrows and chosen with «%s»', async key => {
        await openOver('condition');
        const list = find('.condition-browser-modal [role="listbox"]')!;
        // Its own name, not the dialog's again, and the search field says which list it filters
        expect(list.getAttribute('aria-label')).toBe('Elenco delle condizioni');
        expect(find('.condition-browser-modal')!.getAttribute('aria-label')).toBe('Condizioni');
        expect(list.id).not.toBe('');
        expect(find('.condition-browser-modal .search-box input')!.getAttribute('aria-controls')).toBe(list.id);
        const reachable = tabbablesIn(find('.condition-browser-modal')!.parentElement!).filter(el => list.contains(el));
        expect(reachable).toEqual(tabStops());
        expect(reachable).toHaveLength(1);
        await act(async () => { reachable[0].focus(); });
        for (let step = 0; step < rows().length && document.activeElement!.textContent !== 'Spaventato'; step += 1) await press(document.activeElement!, 'ArrowDown');
        const row = rowNamed('Spaventato');
        expect(document.activeElement).toBe(row);
        expect(tabStops()).toEqual([row]);
        expect(row.getAttribute('aria-selected')).toBe('false');
        await press(row, key);
        expect(row.getAttribute('aria-selected')).toBe('true');
        await click(find('.condition-browser-modal .add-btn')!);
        expect(document.querySelector('.minion-effects-name')!.textContent).toBe('Spaventato 1');
    });

    it('the arrows move the focus and not the choice; Home and End go to the ends', async () => {
        await openOver('condition');
        const [first, second] = rows();
        const last = rows()[rows().length - 1];
        await click(first);
        await act(async () => { first.focus(); });
        await press(first, 'ArrowDown');
        expect(document.activeElement).toBe(second);
        expect(tabStops()).toEqual([second]);
        expect(first.getAttribute('aria-selected')).toBe('true');
        expect(second.getAttribute('aria-selected')).toBe('false');
        await press(second, 'End');
        expect(document.activeElement).toBe(last);
        await press(last, 'ArrowDown');
        expect(document.activeElement).toBe(last);
        await press(last, 'Home');
        expect(document.activeElement).toBe(first);
        await press(first, 'ArrowUp');
        expect(document.activeElement).toBe(first);
    });

    // Otherwise a search that leaves that row out would leave the list with no way in
    it('a search that hides the row Tab stops on gives the stop to a row that is shown', async () => {
        await openOver('condition');
        await click(rowNamed('Spaventato'));
        expect(tabStops()).toEqual([rowNamed('Spaventato')]);
        await type(find('.condition-browser-modal .search-box input')!, 'Maldestro');
        expect(rowNamed('Spaventato')).toBeUndefined();
        expect(tabStops()).toEqual([rows()[0]]);
    });

    it('the value set for a condition does not carry over to the next one chosen', async () => {
        await openOver('condition');
        await click(rowNamed('Maldestro'));
        const input = () => find('.condition-browser-modal .detail-actions input') as HTMLInputElement;
        await type(input(), '3');
        expect(input().value).toBe('3');
        await click(rowNamed('Spaventato'));
        await click(find('.condition-browser-modal .add-btn')!);
        expect(document.querySelector('.minion-effects-name')!.textContent).toBe('Spaventato 1');
    });

    it('the × of the effects window is named «Chiudi»', async () => {
        await openOver('effect');
        expect(find('.buff-browser-modal .modal-close')!.getAttribute('aria-label')).toBe('Chiudi');
    });

    // `$&` in a replacement string means «what was matched»: the name is the player's text
    it('the effects window keeps a name with «$&» as written', async () => {
        await openOver('effect', { name: 'Lupo $&' });
        expect(find('.buff-browser-modal')!.getAttribute('aria-label')).toBe('Effetto su Lupo $&');
        expect(find('.buff-browser-modal h2')!.textContent).toBe('Effetto su Lupo $&');
    });
});

describe('Esc closes the window on top only', () => {
    // Where the key is pressed: inside the window, or on the page body (a click on a row that takes no focus leaves it there)
    it.each<[Kind, string]>([
        ['condition', '.condition-browser-modal input'],
        ['condition', 'body'],
        ['effect', '.buff-browser-modal .modal-close'],
        ['effect', 'body'],
    ])('%s window, Esc from «%s»: the class window stays, a second Esc closes it', async (kind, from) => {
        await openOver(kind);
        await escape(find(from)!);
        expect(find(WINDOWS[kind][1])).toBeNull();
        expect(find(CLASS_WINDOW)).not.toBeNull();
        await escape(document.body);
        expect(find(CLASS_WINDOW)).toBeNull();
    });

    // The focus reaches the new window on a timer: an Esc before that comes from the button that opened it, under the window.
    // («+ Condizione» focuses its search field at once, on a device with a keyboard)
    it('effect window, Esc before the focus has moved into it: it closes, the class window stays', async () => {
        await act(async () => { root.render(<LanguageProvider><Sheet escape /></LanguageProvider>); });
        await click(document.querySelector('[data-open-class]')!);
        const opener = byText(WINDOWS.effect[0]);
        // The timer that moves the focus into the new window is held until Esc has been sent
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        try {
            await act(async () => { opener.focus(); opener.click(); });
            expect(find(WINDOWS.effect[1])).not.toBeNull();
            expect(document.activeElement).toBe(opener);
            await press(opener, 'Escape');
            await act(async () => { vi.runAllTimers(); });
        } finally {
            vi.useRealTimers();
        }
        await settle();
        expect(find(WINDOWS.effect[1])).toBeNull();
        expect(find(CLASS_WINDOW)).not.toBeNull();
    });

    // The exception is for the control that opened the window on top, not for any control of the window under it
    it('effect window: Esc from another button of the class window is not taken for the window on top', async () => {
        await openOver('effect');
        const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
        await act(async () => { byText(WINDOWS.condition[0]).dispatchEvent(event); });
        expect(event.defaultPrevented).toBe(false);
        await settle();
    });

    // Without the page's handler (a field with its own use of Esc): the window's dialog role alone keeps the key from the class window
    it.each<[Kind]>([['condition'], ['effect']])('%s window is a modal dialog: the class window under it ignores its keys', async kind => {
        await openOver(kind, { escapeHandler: false });
        const box = find(WINDOWS[kind][1])!;
        expect(box.getAttribute('role')).toBe('dialog');
        expect(box.getAttribute('aria-modal')).toBe('true');
        await escape(box.querySelector('.modal-close')!);
        expect(find(CLASS_WINDOW)).not.toBeNull();
    });
});

describe('the phone «back» closes one window at a time, leaving no entry behind', () => {
    // On a slow computer the popstate comes long after the «back»: the checks must wait for it, not for a fixed time
    it.each<[Kind, number]>([['condition', 0], ['effect', 0], ['condition', 150], ['effect', 150]])('%s window closed with × (popstate after %d ms): the history is as before, and one «back» closes the class window', async (kind, delay) => {
        popstateDelay = delay;
        const before = await openOver(kind);
        expect(index).toBe(before + 1);
        await click(find(`${WINDOWS[kind][1]} .modal-close`)!);
        expect(find(WINDOWS[kind][1])).toBeNull();
        expect(index).toBe(before);
        await back();
        expect(find(CLASS_WINDOW)).toBeNull();
        expect(index).toBe(0);
    });

    it('a condition added from the window: that one is on the minion, the history is as before', async () => {
        const before = await openOver('condition');
        await click(rowNamed('Spaventato'));
        await click(find('.condition-browser-modal .add-btn')!);
        expect(find('.condition-browser-modal')).toBeNull();
        expect(document.querySelector('.minion-effects-row .minion-effects-name')!.textContent).toBe('Spaventato 1');
        expect(index).toBe(before);
    });

    it.each<[Kind]>([['condition'], ['effect']])('%s window: one «back» closes it and keeps the class window, the next closes that', async kind => {
        await openOver(kind);
        await back();
        expect(find(WINDOWS[kind][1])).toBeNull();
        expect(find(CLASS_WINDOW)).not.toBeNull();
        await back();
        expect(find(CLASS_WINDOW)).toBeNull();
        expect(index).toBe(0);
    });
});
