// @vitest-environment happy-dom
/**
 * The windows of a minion's card opened over a class window (ranger, druid, inventor…): one Esc closes the window on top only, and one
 * «back» of the phone closes one window, leaving no entry behind. Real DOM events, with the page's Esc handler mounted as in App.tsx.
 */
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types/character';
import { backToCloseCore } from '../../hooks/useBackToClose';
import { useEscapeToClose } from '../../hooks/useEscapeToClose';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DetailModal } from './DetailModal';
import { MinionEffects } from './MinionEffects';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const nature = { level: 5, mindless: false, speaks: false, immunities: [] };
const CLASS_WINDOW = '.detail-modal';
const WINDOWS = { condition: ['+ Condizione', '.condition-browser-modal'], effect: ['+ Effetto', '.buff-browser-modal'] } as const;
type Kind = keyof typeof WINDOWS;

let host: HTMLDivElement;
let root: Root;
/** A fake of the browser's history, so that «back» and the entries the windows push can be counted */
let entries: unknown[];
let index: number;

const EscapeHandler = () => { useEscapeToClose(); return null; };

function Sheet({ escape }: { escape: boolean }) {
    const [open, setOpen] = useState(false);
    const [character, setCharacter] = useState<Character>(() => ({ ...createEmptyCharacter(), level: 5 }));
    return (
        <>
            {escape && <EscapeHandler />}
            <button type="button" data-open-class onClick={() => setOpen(true)}>Classe</button>
            <DetailModal isOpen={open} onClose={() => setOpen(false)} title="Compagno animale">
                <MinionEffects character={character} onCharacterUpdate={setCharacter} minionId="wolf" nature={nature} name="Lupo" />
            </DetailModal>
        </>
    );
}

/**
 * Lets the timers run (focus, release of the «back» entries, popstate) and the renders that follow. In rounds: React renders at the end
 * of an `act`, so the timers an unmount starts (the release, then its popstate) belong to the next one.
 */
const settle = async () => {
    for (let round = 0; round < 3; round += 1) await act(async () => { await new Promise(resolve => setTimeout(resolve, 30)); });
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
const openOver = async (kind: Kind, { escapeHandler = true } = {}) => {
    await act(async () => { root.render(<LanguageProvider><Sheet escape={escapeHandler} /></LanguageProvider>); });
    await click(document.querySelector('[data-open-class]')!);
    const before = index;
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
    override('state', { get: () => entries[index] });
    override('pushState', { value: (state: unknown) => { entries.splice(index + 1); entries.push(state); index += 1; } });
    override('back', {
        value: () => {
            if (index === 0) return;
            index -= 1;
            setTimeout(() => window.dispatchEvent(new PopStateEvent('popstate')), 0);
        },
    });
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});

afterEach(async () => {
    act(() => root.unmount());
    await new Promise(resolve => setTimeout(resolve, 80));
    backToCloseCore.reset();
    while (restorers.length) restorers.pop()!();
    host.remove();
    localStorage.clear();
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
    it.each<[Kind]>([['condition'], ['effect']])('%s window closed with ×: the history is as before, and one «back» closes the class window', async kind => {
        const before = await openOver(kind);
        expect(index).toBe(before + 1);
        await click(find(`${WINDOWS[kind][1]} .modal-close`)!);
        expect(find(WINDOWS[kind][1])).toBeNull();
        expect(index).toBe(before);
        await back();
        expect(find(CLASS_WINDOW)).toBeNull();
        expect(index).toBe(0);
    });

    it('a condition added from the window: the history is as before', async () => {
        const before = await openOver('condition');
        await click(document.querySelector('.condition-browser-modal .feat-list-item')!);
        await click(find('.condition-browser-modal .add-btn')!);
        expect(find('.condition-browser-modal')).toBeNull();
        expect(document.querySelector('.minion-effects-row')).not.toBeNull();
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
