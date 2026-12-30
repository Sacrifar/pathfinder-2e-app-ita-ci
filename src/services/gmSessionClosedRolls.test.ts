/**
 * FL-F1 (qa-ondata3-finale.md): con la sessione chiusa dal GM un tiro del giocatore («Tira Atletica») finiva comunque nel registro della sessione chiusa,
 * senza nessun avviso. Ora `shareSessionRoll` non lo mette in coda quando gli ascolti già aperti (`watchSession`, `watchSessionClosed`) dicono che il GM
 * l'ha chiusa, e avvisa la finestra dei dadi (`SESSION_ROLL_NOT_SENT`). Stato non ancora noto = si invia come prima; sessione riaperta = si invia di nuovo.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiceRoll } from '../types/dice';

const firebase = vi.hoisted(() => ({
    onSnapshot: vi.fn(),
    setDoc: vi.fn<(...args: unknown[]) => Promise<void>>(),
    auth: { currentUser: { uid: 'player', displayName: 'Sacrifar' } },
}));
vi.mock('./firebase', () => ({ auth: firebase.auth, db: {} }));
vi.mock('firebase/auth', () => ({ onAuthStateChanged: vi.fn(() => () => {}) }));
vi.mock('firebase/firestore', () => ({
    collection: vi.fn(), deleteDoc: vi.fn(), deleteField: vi.fn(), getDoc: vi.fn(), getDocs: vi.fn(), onSnapshot: firebase.onSnapshot, query: vi.fn(), orderBy: vi.fn(),
    runTransaction: vi.fn(), setDoc: firebase.setDoc, updateDoc: vi.fn(() => Promise.resolve()), writeBatch: vi.fn(), FieldPath: class {}, serverTimestamp: () => 'server-time',
    doc: (_db: unknown, ...path: string[]) => path.join('/'),
}));

import { activateSession, flushSessionRolls, OUTBOX, SESSION_ROLL_NOT_SENT, shareSessionRoll, watchSession, watchSessionClosed } from './gmSession';

type Snap = { exists: () => boolean; data: () => Record<string, unknown> };
let emit: ((snap: Snap) => void) | null = null;
const sessionDoc = (closed: boolean): Snap => ({ exists: () => true, data: () => ({ gmUid: 'gm', closed }) });
const roll = (id: string): DiceRoll => ({
    id, formula: '1d20+9', label: 'Prova di Atletica', total: 11, modifier: 9,
    rolls: [{ count: 1, sides: 20, results: [2], total: 2 }], timestamp: 1, isCritSuccess: false, isCritFailure: false,
});
const outbox = () => JSON.parse(localStorage.getItem(OUTBOX) || '[]') as Array<{ code: string; roll: { id: string } }>;
const written = () => firebase.setDoc.mock.calls.map(c => c[0]);
let dispatched: Event[] = [];

describe('tiri del giocatore e sessione chiusa dal GM', () => {
    beforeEach(() => {
        firebase.setDoc.mockReset().mockResolvedValue(undefined);
        // the listeners of the session document pass their options before the callbacks
        firebase.onSnapshot.mockReset().mockImplementation((_ref: string, ...args: unknown[]) => { emit = args.find(a => typeof a === 'function') as (s: Snap) => void; return () => undefined; });
        const storage = new Map<string, string>();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => storage.get(key) ?? null,
            setItem: (key: string, value: string) => { storage.set(key, value); },
            removeItem: (key: string) => { storage.delete(key); },
        });
        dispatched = [];
        vi.stubGlobal('window', { dispatchEvent: (e: Event) => { dispatched.push(e); return true; }, addEventListener: vi.fn(), removeEventListener: vi.fn() });
    });
    afterEach(() => vi.unstubAllGlobals());

    it('stato non ancora noto: il tiro va in sessione come prima', async () => {
        activateSession({ code: 'NOTE0001', uid: 'player', gm: false });
        shareSessionRoll(roll('r-unknown'));
        await vi.waitFor(() => expect(written()).toContain('gmSessions/NOTE0001/rolls/r-unknown'));
    });

    it('sessione chiusa (visto da watchSessionClosed): il tiro non entra in coda, non si scrive e la finestra dei dadi lo sa', async () => {
        activateSession({ code: 'CLOS0001', uid: 'player', gm: false });
        watchSessionClosed('CLOS0001', () => undefined, () => undefined);
        emit!(sessionDoc(true));
        shareSessionRoll(roll('r-closed'));
        await Promise.resolve();
        expect(firebase.setDoc).not.toHaveBeenCalled();
        expect(outbox()).toEqual([]);
        const notice = dispatched.find(e => e.type === SESSION_ROLL_NOT_SENT) as CustomEvent<{ rollId: string }> | undefined;
        expect(notice?.detail.rollId).toBe('r-closed');
    });

    it('sessione chiusa vista da watchSession (pannello dell\'iniziativa, /join): stesso blocco', async () => {
        activateSession({ code: 'CLOS0002', uid: 'player', gm: false });
        watchSession('CLOS0002', () => undefined, () => undefined);
        emit!(sessionDoc(true));
        shareSessionRoll(roll('r-closed-2'));
        await Promise.resolve();
        expect(firebase.setDoc).not.toHaveBeenCalled();
        expect(dispatched.some(e => e.type === SESSION_ROLL_NOT_SENT)).toBe(true);
    });

    it('il GM riapre la sessione: i tiri tornano a partire; quello fatto a sessione chiusa non riparte', async () => {
        activateSession({ code: 'REOP0001', uid: 'player', gm: false });
        watchSessionClosed('REOP0001', () => undefined, () => undefined);
        emit!(sessionDoc(true));
        shareSessionRoll(roll('r-while-closed'));
        emit!(sessionDoc(false));
        shareSessionRoll(roll('r-after-reopen'));
        await vi.waitFor(() => expect(written()).toContain('gmSessions/REOP0001/rolls/r-after-reopen'));
        flushSessionRolls();
        await Promise.resolve();
        expect(written()).not.toContain('gmSessions/REOP0001/rolls/r-while-closed');
    });

    it('un tiro già in coda da prima della chiusura (fatto a tavolo aperto, rete assente) parte ancora: è un tiro della partita', async () => {
        activateSession({ code: 'QUEU0001', uid: 'player', gm: false });
        watchSessionClosed('QUEU0001', () => undefined, () => undefined);
        emit!(sessionDoc(false));
        firebase.setDoc.mockReturnValueOnce(Promise.reject(new Error('offline')));
        shareSessionRoll(roll('r-before-close'));
        // il primo invio è fallito del tutto (errore segnalato) e il tiro resta in coda
        await vi.waitFor(() => expect(dispatched.some(e => e.type === 'pf2e-session-error')).toBe(true));
        expect(outbox().map(q => q.roll.id)).toEqual(['r-before-close']);
        emit!(sessionDoc(true));
        flushSessionRolls();
        await vi.waitFor(() => expect(outbox()).toEqual([]));
        expect(written().filter(p => p === 'gmSessions/QUEU0001/rolls/r-before-close')).toHaveLength(2);
    });
});
