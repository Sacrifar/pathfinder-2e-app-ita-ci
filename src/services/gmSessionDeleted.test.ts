/**
 * «Elimina sessione», lato dispositivo: cosa resta dopo la cancellazione (sessione attiva, ultimo codice, tiri in coda, dati del tavolo),
 * come un collegato si accorge che la sessione non c'è più (e non «ti ha rimosso»), e i tentativi a metà. Il Firestore finto tiene
 * separati il server (`docs`) e la cache (`cache`, che può essere vecchia): contano solo le risposte del server.
 * Processo a parte (`npm run test:isolated`): il vi.mock di firebase non arriva a un gmSession già in cache nel worker condiviso.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

type Data = Record<string, unknown>;
type Meta = { fromCache: boolean; hasPendingWrites?: boolean };
type Snap = { exists: () => boolean; data: () => Data; metadata: Meta };

const fb = vi.hoisted(() => ({
    auth: { currentUser: { uid: 'gm' } as { uid: string } | null },
    docs: new Map<string, Record<string, unknown>>(),
    cache: new Map<string, Record<string, unknown>>(),
    watchers: [] as Array<{ path: string; options: unknown; next: (s: unknown) => void; fail: (e: Error) => void; stopped: boolean }>,
    listeners: new Map<string, Array<(e: unknown) => void>>(),
    events: [] as string[],
    /** Errore del commit delle transazioni di cancellazione. */
    commitError: null as Error | null,
    /** Il commit non risponde finché il test non lo sblocca. */
    hold: null as null | Promise<void>,
    duringCommit: null as null | (() => Promise<void>),
    offline: false,
    writes: [] as string[],
    batchHangs: null as null | Promise<void>,
}));

vi.mock('./firebase', () => ({ auth: fb.auth, db: {} }));
vi.mock('firebase/auth', () => ({ onAuthStateChanged: () => () => {} }));
vi.mock('firebase/firestore', () => {
    const snap = (from: Map<string, Data>, path: string, fromCache: boolean) => ({ exists: () => from.has(path), data: () => from.get(path), metadata: { fromCache, hasPendingWrites: false } });
    const list = (ref: { path: string }) => ({
        docs: [...fb.docs.entries()]
            .filter(([path]) => path.startsWith(`${ref.path}/`) && !path.slice(ref.path.length + 1).includes('/'))
            .map(([path, data]) => ({ id: path.slice(ref.path.length + 1), data: () => data, ref: { path } })),
    });
    const server = <T>(answer: () => T) => async () => {
        if (fb.offline) throw Object.assign(new Error('offline'), { code: 'unavailable' });
        return answer();
    };
    return {
        FieldPath: class {}, arrayRemove: vi.fn(), arrayUnion: (...v: unknown[]) => ({ union: v }), deleteDoc: vi.fn(async (ref: { path: string }) => { fb.docs.delete(ref.path); }),
        deleteField: vi.fn(), orderBy: vi.fn(), query: (ref: unknown) => ref, setDoc: vi.fn(async () => undefined), serverTimestamp: () => 'ts',
        collection: (_db: unknown, ...path: string[]) => ({ path: path.join('/') }),
        doc: (_db: unknown, ...path: string[]) => ({ path: path.join('/') }),
        getDoc: async (ref: { path: string }) => (fb.cache.has(ref.path) ? snap(fb.cache, ref.path, true) : snap(fb.docs, ref.path, false)),
        getDocFromServer: (ref: { path: string }) => server(() => snap(fb.docs, ref.path, false))(),
        getDocs: async (ref: { path: string }) => list(ref),
        getDocsFromServer: (ref: { path: string }) => server(() => list(ref))(),
        updateDoc: vi.fn(async (ref: { path: string }, data: Data) => { fb.docs.set(ref.path, { ...fb.docs.get(ref.path), ...data }); }),
        writeBatch: () => {
            const ops: Array<() => void> = [];
            return {
                set: vi.fn(),
                update: (ref: { path: string }, data: Data) => ops.push(() => fb.docs.set(ref.path, { ...fb.docs.get(ref.path), ...data })),
                delete: (ref: { path: string }) => ops.push(() => fb.docs.delete(ref.path)),
                commit: async () => { fb.writes.push('batch'); await fb.batchHangs; ops.forEach(op => op()); },
            };
        },
        runTransaction: async (_db: unknown, work: (tx: unknown) => Promise<unknown>) => {
            const ops: Array<() => void> = [];
            const result = await work({
                get: async (ref: { path: string }) => snap(fb.docs, ref.path, false),
                update: (ref: { path: string }, data: Data) => ops.push(() => fb.docs.set(ref.path, { ...fb.docs.get(ref.path), ...data })),
                delete: (ref: { path: string }) => ops.push(() => fb.docs.delete(ref.path)),
                set: () => undefined,
            });
            await fb.duringCommit?.();
            await fb.hold;
            if (fb.commitError) throw fb.commitError;
            ops.forEach(op => op());
            return result;
        },
        onSnapshot: (ref: { path: string }, ...args: unknown[]) => {
            const next = args.find(a => typeof a === 'function') as (s: unknown) => void;
            const fail = args.at(-1) as (e: Error) => void;
            const entry = { path: ref.path, options: typeof args[0] === 'function' ? undefined : args[0], next, fail, stopped: false };
            fb.watchers.push(entry);
            return () => { entry.stopped = true; };
        },
    };
});

