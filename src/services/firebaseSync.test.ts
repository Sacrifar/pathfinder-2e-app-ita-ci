import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { Character } from '../types';
import { createEmptyCharacter, migrateCharacter } from '../types/character';
import { emptyCustomClass } from '../utils/customClass';
import { resetCustomGearCache, sanitizeCustomArmor, upsertCustomGear } from '../utils/customGear';
import { resetCustomPackCache, upsertCustomClass } from '../utils/customPack';
import { createCustomEquippedItem, emptyCustomItemForm } from '../utils/customItems';
import { loadGMItemLibrary, saveGMItemLibrary } from '../utils/gmItemLibrary';
import { createGMMonster } from '../data/gmMonsters';
import { bindArchive } from '../utils/archiveSession';
import { loadGMMonsters, saveGMMonsters } from '../utils/gmMonsterStorage';
import { loadGMEncounters, saveGMEncounters } from '../utils/gmEncounterLibrary';
import { hasCustomSaveError, safeSetItem, _resetSafeStorageForTests } from '../utils/safeStorage';

const h = vi.hoisted(() => ({
    docs: new Map<string, Record<string, unknown>>(),
    setDocImpl: null as null | ((ref: string, data: Record<string, unknown>) => Promise<void>),
    calls: [] as string[],
    serverError: null as null | Error,
    /** Fails only the next server read (then reads work again) */
    serverErrorOnce: null as null | Error,
    /** Suspends the server reads of the characters collection until the promise it returns settles */
    serverGate: null as null | (() => Promise<void>),
    pendingImpl: null as null | (() => Promise<void>),
    auth: { currentUser: null as null | { uid: string } },
    snapshotOf: (coll: string) => {
        const entries = Array.from(h.docs.entries()).filter(([k]) => k.startsWith(coll + '/'));
        return {
            forEach: (cb: (d: { id: string; data: () => Record<string, unknown> }) => void) =>
                entries.forEach(([k, v]) => cb({ id: k.split('/').pop()!, data: () => v })),
        };
    },
}));
const snapshotOf = h.snapshotOf;

