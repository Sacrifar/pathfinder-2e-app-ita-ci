import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import type { Character } from '../types';
import fighter from '../../scripts/qa/fixtures/O3S4-guerriero-torcia-randello-L5.json';

// Two devices (PC + phone) sharing one Firestore account: each has its own localStorage and module state.
const h = vi.hoisted(() => ({
    docs: new Map<string, Record<string, unknown>>(),
    beforeCommit: undefined as (() => void) | undefined,
    afterWrite: undefined as (() => void) | undefined,
    afterRead: undefined as (() => Promise<void>) | undefined,
    lostReply: false,
    reads: 0,
}));

vi.mock('firebase/auth', () => ({ signInWithPopup: vi.fn(), signOut: vi.fn(), onAuthStateChanged: vi.fn() }));
vi.mock('firebase/firestore', () => {
    const snapshot = (coll: string) => {
        const entries = Array.from(h.docs.entries()).filter(([k]) => k.startsWith(coll + '/'));
        return {
            forEach: (cb: (d: { id: string; data: () => Record<string, unknown> }) => void) =>
                entries.forEach(([k, v]) => cb({ id: k.split('/').pop()!, data: () => JSON.parse(JSON.stringify(v)) })),
        };
    };
    const write = vi.fn(async (ref: string, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
        h.beforeCommit?.();
        const prev = opts?.merge ? (h.docs.get(ref) ?? {}) : {};
        h.docs.set(ref, { ...prev, ...JSON.parse(JSON.stringify(data)) });
    });
    return {
        collection: (_db: unknown, ...p: string[]) => p.join('/'),
        doc: (_db: unknown, ...p: string[]) => p.join('/'),
        deleteField: () => '__DELETE__',
        serverTimestamp: () => '__TS__',
        setDoc: write,
        runTransaction: async (_db: unknown, run: (tx: unknown) => Promise<unknown>, { maxAttempts = 5 } = {}) => {
            for (let i = 0; i < maxAttempts; i++) {
                let path = '';
                let version: unknown;
                let next: Record<string, unknown> | undefined;
                const result = await run({
                    get: async (ref: string) => {
                        h.reads++;
                        path = ref;
                        version = h.docs.get(ref);
                        return { data: () => structuredClone(version) };
                    },
                    set: (_ref: string, data: Record<string, unknown>) => { next = data; },
                });
                h.beforeCommit?.();
                if (version !== h.docs.get(path)) continue;
                if (next) {
                    await write(path, next);
                    const after = h.afterWrite;
                    h.afterWrite = undefined;
                    after?.();
                    if (h.lostReply) { h.lostReply = false; continue; }
                }
                return result;
            }
            throw new Error('contention');
        },
        getDocs: vi.fn(async (coll: string) => snapshot(coll)),
        getDocFromServer: vi.fn(async (ref: string) => ({ exists: () => h.docs.has(ref), data: () => structuredClone(h.docs.get(ref)) })),
        getDocsFromServer: vi.fn(async (coll: string) => {
            const rows = snapshot(coll);
            if (h.afterRead) await h.afterRead();
            return rows;
        }),
        waitForPendingWrites: vi.fn(async () => {}),
    };
});
vi.mock('./firebase', () => ({ auth: { currentUser: null }, db: {}, googleProvider: {} }));

const user = { uid: 'u1' } as never;
const T0 = '2026-11-03T21:50:20.240Z';
const base = (over: Record<string, unknown> = {}) => ({
    id: 'taren', name: 'Taren', updatedAt: T0,
    feats: [{ featId: 'wind-pillow', level: 1, source: 'ancestry', slotType: 'ancestry' }],
    skillIncreases: { '3': 'acrobatics', '5': 'athletics' },
    ...over,
}) as unknown as Character;
const withSwift = () => base({ feats: [...base().feats, { featId: 'swift', level: 5, source: 'ancestry', slotType: 'ancestry' }] });

function makeStorage() {
    const data = new Map<string, string>();
    return {
        data,
        getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
        setItem: (k: string, v: string) => { data.set(k, v); },
        removeItem: (k: string) => { data.delete(k); },
    };
}
type Device = {
    storage: ReturnType<typeof makeStorage>;
    store: typeof import('../utils/characterStorage');
    sync: typeof import('./firebaseSync');
};

