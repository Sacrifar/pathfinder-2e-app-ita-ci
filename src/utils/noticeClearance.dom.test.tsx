// @vitest-environment happy-dom
/**
 * Lotto H9c: a 375 px la home con DUE avvisi restava coperta di ~60 px (lo stack è alto 317 px, il rem del CSS ne lasciava 272). Lo spazio sotto la home deve essere uguale all'altezza
 * vera dello stack: un ResizeObserver scrive `--pwa-notice-clearance` (e `-two`, che la regola dei due avvisi legge) su `document.documentElement` = altezza + `bottom` calcolato + un
 * respiro. I rem del CSS restano il ripiego (niente ResizeObserver, nessun avviso). happy-dom non fa layout: ResizeObserver e misure sono finti.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { installNoticeClearance, NOTICE_CLEARANCE_GAP_PX, NoticeClearance } from './noticeClearance';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let stack: HTMLDivElement;
let observed: Element[];
let fire: () => void;
let disconnected: boolean;
class FakeResizeObserver {
    constructor(callback: () => void) { fire = callback; }
    observe(target: Element) { observed.push(target); }
    unobserve() { /* non serve */ }
    disconnect() { disconnected = true; }
}
const root = () => document.documentElement;
const setHeight = (height: number) => { stack.getBoundingClientRect = () => ({ height }) as DOMRect; };

beforeEach(() => {
    observed = []; disconnected = false; fire = () => undefined;
    stack = document.createElement('div');
    stack.className = 'pwa-notice-stack';
    stack.style.bottom = '16px'; // il `bottom` calcolato: 1rem + area sicura
    document.body.appendChild(stack);
});
afterEach(() => {
    stack.remove();
    root().style.removeProperty('--pwa-notice-clearance');
    root().style.removeProperty('--pwa-notice-clearance-two');
    vi.unstubAllGlobals();
});

describe('Spazio sotto la home = altezza vera dello stack degli avvisi', () => {
    it('con lo stack misurato la variabile corrisponde: altezza + bottom + respiro, scritta in tutte e due (uno / due avvisi)', () => {
        setHeight(317);
        installNoticeClearance(stack, { ResizeObserverCtor: FakeResizeObserver as unknown as typeof ResizeObserver });
        const expected = `${317 + 16 + NOTICE_CLEARANCE_GAP_PX}px`;
        expect(root().style.getPropertyValue('--pwa-notice-clearance')).toBe(expected);
        expect(root().style.getPropertyValue('--pwa-notice-clearance-two')).toBe(expected);
        expect(observed).toEqual([stack]);
        // la sola altezza, per le finestre che finiscono sopra l'avviso (bottom-notices.css)
        expect(root().style.getPropertyValue('--pwa-notice-h')).toBe('317px');
        // lo stack cambia altezza (un avviso sparisce): il ResizeObserver riscrive
        setHeight(173);
        fire();
        expect(root().style.getPropertyValue('--pwa-notice-clearance')).toBe(`${173 + 16 + NOTICE_CLEARANCE_GAP_PX}px`);
    });

    it('con l\'altezza 0 (nessun avviso) la proprietà è tolta: valgono i rem del CSS', () => {
        setHeight(317);
        installNoticeClearance(stack, { ResizeObserverCtor: FakeResizeObserver as unknown as typeof ResizeObserver });
        setHeight(0);
        fire();
        expect(root().style.getPropertyValue('--pwa-notice-clearance')).toBe('');
        expect(root().style.getPropertyValue('--pwa-notice-clearance-two')).toBe('');
        expect(root().style.getPropertyValue('--pwa-notice-h')).toBe('');
    });

    it('allo smontaggio disconnette e toglie le proprietà', () => {
        setHeight(173);
        const stop = installNoticeClearance(stack, { ResizeObserverCtor: FakeResizeObserver as unknown as typeof ResizeObserver });
        stop();
        expect(disconnected).toBe(true);
        expect(root().style.getPropertyValue('--pwa-notice-clearance')).toBe('');
    });

    it('senza ResizeObserver non fa nulla e non lancia: resta il ripiego in rem', () => {
        setHeight(317);
        expect(() => installNoticeClearance(stack, { ResizeObserverCtor: undefined })()).not.toThrow();
        expect(root().style.getPropertyValue('--pwa-notice-clearance')).toBe('');
    });

    it('il componente trova lo stack dopo il montaggio, lo osserva e smontandosi lo lascia', async () => {
        setHeight(173);
        vi.stubGlobal('ResizeObserver', FakeResizeObserver);
        const host = document.createElement('div');
        document.body.appendChild(host);
        const reactRoot: Root = createRoot(host);
        await act(async () => { reactRoot.render(<NoticeClearance />); });
        expect(observed).toEqual([stack]);
        expect(root().style.getPropertyValue('--pwa-notice-clearance')).toBe(`${173 + 16 + NOTICE_CLEARANCE_GAP_PX}px`);
        await act(async () => { reactRoot.unmount(); });
        expect(root().style.getPropertyValue('--pwa-notice-clearance')).toBe('');
        host.remove();
    });
});