let mod: typeof import('./gmSession');
const store = new Map<string, string>();
const live = (path: string) => fb.watchers.filter(w => !w.stopped && w.path === path);
const gone: Snap = { exists: () => false, data: () => ({}), metadata: { fromCache: false, hasPendingWrites: false } };
const beingDeleted: Snap = { exists: () => true, data: () => ({ gmUid: 'gm', closed: true, deleting: true }), metadata: { fromCache: false, hasPendingWrites: false } };
const denied = Object.assign(new Error('denied'), { code: 'permission-denied' });
const stubGlobals = () => {
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } });
    vi.stubGlobal('Event', class { constructor(public type: string) {} });
    vi.stubGlobal('CustomEvent', class { detail: unknown; constructor(public type: string, init?: { detail: unknown }) { this.detail = init?.detail; } });
    vi.stubGlobal('window', {
        addEventListener: (type: string, cb: (e: unknown) => void) => { fb.listeners.set(type, [...(fb.listeners.get(type) ?? []), cb]); },
        removeEventListener: () => undefined,
        dispatchEvent: (e: { type: string }) => { fb.events.push(e.type); (fb.listeners.get(e.type) ?? []).forEach(cb => cb(e)); return true; },
    });
};
const ENDS = ['pf2e-session-removed', 'pf2e-session-deleted', 'pf2e-session-left', 'pf2e-session-delete-done'];
const ended = () => fb.events.filter(e => ENDS.includes(e));
const settle = () => new Promise(resolve => setTimeout(resolve, 0));
const queued = (code: string, id: string) => ({ code, roll: { id, uid: 'gm' } });
const outbox = () => JSON.parse(store.get('pf2e-session-roll-outbox') ?? '[]') as unknown[];
const session = () => fb.docs.get('gmSessions/ABCD1234');

beforeAll(async () => {
    stubGlobals();
    mod = await import('./gmSession');
}, 120_000);
afterAll(() => { vi.unstubAllGlobals(); });
beforeEach(() => {
    stubGlobals();
    mod.activateSession(null);
    store.clear(); fb.events.length = 0; fb.watchers.length = 0; fb.docs.clear(); fb.cache.clear(); fb.writes.length = 0;
    fb.commitError = null; fb.duringCommit = null; fb.hold = null; fb.offline = false; fb.batchHangs = null;
    fb.auth.currentUser = { uid: 'gm' };
    fb.docs.set('gmSessions/ABCD1234', { gmUid: 'gm', gmless: false });
    fb.docs.set('gmSessions/ABCD1234/members/anna', { uid: 'anna' });
    fb.docs.set('gmSessions/ABCD1234/rolls/r1', { uid: 'anna' });
});

