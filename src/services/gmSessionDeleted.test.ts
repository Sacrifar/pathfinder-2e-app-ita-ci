/**
 * «Elimina sessione», lato dispositivo: cosa resta dopo la cancellazione (sessione attiva, ultimo codice, tiri in coda), come un
 * collegato si accorge che la sessione non c'è più (e non «ti ha rimosso»), e i tentativi a metà. Processo a parte
 * (`npm run test:isolated`): il vi.mock di firebase non arriva a un gmSession già in cache nel worker condiviso.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

type Meta = { fromCache: boolean; hasPendingWrites?: boolean };
type Snap = { exists: () => boolean; data: () => Record<string, unknown>; metadata: Meta };

const fb = vi.hoisted(() => ({
    auth: { currentUser: { uid: 'gm' } as { uid: string } | null },
    docs: new Map<string, Record<string, unknown>>(),
    watchers: [] as Array<{ path: string; next: (s: unknown) => void; stopped: boolean }>,
    listeners: new Map<string, Array<() => void>>(),
    events: [] as string[],
    commitError: null as Error | null,
    duringCommit: null as null | (() => Promise<void>),
}));

vi.mock('./firebase', () => ({ auth: fb.auth, db: {} }));
vi.mock('firebase/auth', () => ({ onAuthStateChanged: () => () => {} }));
vi.mock('firebase/firestore', () => {
    const snap = (path: string) => ({ exists: () => fb.docs.has(path), data: () => fb.docs.get(path), metadata: { fromCache: false, hasPendingWrites: false } });
    const list = (ref: { path: string }) => ({
        docs: [...fb.docs.entries()]
            .filter(([path]) => path.startsWith(`${ref.path}/`) && !path.slice(ref.path.length + 1).includes('/'))
            .map(([path, data]) => ({ id: path.slice(ref.path.length + 1), data: () => data, ref: { path } })),
    });
    return {
        FieldPath: class {}, arrayRemove: vi.fn(), arrayUnion: vi.fn(), deleteDoc: vi.fn(), deleteField: vi.fn(), orderBy: vi.fn(), query: (ref: unknown) => ref,
        runTransaction: vi.fn(), setDoc: vi.fn(async () => undefined), serverTimestamp: () => 'ts',
        collection: (_db: unknown, ...path: string[]) => ({ path: path.join('/') }),
        doc: (_db: unknown, ...path: string[]) => ({ path: path.join('/') }),
        getDoc: async (ref: { path: string }) => snap(ref.path),
        getDocFromServer: async (ref: { path: string }) => snap(ref.path),
        getDocs: async (ref: { path: string }) => list(ref),
        getDocsFromServer: async (ref: { path: string }) => list(ref),
        updateDoc: async (ref: { path: string }, data: Record<string, unknown>) => { fb.docs.set(ref.path, { ...fb.docs.get(ref.path), ...data }); },
        writeBatch: () => {
            const paths: string[] = [];
            return {
                delete: (ref: { path: string }) => paths.push(ref.path), set: vi.fn(), update: vi.fn(),
                commit: async () => {
                    await fb.duringCommit?.();
                    if (fb.commitError) throw fb.commitError;
                    paths.forEach(path => fb.docs.delete(path));
                },
            };
        },
        onSnapshot: (ref: { path: string }, next: (s: unknown) => void) => {
            const entry = { path: ref.path, next, stopped: false };
            fb.watchers.push(entry);
            return () => { entry.stopped = true; };
        },
    };
});

let mod: typeof import('./gmSession');
const store = new Map<string, string>();
const live = (path: string) => fb.watchers.filter(w => !w.stopped && w.path === path);
const gone: Snap = { exists: () => false, data: () => ({}), metadata: { fromCache: false, hasPendingWrites: false } };
const denied = Object.assign(new Error('denied'), { code: 'permission-denied' });
const stubGlobals = () => {
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } });
    vi.stubGlobal('Event', class { constructor(public type: string) {} });
    vi.stubGlobal('window', {
        addEventListener: (type: string, cb: () => void) => { fb.listeners.set(type, [...(fb.listeners.get(type) ?? []), cb]); },
        removeEventListener: () => undefined,
        dispatchEvent: (e: { type: string }) => { fb.events.push(e.type); (fb.listeners.get(e.type) ?? []).forEach(cb => cb()); return true; },
    });
};
const ended = () => fb.events.filter(e => e === 'pf2e-session-removed' || e === 'pf2e-session-deleted');
const settle = () => new Promise(resolve => setTimeout(resolve, 0));
const queued = (code: string, id: string) => ({ code, roll: { id, uid: 'gm' } });

beforeAll(async () => {
    stubGlobals();
    mod = await import('./gmSession');
}, 120_000);
afterAll(() => { vi.unstubAllGlobals(); });
beforeEach(() => {
    stubGlobals();
    mod.activateSession(null);
    store.clear(); fb.events.length = 0; fb.watchers.length = 0; fb.docs.clear(); fb.commitError = null; fb.duringCommit = null;
    fb.auth.currentUser = { uid: 'gm' };
    fb.docs.set('gmSessions/ABCD1234', { gmUid: 'gm', gmless: false });
    fb.docs.set('gmSessions/ABCD1234/members/anna', { uid: 'anna' });
    fb.docs.set('gmSessions/ABCD1234/rolls/r1', { uid: 'anna' });
});

describe('deleteSession sul dispositivo del GM', () => {
    const open = () => {
        store.set('pf2e-last-session-code', 'ABCD1234');
        store.set('pf2e-session-roll-outbox', JSON.stringify([queued('ABCD1234', 'a'), queued('FFFF0000', 'b')]));
        mod.activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
    };

    it('cancella, esce dalla sessione, dimentica il codice e i tiri in coda di quella sola sessione, senza avvisi', async () => {
        open();
        await mod.deleteSession('abcd1234');
        expect([...fb.docs.keys()]).toEqual([]);
        expect(mod.activeSession()).toBeNull();
        expect(store.has('pf2e-last-session-code')).toBe(false);
        expect(JSON.parse(store.get('pf2e-session-roll-outbox')!)).toEqual([queued('FFFF0000', 'b')]);
        expect(ended()).toEqual([]);
    });

    it('da un codice, senza esserci dentro: la sessione attiva (un\'altra) resta', async () => {
        store.set('pf2e-last-session-code', 'FFFF0000');
        mod.activateSession({ code: 'FFFF0000', uid: 'gm', gm: true });
        await mod.deleteSession('ABCD1234');
        expect(mod.activeSession()?.code).toBe('FFFF0000');
        expect(store.get('pf2e-last-session-code')).toBe('FFFF0000');
    });

    it('errore di rete a metà: resta nella sessione, con codice e coda, e può riprovare', async () => {
        open();
        fb.commitError = Object.assign(new Error('rete'), { code: 'unavailable' });
        await expect(mod.deleteSession('ABCD1234')).rejects.toThrow('rete');
        expect(mod.activeSession()?.code).toBe('ABCD1234');
        expect(store.get('pf2e-last-session-code')).toBe('ABCD1234');
        expect(fb.docs.get('gmSessions/ABCD1234')).toMatchObject({ closed: true });
        expect(await mod.isRemovalFailure('ABCD1234', denied)).toBe(false);
        fb.commitError = null;
        await mod.deleteSession('ABCD1234');
        expect([...fb.docs.keys()]).toEqual([]);
    });

    it('mentre cancella, i propri ascolti che perdono l\'accesso non sono un errore e non fanno uscire a metà', async () => {
        open();
        mod.watchSession('ABCD1234', () => undefined, () => undefined);
        const seen: boolean[] = [];
        fb.duringCommit = async () => {
            seen.push(await mod.isRemovalFailure('ABCD1234', denied));
            live('gmSessions/ABCD1234')[0].next(gone);
            expect(mod.activeSession()?.code).toBe('ABCD1234');
        };
        await mod.deleteSession('ABCD1234');
        expect(seen.length).toBeGreaterThan(0);
        expect(seen.every(Boolean)).toBe(true);
        expect(ended()).toEqual([]);
    });

    it('sessione che non c\'è più: lo dice e dimentica il codice', async () => {
        fb.docs.clear();
        store.set('pf2e-last-session-code', 'ABCD1234');
        await expect(mod.deleteSession('ABCD1234')).rejects.toThrow('session-missing');
        expect(store.has('pf2e-last-session-code')).toBe(false);
    });

    it('un altro GM non cancella nulla', async () => {
        fb.auth.currentUser = { uid: 'altro' };
        await expect(mod.deleteSession('ABCD1234')).rejects.toThrow('not-gm');
        expect(fb.docs.size).toBe(3);
    });
});

describe('chi è collegato quando la sessione viene eliminata', () => {
    const asPlayer = () => {
        fb.auth.currentUser = { uid: 'anna' };
        store.set('pf2e-session-roll-outbox', JSON.stringify([queued('ABCD1234', 'a')]));
        mod.activateSession({ code: 'ABCD1234', uid: 'anna', gm: false });
    };

    it('il giocatore che vede sparire il proprio documento con la sessione: «eliminata», non «ti ha rimosso»', async () => {
        asPlayer();
        fb.docs.clear();
        live('gmSessions/ABCD1234/members/anna')[0].next(gone);
        expect(mod.activeSession()).toBeNull();
        await settle();
        expect(ended()).toEqual(['pf2e-session-deleted']);
        expect(JSON.parse(store.get('pf2e-session-roll-outbox')!)).toEqual([]);
    });

    it('la sessione c\'è ancora: resta «ti ha rimosso»', async () => {
        asPlayer();
        fb.docs.delete('gmSessions/ABCD1234/members/anna');
        live('gmSessions/ABCD1234/members/anna')[0].next(gone);
        await settle();
        expect(ended()).toEqual(['pf2e-session-removed']);
    });

    it.each([
        ['watchSession (giocatore)', false, (code: string) => mod.watchSession(code, () => undefined, () => undefined)],
        ['watchSession (GM, altro dispositivo)', true, (code: string) => mod.watchSession(code, () => undefined, () => undefined)],
        ['watchSessionClosed', false, (code: string) => mod.watchSessionClosed(code, () => undefined, () => undefined)],
    ])('%s: il documento sparito secondo il server chiude la sessione, una volta sola', async (_name, gm, watch) => {
        if (gm) mod.activateSession({ code: 'ABCD1234', uid: 'gm', gm: true }); else asPlayer();
        watch('ABCD1234');
        const listener = live('gmSessions/ABCD1234')[0];
        // dalla cache (senza rete) o per una scrittura propria non ancora confermata: non prova niente
        listener.next({ ...gone, metadata: { fromCache: true } });
        listener.next({ ...gone, metadata: { fromCache: false, hasPendingWrites: true } });
        expect(mod.activeSession()?.code).toBe('ABCD1234');
        listener.next(gone);
        listener.next(gone);
        await settle();
        expect(mod.activeSession()).toBeNull();
        expect(ended()).toEqual(['pf2e-session-deleted']);
    });

    it('un ascolto che perde l\'accesso perché la sessione è stata eliminata non è un errore (giocatore e altro GM)', async () => {
        asPlayer();
        fb.docs.clear();
        expect(await mod.isRemovalFailure('ABCD1234', denied)).toBe(true);
        expect(ended()).toEqual(['pf2e-session-deleted']);

        fb.events.length = 0;
        fb.auth.currentUser = { uid: 'gm' };
        mod.activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        expect(await mod.isRemovalFailure('ABCD1234', denied)).toBe(true);
        expect(ended()).toEqual(['pf2e-session-deleted']);
    });

    it('al GM un rifiuto con la sessione ancora al suo posto resta un errore', async () => {
        mod.activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        expect(await mod.isRemovalFailure('ABCD1234', denied)).toBe(false);
        expect(mod.activeSession()?.code).toBe('ABCD1234');
    });
});