vi.mock('firebase/auth', () => ({
    signInWithPopup: vi.fn(),
    signOut: vi.fn(async () => { h.calls.push('signOut'); }),
    onAuthStateChanged: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({
    collection: (_db: unknown, ...p: string[]) => p.join('/'),
    doc: (_db: unknown, ...p: string[]) => p.join('/'),
    deleteField: () => '__DELETE__',
    serverTimestamp: () => '__TS__',
    setDoc: vi.fn(async (ref: string, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
        if (h.setDocImpl) await h.setDocImpl(ref, data);
        const prev = opts?.merge ? (h.docs.get(ref) ?? {}) : {};
        const next: Record<string, unknown> = { ...prev, ...data };
        for (const k of Object.keys(next)) if (next[k] === '__DELETE__') delete next[k];
        h.docs.set(ref, next);
    }),
    getDocs: vi.fn(async (coll: string) => {
        h.calls.push('getDocs');
        return snapshotOf(coll);
    }),
    getDocFromServer: vi.fn(async (ref: string) => ({ data: () => h.docs.get(ref) })),
    runTransaction: async (_db: unknown, run: (tx: unknown) => Promise<unknown>) => {
        let pending: [string, Record<string, unknown>] | undefined;
        const result = await run({
            get: async (ref: string) => ({ data: () => h.docs.get(ref) }),
            set: (ref: string, value: Record<string, unknown>) => { pending = [ref, value]; },
        });
        if (pending) {
            const [ref, value] = pending;
            if (h.setDocImpl) await h.setDocImpl(ref, value);
            h.docs.set(ref, value);
        }
        return result;
    },
    getDocsFromServer: vi.fn(async (coll: string) => {
        h.calls.push('getDocsFromServer');
        if (h.serverGate && coll.endsWith('/characters')) await h.serverGate();
        if (h.serverError) throw h.serverError;
        if (h.serverErrorOnce) { const e = h.serverErrorOnce; h.serverErrorOnce = null; throw e; }
        return snapshotOf(coll);
    }),
    waitForPendingWrites: vi.fn(async () => {
        h.calls.push('waitForPendingWrites');
        if (h.pendingImpl) await h.pendingImpl();
    }),
}));
vi.mock('./firebase', () => ({ auth: h.auth, db: {}, googleProvider: {} }));

const user = { uid: 'u1' } as never;
const ch = (id: string, updatedAt: string) => ({ id, name: id, updatedAt }) as unknown as Character;

function makeStorage() {
    const data = new Map<string, string>();
    return {
        data,
        getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
        setItem: (k: string, v: string) => { data.set(k, v); },
        removeItem: (k: string) => { data.delete(k); },
    };
}

describe('firebaseSync tombstones and logout', () => {
    let storage: ReturnType<typeof makeStorage>;
    let sync: typeof import('./firebaseSync');
    let store: typeof import('../utils/characterStorage');
    let libraryCloud: typeof import('./gmItemLibraryCloud');

    beforeEach(async () => {
        h.docs.clear();
        h.setDocImpl = null;
        h.calls.length = 0;
        h.serverError = null;
        h.serverErrorOnce = null;
        h.serverGate = null;
        h.pendingImpl = null;
        h.auth.currentUser = null;
        storage = makeStorage();
        vi.stubGlobal('localStorage', storage);
        vi.stubGlobal('window', { addEventListener: () => {}, dispatchEvent: () => true });
        vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: () => {} });
        sync = await import('./firebaseSync');
        store = await import('../utils/characterStorage');
        libraryCloud = await import('./gmItemLibraryCloud');
        libraryCloud._resetGMLibrarySyncForTests();
        store._resetCharacterStorageForTests();
        _resetSafeStorageForTests();
        libraryCloud._resetGMLibrarySyncForTests();
        vi.restoreAllMocks();
    });

    afterEach(() => {
        sync._resetFirebaseSyncForTests();
        store._resetCharacterStorageForTests();
        _resetSafeStorageForTests();
        vi.unstubAllGlobals();
    });

    // Casi mai coperti (2026-12-03), caso 3: i campi nuovi (Trick Magic Item, cariche messe da un altro, Variante mortale e mazzo) arrivano a
    // Firestore interi e senza `undefined` (Firestore rifiuta un campo `undefined`: la scrittura fallirebbe tutta)
    it('salvataggio cloud: trick, staff.external, criticalDeckDeadly e mazzo restano; nessun undefined nel documento', async () => {
        const base = createEmptyCharacter();
        const character = {
            ...base, id: 'c-trick', name: 'Ladra', updatedAt: '2026-12-03T10:00:00.000Z',
            variantRules: { ...base.variantRules, criticalDeck: true, criticalDeckDeadly: true },
            criticalDeck: { hit: [3, 7], fumble: [], last: { kind: 'hit' as const, number: 7, column: undefined } },
            equipment: [
                { id: 'staff', instanceId: 's1', name: 'Staff of Fire (Greater)', bulk: 1, quantity: 1, staff: { spent: 1, external: { max: 3 }, bonus: undefined }, trick: { ready: true, failed: undefined } },
                { id: 'wand', instanceId: 'w1', name: 'Magic Wand (1st-Rank Spell)', bulk: 0, quantity: 1, wand: { spellId: 'x' }, trick: { locked: true } },
            ],
        } as unknown as Character;
        await sync.saveCharacterToCloud(character, user);
        const saved = h.docs.get('users/u1/characters/c-trick')!;
        const undefinedPaths: string[] = [];
        const scan = (value: unknown, path: string) => {
            if (value === undefined) { undefinedPaths.push(path); return; }
            if (value && typeof value === 'object') for (const [key, inner] of Object.entries(value)) scan(inner, `${path}.${key}`);
        };
        scan(saved, 'doc');
        expect(undefinedPaths).toEqual([]);
        expect((saved.variantRules as Record<string, unknown>).criticalDeckDeadly).toBe(true);
        expect(saved.criticalDeck).toEqual({ hit: [3, 7], fumble: [], last: { kind: 'hit', number: 7 } });
        const [staff, wand] = saved.equipment as Array<Record<string, unknown>>;
        expect(staff.staff).toEqual({ spent: 1, external: { max: 3 } });
        expect(staff.trick).toEqual({ ready: true });
        expect(wand.trick).toEqual({ locked: true });
        // riletto da un altro dispositivo: la migrazione li conserva
        const reread = migrateCharacter(JSON.parse(JSON.stringify(saved)) as Character);
        expect(reread.variantRules.criticalDeckDeadly).toBe(true);
        expect(reread.equipment.map(i => [i.staff, i.trick])).toEqual([[{ spent: 1, external: { max: 3 } }, { ready: true }], [undefined, { locked: true }]]);
    });

    /** Ids in PENDING_DELETES_KEY: entries are plain ids (legacy) or { id, at } (with the original deletion time). */
    const queuedIds = (): string[] =>
        (JSON.parse(storage.data.get('pf2e-pending-deletes') ?? '[]') as Array<string | { id: string }>)
            .map((e) => (typeof e === 'string' ? e : e.id));

    it('a cloud deletion does not resurrect the local character', async () => {
        store.saveCharacters([ch('a', '2026-01-01T00:00:00Z')], { immediate: true });
        h.docs.set('users/u1/characters/a', { id: 'a', deleted: true, deletedAt: '2026-02-01T00:00:00Z', updatedAt: '2026-02-01T00:00:00Z' });
        const res = await sync.syncCharactersWithCloud(user);
        expect(res.removed).toBe(1);
        expect(res.uploaded).toBe(0);
        expect(store.loadCharacters()).toHaveLength(0);
        expect(h.docs.get('users/u1/characters/a')?.deleted).toBe(true);
    });

    it('a local character newer than the tombstone is restored to the cloud', async () => {
        store.saveCharacters([ch('a', '2026-03-01T00:00:00Z')], { immediate: true });
        h.docs.set('users/u1/characters/a', { id: 'a', deleted: true, deletedAt: '2026-02-01T00:00:00Z', updatedAt: '2026-02-01T00:00:00Z' });
        const res = await sync.syncCharactersWithCloud(user);
        expect(res.uploaded).toBe(1);
        const doc = h.docs.get('users/u1/characters/a')!;
        expect(doc.deleted).toBeUndefined();
        expect(doc.name).toBe('a');
        expect(store.loadCharacters()).toHaveLength(1);
        const cloud = await sync.loadCharactersFromCloud(user);
        expect(cloud.alive.map((c) => c.id)).toEqual(['a']);
        expect(cloud.deletedIds.size).toBe(0);
    });

    it('a failed tombstone write is queued and retried on the next sync', async () => {
        h.setDocImpl = async () => { throw new Error('offline'); };
        await expect(sync.deleteCharacterFromCloud('a', user)).rejects.toThrow('offline');
        expect(queuedIds()).toEqual(['a']);

        h.setDocImpl = null;
        await sync.syncCharactersWithCloud(user);
        expect(h.docs.get('users/u1/characters/a')?.deleted).toBe(true);
        expect(storage.data.has('pf2e-pending-deletes')).toBe(false);
    });

    describe('lapide offline senza cache persistente (setDoc che resta in attesa)', () => {
        const neverSettles = () => new Promise<void>(() => {});
        const flushMicrotasks = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

        it('l\'id entra in PENDING_DELETES_KEY prima che la scrittura sia confermata', async () => {
            h.setDocImpl = neverSettles;
            void sync.deleteCharacterFromCloud('a', user);
            await flushMicrotasks();
            expect(queuedIds()).toEqual(['a']);
        });

        it('dopo una ricarica, il sync con il personaggio ancora vivo nel cloud lo cancella senza farlo risorgere', async () => {
            store.saveCharacters([ch('a', '2026-01-01T00:00:00Z')], { immediate: true });
            h.docs.set('users/u1/characters/a', { id: 'a', name: 'a', updatedAt: '2026-01-01T00:00:00Z' });
            h.setDocImpl = neverSettles;
            store.deleteCharacter('a');
            void sync.deleteCharacterFromCloud('a', user);
            await flushMicrotasks();
            expect(store.loadCharacters()).toHaveLength(0);

            // Ricarica: la scrittura in memoria e' persa, restano solo localStorage e il cloud con il personaggio vivo
            sync._resetFirebaseSyncForTests();
            store._resetCharacterStorageForTests();
            h.setDocImpl = null;
            const res = await sync.syncCharactersWithCloud(user);

            expect(res.downloaded).toBe(0);
            expect(store.loadCharacters()).toHaveLength(0);
            expect(h.docs.get('users/u1/characters/a')?.deleted).toBe(true);
            expect(storage.data.has('pf2e-pending-deletes')).toBe(false);
        });

        it('se anche la riscrittura nel sync resta in attesa, il personaggio non torna in locale e l\'id resta in coda', async () => {
            vi.useFakeTimers();
            try {
                h.docs.set('users/u1/characters/a', { id: 'a', name: 'a', updatedAt: '2026-01-01T00:00:00Z' });
                storage.data.set('pf2e-pending-deletes', '["a"]');
                h.setDocImpl = neverSettles;
                const p = sync.syncCharactersWithCloud(user);
                await vi.advanceTimersByTimeAsync(30000);
                const res = await p;
                expect(res.downloaded).toBe(0);
                expect(store.loadCharacters()).toHaveLength(0);
                expect(queuedIds()).toEqual(['a']);
            } finally {
                vi.useRealTimers();
            }
        });

        it('caso online: la scrittura risolta lascia la coda vuota', async () => {
            await sync.deleteCharacterFromCloud('a', user);
            expect(h.docs.get('users/u1/characters/a')?.deleted).toBe(true);
            expect(storage.data.has('pf2e-pending-deletes')).toBe(false);
        });

        it('4 cancellazioni in coda con setDoc mai risolta: il passo 0 dura un solo timeout (ritentativi in parallelo), non quattro', async () => {
            vi.useFakeTimers();
            try {
                storage.data.set('pf2e-pending-deletes', '["a","b","c","d"]');
                h.setDocImpl = neverSettles;
                const p = sync.syncCharactersWithCloud(user);
                await vi.advanceTimersByTimeAsync(10001);
                // Dopo ~1 timeout il sync e' gia' passato alla lettura dal server
                expect(h.calls).toContain('getDocsFromServer');
                await p;
                expect(queuedIds().sort()).toEqual(['a', 'b', 'c', 'd']);
            } finally {
                vi.useRealTimers();
            }
        });

        it('due sync consecutivi offline: una sola setDoc per lapide, non una nuova a ogni sync', async () => {
            vi.useFakeTimers();
            try {
                storage.data.set('pf2e-pending-deletes', '["a","b"]');
                const writes: string[] = [];
                h.setDocImpl = (ref) => { writes.push(ref); return neverSettles(); };
                for (let i = 0; i < 2; i++) {
                    const p = sync.syncCharactersWithCloud(user);
                    await vi.advanceTimersByTimeAsync(30000);
                    await p;
                }
                expect(writes.filter((r) => r.endsWith('/a'))).toHaveLength(1);
                expect(writes.filter((r) => r.endsWith('/b'))).toHaveLength(1);
            } finally {
                vi.useRealTimers();
            }
        });

        it('la scrittura in volo che si risolve libera l\'id: una nuova cancellazione scrive di nuovo', async () => {
            let release!: () => void;
            const writes: string[] = [];
            h.setDocImpl = (ref) => { writes.push(ref); return new Promise<void>((r) => { release = r; }); };
            const first = sync.deleteCharacterFromCloud('a', user);
            const second = sync.deleteCharacterFromCloud('a', user); // in volo: nessuna seconda scrittura
            await vi.waitFor(() => expect(release).toBeDefined());
            expect(writes).toHaveLength(1);
            release();
            await Promise.all([first, second]);
            expect(storage.data.has('pf2e-pending-deletes')).toBe(false);

            h.setDocImpl = (ref) => { writes.push(ref); return Promise.resolve(); };
            await sync.deleteCharacterFromCloud('a', user);
            expect(writes).toHaveLength(2);
        });

        it('una scrittura in volo rifiutata libera l\'id e l\'id resta in coda', async () => {
            let fail!: (e: Error) => void;
            h.setDocImpl = () => new Promise<void>((_, rej) => { fail = rej; });
            const first = sync.deleteCharacterFromCloud('a', user);
            await vi.waitFor(() => expect(fail).toBeDefined());
            fail(new Error('offline'));
            await expect(first).rejects.toThrow('offline');
            expect(queuedIds()).toEqual(['a']);

            h.setDocImpl = null;
            await sync.deleteCharacterFromCloud('a', user);
            expect(h.docs.get('users/u1/characters/a')?.deleted).toBe(true);
            expect(storage.data.has('pf2e-pending-deletes')).toBe(false);
        });

        describe('cancellazione non confermata e logout', () => {
            const T0 = '2026-05-01T10:00:00.000Z';
            const T1 = '2026-05-02T12:00:00.000Z';

            afterEach(() => { vi.useRealTimers(); });

            /** Cancella 'a' offline (la setDoc resta in attesa), poi esce dall'account u1: la lapide non e' confermata. */
            const deleteOfflineThenLogout = async (): Promise<void> => {
                h.auth.currentUser = { uid: 'u1' };
                h.docs.set('users/u1/characters/a', { id: 'a', name: 'a', updatedAt: '2026-01-01T00:00:00Z' });
                store.saveCharacters([ch('a', '2026-01-01T00:00:00Z')], { immediate: true });
                store.setCloudSynchronizer({ save: vi.fn().mockResolvedValue(undefined), delete: (id) => sync.deleteCharacterFromCloud(id, user) });
                h.setDocImpl = neverSettles;
                vi.setSystemTime(new Date(T0));
                store.deleteCharacter('a');
                await vi.advanceTimersByTimeAsync(0);
                const logout = sync.logoutAndClearLocal();
                await vi.advanceTimersByTimeAsync(10001); // l'attesa delle scritture e' limitata: il logout non resta appeso
                await logout;
                // Ricarica dopo il logout: la scrittura in memoria e' persa
                sync._resetFirebaseSyncForTests();
                store._resetCharacterStorageForTests();
                h.setDocImpl = null;
                h.auth.currentUser = null;
            };

            it('logout con una lapide non confermata (offline): il logout finisce, la coda e\' vuota e la cancellazione resta per l\'account', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                await deleteOfflineThenLogout();
                expect(h.calls).toContain('signOut');
                expect(storage.data.has('pf2e-pending-deletes')).toBe(false);
                expect(store.getPendingDeletes()).toEqual([]);
                expect(JSON.parse(storage.data.get('pf2e-parked-deletes')!)).toEqual({ u1: { a: T0 } });
            });

            it('login dello stesso account: la lapide viene inviata con l\'ora originale e il personaggio non risorge', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                await deleteOfflineThenLogout();
                vi.setSystemTime(new Date(T1));
                const res = await sync.syncCharactersWithCloud(user);
                const tomb = h.docs.get('users/u1/characters/a')!;
                expect(tomb.deleted).toBe(true);
                expect(tomb.deletedAt).toBe(T0);
                expect(res.downloaded).toBe(0);
                expect(store.loadCharacters()).toHaveLength(0);
                expect(storage.data.has('pf2e-pending-deletes')).toBe(false);
                expect(storage.data.has('pf2e-parked-deletes')).toBe(false);
            });

            it('lapide parcheggiata e copia nel cloud modificata DOPO la cancellazione (altro dispositivo): la lapide non la sovrascrive, la copia si tiene', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                await deleteOfflineThenLogout();
                h.docs.set('users/u1/characters/a', { id: 'a', name: 'a', updatedAt: '2026-05-03T09:00:00Z' }); // dopo T0
                const res = await sync.syncCharactersWithCloud(user);
                expect(h.docs.get('users/u1/characters/a')?.deleted).toBeUndefined();
                expect(h.docs.get('users/u1/characters/a')?.updatedAt).toBe('2026-05-03T09:00:00Z');
                expect(res.downloaded).toBe(1);
                expect(store.loadCharacters().map((c) => c.id)).toEqual(['a']);
                expect(storage.data.has('pf2e-pending-deletes')).toBe(false);
                expect(storage.data.has('pf2e-parked-deletes')).toBe(false);
            });

            it('lapide parcheggiata e cloud non raggiungibile: niente scrittura, l\'id resta PARCHEGGIATO (non in coda) e il personaggio non torna in locale', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                await deleteOfflineThenLogout();
                const writes: string[] = [];
                h.setDocImpl = (ref) => { writes.push(ref); return Promise.resolve(); };
                h.serverError = new Error('offline');
                await expect(sync.syncCharactersWithCloud(user)).rejects.toThrow('offline');
                expect(writes).toEqual([]);
                expect(queuedIds()).toEqual([]);
                expect(JSON.parse(storage.data.get('pf2e-parked-deletes')!)).toEqual({ u1: { a: T0 } });
                expect(store.loadCharacters()).toHaveLength(0);
            });

            it('primo controllo del cloud fallito, al giro dopo il cloud ha una copia piu\' recente (altro dispositivo): nessuna lapide la sovrascrive', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                await deleteOfflineThenLogout();
                const writes: string[] = [];
                h.setDocImpl = (ref) => { writes.push(ref); return Promise.resolve(); };
                h.serverError = new Error('offline');
                await expect(sync.syncCharactersWithCloud(user)).rejects.toThrow('offline');
                // Secondo giro: la lettura dal server (anche quella del controllo) funziona e l'altro dispositivo ha modificato dopo la cancellazione
                h.serverError = null;
                h.docs.set('users/u1/characters/a', { id: 'a', name: 'a', updatedAt: '2026-05-03T09:00:00Z' });
                const res = await sync.syncCharactersWithCloud(user);
                expect(writes).toEqual([]);
                expect(h.docs.get('users/u1/characters/a')?.deleted).toBeUndefined();
                expect(res.downloaded).toBe(1);
                expect(store.loadCharacters().map((c) => c.id)).toEqual(['a']);
                expect(queuedIds()).toEqual([]);
                expect(storage.data.has('pf2e-parked-deletes')).toBe(false);
            });

            it('voce parcheggiata senza ora (coda vecchia di sole stringhe) e copia viva nel cloud: nessuna lapide, la copia si tiene', async () => {
                storage.data.set('pf2e-parked-deletes', JSON.stringify({ u1: { a: '' } }));
                h.docs.set('users/u1/characters/a', { id: 'a', name: 'a', updatedAt: '2026-01-01T00:00:00Z' });
                const writes: string[] = [];
                h.setDocImpl = (ref) => { writes.push(ref); return Promise.resolve(); };
                const res = await sync.syncCharactersWithCloud(user);
                expect(writes).toEqual([]);
                expect(h.docs.get('users/u1/characters/a')?.deleted).toBeUndefined();
                expect(res.downloaded).toBe(1);
                expect(queuedIds()).toEqual([]);
                expect(storage.data.has('pf2e-parked-deletes')).toBe(false);
            });

            it('voce parcheggiata senza ora e nessuna copia viva nel cloud: la lapide si scrive comunque (niente da sovrascrivere)', async () => {
                storage.data.set('pf2e-parked-deletes', JSON.stringify({ u1: { a: '' } }));
                await sync.syncCharactersWithCloud(user);
                expect(h.docs.get('users/u1/characters/a')?.deleted).toBe(true);
                expect(storage.data.has('pf2e-parked-deletes')).toBe(false);
            });

            it('lapide parcheggiata e cloud con la lapide gia\' scritta (altro dispositivo): nessuna seconda scrittura, coda vuota', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                await deleteOfflineThenLogout();
                h.docs.set('users/u1/characters/a', { id: 'a', deleted: true, deletedAt: '2026-05-01T11:00:00Z', updatedAt: '2026-05-01T11:00:00Z' });
                const writes: string[] = [];
                h.setDocImpl = (ref) => { writes.push(ref); return Promise.resolve(); };
                await sync.syncCharactersWithCloud(user);
                expect(writes).toEqual([]);
                expect(storage.data.has('pf2e-pending-deletes')).toBe(false);
            });

            it('logout con un SALVATAGGIO in volo (setDoc mai chiusa): rifiutato con LogoutCloudSaveError dopo ~10 s, archivio e account intatti', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                h.auth.currentUser = { uid: 'u1' };
                store.setCloudSynchronizer({ save: (c) => sync.saveCharacterToCloud(c, user), delete: vi.fn().mockResolvedValue(undefined) });
                h.setDocImpl = neverSettles;
                store.upsertCharacter(ch('a', '2026-05-01T10:00:00Z'));
                const logout = sync.logoutAndClearLocal().then(() => null, (e: unknown) => e);
                await vi.advanceTimersByTimeAsync(10001);
                const failure = await logout;
                expect(sync.isLogoutCloudSaveError(failure)).toBe(true);
                expect(failure).toMatchObject({ inFlight: ['a'] });
                expect(h.calls).not.toContain('signOut');
                expect(store.loadCharacters().map((c) => c.id)).toEqual(['a']);
                expect(storage.data.has('pf2e-characters')).toBe(true);
                expect(store.getInflightSaveIds()).toEqual(['a']);
            });

            it('un salvataggio che si chiude entro il limite non blocca il logout; uno cancellato nel frattempo nemmeno', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                h.auth.currentUser = { uid: 'u1' };
                store.setCloudSynchronizer({ save: (c) => sync.saveCharacterToCloud(c, user), delete: vi.fn().mockResolvedValue(undefined) });
                store.upsertCharacter(ch('a', '2026-05-01T10:00:00Z'));
                await sync.logoutAndClearLocal();
                expect(h.calls).toContain('signOut');
                expect(store.getInflightSaveIds()).toEqual([]);
            });

            it('controllo del passo 0 fallito ma lettura principale riuscita: nessuna lapide, l\'id resta parcheggiato e la copia viva non scende in locale', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                await deleteOfflineThenLogout();
                const writes: string[] = [];
                h.setDocImpl = (ref) => { writes.push(ref); return Promise.resolve(); };
                h.serverErrorOnce = new Error('flaky'); // solo la prima lettura (il controllo) cade
                const res = await sync.syncCharactersWithCloud(user);
                expect(writes).toEqual([]);
                expect(queuedIds()).toEqual([]);
                expect(JSON.parse(storage.data.get('pf2e-parked-deletes')!)).toEqual({ u1: { a: T0 } });
                expect(res.downloaded).toBe(0);
                expect(store.loadCharacters()).toHaveLength(0);
                expect(h.docs.get('users/u1/characters/a')?.deleted).toBeUndefined();
            });

            /** Sospende le letture dal server; restituisce la funzione che le rilascia. */
            const holdServerReads = (): (() => void) => {
                const waiting: Array<() => void> = [];
                h.serverGate = () => new Promise<void>((r) => { waiting.push(r); });
                return () => { h.serverGate = null; waiting.splice(0).forEach((r) => r()); };
            };

            it('logout con un sync in corso (fermo sulla lettura): il logout lo aspetta, il sync finisce per u1 e solo dopo si esce', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                await deleteOfflineThenLogout();
                h.auth.currentUser = { uid: 'u1' };
                h.calls.length = 0; // senza il signOut del primo logout (helper)
                const release = holdServerReads();
                const running = sync.syncCharactersThrottled(user, { force: true })!;
                await vi.advanceTimersByTimeAsync(0);
                const logout = sync.logoutAndClearLocal();
                await vi.advanceTimersByTimeAsync(1000);
                expect(h.calls).not.toContain('signOut'); // aspetta il sync
                release();
                await running;
                await logout;
                expect(h.calls).toContain('signOut');
                expect(h.docs.get('users/u1/characters/a')?.deleted).toBe(true);
                expect(h.docs.get('users/u1/characters/a')?.deletedAt).toBe(T0);
                expect(storage.data.has('pf2e-parked-deletes')).toBe(false);
                expect(queuedIds()).toEqual([]);
            });

            it('logout con un sync fermo oltre il limite: dopo il logout il sync si ferma, nessuna voce cambia coda, nessuna lapide su u2, il parcheggio di u1 resta', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                await deleteOfflineThenLogout();
                h.auth.currentUser = { uid: 'u1' };
                h.calls.length = 0;
                const writes: string[] = [];
                h.setDocImpl = (ref) => { writes.push(ref); return Promise.resolve(); };
                const release = holdServerReads();
                const running = sync.syncCharactersThrottled(user, { force: true })!;
                const outcome = running.then(() => null, (e: unknown) => e);
                await vi.advanceTimersByTimeAsync(0);
                const logout = sync.logoutAndClearLocal();
                await vi.advanceTimersByTimeAsync(15001); // attesa limitata del sync
                await logout;
                expect(h.calls).toContain('signOut');
                h.auth.currentUser = null;
                // Il sync riprende solo ora: l'account non c'e' piu'
                release();
                expect(sync.isCloudSyncCancelledError(await outcome)).toBe(true);
                expect(writes).toEqual([]);
                expect(queuedIds()).toEqual([]);
                expect(JSON.parse(storage.data.get('pf2e-parked-deletes')!)).toEqual({ u1: { a: T0 } });
                // Entra u2: nessuna lapide spazzatura sotto il suo account, il parcheggio di u1 e' intatto
                h.auth.currentUser = { uid: 'u2' };
                await sync.syncCharactersWithCloud({ uid: 'u2' } as never);
                expect(writes).toEqual([]);
                expect(h.docs.has('users/u2/characters/a')).toBe(false);
                expect(JSON.parse(storage.data.get('pf2e-parked-deletes')!)).toEqual({ u1: { a: T0 } });
            });

            it('salvataggio del passo 1 del sync appeso + logout: registrato come in volo, il logout lo aspetta e poi rifiuta (archivio e account intatti)', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                h.auth.currentUser = { uid: 'u1' };
                store.saveCharacters([ch('a', '2026-05-01T10:00:00Z')], { immediate: true }); // locale, assente dal cloud: il sync lo carica
                h.setDocImpl = neverSettles;
                const running = sync.syncCharactersThrottled(user, { force: true })!;
                void running.catch(() => undefined);
                await vi.advanceTimersByTimeAsync(0);
                expect(store.getInflightSaveIds()).toEqual(['a']);
                const logout = sync.logoutAndClearLocal().then(() => null, (e: unknown) => e);
                await vi.advanceTimersByTimeAsync(26000); // 15 s di attesa del sync + 10 s delle scritture
                expect(sync.isLogoutCloudSaveError(await logout)).toBe(true);
                expect(h.calls).not.toContain('signOut');
                expect(store.loadCharacters().map((c) => c.id)).toEqual(['a']);
                expect(store.getInflightSaveIds()).toEqual(['a']);
            });

            it('salvataggio del passo 3 (ritentativo) appeso: anche questo e\' registrato come in volo', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                h.auth.currentUser = { uid: 'u1' };
                const local = ch('a', '2026-05-01T10:00:00Z');
                // Una copia identica è già confermata al passo 1. Invece qui una
                // nuova modifica entra in coda DOPO la fotografia iniziale.
                const first = ch('b', local.updatedAt);
                store.saveCharacters([first], { immediate: true });
                h.setDocImpl = async ref => {
                    if (ref.endsWith('/a')) return neverSettles();
                    store.saveCharacters([first, local], { immediate: true });
                    store.addPendingSave('a');
                };
                const running = sync.syncCharactersThrottled(user, { force: true })!;
                void running.catch(() => undefined);
                await vi.advanceTimersByTimeAsync(0);
                expect(store.getInflightSaveIds()).toEqual(['a']);
            });

            describe('browser offline (navigator.onLine === false): la lapide non entra nella coda persistente dell\'SDK', () => {
                /** setDoc simulata come l'SDK con cache persistente: ogni scrittura finisce in una coda che sopravvive al logout e parte al rientro. */
                let sdkQueue: Array<{ ref: string; data: Record<string, unknown> }>;
                beforeEach(() => {
                    sdkQueue = [];
                    h.setDocImpl = (ref, data) => { sdkQueue.push({ ref, data }); return new Promise<void>(() => {}); };
                });

                const deleteAOffline = async (): Promise<void> => {
                    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                    vi.stubGlobal('navigator', { onLine: false });
                    h.auth.currentUser = { uid: 'u1' };
                    h.docs.set('users/u1/characters/a', { id: 'a', name: 'a', updatedAt: '2026-01-01T00:00:00Z' });
                    store.saveCharacters([ch('a', '2026-01-01T00:00:00Z')], { immediate: true });
                    store.setCloudSynchronizer({ save: vi.fn().mockResolvedValue(undefined), delete: (id) => sync.deleteCharacterFromCloud(id, user) });
                    vi.setSystemTime(new Date(T0));
                    store.deleteCharacter('a');
                    await vi.advanceTimersByTimeAsync(0);
                };

                it('cancellazione offline: nessuna setDoc, la voce e\' solo nella coda locale, con l\'ora della cancellazione', async () => {
                    await deleteAOffline();
                    expect(sdkQueue).toEqual([]);
                    expect(queuedIds()).toEqual(['a']);
                    expect(store.getPendingDeleteTime('a')).toBe(T0);
                });

                it('cancellazione online: setDoc subito, come prima', async () => {
                    vi.stubGlobal('navigator', { onLine: true });
                    h.setDocImpl = null;
                    h.auth.currentUser = { uid: 'u1' };
                    await sync.deleteCharacterFromCloud('a', user, T0);
                    expect(h.docs.get('users/u1/characters/a')?.deleted).toBe(true);
                    expect(queuedIds()).toEqual([]);
                });

                it('offline, logout, un altro dispositivo modifica dopo la cancellazione, rientro online: nessuna lapide parte da sola e la copia piu\' recente si tiene', async () => {
                    await deleteAOffline();
                    const logout = sync.logoutAndClearLocal();
                    await vi.advanceTimersByTimeAsync(10001);
                    await logout;
                    expect(sdkQueue).toEqual([]); // niente che l'SDK possa inviare al rientro dell'account
                    store._resetCharacterStorageForTests();
                    sync._resetFirebaseSyncForTests();
                    h.auth.currentUser = { uid: 'u1' };
                    h.docs.set('users/u1/characters/a', { id: 'a', name: 'a', updatedAt: '2026-05-03T09:00:00Z' }); // altro dispositivo, dopo T0
                    vi.stubGlobal('navigator', { onLine: true });
                    const res = await sync.syncCharactersWithCloud(user);
                    expect(sdkQueue).toEqual([]);
                    expect(h.docs.get('users/u1/characters/a')?.deleted).toBeUndefined();
                    expect(res.downloaded).toBe(1);
                    expect(store.loadCharacters().map((c) => c.id)).toEqual(['a']);
                    expect(storage.data.has('pf2e-parked-deletes')).toBe(false);
                });

                it('offline e poi online senza logout: il sync riprova la cancellazione con l\'ora originale', async () => {
                    await deleteAOffline();
                    vi.stubGlobal('navigator', { onLine: true });
                    h.setDocImpl = null;
                    vi.setSystemTime(new Date(T1));
                    await sync.syncCharactersWithCloud(user);
                    const tomb = h.docs.get('users/u1/characters/a')!;
                    expect(tomb.deleted).toBe(true);
                    expect(tomb.deletedAt).toBe(T0);
                    expect(queuedIds()).toEqual([]);
                });

                it('ritorno della rete entro 30 s dall\'ultimo sync (anche fallito offline): con una cancellazione in coda il sync parte e la lapide arriva al cloud', async () => {
                    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                    const t = Date.parse(T0);
                    vi.setSystemTime(new Date(t - 10_000));
                    vi.stubGlobal('navigator', { onLine: true });
                    h.setDocImpl = null;
                    h.auth.currentUser = { uid: 'u1' };
                    h.docs.set('users/u1/characters/a', { id: 'a', name: 'a', updatedAt: '2026-01-01T00:00:00Z' });
                    store.saveCharacters([ch('a', '2026-01-01T00:00:00Z')], { immediate: true });
                    sync._resetSyncThrottleForTests();
                    await sync.syncCharactersThrottled(user, { force: true })!; // login: ultimo sync riuscito
                    vi.setSystemTime(new Date(t - 5_000));
                    vi.stubGlobal('navigator', { onLine: false }); // rete giu'
                    store.setCloudSynchronizer({ save: vi.fn().mockResolvedValue(undefined), delete: (id) => sync.deleteCharacterFromCloud(id, user) });
                    vi.setSystemTime(new Date(t));
                    store.deleteCharacter('a'); // cancellazione offline: solo coda locale
                    await vi.advanceTimersByTimeAsync(0);
                    expect(queuedIds()).toEqual(['a']);
                    vi.setSystemTime(new Date(t + 10_000)); // rete su, 20 s dopo il login
                    vi.stubGlobal('navigator', { onLine: true });
                    expect(sync.syncCharactersThrottled(user)).toBeNull(); // il sync "normale" resterebbe bloccato
                    const run = sync.syncCharactersOnReconnect(user);
                    expect(run).not.toBeNull();
                    await run;
                    const tomb = h.docs.get('users/u1/characters/a')!;
                    expect(tomb.deleted).toBe(true);
                    expect(tomb.deletedAt).toBe(T0);
                    expect(queuedIds()).toEqual([]);
                });

                it('ritorno della rete con le code vuote: vale il limite di 30 s (niente raffica per una rete che sfarfalla)', async () => {
                    sync._resetSyncThrottleForTests();
                    vi.stubGlobal('navigator', { onLine: true });
                    await sync.syncCharactersThrottled(user, { force: true })!;
                    expect(sync.syncCharactersOnReconnect(user)).toBeNull();
                });
            });

            it('login di un altro account: non scrive lapidi per l\'altro e le tiene da parte; poi il primo account le ritrova', async () => {
                vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
                await deleteOfflineThenLogout();
                await sync.syncCharactersWithCloud({ uid: 'u2' } as never);
                expect(h.docs.has('users/u2/characters/a')).toBe(false);
                expect(h.docs.get('users/u1/characters/a')?.deleted).toBeUndefined();
                expect(JSON.parse(storage.data.get('pf2e-parked-deletes')!)).toEqual({ u1: { a: T0 } });

                await sync.syncCharactersWithCloud(user);
                expect(h.docs.get('users/u1/characters/a')?.deleted).toBe(true);
            });
        });

        describe('ora originale della cancellazione', () => {
            const T0 = '2026-05-01T10:00:00.000Z';
            const T1 = '2026-05-02T12:00:00.000Z';

            afterEach(() => { vi.useRealTimers(); });

            it('cancellazione a t0 offline, ritentativo a t1 dopo una ricarica: la lapide scritta ha deletedAt t0', async () => {
                vi.useFakeTimers({ toFake: ['Date'] });
                vi.setSystemTime(new Date(T0));
                h.setDocImpl = neverSettles;
                void sync.deleteCharacterFromCloud('a', user);
                for (let i = 0; i < 5; i++) await Promise.resolve();

                // Ricarica: memoria persa, resta solo la coda nello storage
                sync._resetFirebaseSyncForTests();
                store._resetCharacterStorageForTests();
                vi.setSystemTime(new Date(T1));
                h.setDocImpl = null;
                await sync.syncCharactersWithCloud(user);

                const tomb = h.docs.get('users/u1/characters/a')!;
                expect(tomb.deleted).toBe(true);
                expect(tomb.deletedAt).toBe(T0);
                expect(tomb.updatedAt).toBe(T0);
                expect(storage.data.has('pf2e-pending-deletes')).toBe(false);
            });

            it('coda vecchia di soli id (array di stringhe): letta senza errori, il ritentativo usa l\'ora attuale', async () => {
                vi.useFakeTimers({ toFake: ['Date'] });
                vi.setSystemTime(new Date(T1));
                storage.data.set('pf2e-pending-deletes', '["a"]');
                await sync.syncCharactersWithCloud(user);
                const tomb = h.docs.get('users/u1/characters/a')!;
                expect(tomb.deleted).toBe(true);
                expect(tomb.deletedAt).toBe(T1);
                expect(storage.data.has('pf2e-pending-deletes')).toBe(false);
            });
        });
    });

    describe('confronto delle schede a pari data', () => {
        const path = 'users/u1/characters/a';
        const def = emptyCustomClass('custom:custode', 'Custode');

        beforeEach(() => {
            resetCustomPackCache();
            resetCustomGearCache();
            upsertCustomClass(def);
            const local = { ...createEmptyCharacter(), id: 'a', classId: def.id };
            store.saveCharacters([local], { immediate: true });
            h.docs.set(path, { ...structuredClone(local), perception: 'expert', customPack: { classes: [def] } });
        });

        afterEach(() => {
            vi.restoreAllMocks();
            // Prima si svuota lo storage finto: resetCustomPackCache() avvisa subito chi ascolta, che rilegge il pacchetto da li'. Con la classe
            // ancora salvata, `custom:custode` tornava in `classProgressions` e restava ai file dopo (gameRuleValidator.ratchet rosso).
            storage.data.clear();
            resetCustomPackCache();
            resetCustomGearCache();
        });

        it('separare una pila all’apertura non prevale sulla scheda cloud e non crea conflitti', async () => {
            const { prepareStoredCharacter } = await import('../utils/prepareStoredCharacter');
            const original = { ...createEmptyCharacter(), id: 'sacchi', equipment: [
                { id: 'sacco', name: 'Sacco', bulk: 0.1, quantity: 3, isContainer: true },
                { id: 'corda', name: 'Corda', bulk: 0.1, containerId: 'sacco' },
            ] };
            const remote = 'users/u1/characters/sacchi';
            h.docs.set(remote, structuredClone(original));
            store.upsertCharacter(original, { immediate: true, fromCloud: true });
            store.upsertCharacter(prepareStoredCharacter(original), { immediate: true, silent: true });
            const result = await sync.syncCharactersWithCloud(user);
            expect(result.conflicts).toEqual([]);
            expect(result.uploaded).toBe(0);
            expect(store.getCharacter('sacchi')?.updatedAt).toBe(original.updatedAt);
            expect(store.getCharacter('sacchi')?.equipment).toHaveLength(4);
            expect(h.docs.get(remote)?.equipment).toHaveLength(2);
        });

        it('tre sincronizzazioni preparano ciascuna coppia una volta, ogni modifica la fa ricontrollare', async () => {
            const prepare = vi.spyOn(await import('../utils/prepareStoredCharacter'), 'prepareStoredCharacter');
            const second = { ...createEmptyCharacter(), id: 'b' };
            store.upsertCharacter(second, { immediate: true });
            h.docs.set('users/u1/characters/b', { ...second, perception: 'master' });
            for (let i = 0; i < 3; i++) {
                expect((await sync.syncCharactersWithCloud(user)).conflicts).toEqual([]);
            }
            expect.soft(prepare.mock.calls.map(([c]) => c.id)).toEqual(['a', 'a', 'b', 'b']);
            prepare.mockClear();

            const local = store.getCharacter('a')!;
            store.upsertCharacter({ ...local, perception: 'master' }, { silent: true, immediate: true });
            expect((await sync.syncCharactersWithCloud(user)).conflicts).toEqual([]);
            expect.soft(prepare.mock.calls.map(([c]) => c.id)).toEqual(['a', 'a']);
            prepare.mockClear();

            upsertCustomClass({ ...def, hp: 10 });
            expect((await sync.syncCharactersWithCloud(user)).conflicts).toEqual([]);
            expect(prepare.mock.calls.filter(([c]) => c.id === 'a')).toHaveLength(2);
            prepare.mockClear();

            const remote = h.docs.get(path)!;
            h.docs.set('users/u2/characters/a', remote);
            expect((await sync.syncCharactersWithCloud({ uid: 'u2' } as never)).conflicts).toEqual([]);
            expect(prepare).toHaveBeenCalledTimes(2);
            prepare.mockClear();
            await sync.syncCharactersWithCloud(user);
            expect(prepare.mock.calls.filter(([c]) => c.id === 'a')).toHaveLength(2);

            remote.heroPoints = 3;
            for (let i = 0; i < 2; i++) {
                prepare.mockClear();
                expect((await sync.syncCharactersWithCloud(user)).conflicts).toEqual(['a']);
                expect.soft(prepare.mock.calls.map(([c]) => c.id)).toEqual(['a', 'a']);
                expect(store.getPendingSaves()).toEqual(['a']);
                expect(store.getCharacter('a')?.heroPoints).toBe(1);
                expect(h.docs.get(path)?.heroPoints).toBe(3);
            }
        });

        it('rileggere la stessa armatura inclusa nel pacchetto non equivale a modificarla nella libreria', async () => {
            const prepare = vi.spyOn(await import('../utils/prepareStoredCharacter'), 'prepareStoredCharacter');
            const armor = sanitizeCustomArmor({ id: 'custom:plate', name: 'Plate', acBonus: 4 })!;
            h.docs.get(path)!.customPack = { classes: [def], armors: [armor] };
            await sync.syncCharactersWithCloud(user);
            await sync.syncCharactersWithCloud(user);
            expect(prepare).toHaveBeenCalledTimes(2);
            upsertCustomGear('armors', { ...armor, acBonus: 5 });
            await sync.syncCharactersWithCloud(user);
            expect(prepare).toHaveBeenCalledTimes(4);
        });

        it('dimentica il confronto dopo cancellazione locale o remota anche se torna la stessa coppia', async () => {
            const prepare = vi.spyOn(await import('../utils/prepareStoredCharacter'), 'prepareStoredCharacter');
            const local = store.getCharacter('a')!;
            const remote = h.docs.get(path)!;
            await sync.syncCharactersWithCloud(user);
            await sync.syncCharactersWithCloud(user);
            expect.soft(prepare).toHaveBeenCalledTimes(2);
            prepare.mockClear();
            await sync.deleteCharacterFromCloud('a', user);
            h.docs.set(path, remote);
            await sync.syncCharactersWithCloud(user);
            expect(prepare).toHaveBeenCalledTimes(2);
            prepare.mockClear();
            h.docs.set(path, { id: 'a', deleted: true, deletedAt: local.updatedAt });
            expect((await sync.syncCharactersWithCloud(user)).removed).toBe(1);
            store.saveCharacters([local], { immediate: true });
            h.docs.set(path, remote);
            await sync.syncCharactersWithCloud(user);
            expect(prepare).toHaveBeenCalledTimes(2);
        });
    });

    it('sync waits for pending writes, then reads from the server (not the cache)', async () => {
        h.docs.set('users/u1/characters/a', { id: 'a', name: 'a', updatedAt: '2026-01-01T00:00:00Z' });
        const res = await sync.syncCharactersWithCloud(user);
        expect(res.downloaded).toBe(1);
        expect(h.calls).toEqual(['waitForPendingWrites', 'getDocsFromServer']);
    });

    it('sync rejects when the server cannot be reached', async () => {
        h.serverError = new Error('unavailable');
        await expect(sync.syncCharactersWithCloud(user)).rejects.toThrow('unavailable');
    });

    it('sync rejects when pending writes never settle', async () => {
        vi.useFakeTimers();
        try {
            h.pendingImpl = () => new Promise<void>(() => {});
            const p = sync.syncCharactersWithCloud(user);
            const assertion = expect(p).rejects.toThrow(/pending writes/);
            await vi.advanceTimersByTimeAsync(10001);
            await assertion;
            expect(h.calls).not.toContain('getDocsFromServer');
        } finally {
            vi.useRealTimers();
        }
    });

    it('uscita senza osservatore Auth conserva le raccolte illeggibili fino al rientro', async ({ onTestFinished }) => {
        onTestFinished(() => bindArchive(undefined));
        h.auth.currentUser = { uid: 'u1' };
        expect(sync.switchArchive(null, 'u1')).toBe(true);
        const key = 'pf2e-gm-monsters';
        storage.data.set(key, '{');
        await sync.logoutAndClearLocal();
        expect(storage.data.has(key)).toBe(false);
        expect(sync.switchArchive(null, 'u1')).toBe(true);
        expect(storage.data.get(key)).toBe('{');
        sync.switchArchive('u1', null);
    });

    it('se una raccolta diventa illeggibile durante il primo invio gli altri documenti restano intatti', async () => {
        h.auth.currentUser = { uid: 'u1' };
        const monsters = await import('./gmMonstersCloud');
        const encounters = await import('./gmEncounterLibrary');
        const ids = ['a', 'b'];
        saveGMItemLibrary(ids.map(id => ({ id, item: createCustomEquippedItem({ ...emptyCustomItemForm(), name: id }), createdAt: 1, updatedAt: 1 })));
        saveGMMonsters(ids.map(id => ({ ...createGMMonster(), id, name: id })));
        saveGMEncounters(ids.map(id => ({ id, name: id, creatures: [], hazards: [], createdAt: 1, updatedAt: 1 })));
        for (const [source, send] of [
            [libraryCloud.itemRecovery, libraryCloud.syncGMItemLibraryWithCloud],
            [monsters.monsterRecovery, monsters.syncGMMonstersWithCloud],
            [encounters.encounterRecovery, encounters.syncGMEncountersWithCloud],
        ] as const) {
            h.docs.clear();
            h.setDocImpl = async () => { storage.data.set(source.key, '{'); };
            await send();
            expect.soft(h.docs.size, source.key).toBe(1);
            expect(storage.data.get(source.key)).toBe('{');
        }
    });

    it('clearLocalCharacters wipes storage, cache and pending saves', () => {
        const save = vi.fn().mockResolvedValue(undefined);
        store.setCloudSynchronizer({ save, delete: vi.fn().mockResolvedValue(undefined) });
        store.upsertCharacter(ch('a', '2026-01-01T00:00:00Z')); // debounced: pending cloud save + dirty cache
        storage.data.set('pf2e-pending-deletes', '["x"]');
        store.clearLocalCharacters();
        expect(storage.data.has('pf2e-characters')).toBe(false);
        expect(storage.data.has('pf2e-pending-deletes')).toBe(false);
        expect(store.loadCharacters()).toHaveLength(0);
        store.flushCharacterStorage();
        expect(save).not.toHaveBeenCalled();
        expect(storage.data.has('pf2e-characters')).toBe(false);
    });

    it('logout flushes pending saves before signOut and clears afterwards', async () => {
        const save = vi.fn(async () => { h.calls.push('save'); });
        store.setCloudSynchronizer({ save, delete: vi.fn().mockResolvedValue(undefined) });
        store.upsertCharacter(ch('a', '2026-01-01T00:00:00Z'));
        await sync.logoutAndClearLocal();
        expect(h.calls).toEqual(['save', 'signOut']);
        expect(storage.data.has('pf2e-characters')).toBe(false);
        expect(store.loadCharacters()).toHaveLength(0);
    });

    it('logout waits for the GM library upload before signOut and clearing both archives', async () => {
        h.auth.currentUser = { uid: 'u1' };
        const item = { id: 'a', item: createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'GM item' }), createdAt: 1, updatedAt: 5 };
        saveGMItemLibrary([item]);
        libraryCloud.notifyGMItemLibraryChanged([ { ...item, id: 'deleted' } ], [item]);
        store.setCloudSynchronizer({ save: async () => { h.calls.push('save'); }, delete: vi.fn() });
        store.upsertCharacter(ch('a', '2026-01-01T00:00:00Z'));
        let release!: () => void;
        const gate = new Promise<void>(r => { release = r; });
        h.setDocImpl = async (ref) => {
            expect(h.calls).not.toContain('signOut');
            expect(storage.data.has('pf2e-characters')).toBe(true);
            expect(loadGMItemLibrary()).toHaveLength(1);
            h.calls.push(ref);
            await gate;
        };
        const logout = sync.logoutAndClearLocal();
        await vi.waitFor(() => expect(h.calls).toContain('users/u1/gmItemLibrary/a'));
        expect(h.calls).not.toContain('signOut');
        release();
        await logout;
        expect(h.calls).toEqual([
            'save', 'getDocsFromServer', 'users/u1/gmItemLibrary/a', 'users/u1/gmItemLibrary/deleted', 'signOut',
        ]);
        expect(h.docs.get('users/u1/gmItemLibrary/a')).toMatchObject({ deleted: false });
        expect(h.docs.get('users/u1/gmItemLibrary/deleted')).toMatchObject({ deleted: true });
        expect(storage.data.has('pf2e-characters')).toBe(false);
        expect(storage.data.has('pf2e-gm-item-library')).toBe(false);
        expect(storage.data.has('pf2e-gm-item-library-tombstones')).toBe(false);
    });

    it('a failed GM flush prevents signOut and preserves the local library', async () => {
        h.auth.currentUser = { uid: 'u1' };
        saveGMItemLibrary([{ id: 'a', item: createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'GM item' }), createdAt: 1, updatedAt: 5 }]);
        h.serverError = new Error('offline');
        await expect(sync.logoutAndClearLocal()).rejects.toBeInstanceOf(sync.LogoutCloudSaveError);
        expect(h.calls).not.toContain('signOut');
        expect(loadGMItemLibrary()).toHaveLength(1);
    });

    it('a failed GM library flush rejects with a recognizable error, keeps the session and every local archive', async () => {
        h.auth.currentUser = { uid: 'u1' };
        saveGMItemLibrary([{ id: 'a', item: createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'GM item' }), createdAt: 1, updatedAt: 5 }]);
        store.saveCharacters([ch('c', '2026-01-01T00:00:00Z')], { immediate: true });
        h.serverError = new Error('offline');
        const failure = await sync.logoutAndClearLocal().then(() => null, (e: unknown) => e);
        expect(sync.isLogoutCloudSaveError(failure)).toBe(true);
        expect((failure as Error).cause).toBe(h.serverError);
        expect(h.calls).not.toContain('signOut');
        expect(loadGMItemLibrary()).toHaveLength(1);
        expect(storage.data.has('pf2e-characters')).toBe(true);
    });

    it('a failed GM monsters flush rejects with a recognizable error, keeps the session and every local archive', async () => {
        h.auth.currentUser = { uid: 'u1' };
        saveGMMonsters([{ ...createGMMonster(), id: 'm1', name: 'Goblin', updatedAt: 5 }]);
        store.saveCharacters([ch('c', '2026-01-01T00:00:00Z')], { immediate: true });
        h.setDocImpl = async (ref) => { if (ref.includes('/gmMonsters/')) throw new Error('offline'); };
        const failure = await sync.logoutAndClearLocal().then(() => null, (e: unknown) => e);
        expect(sync.isLogoutCloudSaveError(failure)).toBe(true);
        expect(h.calls).not.toContain('signOut');
        expect(loadGMMonsters().monsters).toHaveLength(1);
        expect(storage.data.has('pf2e-characters')).toBe(true);
    });

    it('logout uploads the prepared encounters before signOut, then clears them locally', async () => {
        h.auth.currentUser = { uid: 'u1' };
        const encounter = { id: 'e1', name: 'Ambush', creatures: [], hazards: [], createdAt: 1, updatedAt: 5 };
        saveGMEncounters([encounter]);
        await sync.logoutAndClearLocal();
        expect(h.docs.get('users/u1/gmEncounters/e1')).toMatchObject({ id: 'e1', deleted: false });
        expect(h.calls.indexOf('signOut')).toBeGreaterThan(-1);
        expect(storage.data.has('pf2e-gm-encounters')).toBe(false);
        expect(storage.data.has('pf2e-gm-encounter-tombstones')).toBe(false);
        expect(storage.data.has('pf2e-gm-encounter-owner')).toBe(false);
    });

    it('a failed encounters flush rejects with a recognizable error, keeps the session and the local encounters', async () => {
        h.auth.currentUser = { uid: 'u1' };
        saveGMEncounters([{ id: 'e1', name: 'Ambush', creatures: [], hazards: [], createdAt: 1, updatedAt: 5 }]);
        store.saveCharacters([ch('c', '2026-01-01T00:00:00Z')], { immediate: true });
        h.setDocImpl = async (ref) => { if (ref.includes('/gmEncounters/')) throw new Error('offline'); };
        const failure = await sync.logoutAndClearLocal().then(() => null, (e: unknown) => e);
        expect(sync.isLogoutCloudSaveError(failure)).toBe(true);
        expect(h.calls).not.toContain('signOut');
        expect(loadGMEncounters()).toHaveLength(1);
        expect(storage.data.has('pf2e-characters')).toBe(true);
    });

    describe('GM tombstones whose setDoc never settles (offline, no persistent cache)', () => {
        const neverSettles = () => new Promise<void>(() => {});
        const timers = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
        afterEach(() => { vi.useRealTimers(); });

        it('library: the logout fails in ~10 s (does not hang), keeps the session, the tombstone and the item; one setDoc per document', async () => {
            timers();
            h.auth.currentUser = { uid: 'u1' };
            const item = { id: 'a', item: createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'GM item' }), createdAt: 1, updatedAt: 5 };
            saveGMItemLibrary([item]);
            libraryCloud.notifyGMItemLibraryChanged([{ ...item, id: 'deleted' }], [item]);
            const writes: string[] = [];
            h.setDocImpl = (ref) => { writes.push(ref); return neverSettles(); };
            const logout = sync.logoutAndClearLocal().then(() => null, (e: unknown) => e);
            await vi.advanceTimersByTimeAsync(10001);
            const failure = await logout;
            expect(sync.isLogoutCloudSaveError(failure)).toBe(true);
            expect(h.calls).not.toContain('signOut');
            expect(loadGMItemLibrary()).toHaveLength(1);
            expect(storage.data.has('pf2e-gm-item-library-tombstones')).toBe(true);
            expect(writes.filter((r) => r.endsWith('/gmItemLibrary/a'))).toHaveLength(1);
        });

        it('library: a background sync with a pending write ends with an error (not in flight for ever) and a second one reuses the pending write', async () => {
            timers();
            const item = { id: 'a', item: createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'GM item' }), createdAt: 1, updatedAt: 5 };
            saveGMItemLibrary([item]);
            const writes: string[] = [];
            h.setDocImpl = (ref) => { writes.push(ref); return neverSettles(); };
            for (let i = 0; i < 2; i++) {
                const p = libraryCloud.syncGMItemLibraryWithCloud(user).then(() => null, (e: unknown) => e);
                await vi.advanceTimersByTimeAsync(10001);
                expect(await p).toMatchObject({ name: 'CloudWriteTimeoutError' });
            }
            expect(writes).toHaveLength(1);
        });

        it('monsters: the logout fails in ~10 s, keeps the session, the bestiary and its tombstone', async () => {
            timers();
            h.auth.currentUser = { uid: 'u1' };
            const monster = { ...createGMMonster(), id: 'm1', name: 'Goblin', updatedAt: 5 };
            saveGMMonsters([monster]);
            const monstersCloud = await import('./gmMonstersCloud');
            monstersCloud.notifyGMMonstersChanged([{ ...monster, id: 'gone' }, monster], [monster]);
            const writes: string[] = [];
            h.setDocImpl = (ref) => { writes.push(ref); return ref.includes('/gmMonsters/') ? neverSettles() : Promise.resolve(); };
            const logout = sync.logoutAndClearLocal().then(() => null, (e: unknown) => e);
            await vi.advanceTimersByTimeAsync(10001);
            const failure = await logout;
            expect(sync.isLogoutCloudSaveError(failure)).toBe(true);
            expect(h.calls).not.toContain('signOut');
            expect(loadGMMonsters().monsters).toHaveLength(1);
            expect(storage.data.has('pf2e-gm-monster-tombstones')).toBe(true);
            monstersCloud._resetGMMonstersSyncForTests();
        });

        it('encounters: three pending writes cost one timeout (the others are not tried), the logout fails and keeps the encounters', async () => {
            timers();
            h.auth.currentUser = { uid: 'u1' };
            saveGMEncounters([1, 2, 3].map((n) => ({ id: `e${n}`, name: `E${n}`, creatures: [], hazards: [], createdAt: 1, updatedAt: 5 })));
            const writes: string[] = [];
            h.setDocImpl = (ref) => { writes.push(ref); return neverSettles(); };
            const logout = sync.logoutAndClearLocal().then(() => null, (e: unknown) => e);
            await vi.advanceTimersByTimeAsync(10001);
            const failure = await logout;
            expect(sync.isLogoutCloudSaveError(failure)).toBe(true);
            expect(h.calls).not.toContain('signOut');
            expect(loadGMEncounters()).toHaveLength(3);
            expect(writes).toHaveLength(1);
        });
    });

    describe('logout with a failing local save', () => {
        const failWrites = () => {
            storage.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
        };

        it('refuses (not confirmed): archive, in-memory changes and session untouched', async () => {
            store.saveCharacters([ch('a', '2026-01-01T00:00:00Z')], { immediate: true });
            failWrites();
            store.upsertCharacter(ch('b', '2026-01-02T00:00:00Z'), { immediate: true }); // write fails: change only in memory
            expect(store.hasStorageSaveError()).toBe(true);
            const failure = await sync.logoutAndClearLocal().then(() => null, (e: unknown) => e);
            expect(sync.isUnsavedLocalChangesError(failure)).toBe(true);
            expect(h.calls).not.toContain('signOut');
            expect(storage.data.has('pf2e-characters')).toBe(true);
            expect(store.loadCharacters().map((c) => c.id).sort()).toEqual(['a', 'b']);
            expect(store.hasStorageSaveError()).toBe(true);
        });

        it('with discardUnsaved (user chose to leave) signs out and wipes as before', async () => {
            store.saveCharacters([ch('a', '2026-01-01T00:00:00Z')], { immediate: true });
            failWrites();
            store.upsertCharacter(ch('b', '2026-01-02T00:00:00Z'), { immediate: true });
            await sync.logoutAndClearLocal({ discardUnsaved: true });
            expect(h.calls).toContain('signOut');
            expect(storage.data.has('pf2e-characters')).toBe(false);
            expect(store.loadCharacters()).toHaveLength(0);
            expect(store.hasStorageSaveError()).toBe(false);
        });

        it('a failed non-character key (custom gear…) does not block the logout: the characters were saved', async () => {
            store.saveCharacters([ch('a', '2026-01-01T00:00:00Z')], { immediate: true });
            const original = storage.setItem;
            failWrites();
            safeSetItem('pf2e-custom-gear', '{}');
            storage.setItem = original;
            expect(hasCustomSaveError()).toBe(true);
            expect(store.hasStorageSaveError()).toBe(false);
            await sync.logoutAndClearLocal();
            expect(h.calls).toContain('signOut');
            expect(storage.data.has('pf2e-characters')).toBe(false);
        });

        it('a retry that now succeeds in the flush logs out without asking', async () => {
            store.saveCharacters([ch('a', '2026-01-01T00:00:00Z')], { immediate: true });
            const original = storage.setItem;
            failWrites();
            store.upsertCharacter(ch('b', '2026-01-02T00:00:00Z'), { immediate: true });
            expect(store.hasStorageSaveError()).toBe(true);
            storage.setItem = original; // storage works again: the logout's own flush saves
            await sync.logoutAndClearLocal();
            expect(h.calls).toContain('signOut');
            expect(storage.data.has('pf2e-characters')).toBe(false);
        });
    });

    it('a signOut failure is not reported as a cloud-save failure', async () => {
        const { signOut } = await import('firebase/auth');
        vi.mocked(signOut).mockRejectedValueOnce(new Error('network'));
        const failure = await sync.logoutAndClearLocal().then(() => null, (e: unknown) => e);
        expect(failure).toBeInstanceOf(Error);
        expect(sync.isLogoutCloudSaveError(failure)).toBe(false);
    });

    it('a failed auto-save is queued, retried on the next sync and cleared on success', async () => {
        h.setDocImpl = async () => { throw new Error('offline'); };
        store.setCloudSynchronizer({
            save: (c) => sync.saveCharacterToCloud(c, user),
            delete: (id) => sync.deleteCharacterFromCloud(id, user),
        });
        store.upsertCharacter(ch('a', '2026-01-01T00:00:00Z'), { immediate: true });
        await store.waitForCloudOps();
        expect(JSON.parse(storage.data.get('pf2e-pending-saves')!)).toEqual(['a']);

        h.setDocImpl = null;
        await sync.syncCharactersWithCloud(user);
        expect(h.docs.get('users/u1/characters/a')?.name).toBe('a');
        expect(storage.data.has('pf2e-pending-saves')).toBe(false);
    });

    it('a pending save is dropped (not resurrected) when the cloud has a newer tombstone', async () => {
        storage.data.set('pf2e-pending-saves', '["a"]');
        store.saveCharacters([ch('a', '2026-01-01T00:00:00Z')], { immediate: true });
        h.docs.set('users/u1/characters/a', { id: 'a', deleted: true, deletedAt: '2026-02-01T00:00:00Z' });
        await sync.syncCharactersWithCloud(user);
        expect(h.docs.get('users/u1/characters/a')?.deleted).toBe(true);
        expect(storage.data.has('pf2e-pending-saves')).toBe(false);
    });

    it('deleting a character clears its pending save', () => {
        store.addPendingSave('a');
        store.saveCharacters([ch('a', '2026-01-01T00:00:00Z')], { immediate: true });
        store.deleteCharacter('a');
        expect(store.getPendingSaves()).toEqual([]);
    });

    it('throttled sync: reuses the in-flight run and skips calls within the interval unless forced', async () => {
        sync._resetSyncThrottleForTests();
        let release!: () => void;
        h.pendingImpl = () => new Promise<void>((r) => { release = r; });
        const first = sync.syncCharactersThrottled(user)!;
        expect(sync.syncCharactersThrottled(user)).toBe(first);
        expect(sync.syncCharactersThrottled(user, { force: true })).toBe(first);
        release();
        await first;
        h.pendingImpl = null;
        expect(sync.syncCharactersThrottled(user)).toBeNull();
        const forced = sync.syncCharactersThrottled(user, { force: true });
        expect(forced).not.toBeNull();
        await forced;
        expect(h.calls.filter((c) => c === 'getDocsFromServer')).toHaveLength(2);
    });

    it('throttled sync runs again once the interval has elapsed', async () => {
        sync._resetSyncThrottleForTests();
        const now = vi.spyOn(Date, 'now');
        now.mockReturnValue(1_000_000);
        await sync.syncCharactersThrottled(user)!;
        now.mockReturnValue(1_000_000 + sync.BACKGROUND_SYNC_MIN_INTERVAL_MS + 1);
        const again = sync.syncCharactersThrottled(user);
        expect(again).not.toBeNull();
        await again;
        now.mockRestore();
    });
    it('a failed throttled sync does not block the next retry', async () => {
        sync._resetSyncThrottleForTests();
        h.serverError = new Error('offline');
        await expect(sync.syncCharactersThrottled(user)!).rejects.toThrow('offline');
        h.serverError = null;
        const retry = sync.syncCharactersThrottled(user);
        expect(retry).not.toBeNull();
        await retry;
    });
});
