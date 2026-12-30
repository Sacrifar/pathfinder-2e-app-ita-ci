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
    collection: vi.fn(), getDoc: async () => ({ exists: () => true, data: () => ({ gmUid: '', gmless: true }) }),
    getDocs: vi.fn(), query: vi.fn(), orderBy: vi.fn(), serverTimestamp: () => 'ts',
    writeBatch: vi.fn(), setDoc: vi.fn(), updateDoc: vi.fn(), deleteDoc: vi.fn(), deleteField: () => 'delete',
    runTransaction: async (_db: unknown, work: (tx: unknown) => Promise<unknown>) => work({ get: async () => ({ exists: () => false }), set: vi.fn() }),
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
    it('senza GM annuncia la sessione e ascolta il membro solo dopo averlo creato', async () => {
        const code = await mod.createSession({ gmless: true });
        expect(store.has('pf2e-last-session-code')).toBe(false);
        // A previous app version could have saved this code even for a player.
        store.set('pf2e-last-session-code', code);
        const early = live().map(s => s.path);
        // Il server risponde subito, prima di joinSession.
        live().forEach(s => s.next({ exists: () => false, metadata: { fromCache: false } }));
        await mod.joinSession(code, { uid: 'p1', rollerName: '', characterId: 'pg', characterName: 'PG', connected: true,
            level: 1, dex: 0, perception: 4, ac: 17, classDC: [], fortitudeDC: 16, reflexDC: 14, willDC: 14 });
        expect(fb.events).toEqual(['pf2e-session']);
        expect(early).toEqual([]);
        expect(store.has('pf2e-last-session-code')).toBe(false);
        expect(live().map(s => s.path)).toEqual([`gmSessions/${code}/members/p1`]);
        mod.activateSession(null);
    });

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
