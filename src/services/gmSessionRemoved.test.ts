import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

type Snap = { exists: () => boolean; metadata: { fromCache: boolean } };
const fb = vi.hoisted(() => ({
    auth: { currentUser: { uid: 'p1' } as { uid: string } | null },
    snapshots: [] as Array<{ path: string; next: (s: Snap) => void; stopped: boolean }>,
    listeners: new Map<string, Array<() => void>>(),
    events: [] as string[],
}));
vi.mock('./firebase', () => ({ auth: fb.auth, db: {} }));
vi.mock('firebase/auth', () => ({ onAuthStateChanged: () => () => {} }));
vi.mock('firebase/firestore', () => ({
    collection: vi.fn(), getDoc: vi.fn(), getDocs: vi.fn(), query: vi.fn(), orderBy: vi.fn(), serverTimestamp: () => 'ts',
    writeBatch: vi.fn(), setDoc: vi.fn(), runTransaction: vi.fn(), updateDoc: vi.fn(), deleteDoc: vi.fn(),
    doc: (_db: unknown, ...path: string[]) => path.join('/'),
    // the session still exists on the server: the player was removed
    getDocFromServer: vi.fn(async () => ({ exists: () => true, data: () => ({ gmUid: 'gm' }) })),
    onSnapshot: (path: string, _options: unknown, next: (s: Snap) => void) => {
        const entry = { path, next, stopped: false };
        fb.snapshots.push(entry);
        return () => { entry.stopped = true; };
    },
}));

let mod: typeof import('./gmSession');
const store = new Map<string, string>();
const live = () => fb.snapshots.filter(s => !s.stopped);
// vitest.config.ts (unstubGlobals) toglie gli stub prima di ogni test: vanno rifatti in beforeEach.
const stubGlobals = () => {
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } });
    vi.stubGlobal('Event', class { constructor(public type: string) {} });
    vi.stubGlobal('window', {
        addEventListener: (type: string, cb: () => void) => { fb.listeners.set(type, [...(fb.listeners.get(type) ?? []), cb]); },
        dispatchEvent: (e: { type: string }) => { fb.events.push(e.type); (fb.listeners.get(e.type) ?? []).forEach(cb => cb()); return true; },
    });
};
// Processo a parte (`npm run test:isolated`, vitest.isolated.config.ts): i vi.mock di firebase non arrivano a un gmSession gia' in cache
// nel worker condiviso (isolate:false) e il vecchio vi.resetModules() ricaricava un'altra copia di tutto il grafo (M5, memoria).
beforeAll(async () => {
    stubGlobals();
    mod = await import('./gmSession');
}, 120_000);
afterAll(() => { vi.unstubAllGlobals(); });
beforeEach(() => { stubGlobals(); store.clear(); fb.events.length = 0; fb.auth.currentUser = { uid: 'p1' }; });

describe('player removed by the GM', () => {
    it('watches its own member document only while it is a player in a session', () => {
        mod.activateSession({ code: 'ABC', uid: 'p1', gm: false });
        expect(live().map(s => s.path)).toEqual(['gmSessions/ABC/members/p1']);
        mod.activateSession({ code: 'ABC', uid: 'p1', gm: true });
        expect(live()).toEqual([]);
    });

    it('drops the active session for good when the server says the member document is gone', async () => {
        mod.activateSession({ code: 'ABC', uid: 'p1', gm: false });
        live()[0].next({ exists: () => false, metadata: { fromCache: false } });
        expect(store.has('pf2e-active-session')).toBe(false);
        expect(mod.activeSession()).toBeNull();
        // The notice waits for one read: removed by the GM, or the whole session deleted (gmSessionDeleted.test.ts)
        await vi.waitFor(() => expect(fb.events).toContain('pf2e-session-removed'));
        expect(live()).toEqual([]); // no further watch: no automatic rejoin
    });

    it('ignores a missing document that only comes from the cache and a present document', () => {
        mod.activateSession({ code: 'ABC', uid: 'p1', gm: false });
        live()[0].next({ exists: () => false, metadata: { fromCache: true } });
        live()[0].next({ exists: () => true, metadata: { fromCache: false } });
        expect(store.has('pf2e-active-session')).toBe(true);
        mod.activateSession(null);
    });
});
