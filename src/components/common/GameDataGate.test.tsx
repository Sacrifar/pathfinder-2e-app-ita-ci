import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactElement, ReactNode } from 'react';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { clearGameData, getGameData, setGameData, type GameData } from '../../data/gameDataStore';
import { PageLoader } from './PageLoader';
import { GameDataGate } from './GameDataGate';

// Niente jsdom/testing-library nel progetto: useState/useEffect sono sostituiti da un mini-harness (celle per indice di chiamata,
// effetti rieseguiti solo se cambiano le dipendenze) e il componente reale viene chiamato come funzione.
const h = vi.hoisted(() => ({
    cells: [] as unknown[],
    cellIdx: 0,
    effectIdx: 0,
    effectDeps: [] as (unknown[] | undefined)[],
    cleanups: [] as (void | (() => void))[],
    pending: [] as (() => void)[],
    dirty: false,
}));

vi.mock('react', async () => {
    const actual = await vi.importActual<typeof import('react')>('react');
    const useState = <T,>(init: T | (() => T)) => {
        const i = h.cellIdx++;
        if (!(i in h.cells)) h.cells[i] = typeof init === 'function' ? (init as () => T)() : init;
        const set = (v: T | ((p: T) => T)) => {
            const next = typeof v === 'function' ? (v as (p: T) => T)(h.cells[i] as T) : v;
            if (next !== h.cells[i]) { h.cells[i] = next; h.dirty = true; }
        };
        return [h.cells[i] as T, set] as const;
    };
    const useRef = <T,>(init: T) => {
        const i = h.cellIdx++;
        if (!(i in h.cells)) h.cells[i] = { current: init };
        return h.cells[i] as { current: T };
    };
    const useEffect = (fn: () => void | (() => void), deps?: unknown[]) => {
        const i = h.effectIdx++;
        const prev = h.effectDeps[i];
        const changed = !deps || !prev || deps.length !== prev.length || deps.some((d, k) => d !== prev[k]);
        if (!changed) return;
        h.effectDeps[i] = deps;
        h.pending.push(() => { const c = h.cleanups[i]; if (typeof c === 'function') c(); h.cleanups[i] = fn(); });
    };
    return { ...actual, default: { ...actual, useState, useEffect, useRef }, useState, useEffect, useRef };
});

vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => en[k] ?? k }) }));

const loadMock = vi.hoisted(() => ({ fn: vi.fn<() => Promise<void>>() }));
vi.mock('../../data/gameDataLoader', () => ({ loadGameData: () => loadMock.fn() }));

type El = ReactElement<{ children?: ReactNode; role?: string; onClick?: () => void; onKeyDown?: (e: { key: string; preventDefault: () => void }) => void; tabIndex?: number } & Record<string, unknown>>;

/** "DOM" minimo: il velo montato prende il focus -> `activeElement` */
const dom = { activeElement: null as unknown, veil: { focus: vi.fn() } as { focus: ReturnType<typeof vi.fn> } };

/** Un render completo: componente, poi gli effetti in coda, poi (se hanno cambiato lo stato) un altro render fino alla stabilita' */
function render(children: ReactNode = 'FIGLI', extra: { overlay?: boolean; onClose?: () => void } = {}): El {
    let el: El;
    for (let pass = 0; pass < 5; pass++) {
        h.cellIdx = 0; h.effectIdx = 0; h.pending = []; h.dirty = false;
        el = GameDataGate({ children, ...extra }) as El;
        // come React al montaggio: il ref del velo punta all'elemento DOM, poi girano gli effetti
        const ref = (el as unknown as { ref?: { current: unknown } }).ref;
        if (ref) ref.current = dom.veil;
        h.pending.forEach(run => run());
        if (!h.dirty) break;
    }
    return el!;
}
const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

let saved: GameData;
beforeEach(() => {
    saved = getGameData('test');
    clearGameData();
    h.cells = []; h.effectDeps = []; h.cleanups = []; h.pending = [];
    loadMock.fn.mockReset();
    dom.activeElement = null;
    dom.veil = { focus: vi.fn(() => { dom.activeElement = dom.veil; }) };
    // il gate legge `document.activeElement` / `document.body` (elemento di apertura, B578): in ambiente node serve uno stub
    vi.stubGlobal('document', { get activeElement() { return dom.activeElement; }, body: {} });
});
afterEach(() => { vi.unstubAllGlobals(); setGameData(saved); });

