import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closeTopmostModalOnEscape, nextOpenerOnFocusIn, restoreFocusAfterClose, restoreFocusIfOverlayClosed } from './useEscapeToClose';

// Minimal fake DOM (no jsdom in this project).
function overlay(managed = false, withClose = true) {
    const click = vi.fn();
    const el = {
        hasAttribute: (n: string) => managed && n === 'data-escape-managed',
        querySelector: (sel: string) => (sel.includes('.modal-close') && withClose ? { click } : null),
    };
    const target = { closest: (sel: string) => (sel.includes('.modal-overlay') ? el : null) };
    return { el, click, target };
}
const root = (...os: { el: unknown }[]) => ({ querySelectorAll: () => os.map(o => o.el) }) as unknown as ParentNode;
const esc = (target: unknown, extra: Record<string, unknown> = {}) =>
    ({ key: 'Escape', defaultPrevented: false, target, ...extra }) as unknown as KeyboardEvent;

describe('closeTopmostModalOnEscape', () => {
    it('Esc clicks the close button', () => {
        const a = overlay();
        expect(closeTopmostModalOnEscape(esc(a.target), root(a))).toBe(true);
        expect(a.click).toHaveBeenCalledTimes(1);
    });
    it('stacked modals: only the topmost closes', () => {
        const a = overlay();
        const b = overlay();
        closeTopmostModalOnEscape(esc(b.target), root(a, b));
        expect(b.click).toHaveBeenCalledTimes(1);
        expect(a.click).not.toHaveBeenCalled();
    });
    it('Esc with focus on a listbox option (effect library) still closes', () => {
        const a = overlay();
        const option = { closest: (sel: string) => (sel.includes('.modal-overlay') ? a.el : sel.includes('contenteditable') ? null : null) };
        expect(closeTopmostModalOnEscape(esc(option), root(a))).toBe(true);
    });
    it('ignores other keys, handled events, managed overlays and mandatory modals', () => {
        const a = overlay();
        expect(closeTopmostModalOnEscape(esc(a.target, { key: 'Enter' }), root(a))).toBe(false);
        expect(closeTopmostModalOnEscape(esc(a.target, { defaultPrevented: true }), root(a))).toBe(false);
        const m = overlay(true);
        expect(closeTopmostModalOnEscape(esc(m.target), root(a, m))).toBe(false);
        const none = overlay(false, false);
        expect(closeTopmostModalOnEscape(esc(none.target), root(none))).toBe(false);
        expect(a.click).not.toHaveBeenCalled();
    });
});

describe('restoreFocusAfterClose', () => {
    const fakeDoc = (active: unknown) => ({ body: { id: 'body' }, activeElement: active }) as unknown as Document;
    const el = (extra: Record<string, unknown> = {}) => ({ isConnected: true, disabled: false, focus: vi.fn(), ...extra });

    it('refocuses the opener when focus fell back to body, not otherwise', () => {
        const doc = fakeDoc(null);
        (doc as unknown as { activeElement: unknown }).activeElement = doc.body;
        const opener = el();
        expect(restoreFocusAfterClose(opener as unknown as HTMLElement, doc)).toBe(true);
        expect(opener.focus).toHaveBeenCalled();
        const other = el();
        expect(restoreFocusAfterClose(opener as unknown as HTMLElement, fakeDoc(other))).toBe(false);
        expect(restoreFocusAfterClose(el({ isConnected: false }) as unknown as HTMLElement, doc)).toBe(false);
        expect(restoreFocusAfterClose(null, doc)).toBe(false);
    });
});

describe('restoreFocusIfOverlayClosed (data-escape-managed overlays)', () => {
    const docWith = (overlays: number) => {
        const body = { id: 'body' };
        return { body, activeElement: body, querySelectorAll: () => ({ length: overlays }) } as unknown as Document;
    };

    it('refocuses the opener only when an overlay really closed', () => {
        const opener = { isConnected: true, disabled: false, focus: vi.fn() };
        expect(restoreFocusIfOverlayClosed(opener as unknown as HTMLElement, 1, docWith(1))).toBe(false);
        expect(opener.focus).not.toHaveBeenCalled();
        expect(restoreFocusIfOverlayClosed(opener as unknown as HTMLElement, 1, docWith(0))).toBe(true);
        expect(opener.focus).toHaveBeenCalled();
    });
});

describe('nextOpenerOnFocusIn (elementi transitori come il velo del GameDataGate)', () => {
    class FakeEl {
        constructor(private opts: { transient?: boolean } = {}) {}
        closest(sel: string) { return sel === '[data-focus-transient]' && this.opts.transient ? this : null; }
    }
    const doc = (topOverlay: { contains: (t: unknown) => boolean } | null) => ({
        body: { id: 'body' },
        querySelectorAll: () => (topOverlay ? [topOverlay] : []),
    }) as unknown as Document;
    const asEl = (e: FakeEl) => e as unknown as HTMLElement;
    const asTarget = (e: unknown) => e as EventTarget;
    const stubbed = globalThis as { HTMLElement?: unknown };
    let original: unknown;
    beforeEach(() => { original = stubbed.HTMLElement; stubbed.HTMLElement = FakeEl; });
    afterEach(() => { stubbed.HTMLElement = original; });

    it('un elemento normale fuori dall\'overlay diventa l\'opener', () => {
        const button = new FakeEl();
        expect(nextOpenerOnFocusIn(null, asTarget(button), doc(null))).toBe(button);
    });

    it('un focusin su un elemento [data-focus-transient] lascia l\'opener precedente', () => {
        const button = new FakeEl();
        const veil = new FakeEl({ transient: true });
        expect(nextOpenerOnFocusIn(asEl(button), asTarget(veil), doc(null))).toBe(button);
        expect(nextOpenerOnFocusIn(null, asTarget(veil), doc(null))).toBeNull();
    });

    it('un elemento dentro l\'overlay in cima non cambia l\'opener; non-elementi ignorati', () => {
        const button = new FakeEl();
        const inside = new FakeEl();
        const top = { contains: (t: unknown) => t === inside };
        expect(nextOpenerOnFocusIn(asEl(button), asTarget(inside), doc(top))).toBe(button);
        expect(nextOpenerOnFocusIn(asEl(button), null, doc(null))).toBe(button);
    });
});