describe('two devices sharing the cloud account', () => {
    let A: Device;
    let B: Device;
    const on = (d: Device) => { vi.stubGlobal('localStorage', d.storage); return d; };
    const cloudChar = () => h.docs.get('users/u1/characters/taren') as unknown as Character;
    const featIds = (c: Character | undefined) => (c?.feats ?? []).map(f => f.featId);

    async function makeDevice(): Promise<Device> {
        const storage = makeStorage();
        vi.stubGlobal('localStorage', storage);
        vi.resetModules();
        const sync = await import('./firebaseSync');
        const store = await import('../utils/characterStorage');
        store._resetCharacterStorageForTests();
        store.setCloudSynchronizer({
            save: c => sync.saveCharacterToCloud(c, user),
            delete: id => sync.deleteCharacterFromCloud(id, user),
        });
        return { storage, store, sync };
    }
    /** What the sheet does when it saves an edit: upsert, then let the cloud save settle. */
    async function edit(d: Device, character: Character) {
        on(d);
        const stored = d.store.upsertCharacter(character, { immediate: true });
        await d.store.waitForCloudOps();
        return stored;
    }
    async function startSynced(initial: Character) {
        on(A); A.store.saveCharacters([initial], { immediate: true });
        await A.sync.syncCharactersWithCloud(user);
        on(B);
        await B.sync.syncCharactersWithCloud(user);
    }

    const stubDom = () => {
        vi.stubGlobal('window', { addEventListener: () => {}, dispatchEvent: vi.fn(() => true) });
        vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: () => {} });
    };
    beforeAll(async () => {
        stubDom();
        A = await makeDevice();
        B = await makeDevice();
        vi.unstubAllGlobals();
    }, 120_000); // each device re-imports the app modules (slow on a cold worker)
    beforeEach(() => {
        h.docs.clear();
        h.beforeCommit = undefined;
        h.afterWrite = undefined;
        h.afterRead = undefined;
        h.lostReply = false;
        h.reads = 0;
        stubDom();
        for (const d of [A, B]) {
            d.storage.data.clear();
            d.sync._resetFirebaseSyncForTests();
            d.store._resetCharacterStorageForTests();
            d.store.setCloudSynchronizer({
                save: c => d.sync.saveCharacterToCloud(c, user),
                delete: id => d.sync.deleteCharacterFromCloud(id, user),
            });
        }
    });
    afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

    const pet = { id: 'lupo', name: 'Lupo', type: 'animal-companion', data: { type: 'animal-companion', companionType: 'wolf' } };
    const money = (cp: number) => ({ cp, sp: 0, gp: 0, pp: 0 });
    const later = '2099-01-02T00:00:00.000Z';
    const offline = (d: Device, fields: Record<string, unknown>) => {
        on(d);
        d.store.saveCharacters([{ ...d.store.getCharacter('taren')!, updatedAt: later, ...fields }], { immediate: true });
        d.store.addPendingSave('taren');
    };

    const path = 'users/u1/characters/taren';
    const change = (fields: Record<string, unknown>) =>
        B.store.upsertCharacter({ ...B.store.getCharacter('taren')!, ...fields }, { immediate: true });

    describe('QA29 bis', () => {
        const hp = (current: number) => ({ hitPoints: { current, max: 68, temp: 0 } });
        for (const mode of ['automatico', 'riconnessione']) {
            it.each([
                ['punti eroe', { heroPoints: 1 }, { heroPoints: 3 }],
                ['PF', hp(68), hp(50)],
                ['acquisto', { equipment: [] }, { equipment: [fighter.equipment[0]] }],
                ['nota', { notes: '' }, { notes: 'a' }],
            ] as const)(mode + ' conserva annullamento di %s durante la risposta', async (_, original, first) => {
                await startSynced(base({ ...original }));
                h.afterWrite = () => { change(original); };
                if (mode === 'automatico') change(first);
                else {
                    offline(B, first);
                    await B.sync.syncCharactersWithCloud(user);
                }
                await B.store.waitForCloudOps();
                expect(B.store.getCharacter('taren')).toMatchObject(original);
                expect(cloudChar()).toMatchObject(original);
                expect(B.store.getSheetConflict()).toBeNull();
                expect(B.store.getPendingSaves()).toEqual([]);
                await on(A).sync.syncCharactersWithCloud(user);
                expect(A.store.getCharacter('taren')).toMatchObject(original);
            });
        }

        it('tre modifiche durante la risposta non sono altri dispositivi', async () => {
            await startSynced(base({ notes: '' }));
            h.afterWrite = () => { for (const notes of ['ab', 'abc', 'abcd']) change({ notes }); };
            change({ notes: 'a' });
            await B.store.waitForCloudOps();
            expect(cloudChar().notes).toBe('abcd');
            expect(B.store.getSheetConflict()).toBeNull();
        });

        it('il rifiuto della prima scrittura non conferma il suo valore', async () => {
            await startSynced(base({ notes: '' }));
            const { setDoc } = await import('firebase/firestore');
            vi.mocked(setDoc).mockImplementationOnce(async () => {
                change({ notes: 'ab' });
                throw Object.assign(new Error('denied'), { code: 'permission-denied' });
            });
            change({ notes: 'a' });
            await B.store.waitForCloudOps();
            expect(cloudChar().notes).toBe('ab');
            expect(B.store.getSheetConflict()).toBeNull();
        });

        it.each([false, true])('altra modifica reale durante la risposta, conflitto %s', async conflict => {
            await startSynced(base({ notes: '', heroPoints: 1 }));
            h.afterWrite = () => {
                h.docs.set(path, { ...cloudChar(), heroPoints: 3, notes: conflict ? 'altra' : 'a', updatedAt: later });
                change({ notes: 'ab', updatedAt: later });
            };
            change({ notes: 'a' });
            await B.store.waitForCloudOps();
            expect(cloudChar()).toMatchObject({ notes: 'ab', heroPoints: 3 });
            if (conflict) expect(B.store.getSheetConflict()?.other?.notes).toBe('altra');
            else expect(B.store.getSheetConflict()).toBeNull();
        });

        it('risposta persa dopo il commit mantiene una sola copia alternativa', async () => {
            await startSynced(base());
            await edit(A, base({ notes: 'altra' }));
            offline(B, { notes: 'mia' });
            h.lostReply = true;
            await B.sync.syncCharactersWithCloud(user);
            expect(cloudChar().notes).toBe('mia');
            expect(B.store.getSheetConflict()?.other?.notes).toBe('altra');
            B.store.dismissSheetConflict();
            expect(B.store.getSheetConflict()).toBeNull();
        });

        it('la cancellazione supera la data futura già vista anche sull’altro dispositivo', async () => {
            await startSynced(base({ updatedAt: later }));
            B.store.deleteCharacter('taren');
            await B.store.waitForCloudOps();
            expect(h.docs.get(path)).toMatchObject({ deleted: true, deletedAt: '2099-01-02T00:00:00.001Z' });
            await on(A).sync.syncCharactersWithCloud(user);
            await on(B).sync.syncCharactersWithCloud(user);
            expect(A.storage.getItem('pf2e-characters')).toBe('[]');
            expect(B.store.getCharacter('taren')).toBeUndefined();
        });

        it('la cancellazione superata resta in coda finché si recupera la modifica successiva', async () => {
            await startSynced(base());
            h.docs.set(path, { ...cloudChar(), updatedAt: later, notes: 'dopo' });
            B.store.deleteCharacter('taren');
            await B.store.waitForCloudOps();
            expect(B.store.getPendingDeletes()).toEqual(['taren']);
            await B.sync.syncCharactersWithCloud(user);
            expect(B.store.getCharacter('taren')?.notes).toBe('dopo');
            expect(B.store.getPendingDeletes()).toEqual([]);
        });

        it.each(['scartata', 'prima del primo giro', 'esclusa'])('nessun conflitto con base %s e modifica solo locale', async mode => {
            const initial = base({ notes: mode === 'esclusa' ? 'a'.repeat(20_000) : 'a' });
            if (mode === 'prima del primo giro') {
                on(B).store.saveCharacters([initial], { immediate: true });
                h.docs.set(path, { ...initial });
            } else if (mode === 'esclusa') {
                const rows = Array.from({ length: 19 }, (_, i) => base({ id: String(i), notes: 'a'.repeat(20_000) }));
                on(B).store.saveCharacters([initial, ...rows], { immediate: true });
                await B.sync.syncCharactersWithCloud(user);
                expect(B.storage.getItem('pf2e-sync-base-characters')).not.toContain('"id":"taren"');
            } else {
                await startSynced(initial);
                B.storage.removeItem('pf2e-sync-base-characters');
            }
            change({ notes: 'ab' });
            await B.store.waitForCloudOps();
            expect(cloudChar().notes).toBe('ab');
            expect(B.store.getSheetConflict()).toBeNull();
        });

        it('una lapide confermata in ritardo non cancella la coda di un ripristino', async () => {
            await startSynced(base());
            h.afterWrite = () => {
                B.store.saveCharacters([base({ updatedAt: later, notes: 'ripristino' })], { immediate: true });
                B.store.addPendingSave('taren');
            };
            B.store.deleteCharacter('taren');
            await B.store.waitForCloudOps();
            expect(B.store.getPendingSaves()).toEqual(['taren']);
            await B.sync.syncCharactersWithCloud(user);
            expect(cloudChar().notes).toBe('ripristino');
        });

        it('un invio già fuso prima della nuova modifica non perde i dati remoti', async () => {
            await startSynced(base({ notes: '', heroPoints: 1 }));
            await edit(A, base({ notes: '', heroPoints: 3 }));
            on(B);
            h.afterWrite = () => { change({ notes: '' }); };
            change({ notes: 'a', updatedAt: later });
            await B.store.waitForCloudOps();
            expect(cloudChar()).toMatchObject({ notes: '', heroPoints: 3 });
            expect(B.store.getSheetConflict()).toBeNull();
        });

        it('una lettura della raccolta già partita non ripristina la scheda eliminata durante la risposta', async () => {
            await startSynced(base());
            h.afterRead = async () => {
                B.store.deleteCharacter('taren');
                await B.store.waitForCloudOps();
            };
            await B.sync.syncCharactersWithCloud(user);
            expect(h.docs.get(path)?.deleted).toBe(true);
            expect(B.store.getCharacter('taren')).toBeUndefined();
        });

        it('nessun conflitto se la scrittura locale stessa libera la base per quota', async () => {
            await startSynced(base({ notes: 'a' }));
            const set = B.storage.setItem;
            vi.spyOn(B.storage, 'setItem').mockImplementation((k, v) => {
                if (k === 'pf2e-characters' && B.storage.data.has('pf2e-sync-base-characters')) {
                    throw Object.assign(new Error(), { name: 'QuotaExceededError' });
                }
                set(k, v);
            });
            change({ notes: 'ab' });
            await B.store.waitForCloudOps();
            expect(cloudChar().notes).toBe('ab');
            expect(B.store.getSheetConflict()).toBeNull();
        });

        it('due doni di Benedizione lasciano una voce attiva con entrambe le ricevute', async () => {
            const gift = (id: string) => ({ activeEffects: [{ id: 'gm:' + id, effectId: 'bless', rank: 1 }], receivedSessionGiftIds: [id] });
            await startSynced(base({ activeEffects: [] }));
            await edit(A, base(gift('a')));
            offline(B, gift('b'));
            await B.sync.syncCharactersWithCloud(user);
            expect(cloudChar().activeEffects).toHaveLength(1);
            expect(cloudChar().receivedSessionGiftIds?.slice().sort()).toEqual(['a', 'b']);
            expect(B.store.getSheetConflict()).toBeNull();
        });
    });

    const concurrent = (fields: Record<string, unknown>) => {
        h.beforeCommit = () => {
            h.beforeCommit = undefined;
            h.docs.set(path, { ...cloudChar(), ...fields });
        };
    };
    it('rilegge la quinta scheda dopo la prima scrittura del lotto', async () => {
        on(B);
        const rows = Array.from({ length: 6 }, (_, i) => base({ id: i === 4 ? 'taren' : String(i), heroPoints: 1 }));
        B.store.saveCharacters(rows, { immediate: true });
        await B.sync.syncCharactersWithCloud(user);
        B.store.saveCharacters(rows.map(c => ({ ...c, notes: 'ponte', updatedAt: later })), { immediate: true });
        rows.forEach(c => B.store.addPendingSave(c.id));
        concurrent({ heroPoints: 3, updatedAt: '2099-01-01' });
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar()).toMatchObject({ heroPoints: 3, notes: 'ponte' });
        expect(B.store.getCharacter('taren')).toMatchObject({ heroPoints: 3, notes: 'ponte' });
    });

    it('una cancellazione durante il commit vince sul salvataggio in coda', async () => {
        await startSynced(base());
        offline(B, { notes: 'ponte' });
        concurrent({ deleted: true, deletedAt: '2100-01-01' });
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar()).toMatchObject({ deleted: true });
        expect(B.store.getCharacter('taren')).toBeUndefined();
    });

    it('la lapide ricontrolla una modifica successiva durante il commit', async () => {
        await startSynced(base());
        concurrent({ updatedAt: '2100-01-01', notes: 'ripristino' });
        await B.sync.deleteCharacterFromCloud('taren', user, later);
        expect(cloudChar().notes).toBe('ripristino');
    });

    it('a quota piena libera le basi prima di perdere il salvataggio offline', async () => {
        await startSynced(base());
        const set = B.storage.setItem;
        const key = 'pf2e-sync-base-characters';
        vi.spyOn(B.storage, 'setItem').mockImplementation((k, v) => {
            if (k === 'pf2e-characters' && B.storage.data.has(key)) throw Object.assign(new Error(), { name: 'QuotaExceededError' });
            set(k, v);
        });
        offline(B, { notes: 'nuova' });
        expect(JSON.parse(B.storage.getItem('pf2e-characters')!)[0].notes).toBe('nuova');
    });

    it('10 salvataggi automatici e 5 giri a vuoto non riscrivono una base invariata', async () => {
        await startSynced(base());
        const { getDocsFromServer, setDoc } = await import('firebase/firestore');
        vi.clearAllMocks();
        h.reads = 0;
        for (let i = 0; i < 10; i++) await edit(B, base({ notes: String(i) }));
        expect([h.reads, vi.mocked(setDoc).mock.calls.length]).toEqual([10, 10]);
        const saves = vi.spyOn(B.storage, 'setItem');
        for (let i = 0; i < 5; i++) await B.sync.syncCharactersWithCloud(user);
        expect([h.reads, vi.mocked(setDoc).mock.calls.length, vi.mocked(getDocsFromServer).mock.calls.length]).toEqual([10, 10, 5]);
        expect(saves.mock.calls.filter(([key]) => key.startsWith('pf2e-sync-base'))).toHaveLength(0);
    });

    it('il riordino delle chiavi sul server non riscrive la base dopo un salvataggio', async () => {
        await startSynced(base());
        await edit(B, base({ notes: 'ponte' }));
        const saves = vi.spyOn(B.storage, 'setItem');
        h.docs.set(path, Object.fromEntries(Object.entries(cloudChar()).reverse()));
        await B.sync.syncCharactersWithCloud(user);
        expect(saves.mock.calls.filter(([key]) => key.startsWith('pf2e-sync-base'))).toHaveLength(0);
    });

    it('venti schede oltre il limite non fanno ruotare le basi in cinque giri a vuoto', async () => {
        on(B);
        const rows = Array.from({ length: 20 }, (_, i) => base({ id: String(i), notes: 'a'.repeat(20_000) }));
        B.store.saveCharacters(rows, { immediate: true });
        await B.sync.syncCharactersWithCloud(user);
        const saves = vi.spyOn(B.storage, 'setItem');
        for (let i = 0; i < 5; i++) await B.sync.syncCharactersWithCloud(user);
        expect(saves.mock.calls.filter(([key]) => key.startsWith('pf2e-sync-base'))).toHaveLength(0);
        expect(B.store.getSheetConflict()).toBeNull();
    });

    it('senza base e senza coda la modifica remota non è un conflitto', async () => {
        await startSynced(base());
        await edit(A, base({ notes: 'altrove' }));
        B.storage.removeItem('pf2e-sync-base-characters');
        await on(B).sync.syncCharactersWithCloud(user);
        expect(B.store.getCharacter('taren')?.notes).toBe('altrove');
        expect(B.store.getSheetConflict()).toBeNull();
    });

    it('cinque rifiuti e una conferma producono un solo avviso', async () => {
        await startSynced(base());
        await edit(A, base({ notes: 'prima' }));
        offline(B, { notes: 'seconda' });
        const { setDoc } = await import('firebase/firestore');
        for (let i = 0; i < 5; i++) {
            vi.mocked(setDoc).mockRejectedValueOnce(Object.assign(new Error('invalid'), { code: 'invalid-argument' }));
            await B.sync.syncCharactersWithCloud(user);
        }
        await B.sync.syncCharactersWithCloud(user);
        expect(B.store.getSheetConflict()?.other?.notes).toBe('prima');
        B.store.dismissSheetConflict();
        expect(B.store.getSheetConflict()).toBeNull();
    });

    it('dono comune e spesa: il saldo incerto richiede il recupero del secondo portamonete', async () => {
        await startSynced(base({ currency: money(100) }));
        await edit(A, base({ currency: money(110), receivedSessionGiftIds: ['coin_x'], notes: 'corda' }));
        offline(B, { currency: money(180), receivedSessionGiftIds: ['coin_x', 'coin_y'] });
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar().notes).toBe('corda');
        expect(B.store.getSheetConflict()?.other?.currency.cp).toBe(110);
        expect(cloudChar().receivedSessionGiftIds).toContain('coin_y');
    });

    it('se il saldo con più ricevute è quello vecchio si può recuperare la spesa recente', async () => {
        await startSynced(base({ currency: money(100) }));
        await edit(A, base({ currency: money(180), receivedSessionGiftIds: ['coin_x', 'coin_y'] }));
        offline(B, { currency: money(110), receivedSessionGiftIds: ['coin_x'], notes: 'corda' });
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar().currency.cp).toBe(180);
        expect(B.store.getSheetConflict()?.other?.currency.cp).toBe(110);
    });

    it('spesa e nota in conflitto su lati opposti restano entrambe recuperabili', async () => {
        await startSynced(base({ currency: money(100) }));
        await edit(A, base({ currency: money(180), receivedSessionGiftIds: ['coin_x', 'coin_y'], notes: 'ponte' }));
        offline(B, { currency: money(110), receivedSessionGiftIds: ['coin_x'], notes: 'corda' });
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar()).toMatchObject({ currency: money(180), notes: 'corda' });
        const copies = B.store.getSheetConflict()?.copies;
        expect(copies).toEqual(expect.arrayContaining([
            expect.objectContaining({ row: expect.objectContaining({ currency: money(110) }) }),
            expect.objectContaining({ row: expect.objectContaining({ notes: 'ponte' }) }),
        ]));
        B.store.dismissSheetConflict();
        expect(B.store.getSheetConflict()).toBeNull();
    });

    it('un effetto comune non annulla la spesa fatta su un solo dispositivo', async () => {
        await startSynced(base({ currency: money(100) }));
        const gift = { receivedSessionGiftIds: ['x'], activeEffects: [{ id: 'gm:x', effectId: 'bless' }] };
        await edit(A, base({ ...gift, currency: money(80) }));
        offline(B, { ...gift, notes: 'corda' });
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar()).toMatchObject({ ...gift, currency: money(80), notes: 'corda' });
        expect(B.store.getSheetConflict()).toBeNull();
    });

    it('due oggetti e due effetti donati restano insieme alla quantità modificata', async () => {
        const old = { ...fighter.equipment[0], quantity: 1 };
        const a = { ...old, instanceId: 'regalo-a' };
        const b = { ...old, instanceId: 'regalo-b' };
        await startSynced(base({ equipment: [old] }));
        await edit(A, base({ equipment: [old, a], activeEffects: [{ id: 'gm:x', effectId: 'bless' }], receivedSessionGiftIds: ['a', 'x'] }));
        offline(B, { equipment: [{ ...old, quantity: 2 }, b], activeEffects: [{ id: 'gm:y', effectId: 'haste' }], receivedSessionGiftIds: ['b', 'y'] });
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar().equipment.map(x => x.instanceId).sort()).toEqual([old.instanceId, a.instanceId, b.instanceId].sort());
        expect(cloudChar().equipment[0].quantity).toBe(2);
        expect(cloudChar().activeEffects?.map(x => x.id).sort()).toEqual(['gm:x', 'gm:y']);
        expect(cloudChar().receivedSessionGiftIds?.slice().sort()).toEqual(['a', 'b', 'x', 'y']);
        expect(B.store.getSheetConflict()).toBeNull();
    });

    it('lo stesso oggetto consegnato su due dispositivi compare una volta', async () => {
        const pg = warrior();
        await startSynced(pg);
        vi.stubGlobal('CustomEvent', class extends Event {});
        await (await import('../data/gameDataLoader')).loadGameData();
        const { receiveSessionGift } = await import('./sessionGiftDelivery');
        const gift = { id: 'pacco-1', item: pg.equipment[1], fromName: 'GM' };
        B.store.setCloudSynchronizer(null);
        const first = receiveSessionGift('taren', gift, 'u1')!;
        B.store.saveCharacters([pg], { immediate: true });
        const second = receiveSessionGift('taren', gift, 'u1')!;
        B.store.saveCharacters([{ ...second, notes: 'ponte', updatedAt: later }], { immediate: true });
        B.store.addPendingSave('taren');
        await edit(A, first);
        await on(B).sync.syncCharactersWithCloud(user);
        expect(cloudChar().equipment).toHaveLength(pg.equipment.length + 1);
    });

    it('un dono nello zaino resta quando cambia solo lo scudo impugnato', async () => {
        const shield = { id: 'scudo', instanceId: 'difesa', quantity: 1 };
        const original = base({ equipment: [shield] });
        await startSynced(original);
        await edit(A, { ...original, equipment: [...original.equipment, { ...original.equipment[0], instanceId: 'regalo' }],
            receivedSessionGiftIds: ['dono'] });
        offline(B, { equippedShield: 'scudo', equippedShieldInstanceId: 'difesa' });
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar().equipment.map(x => x.instanceId)).toContain('regalo');
        expect(cloudChar().receivedSessionGiftIds).toContain('dono');
        expect(B.store.getSheetConflict()).toBeNull();
    });

    const warrior = () => ({ ...fighter, id: 'taren', updatedAt: T0 }) as unknown as Character;
    it('livello e Robustezza ricalcolano i PF senza segnalare conflitti', async () => {
        const { prepareCharacterUpdate } = await import('../utils/characterUpdate');
        const pg = prepareCharacterUpdate(warrior());
        await startSynced(pg);
        await edit(A, prepareCharacterUpdate({ ...pg, level: 6 }));
        offline(B, { ...prepareCharacterUpdate({ ...pg, feats: [...pg.feats, { featId: 'toughness', level: 3, source: 'general', slotType: 'general' }] }), updatedAt: later });
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar()).toMatchObject({ level: 6, hitPoints: { max: 86, current: 86 } });
        expect(B.store.getSheetConflict()).toBeNull();
    });

    it('inventario storico normalizzato da entrambe le parti: acquisto e nota restano', async () => {
        const { prepareStoredCharacter } = await import('../utils/prepareStoredCharacter');
        const old = warrior();
        old.equipment = old.equipment.map(({ instanceId: _, ...item }) => item);
        await startSynced(old);
        const a = prepareStoredCharacter(structuredClone(old));
        const b = prepareStoredCharacter(structuredClone(old));
        await edit(A, { ...a, equipment: [...a.equipment, { ...a.equipment[1], instanceId: 'acquisto' }] });
        offline(B, { ...b, notes: 'ponte', updatedAt: later });
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar().equipment.map(x => x.instanceId)).toContain('acquisto');
        expect(cloudChar().notes).toBe('ponte');
        expect(B.store.getSheetConflict()).toBeNull();
    });

    it('QA29 automatico: A aggiunge il compagno, B scrive la nota a scheda aperta', async () => {
        await startSynced(base());
        await edit(A, base({ pets: [pet] }));
        expect(cloudChar().pets).toEqual([pet]);
        await edit(B, base({ notes: 'ponte' }));
        expect(cloudChar()).toMatchObject({ pets: [pet], notes: 'ponte' });
        expect(B.store.getCharacter('taren')).toMatchObject({ pets: [pet], notes: 'ponte' });
        expect(window.dispatchEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'pf2e-characters-synced' }));
    });

    it('QA29 manuale: dopo il riavvio restano 8 mr, due ricevute, compagno e nota senza rimbalzi', async () => {
        await startSynced(base({ currency: money(0) }));
        const gifts = { currency: money(8), receivedSessionGiftIds: ['a', 'b'], sessionGiftCredits: ['x', 'y'], pets: [pet] };
        await edit(A, base(gifts));
        expect(cloudChar()).toMatchObject(gifts);
        offline(B, { notes: 'ponte' });
        B.sync._resetFirebaseSyncForTests();
        B.store._resetCharacterStorageForTests();
        await B.sync.syncCharactersWithCloud(user);
        const expected = { ...gifts, notes: 'ponte' };
        expect(B.store.getCharacter('taren')).toMatchObject(expected);
        expect(cloudChar()).toMatchObject(expected);
        for (const d of [A, B, A]) {
            const result = await on(d).sync.syncCharactersWithCloud(user);
            expect(result.uploaded).toBe(0);
            expect(d.store.getCharacter('taren')).toMatchObject(expected);
            expect(d.store.getPendingSaves()).toEqual([]);
        }
    });

    it('QA29 conflitto sulla nota: vince la recente, conserva il compagno e avvisa', async () => {
        await startSynced(base());
        await edit(A, base({ pets: [pet], notes: 'prima' }));
        expect(cloudChar().pets).toEqual([pet]);
        offline(B, { notes: 'ultima' });
        await B.sync.syncCharactersWithCloud(user);
        expect(B.store.getSheetConflict()?.name).toBe('Taren');
        expect(cloudChar()).toMatchObject({ pets: [pet], notes: 'ultima' });
    });

    it('QA29 senza base: conserva la più recente e avvisa, anche a quota esaurita per la base', async () => {
        const set = B.storage.setItem;
        vi.spyOn(B.storage, 'setItem').mockImplementation((key, value) => {
            if (key !== 'pf2e-characters' && !key.startsWith('pf2e-pending')) throw new Error('quota');
            set(key, value);
        });
        await startSynced(base());
        await edit(A, base({ pets: [pet] }));
        expect(cloudChar().pets).toEqual([pet]);
        offline(B, { notes: 'ultima' });
        await B.sync.syncCharactersWithCloud(user);
        expect(B.store.getSheetConflict()?.name).toBe('Taren');
        expect(cloudChar().notes).toBe('ultima');
        expect(cloudChar().pets).toBeUndefined();
    });

    it('QA29 una lapide successiva batte anche un salvataggio automatico ritardato', async () => {
        await startSynced(base());
        await on(A).sync.deleteCharacterFromCloud('taren', user, later);
        await edit(B, base({ notes: 'prima' }));
        expect(cloudChar()).toMatchObject({ deleted: true });
        expect(B.store.getCharacter('taren')).toBeUndefined();
        await B.sync.syncCharactersWithCloud(user);
        expect(B.store.getCharacter('taren')).toBeUndefined();
        expect(B.storage.data.get('pf2e-sync-base-characters')).toBeUndefined();
    });

    it('QA29 due aggiunte su scheda storica senza pets e date uguali', async () => {
        await startSynced(base());
        offline(A, { pets: [pet] });
        await A.sync.syncCharactersWithCloud(user);
        offline(B, { pets: [{ ...pet, id: 'orso', name: 'Orso' }] });
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar().pets.map(p => p.id).sort()).toEqual(['lupo', 'orso']);
        expect(B.store.getSheetConflict()).toBeNull();
    });

    it('QA29 la base di un altro account non vale per lo stesso id', async () => {
        await startSynced(base());
        const second = { uid: 'u2' } as never;
        h.docs.set('users/u2/characters/taren', { ...base(), pets: [pet], updatedAt: '2027-01-01' });
        offline(B, { notes: 'nuovo account' });
        await B.sync.syncCharactersWithCloud(second);
        expect(B.store.getCharacter('taren')?.pets).toBeUndefined();
        expect(B.store.getSheetConflict()?.other?.pets).toEqual([pet]);
        B.store.clearLocalCharacters({ ownerUid: 'u2' });
        expect(B.store.getSheetConflict()).toBeNull();
        expect(B.storage.data.has('pf2e-sync-base-characters')).toBe(false);
    });

    it('QA29 un invio rifiutato non avanza la base, il tentativo successivo mantiene i due contributi', async () => {
        await startSynced(base());
        await edit(A, base({ pets: [pet] }));
        offline(B, { notes: 'ponte' });
        const confirmed = B.storage.data.get('pf2e-sync-base-characters');
        const { setDoc } = await import('firebase/firestore');
        vi.mocked(setDoc).mockRejectedValueOnce(Object.assign(new Error('invalid'), { code: 'invalid-argument' }));
        expect((await B.sync.syncCharactersWithCloud(user)).rejectedIds).toEqual(['taren']);
        expect(B.storage.data.get('pf2e-sync-base-characters')).toBe(confirmed);
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar()).toMatchObject({ pets: [pet], notes: 'ponte' });
    });

    it('QA29 doni distinti sui due dispositivi e riconsegna dello stesso dono', async () => {
        await startSynced(base({ currency: money(0) }));
        await edit(A, base({ currency: money(3), receivedSessionGiftIds: ['a'], sessionGiftCredits: ['x'] }));
        offline(B, { currency: money(5), receivedSessionGiftIds: ['b'], sessionGiftCredits: ['y'] });
        await B.sync.syncCharactersWithCloud(user);
        expect(cloudChar().currency).toEqual(money(8));
        expect(cloudChar().receivedSessionGiftIds?.slice().sort()).toEqual(['a', 'b']);
        expect(cloudChar().sessionGiftCredits?.slice().sort()).toEqual(['x', 'y']);
        offline(A, { currency: money(8), receivedSessionGiftIds: ['a', 'b'], sessionGiftCredits: ['x', 'y'], notes: 'secondo' });
        await A.sync.syncCharactersWithCloud(user);
        expect(cloudChar().currency).toEqual(money(8));
        expect(cloudChar().receivedSessionGiftIds?.slice().sort()).toEqual(['a', 'b']);
    });

    it('A adds Swift and saves: the older copy on B opens and syncs without losing it nor uploading itself', async () => {
        await startSynced(base());
        expect(featIds(B.store.getCharacter('taren'))).not.toContain('swift');

        await edit(A, withSwift());
        expect(featIds(cloudChar())).toContain('swift');
        const cloudStamp = cloudChar().updatedAt;
        expect(new Date(cloudStamp).getTime()).toBeGreaterThan(new Date(T0).getTime());

        // B opens the sheet: silent save of an identical character, no bump and nothing uploaded
        on(B);
        const opened = B.store.upsertCharacter({ ...B.store.getCharacter('taren')! }, { silent: true });
        expect(opened.updatedAt).toBe(T0);
        await B.store.waitForCloudOps();
        expect(featIds(cloudChar())).toContain('swift');

        // ... and its sync downloads A's newer copy
        const res = await B.sync.syncCharactersWithCloud(user);
        expect(res.downloaded).toBe(1);
        expect(res.uploaded).toBe(0);
        expect(featIds(B.store.getCharacter('taren'))).toContain('swift');
        expect(B.store.getCharacter('taren')?.updatedAt).toBe(cloudStamp);
        expect(featIds(cloudChar())).toContain('swift');
    });

    it('opening a sheet without changes does not change updatedAt and does not write to the cloud', async () => {
        on(A); A.store.saveCharacters([withSwift()], { immediate: true });
        await A.sync.syncCharactersWithCloud(user);
        const before = cloudChar();
        await edit(A, { ...A.store.getCharacter('taren')! }); // same content, e.g. a recalculation that changed nothing
        on(A);
        expect(A.store.getCharacter('taren')?.updatedAt).toBe(T0);
        expect(cloudChar().updatedAt).toBe(before.updatedAt);
    });

    it("B edits after catching up: A's Swift survives and A receives B's edit", async () => {
        await startSynced(base());
        await edit(A, withSwift());
        on(B); await B.sync.syncCharactersWithCloud(user);
        await edit(B, { ...B.store.getCharacter('taren')!, name: 'Taren Voss' });
        expect(featIds(cloudChar())).toContain('swift');
        expect(cloudChar().name).toBe('Taren Voss');
        on(A);
        const res = await A.sync.syncCharactersWithCloud(user);
        expect(res.downloaded).toBe(1);
        expect(A.store.getCharacter('taren')?.name).toBe('Taren Voss');
        expect(featIds(A.store.getCharacter('taren'))).toContain('swift');
    });

    it('a later edit on the older copy wins (last real edit wins, never a mere open)', async () => {
        await startSynced(base());
        await edit(A, withSwift());
        await edit(B, { ...B.store.getCharacter('taren')!, name: 'Later' });
        expect(cloudChar().name).toBe('Later');
    });

    it('a removed map key (skill increase) disappears from the cloud copy too', async () => {
        await startSynced(base());
        await edit(A, base({ skillIncreases: { '3': 'acrobatics' } }));
        expect(cloudChar().skillIncreases).toEqual({ '3': 'acrobatics' });
        on(B);
        await B.sync.syncCharactersWithCloud(user);
        expect(B.store.getCharacter('taren')?.skillIncreases).toEqual({ '3': 'acrobatics' });
    });

    it('legacy copies with the same updatedAt but different content are reported, neither overwritten', async () => {
        on(A); A.store.saveCharacters([withSwift()], { immediate: true });
        await A.sync.syncCharactersWithCloud(user);
        on(B); B.store.saveCharacters([base()], { immediate: true });
        const res = await B.sync.syncCharactersWithCloud(user);
        expect(res.conflicts).toEqual(['taren']);
        expect(res.uploaded).toBe(0);
        expect(res.downloaded).toBe(0);
        expect(featIds(B.store.getCharacter('taren'))).not.toContain('swift');
        expect(featIds(cloudChar())).toContain('swift');
    });
});