const openAsGm = () => {
    store.set('pf2e-last-session-code', 'ABCD1234');
    store.set('pf2e-session-roll-outbox', JSON.stringify([queued('ABCD1234', 'a'), queued('FFFF0000', 'b')]));
    for (const key of ['pf2e-gm-treasure-ABCD1234', 'pf2e-gm-treasure-pending-ABCD1234', 'pf2e-gm-hazards:ABCD1234', 'pf2e-gm-hazards:FFFF0000']) store.set(key, '[]');
    mod.activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
};

describe('deleteSession sul dispositivo del GM', () => {
    it('QA28 ter: comunica la cancellazione alla seconda scheda del GM una sola volta', async () => {
        openAsGm();
        const write = vi.spyOn(localStorage, 'setItem');
        await mod.deleteSession('ABCD1234');
        const signals = write.mock.calls.filter(([key]) => key === 'pf2e-session-end');
        expect(signals.map(([, value]) => JSON.parse(value))).toEqual([{ code: 'ABCD1234', uid: 'gm', reason: 'deleted' }]);
        expect(store.has('pf2e-session-end')).toBe(false);
        expect(ended()).toEqual(['pf2e-session-delete-done']);
    });

    it('cancella, esce, dimentica di quella sola sessione codice, coda e dati del tavolo, e annuncia la riuscita una volta', async () => {
        openAsGm();
        await mod.deleteSession('abcd1234');
        expect([...fb.docs.keys()]).toEqual([]);
        expect(mod.activeSession()).toBeNull();
        expect(store.has('pf2e-last-session-code')).toBe(false);
        expect(outbox()).toEqual([queued('FFFF0000', 'b')]);
        expect([...store.keys()].filter(k => k.startsWith('pf2e-gm-'))).toEqual(['pf2e-gm-hazards:FFFF0000']);
        expect(ended()).toEqual(['pf2e-session-delete-done']);
    });

    it('da un codice, senza esserci dentro: la sessione attiva (un\'altra) resta', async () => {
        store.set('pf2e-last-session-code', 'FFFF0000');
        mod.activateSession({ code: 'FFFF0000', uid: 'gm', gm: true });
        await mod.deleteSession('ABCD1234');
        expect(mod.activeSession()?.code).toBe('FFFF0000');
        expect(store.get('pf2e-last-session-code')).toBe('FFFF0000');
    });

    it('due richieste per lo stesso codice fanno una sola cancellazione', async () => {
        openAsGm();
        const first = mod.deleteSession('ABCD1234'), second = mod.deleteSession('abcd1234');
        expect(second).toBe(first);
        await first;
        expect(ended()).toEqual(['pf2e-session-delete-done']);
    });

    it('interrotta a metà: la sessione resta «in eliminazione», codice e coda restano, e la ripresa finisce', async () => {
        openAsGm();
        let commits = 0;
        fb.duringCommit = async () => { if (++commits === 2) fb.commitError = Object.assign(new Error('rete'), { code: 'unavailable' }); };
        await expect(mod.deleteSession('ABCD1234')).rejects.toThrow('rete');
        expect(session()).toMatchObject({ closed: true, deleting: true });
        expect(mod.activeSession()?.code).toBe('ABCD1234');
        expect(store.get('pf2e-last-session-code')).toBe('ABCD1234');
        expect(outbox()).toHaveLength(2);
        expect(ended()).toEqual([]);
        fb.duringCommit = null; fb.commitError = null;
        await mod.deleteSession('ABCD1234');
        expect([...fb.docs.keys()]).toEqual([]);
        expect(outbox()).toEqual([queued('FFFF0000', 'b')]);
    });

    it('l\'ultimo lotto rifiutato: nessun esito di riuscita e nessun rifiuto rimasto senza gestore', async () => {
        openAsGm();
        let commits = 0;
        // 1 marcatura, 2 registro, 3 membri e documento (quello che, se passa, chiude tutto)
        fb.duringCommit = async () => { if (++commits === 3) fb.commitError = denied; };
        await expect(mod.deleteSession('ABCD1234')).rejects.toBe(denied);
        await settle();
        expect(commits).toBe(3);
        expect(session()).toMatchObject({ deleting: true });
        expect(mod.activeSession()?.code).toBe('ABCD1234');
        expect(ended()).toEqual([]);
    });

    it('QA28: marcatura rifiutata e tavolo ancora intatto, nessuna eliminazione da riprendere', async () => {
        openAsGm();
        fb.commitError = denied;
        await expect(mod.deleteSession('ABCD1234')).rejects.toMatchObject({ code: 'permission-denied', deletionStarted: false, confirmedIntact: true });
        expect(session()).not.toHaveProperty('deleting');
    });

    it('senza rete non parte nulla: niente marcatura e niente scritture che partano poi', async () => {
        openAsGm();
        fb.offline = true;
        await expect(mod.deleteSession('ABCD1234')).rejects.toMatchObject({ code: 'unavailable', deletionStarted: false });
        expect(session()).toEqual({ gmUid: 'gm', gmless: false });
        expect(fb.writes).toEqual([]);
    });

    it('non aspetta le scritture del GM rimaste in sospeso', async () => {
        openAsGm();
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        // una scrittura del tavolo che non risponde mai (rete caduta a metà): la coda delle scritture resta occupata
        let release!: () => void;
        fb.batchHangs = new Promise<void>(resolve => { release = resolve; });
        // Reset still uses the queued batch. Adding a monster now runs in a transaction.
        const stuck = mod.clearSessionInitiative('ABCD1234').catch(() => undefined);
        await settle();
        expect(fb.writes).toEqual(['batch']);
        await mod.deleteSession('ABCD1234');
        expect([...fb.docs.keys()]).toEqual([]);
        // la coda torna libera per i test che seguono
        release();
        await stuck;
    });

    it('un altro dispositivo GM finisce prima: è una riuscita, non un errore', async () => {
        openAsGm();
        fb.duringCommit = async () => { fb.docs.clear(); fb.commitError = denied; };
        await mod.deleteSession('ABCD1234');
        expect(ended()).toEqual(['pf2e-session-delete-done']);
    });

    it('il server non risponde in tempo: esito «non confermato»; la conferma tardiva chiude comunque', async () => {
        openAsGm();
        fb.docs.delete('gmSessions/ABCD1234/members/anna');
        fb.docs.delete('gmSessions/ABCD1234/rolls/r1');
        let release!: () => void;
        let commits = 0;
        // la marcatura passa, l'ultimo lotto resta appeso
        fb.duringCommit = async () => { if (++commits === 2) fb.hold = new Promise<void>(resolve => { release = resolve; }); };
        vi.useFakeTimers();
        try {
            const run = mod.deleteSession('ABCD1234');
            const outcome = expect(run).rejects.toThrow(mod.DELETION_UNCONFIRMED);
            await vi.advanceTimersByTimeAsync(20_000);
            await outcome;
            expect(mod.activeSession()?.code).toBe('ABCD1234');
            expect(ended()).toEqual([]);
            release();
            await vi.advanceTimersByTimeAsync(0);
        } finally { vi.useRealTimers(); }
        expect(session()).toBeUndefined();
        expect(mod.activeSession()).toBeNull();
        expect(ended()).toEqual(['pf2e-session-delete-done']);
    });

    it('mentre cancella, i propri ascolti che perdono l\'accesso non sono un errore e non fanno uscire a metà; un altro errore resta', async () => {
        openAsGm();
        mod.watchSession('ABCD1234', () => undefined, () => undefined);
        const seen: boolean[] = [];
        const other: boolean[] = [];
        fb.duringCommit = async () => {
            seen.push(await mod.isRemovalFailure('ABCD1234', denied));
            other.push(await mod.isRemovalFailure('ABCD1234', Object.assign(new Error('x'), { code: 'failed-precondition' })));
            live('gmSessions/ABCD1234')[0]?.next(gone);
            expect(mod.activeSession()?.code).toBe('ABCD1234');
        };
        await mod.deleteSession('ABCD1234');
        expect(seen.length).toBeGreaterThan(0);
        expect(seen.every(Boolean)).toBe(true);
        expect(other.some(Boolean)).toBe(false);
        expect(ended()).toEqual(['pf2e-session-delete-done']);
    });

    it('sessione che non c\'è più: lo dice e dimentica il codice', async () => {
        fb.docs.clear();
        store.set('pf2e-last-session-code', 'ABCD1234');
        await expect(mod.deleteSession('ABCD1234')).rejects.toThrow('session-missing');
        expect(store.has('pf2e-last-session-code')).toBe(false);
        expect(ended()).toEqual([]);
    });

    it('un altro GM non cancella nulla', async () => {
        fb.auth.currentUser = { uid: 'altro' };
        await expect(mod.deleteSession('ABCD1234')).rejects.toThrow('not-gm');
        expect(fb.docs.size).toBe(3);
        expect(session()).not.toHaveProperty('deleting');
    });

    it('rientrare su un tavolo in eliminazione non lo riapre', async () => {
        fb.docs.set('gmSessions/ABCD1234', { gmUid: 'gm', closed: true, deleting: true });
        await mod.joinSessionAsGM('ABCD1234');
        expect(session()).toMatchObject({ closed: true, deleting: true });
        expect(mod.activeSession()).toMatchObject({ code: 'ABCD1234', gm: true });
    });

    it('un giocatore non entra in un tavolo in eliminazione', async () => {
        fb.docs.set('gmSessions/ABCD1234', { gmUid: 'gm', closed: true, deleting: true });
        fb.auth.currentUser = { uid: 'bruno' };
        await expect(mod.joinSession('ABCD1234', { uid: 'bruno' } as never)).rejects.toThrow('missing');
        expect(mod.activeSession()).toBeNull();
    });

    it('rimuovendo un giocatore il suo uid resta sul tavolo, per ritrovarne i doni', async () => {
        openAsGm();
        await mod.removeSessionMember('ABCD1234', 'anna');
        expect(session()?.removedUids).toEqual({ union: ['anna'] });
        expect(fb.docs.has('gmSessions/ABCD1234/members/anna')).toBe(false);
    });
});

