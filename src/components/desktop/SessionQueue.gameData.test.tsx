/**
 * SessionQueue e dati di gioco (fase 8, lotto 2): e' montato su OGNI pagina (home inclusa), ma pubblicare il personaggio in una
 * sessione (`getSessionCharacterStats`) e ricevere regali usano i getter del loader, che prima del caricamento lanciano
 * `GameDataNotReadyError`. Con una sessione da giocatore attiva deve chiamare `loadGameData()` e toccare i dati solo dopo; senza
 * sessione (o da GM) non deve caricarli affatto.
 *
 * Niente jsdom/testing-library: mini-harness su useState/useRef/useEffect (celle per indice di chiamata, effetti rieseguiti solo
 * se cambiano le dipendenze) e il componente reale chiamato come funzione.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearGameData, getGameData, isGameDataReady, onGameDataSet, setGameData, type GameData } from '../../data/gameDataStore';

const h = vi.hoisted(() => ({
    cells: [] as unknown[],
    cellIdx: 0,
    effectIdx: 0,
    effectDeps: [] as (unknown[] | undefined)[],
    cleanups: [] as (void | (() => void))[],
    pending: [] as (() => void)[],
    dirty: false,
    session: null as null | { code: string; uid: string; gm: boolean },
    published: [] as unknown[],
    statsCalls: 0,
    loadData: null as null | (() => Promise<void>),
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
    return { ...actual, default: { ...actual, useState, useRef, useEffect }, useState, useRef, useEffect };
});
vi.mock('react-router-dom', () => ({ useLocation: () => ({ pathname: '/' }) }));
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: { uid: 'u1' } }) }));
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => k, language: 'en' }) }));
vi.mock('../../hooks/useMediaQuery', () => ({ useMediaQuery: () => false }));
vi.mock('../common/Icon', () => ({ Icon: () => null }));
vi.mock('./SessionLink', () => ({ SessionLink: () => null }));
// Questi due non servono alle prove, ma veri caricherebbero altre utils (effectActivation...) legate ai mock di effectLibrary, coinPurse e
// characterStorage qui sotto: con isolate:false resterebbero nel worker e il file dopo (sessionGiftDelivery.test.ts) le troverebbe cosi'
vi.mock('./TacticSignalNotices', () => ({ TacticSignalNotices: () => null }));
vi.mock('../../utils/inventoryData', () => ({ getInventoryItemName: () => '' }));
vi.mock('../common/SessionRemovedNotice', () => ({ SessionRemovedNotice: () => null }));
vi.mock('../../services/gmSession', () => ({
    flushSessionRolls: () => {}, heartbeatSession: () => {},
    activeSession: () => h.session,
    takeJoinNotice: () => null,
    waitingTables: () => [],
    publishSessionCharacter: (stats: unknown) => { h.published.push(stats); },
    watchSessionGifts: () => () => {},
    deleteSessionGift: async () => {},
}));
vi.mock('../../services/sessionGiftDelivery', () => ({ receiveSessionGift: () => undefined }));
vi.mock('../../utils/prepareStoredCharacter', () => ({ prepareStoredCharacter: (c: unknown) => c }));
vi.mock('../../utils/sessionGift', () => ({
    isCoinGift: () => false, isEffectGift: () => false, resolveEffectGift: () => undefined, validCoinGiftCopper: () => 0,
}));
vi.mock('../../data/effectLibrary', () => ({ effectNameIt: () => undefined }));
vi.mock('../../utils/coinPurse', () => ({ cpToCoins: () => ({ pp: 0, gp: 0, sp: 0, cp: 0 }) }));
// I due moduli che usano davvero i getter del loader: qui rifiutano se i dati non ci sono, come il loader vero
vi.mock('../../utils/characterStorage', async () => {
    const store = await import('../../data/gameDataStore');
    return { getCharacter: (id: string) => { store.getGameData('getCharacter'); return { id, name: 'PG di prova' }; } };
});
vi.mock('../../services/gmSessionCharacter', async () => {
    const store = await import('../../data/gameDataStore');
    return { getSessionCharacterStats: (c: { id: string }) => { h.statsCalls++; store.getGameData('getSessionCharacterStats'); return { id: c.id }; } };
});
vi.mock('../../data/gameDataLoader', () => ({ loadGameData: () => h.loadData!() }));

import { SessionQueue } from './SessionQueue';

function render(): unknown {
    let el: unknown;
    for (let pass = 0; pass < 5; pass++) {
        h.cellIdx = 0; h.effectIdx = 0; h.pending = []; h.dirty = false;
        el = SessionQueue();
        h.pending.forEach(run => run());
        if (!h.dirty) break;
    }
    return el;
}
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };

const MEMBER = JSON.stringify({ uid: 'u1', characterId: 'pg-1' });
let saved: GameData;
let loadCalls: number;

beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: (k: string) => (k === 'pf2e-session-member' ? MEMBER : null), setItem: () => {}, removeItem: () => {} });
    vi.stubGlobal('window', {
        addEventListener: () => {}, removeEventListener: () => {},
        setInterval: () => 1, setTimeout: (fn: () => void) => { void fn; return 1; },
    });
    saved = getGameData('test');
    clearGameData();
    h.cells = []; h.effectDeps = []; h.cleanups = []; h.pending = [];
    h.published = []; h.statsCalls = 0; h.session = null; loadCalls = 0;
});
afterEach(() => {
    // «Smonta» il componente (annulla i listener dello store) prima di rimettere i dati: niente callback su celle di un altro test
    h.cleanups.forEach(c => { if (typeof c === 'function') c(); });
    setGameData(saved);
});

describe('SessionQueue senza dati di gioco', () => {
    it('dopo un loadGameData() rifiutato pubblica comunque quando i dati arrivano da un\'altra parte (gate di una rotta)', async () => {
        const err = vi.spyOn(console, 'error').mockImplementation(() => {});
        h.session = { code: 'ABC', uid: 'u1', gm: false };
        h.loadData = () => { loadCalls++; return Promise.reject(new Error('rete')); };
        render();
        await flush();
        expect(loadCalls).toBe(1);
        render();
        expect(h.published).toEqual([]);     // dati assenti: niente getter, niente pubblicazione
        expect(h.statsCalls).toBe(0);

        setGameData(saved);                   // li carica il gate di un'altra rotta
        await flush();
        render();
        expect(h.published).toEqual([{ id: 'pg-1' }]);
        expect(loadCalls).toBe(1);            // nessun nuovo tentativo: bastano i dati arrivati
        err.mockRestore();
    });

    it('un listener dello store che lancia lascia i dati «non pronti»: la sessione non pubblica a meta\'', async () => {
        h.session = { code: 'ABC', uid: 'u1', gm: false };
        h.loadData = () => { loadCalls++; return new Promise<void>(() => {}); };
        render();
        await flush();
        const stop = onGameDataSet(() => { throw new Error('boom'); });
        expect(() => setGameData(saved)).toThrow('boom');
        stop();
        await flush();
        render();
        expect(isGameDataReady()).toBe(false);
        expect(h.published).toEqual([]);
    });

    it('senza sessione non carica i dati e non chiama i getter', async () => {
        h.loadData = () => { loadCalls++; return new Promise<void>(() => {}); };
        render();
        await flush();
        expect(loadCalls).toBe(0);
        expect(h.statsCalls).toBe(0);
        expect(h.published).toEqual([]);
    });

    it('da GM (sessione attiva) non carica i dati', async () => {
        h.session = { code: 'ABC', uid: 'u1', gm: true };
        h.loadData = () => { loadCalls++; return new Promise<void>(() => {}); };
        render();
        await flush();
        expect(loadCalls).toBe(0);
        expect(h.statsCalls).toBe(0);
    });

    it('da giocatore: chiede i dati, non chiama i getter prima della promessa, poi pubblica il personaggio', async () => {
        h.session = { code: 'ABC', uid: 'u1', gm: false };
        let resolve!: () => void;
        h.loadData = () => { loadCalls++; return new Promise<void>(r => { resolve = r; }); };
        render();
        await flush();
        expect(loadCalls).toBe(1);
        render();
        expect(h.statsCalls).toBe(0);       // nessun getter prima che i dati ci siano
        expect(h.published).toEqual([]);

        setGameData(saved);
        resolve();
        await flush();
        render();
        expect(h.statsCalls).toBeGreaterThan(0);
        expect(h.published).toEqual([{ id: 'pg-1' }]);
        expect(loadCalls).toBe(1);          // i dati non vengono richiesti due volte
    });

    it('da giocatore con i dati gia\' pronti pubblica subito, senza chiamare loadGameData', async () => {
        setGameData(saved);
        h.session = { code: 'ABC', uid: 'u1', gm: false };
        h.loadData = () => { loadCalls++; return new Promise<void>(() => {}); };
        render();
        await flush();
        expect(loadCalls).toBe(0);
        expect(h.published).toEqual([{ id: 'pg-1' }]);
    });
});