describe('GameDataGate', () => {
    it('non rende i figli prima che loadGameData() risolva: mostra il PageLoader', async () => {
        let resolve!: () => void;
        loadMock.fn.mockReturnValue(new Promise<void>(r => { resolve = r; }));
        const el = render();
        expect(el.type).toBe(PageLoader);
        expect(loadMock.fn).toHaveBeenCalledTimes(1);
        await flush();
        expect(render().type).toBe(PageLoader); // ancora in attesa
        resolve();
        setGameData(saved);
        await flush();
        const done = render();
        expect(done.props.children).toBe('FIGLI');
    });

    it('con i dati gia\' pronti rende subito i figli e non chiama loadGameData', () => {
        setGameData(saved);
        const el = render();
        expect(el.props.children).toBe('FIGLI');
        expect(loadMock.fn).not.toHaveBeenCalled();
    });

    it('in errore mostra il messaggio e «Riprova»; ritentare richiama loadGameData e poi rende i figli', async () => {
        const err = vi.spyOn(console, 'error').mockImplementation(() => {});
        loadMock.fn.mockRejectedValueOnce(new Error('rete'));
        render();
        await flush();
        const failed = render();
        expect(failed.props.role).toBe('alert');
        const kids = failed.props.children as El[];
        expect((kids[0].props.children as string)).toBe(en['gameData.loadError']);
        const retry = kids[1];
        expect(retry.props.children).toBe(en['gameData.retry']);
        expect(loadMock.fn).toHaveBeenCalledTimes(1);

        loadMock.fn.mockResolvedValueOnce();
        retry.props.onClick!();
        expect(render().type).toBe(PageLoader); // di nuovo in caricamento
        expect(loadMock.fn).toHaveBeenCalledTimes(2);
        await flush();
        expect(render().props.children).toBe('FIGLI');
        err.mockRestore();
    });

    it('con overlay (modali aperti dalla home) caricamento ed errore stanno in un velo con «Chiudi»', async () => {
        const err = vi.spyOn(console, 'error').mockImplementation(() => {});
        const close = vi.fn();
        loadMock.fn.mockRejectedValueOnce(new Error('rete'));
        const loading = render('FIGLI', { overlay: true, onClose: close });
        const loadingKids = loading.props.children as unknown[];
        expect((loadingKids[0] as El).type).toBe(PageLoader);
        expect((loadingKids[1] as El).props.children).toBe(en['common.close']);
        await flush();
        const failed = render('FIGLI', { overlay: true, onClose: close });
        const kids = failed.props.children as unknown[];
        expect((kids[0] as El).props.role).toBe('alert');
        const closeBtn = kids[1] as El;
        closeBtn.props.onClick!();
        expect(close).toHaveBeenCalledTimes(1);
        // Senza onClose niente pulsante
        const noClose = render('FIGLI', { overlay: true });
        expect((noClose.props.children as unknown[])[1]).toBeFalsy();
        err.mockRestore();
    });

    // B571: il velo e' un dialogo modale in attesa, prende il focus ed Esc lo chiude se c'e' `onClose`
    it('il velo (overlay) e\' un dialogo modale con il focus dentro, anche dopo un errore di caricamento', async () => {
        const err = vi.spyOn(console, 'error').mockImplementation(() => {});
        loadMock.fn.mockRejectedValueOnce(new Error('rete'));
        const loading = render('FIGLI', { overlay: true, onClose: vi.fn() });
        expect(loading.props.role).toBe('dialog');
        expect(loading.props['aria-modal']).toBe('true');
        expect(loading.props['aria-busy']).toBe(true);
        expect(loading.props['aria-label']).toBe(en['gameData.loading']);
        expect(loading.props.tabIndex).toBe(-1);
        expect(dom.veil.focus).toHaveBeenCalledWith({ preventScroll: true });
        expect(dom.activeElement).toBe(dom.veil); // document.activeElement e' il velo
        await flush();
        const failed = render('FIGLI', { overlay: true, onClose: vi.fn() });
        expect(failed.props['aria-busy']).toBe(false); // in errore non e' piu' "occupato": resta il dialogo con Riprova/Chiudi
        // l'etichetta accessibile segue lo stato: in errore non dice piu' "Caricamento..."
        expect(failed.props['aria-label']).toBe(en['gameData.loadErrorLabel']);
        expect(failed.props['aria-label']).not.toBe(en['gameData.loading']);
        // il velo non deve diventare l'elemento a cui useEscapeToClose restituisce il focus
        expect(loading.props['data-focus-transient']).toBe('');
        expect(failed.props['data-focus-transient']).toBe('');
        err.mockRestore();
    });

    it('Esc sul velo chiama onClose (e solo Esc); senza onClose non succede nulla', () => {
        loadMock.fn.mockReturnValue(new Promise<void>(() => {}));
        const close = vi.fn();
        const veil = render('FIGLI', { overlay: true, onClose: close });
        const preventDefault = vi.fn();
        veil.props.onKeyDown!({ key: 'a', preventDefault });
        veil.props.onKeyDown!({ key: 'Enter', preventDefault });
        expect(close).not.toHaveBeenCalled();
        veil.props.onKeyDown!({ key: 'Escape', preventDefault });
        expect(close).toHaveBeenCalledTimes(1);
        expect(preventDefault).toHaveBeenCalledTimes(1);

        const noClose = render('FIGLI', { overlay: true });
        const prevent2 = vi.fn();
        expect(() => noClose.props.onKeyDown!({ key: 'Escape', preventDefault: prevent2 })).not.toThrow();
        expect(prevent2).not.toHaveBeenCalled();
    });

    it('senza overlay (rotte) il gate non prende il focus ne\' mette il ruolo dialog', () => {
        loadMock.fn.mockReturnValue(new Promise<void>(() => {}));
        const el = render();
        expect(el.type).toBe(PageLoader);
        expect(dom.veil.focus).not.toHaveBeenCalled();
    });

    it('le stringhe del gate esistono in inglese e in italiano', () => {
        for (const key of ['gameData.loadError', 'gameData.retry', 'gameData.loading', 'gameData.loadErrorLabel']) {
            expect(en[key]).toBeTruthy();
            expect(italian[key]).toBeTruthy();
            expect(italian[key]).not.toBe(en[key]);
        }
    });
});