describe('chi è collegato quando la sessione viene eliminata', () => {
    const asPlayer = () => {
        fb.auth.currentUser = { uid: 'anna' };
        store.set('pf2e-session-roll-outbox', JSON.stringify([queued('ABCD1234', 'a')]));
        mod.activateSession({ code: 'ABCD1234', uid: 'anna', gm: false });
    };
    const loseMember = () => live('gmSessions/ABCD1234/members/anna')[0].next(gone);

    it.each(['removed', 'deleted'])('QA28 bis: comunica %s alle altre schede senza lasciare avvisi salvati', async reason => {
        asPlayer();
        const write = vi.spyOn(localStorage, 'setItem');
        if (reason === 'deleted') fb.docs.clear();
        loseMember();
        await settle();
        const signals = write.mock.calls.filter(([key]) => key === 'pf2e-session-end');
        expect(signals.map(([, value]) => JSON.parse(value))).toEqual([{ code: 'ABCD1234', uid: 'anna', reason }]);
        expect(store.has('pf2e-session-end')).toBe(false);
        expect(ended()).toEqual([`pf2e-session-${reason}`]);
    });

    it('QA28 bis: la verifica tardiva del membro non avvisa su un altro tavolo', async () => {
        asPlayer();
        loseMember();
        mod.activateSession({ code: 'FFFF0000', uid: 'anna', gm: false });
        await settle();
        expect(ended()).toEqual([]);
        expect(mod.activeSession()?.code).toBe('FFFF0000');
    });

    it('QA28: pubblicazione rifiutata, tace solo se il tavolo è sparito', async () => {
        asPlayer();
        store.set('pf2e-session-member', JSON.stringify({ uid: 'anna' }));
        const { updateDoc } = await import('firebase/firestore');
        const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        try {
            for (const deleted of [false, true]) {
                if (deleted) fb.docs.clear();
                vi.mocked(updateDoc).mockRejectedValueOnce(denied);
                mod.publishSessionCharacter({ characterName: 'PG', level: 2, dex: 0, perception: 4, ac: 17, classDC: [], fortitudeDC: 16, reflexDC: 14, willDC: 14 });
                await settle();
                expect(log).toHaveBeenCalledTimes(1);
                expect(fb.events.filter(e => e === 'pf2e-session-error')).toHaveLength(1);
            }
            expect(ended()).toEqual(['pf2e-session-deleted']);
        } finally { log.mockRestore(); }
    });

    it('il giocatore che vede sparire il proprio documento con la sessione: «eliminata», non «ti ha rimosso»', async () => {
        asPlayer();
        // la cache è vecchia: dice ancora che la sessione c'è
        fb.cache.set('gmSessions/ABCD1234', { gmUid: 'gm' });
        fb.docs.clear();
        loseMember();
        expect(mod.activeSession()).toBeNull();
        await settle();
        expect(ended()).toEqual(['pf2e-session-deleted']);
        expect(outbox()).toEqual([]);
    });

    it('il documento sparisce mentre la sessione è «in eliminazione»: «eliminata»', async () => {
        asPlayer();
        fb.docs.set('gmSessions/ABCD1234', { gmUid: 'gm', deleting: true });
        loseMember();
        await settle();
        expect(ended()).toEqual(['pf2e-session-deleted']);
    });

    it('la sessione c\'è ancora: resta «ti ha rimosso»', async () => {
        asPlayer();
        fb.docs.delete('gmSessions/ABCD1234/members/anna');
        loseMember();
        await settle();
        expect(ended()).toEqual(['pf2e-session-removed']);
    });

    it('la sessione non si riesce a leggere: avviso neutro, e coda e codice restano', async () => {
        asPlayer();
        fb.offline = true;
        loseMember();
        await settle();
        expect(ended()).toEqual(['pf2e-session-left']);
        expect(outbox()).toHaveLength(1);
    });

    it('un ascolto rimasto sul tavolo di prima non chiude quello di adesso', async () => {
        asPlayer();
        const stale = live('gmSessions/ABCD1234/members/anna')[0];
        store.set('pf2e-active-session', JSON.stringify({ code: 'FFFF0000', uid: 'anna', gm: false }));
        stale.next(gone);
        await settle();
        expect(mod.activeSession()?.code).toBe('FFFF0000');
        expect(ended()).toEqual([]);
    });

    it('l\'altra scheda ha già svuotato lo storage: questa si riallinea e avvisa', async () => {
        asPlayer();
        mod.watchSession('ABCD1234', () => undefined, () => undefined);
        store.delete('pf2e-active-session');
        fb.events.length = 0;
        live('gmSessions/ABCD1234')[0].next(gone);
        expect(fb.events).toContain('pf2e-session');
        expect(ended()).toEqual(['pf2e-session-deleted']);
    });

    it.each([
        ['watchSession (giocatore)', false, (code: string) => mod.watchSession(code, () => undefined, () => undefined)],
        ['watchSession (GM, altro dispositivo)', true, (code: string) => mod.watchSession(code, () => undefined, () => undefined)],
        ['watchSessionClosed', false, (code: string) => mod.watchSessionClosed(code, () => undefined, () => undefined)],
    ])('%s: il documento sparito secondo il server chiude la sessione, una volta sola', async (_name, gm, watch) => {
        if (gm) mod.activateSession({ code: 'ABCD1234', uid: 'gm', gm: true }); else asPlayer();
        watch('ABCD1234');
        const listener = live('gmSessions/ABCD1234')[0];
        // senza i cambi di metadati la conferma del server di un'assenza già vista in cache non arriverebbe
        expect(listener.options).toEqual({ includeMetadataChanges: true });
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

    it('anche l\'ascolto del membro chiede i cambi di metadati', () => {
        asPlayer();
        expect(live('gmSessions/ABCD1234/members/anna')[0].options).toEqual({ includeMetadataChanges: true });
    });

    it('«in eliminazione» per il giocatore vale come eliminata; il GM resta, per finire', () => {
        asPlayer();
        const seen: unknown[] = [];
        mod.watchSession('ABCD1234', s => seen.push(s), () => undefined);
        live('gmSessions/ABCD1234')[0].next(beingDeleted);
        expect(seen).toEqual([]);
        expect(mod.activeSession()).toBeNull();
        expect(ended()).toEqual(['pf2e-session-deleted']);

        fb.events.length = 0;
        fb.auth.currentUser = { uid: 'gm' };
        mod.activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        const closed: boolean[] = [];
        mod.watchSessionClosed('ABCD1234', c => closed.push(c), () => undefined);
        live('gmSessions/ABCD1234').at(-1)!.next(beingDeleted);
        expect(closed).toEqual([true]);
        expect(mod.activeSession()?.code).toBe('ABCD1234');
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

    it('rifiuti durante l\'eliminazione: il giocatore esce, il GM resta senza banner', async () => {
        asPlayer();
        fb.docs.set('gmSessions/ABCD1234', { gmUid: 'gm', deleting: true });
        expect(await mod.isRemovalFailure('ABCD1234', denied)).toBe(true);
        expect(ended()).toEqual(['pf2e-session-deleted']);
        fb.events.length = 0;
        fb.auth.currentUser = { uid: 'gm' };
        mod.activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        expect(await mod.isRemovalFailure('ABCD1234', denied)).toBe(true);
        expect(mod.activeSession()?.code).toBe('ABCD1234');
        expect(ended()).toEqual([]);
    });

    it('QA28 D: un aggiornamento della stessa sessione non nasconde il diniego a un membro presente', async () => {
        asPlayer();
        fb.duringCommit = async () => { window.dispatchEvent(new Event('pf2e-session')); };
        const { updateDoc } = await import('firebase/firestore');
        const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        try {
            vi.mocked(updateDoc).mockRejectedValueOnce(denied);
            mod.heartbeatSession();
            await settle();
            expect(fb.events).toContain('pf2e-session-error');
            expect(log).toHaveBeenCalledWith(expect.any(String), denied);
            expect(ended()).toEqual([]);
        } finally { log.mockRestore(); }
    });

    it('QA28 D: un diniego in verifica non passa a un altro account allo stesso tavolo', async () => {
        asPlayer();
        const verifica = mod.isRemovalFailure('ABCD1234', denied);
        fb.auth.currentUser = { uid: 'gm' };
        mod.activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        expect(await verifica).toBe(true);
        expect(ended()).toEqual([]);
    });

    it('QA28 D: il membro espulso ancora in cache non causa un errore di ascolto', async () => {
        asPlayer();
        fb.cache.set('gmSessions/ABCD1234/members/anna', { uid: 'anna' });
        fb.docs.delete('gmSessions/ABCD1234/members/anna');
        expect(await mod.isRemovalFailure('ABCD1234', denied)).toBe(true);
        expect(ended()).toEqual(['pf2e-session-removed']);
    });

    it('QA28 D: la presenza rifiutata dopo la rimozione non finisce in console', async () => {
        asPlayer();
        fb.docs.delete('gmSessions/ABCD1234/members/anna');
        const { updateDoc } = await import('firebase/firestore');
        const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        try {
            vi.mocked(updateDoc).mockRejectedValueOnce(denied);
            mod.heartbeatSession();
            await settle();
            expect(log).not.toHaveBeenCalled();
            expect(ended()).toEqual(['pf2e-session-removed']);
        } finally { log.mockRestore(); }
    });

    it('al GM un rifiuto con la sessione al suo posto resta un errore', async () => {
        mod.activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        expect(await mod.isRemovalFailure('ABCD1234', denied)).toBe(false);
        expect(mod.activeSession()?.code).toBe('ABCD1234');
    });

    it('QA28 bis: i tre ascolti privati del GM non segnalano un guasto dopo la cancellazione', async () => {
        openAsGm();
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const stopTable = mod.watchSession('ABCD1234', vi.fn(), vi.fn());
        const stopRolls = mod.watchRolls('ABCD1234', false, vi.fn(), vi.fn());
        try {
            fb.docs.clear();
            for (const path of ['gmState/monsterSkills', 'gmState/monsterStats', 'rollSecrets']) {
                live(`gmSessions/ABCD1234/${path}`)[0].fail(denied);
            }
            await settle();
            expect(warn).not.toHaveBeenCalled();
            expect(ended()).toEqual(['pf2e-session-deleted']);
        } finally { stopTable(); stopRolls(); warn.mockRestore(); }
    });
});
