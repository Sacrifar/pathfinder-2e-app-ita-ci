import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const fb = vi.hoisted(() => ({
    auth: { currentUser: { uid: 'p1' } as { uid: string } | null },
    updateDoc: vi.fn<(...a: unknown[]) => Promise<void>>(),
    deleteDoc: vi.fn<(...a: unknown[]) => Promise<void>>(),
    getDoc: vi.fn<(...a: unknown[]) => Promise<unknown>>(),
    authCb: null as null | (() => void),
    events: [] as string[],
    /** Scritture messe in un lotto, e il suo invio. */
    batched: [] as unknown[][],
    commit: vi.fn<() => Promise<void>>(),
}));
// gmSession registra il suo ascoltatore di auth solo se `window` esiste quando il modulo si valuta: con l'import statico (hoisted sopra
// il resto) lo stub va fatto qui, prima degli import. beforeEach lo rifa' (unstubGlobals di vitest.config.ts lo toglie a ogni test).
vi.hoisted(() => { vi.stubGlobal('window', { dispatchEvent: () => true }); });
vi.mock('./firebase', () => ({ auth: fb.auth, db: {} }));
vi.mock('firebase/auth', () => ({ onAuthStateChanged: (_a: unknown, cb: () => void) => { fb.authCb = cb; return () => {}; } }));
vi.mock('firebase/firestore', () => ({
    collection: vi.fn(), getDoc: (...a: unknown[]) => fb.getDoc(...a), getDocs: vi.fn(), onSnapshot: vi.fn(), query: vi.fn(), orderBy: vi.fn(),
    serverTimestamp: () => 'ts', setDoc: vi.fn(), runTransaction: vi.fn(), arrayUnion: (...values: unknown[]) => ({ union: values }),
    arrayRemove: (uid: string) => ({ remove: uid }), deleteField: () => 'delete',
    FieldPath: class { constructor(...parts: string[]) { this.parts = parts; } readonly parts: string[]; },
    writeBatch: () => ({
        update: (...a: unknown[]) => { fb.batched.push(['update', ...a]); }, delete: (...a: unknown[]) => { fb.batched.push(['delete', ...a]); },
        commit: () => fb.commit(),
    }),
    updateDoc: fb.updateDoc, deleteDoc: fb.deleteDoc,
    doc: (_db: unknown, ...path: string[]) => path.join('/'),
}));

// Import statico dopo i vi.mock (src/testSetup.ts rivaluta gmSession prima di un file con mock: niente vi.resetModules, B558).
import * as mod from './gmSession';
const store = new Map<string, string>();
// vitest.config.ts (unstubGlobals) toglie gli stub prima di ogni test: vanno rifatti in beforeEach.
const stubGlobals = () => {
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } });
    vi.stubGlobal('window', { dispatchEvent: (e: Event) => { fb.events.push(e.type); return true; } });
    vi.stubGlobal('Event', class { constructor(public type: string) {} });
};
afterAll(() => { vi.unstubAllGlobals(); });
beforeEach(() => { stubGlobals(); store.clear(); fb.updateDoc.mockReset().mockResolvedValue(undefined); fb.deleteDoc.mockReset().mockResolvedValue(undefined); fb.getDoc.mockReset(); fb.batched.length = 0; fb.commit.mockReset().mockResolvedValue(undefined); fb.auth.currentUser = { uid: 'p1' }; });

describe('leaveSession (the single Disconnect button)', () => {
    it('clears local state and marks the member disconnected but keeps it in the roster', async () => {
        mod.activateSession({ code: 'ABC', uid: 'p1', gm: false });
        await mod.leaveSession();
        expect(store.has('pf2e-active-session')).toBe(false);
        expect(fb.updateDoc).toHaveBeenCalledWith('gmSessions/ABC/members/p1', expect.objectContaining({ connected: false }));
        expect(fb.updateDoc.mock.calls[0][1]).not.toHaveProperty('left');
    });
    it('does not touch members for the GM', async () => {
        mod.activateSession({ code: 'ABC', uid: 'p1', gm: true });
        await mod.leaveSession();
        expect(fb.updateDoc).not.toHaveBeenCalled();
    });
});

describe('watchMembers', () => {
    it('hides left members, keeps disconnected ones', async () => {
        const { onSnapshot } = await import('firebase/firestore');
        vi.mocked(onSnapshot).mockImplementationOnce(((_q: unknown, cb: (s: unknown) => void) => {
            cb({ docs: [{ data: () => ({ uid: 'a', connected: false }) }, { data: () => ({ uid: 'b', connected: false, left: true }) }] });
            return () => {};
        }) as never);
        const seen: { uid: string }[][] = [];
        mod.watchMembers('ABC', m => seen.push(m), () => {});
        expect(seen[0].map(m => m.uid)).toEqual(['a']);
    });
});

describe('auth resolution', () => {
    it('announces auth changes so consumers re-read activeSession', () => {
        expect(fb.authCb).toBeTypeOf('function');
        fb.events.length = 0;
        fb.authCb?.();
        expect(fb.events).toContain('pf2e-session');
    });
});

describe('removeSessionMember (GM)', () => {
    it('deletes the member document and cleans every reference to it in the session', async () => {
        fb.getDoc.mockResolvedValue({ exists: () => true, data: () => ({ hiddenPlayers: ['p2', 'p3'], manualPlayerInitiatives: { p2: 14, p3: 9 }, currentTurn: 'p2' }) });
        await mod.removeSessionMember('ABC', 'p2');
        // membro tolto e traccia del suo uid (serve a «Elimina sessione» per i doni non ritirati) in un lotto solo
        expect(fb.batched).toEqual([
            ['update', 'gmSessions/ABC', { removedUids: { union: ['p2'] }, updatedAt: 'ts' }],
            ['delete', 'gmSessions/ABC/members/p2'],
        ]);
        expect(fb.commit).toHaveBeenCalledTimes(1);
        expect(fb.updateDoc).toHaveBeenCalledWith('gmSessions/ABC', 'updatedAt', 'ts',
            { parts: ['manualPlayerInitiatives', 'p2'] }, 'delete', 'hiddenPlayers', { remove: 'p2' }, 'currentTurn', '');
    });
    it('se il lotto è rifiutato non si pulisce nulla, e l\'errore arriva a chi ha chiesto', async () => {
        fb.commit.mockRejectedValue(new Error('denied'));
        await expect(mod.removeSessionMember('ABC', 'p2')).rejects.toThrow('denied');
        expect(fb.getDoc).not.toHaveBeenCalled();
        expect(fb.updateDoc).not.toHaveBeenCalled();
    });
    it('F6 L17-10: drops the informative conditions of the removed player, keeps the others', async () => {
        fb.getDoc.mockResolvedValue({ exists: () => true, data: () => ({ hiddenPlayers: [], currentTurn: 'p3', playerConditions: { p2: [{ id: 'grabbed' }], p3: [{ id: 'prone' }] } }) });
        await mod.removeSessionMember('ABC', 'p2');
        expect(fb.updateDoc).toHaveBeenCalledWith('gmSessions/ABC', 'updatedAt', 'ts', { parts: ['playerConditions', 'p2'] }, 'delete');
    });
    it('does not rewrite the session when nothing refers to the player', async () => {
        fb.getDoc.mockResolvedValue({ exists: () => true, data: () => ({ hiddenPlayers: [], currentTurn: 'p3' }) });
        await mod.removeSessionMember('ABC', 'p2');
        expect(fb.batched).toHaveLength(2);
        expect(fb.updateDoc).not.toHaveBeenCalled();
    });
});
