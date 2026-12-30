/**
 * ShareLinkImport: richieste superate o annullate (fase 8, lotto 2, correttivo dalla revisione). La lettura di un link (caricamento dei
 * dati di gioco + decodifica o download del blob) puo' durare a lungo: «Annulla» durante «Lettura…» non deve far riaprire il dialogo
 * quando la promessa risolve, e dopo un annullamento un secondo link non deve essere sovrascritto dal risultato del primo.
 *
 * Niente jsdom: mini-harness su useState/useRef/useEffect/useCallback (celle per indice di chiamata) e il componente reale chiamato come funzione.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
    cells: [] as unknown[],
    cellIdx: 0,
    effectIdx: 0,
    effectDeps: [] as (unknown[] | undefined)[],
    cleanups: [] as (void | (() => void))[],
    pending: [] as (() => void)[],
    dirty: false,
    onPayload: null as null | ((p: string) => void),
    onShort: null as null | ((id: string) => void),
    decodes: [] as { payload: string; resolve: (c: unknown) => void; reject: (e: unknown) => void }[],
    gameData: null as null | { resolve: () => void; promise: Promise<void> },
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
    const useCallback = <T,>(fn: T) => fn;
    const useEffect = (fn: () => void | (() => void), deps?: unknown[]) => {
        const i = h.effectIdx++;
        const prev = h.effectDeps[i];
        // handlePayload/handleShortId cambiano a ogni render (useCallback e' l'identita'): l'effetto si risottoscrive, come nell'app con le dipendenze stabili
        const changed = !deps || !prev || deps.length !== prev.length || deps.some((d, k) => d !== prev[k]);
        if (!changed) return;
        h.effectDeps[i] = deps;
        h.pending.push(() => { const c = h.cleanups[i]; if (typeof c === 'function') c(); h.cleanups[i] = fn(); });
    };
    return { ...actual, default: { ...actual, useState, useRef, useCallback, useEffect }, useState, useRef, useCallback, useEffect };
});
vi.mock('react-router-dom', () => ({ useNavigate: () => () => {} }));
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => k, language: 'en' }), useLocalizedName: () => (e: { name: string }) => e.name }));
vi.mock('./Icon', () => ({ Icon: () => null }));
vi.mock('../../styles/share-link-import.css', () => ({}));
vi.mock('../../utils/characterStorage', () => ({ getCharacter: () => undefined, hasStorageSaveError: () => false, upsertCharacter: (c: unknown) => c }));
vi.mock('../../utils/uuid', () => ({ generateId: () => 'id' }));
vi.mock('../../data/gameDataLoader', () => ({ loadGameData: () => h.gameData!.promise }));
vi.mock('../../data', () => ({ ancestries: [], classes: [] }));
vi.mock('../../services/shareCloud', () => ({ readShortShare: () => Promise.resolve({ id: 'cloud', name: 'Dal cloud', level: 1 }) }));
vi.mock('../../utils/shareLink', () => {
    class ShareLinkError extends Error { code = 'invalid' as const; }
    return {
        ShareLinkError,
        removeSharePayloadFromUrl: () => {},
        decodeSharePayload: (payload: string) => new Promise((resolve, reject) => { h.decodes.push({ payload, resolve, reject }); }),
        subscribeToShareLinks: (onPayload: (p: string) => void, _w: unknown, onShort: (id: string) => void) => {
            h.onPayload = onPayload; h.onShort = onShort;
            return () => {};
        },
    };
});

import { ShareLinkImport } from './ShareLinkImport';

function render(): unknown {
    let el: unknown;
    for (let pass = 0; pass < 5; pass++) {
        h.cellIdx = 0; h.effectIdx = 0; h.pending = []; h.dirty = false;
        el = ShareLinkImport();
        h.pending.forEach(run => run());
        if (!h.dirty) break;
    }
    return el;
}
const flush = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const text = (el: unknown) => JSON.stringify(el ?? null);
const CLOSE_BUTTONS = (el: unknown) => (text(el).match(/share\.import\.cancel/g) ?? []).length;

/** Preme «Annulla» (il pulsante del footer) cercandolo nell'albero dei React element */
function pressCancel(el: unknown) {
    const found: (() => void)[] = [];
    const walk = (node: unknown) => {
        if (!node || typeof node !== 'object') return;
        const n = node as { props?: { children?: unknown; onClick?: () => void } };
        if (Array.isArray(node)) { node.forEach(walk); return; }
        const c = n.props?.children;
        if (c === 'share.import.cancel' && n.props?.onClick) found.push(n.props.onClick);
        if (c) walk(c);
    };
    walk(el);
    expect(found.length).toBeGreaterThan(0);
    found[0]();
}

beforeEach(() => {
    vi.stubGlobal('window', { addEventListener: () => {}, removeEventListener: () => {}, location: { hash: '', search: '', pathname: '/' } });
    h.cells = []; h.effectDeps = []; h.cleanups = []; h.pending = []; h.decodes = [];
    let resolve!: () => void;
    const promise = new Promise<void>(r => { resolve = r; });
    h.gameData = { resolve, promise };
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('ShareLinkImport: richieste annullate o superate', () => {
    it('Annulla durante «Lettura…» (dati a freddo): quando la promessa risolve il dialogo resta chiuso', async () => {
        render();
        h.onPayload!('PAYLOAD-1');
        let el = render();
        expect(el).not.toBeNull();             // dialogo aperto in «Lettura…»
        expect(text(el)).toContain('share.import.reading');

        pressCancel(el);
        el = render();
        expect(el).toBeNull();                 // chiuso

        h.gameData!.resolve();                 // arrivano i dati, poi parte la decodifica del vecchio link
        await flush();
        expect(h.decodes).toHaveLength(1);
        h.decodes[0].resolve({ id: 'pg-1', name: 'Taren', level: 5 });
        await flush();
        expect(render()).toBeNull();           // il risultato superato e' ignorato: il dialogo non si riapre
    });

    it('Annulla e poi un secondo link: resta solo il secondo, il primo (in ritardo) non lo sovrascrive', async () => {
        render();
        h.gameData!.resolve();                 // dati pronti: ogni lettura arriva alla decodifica
        h.onPayload!('PAYLOAD-1');
        let el = render();
        pressCancel(el);
        render();

        h.onPayload!('PAYLOAD-2');
        el = render();
        expect(el).not.toBeNull();
        await flush();
        expect(h.decodes.map(d => d.payload)).toEqual(['PAYLOAD-1', 'PAYLOAD-2']);

        h.decodes[1].resolve({ id: 'pg-2', name: 'Secondo', level: 2 });
        await flush();
        el = render();
        expect(text(el)).toContain('Secondo');
        expect(CLOSE_BUTTONS(el)).toBeGreaterThan(0);

        h.decodes[0].resolve({ id: 'pg-1', name: 'Primo', level: 9 }); // arriva tardi
        await flush();
        el = render();
        expect(text(el)).toContain('Secondo');
        expect(text(el)).not.toContain('Primo');
    });

    it('un errore tardivo della richiesta annullata non apre il dialogo di errore', async () => {
        render();
        h.gameData!.resolve();
        h.onPayload!('PAYLOAD-1');
        pressCancel(render());
        render();
        await flush();
        h.decodes[0].reject(new Error('broken'));
        await flush();
        expect(render()).toBeNull();
    });

    it('senza annullare, la richiesta risolve normalmente e mostra l\'anteprima', async () => {
        render();
        h.gameData!.resolve();
        h.onPayload!('PAYLOAD-1');
        render();
        await flush();
        h.decodes[0].resolve({ id: 'pg-1', name: 'Taren', level: 5 });
        await flush();
        expect(text(render())).toContain('Taren');
    });
});
