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

    describe('QA29 quarto correttivo', () => {
        const receipt = { receivedSessionGiftIds: ['pacco'], sessionGiftCredits: ['abc'] };
        const instanceId = 'gift-abc';

        it.each([
            { quantity: 1, isContainer: true, count: 3, offlineEdit: false },
            { quantity: 2, isContainer: false, count: 2, offlineEdit: false },
            { quantity: 3, isContainer: false, count: 3, offlineEdit: true },
        ])('borsa donata da $quantity a $count contenitori, offline $offlineEdit', async ({ quantity, isContainer, count, offlineEdit }) => {
            const { emptyCustomItemForm, createCustomEquippedItem, applyCustomItemValues } = await import('../utils/customItems');
            const { containerCopies } = await import('../utils/containerCopies');
            const form = { ...emptyCustomItemForm(), name: 'Borsa', quantity, isContainer };
            const item = { ...createCustomEquippedItem(form), instanceId };
            await startSynced(base({ ...receipt, equipment: [item] }));
            const changed = applyCustomItemValues(item, { ...form, quantity: count, isContainer: true });
            const equipment = containerCopies(changed, new Set([instanceId]));
            expect(equipment).toHaveLength(count);
            if (offlineEdit) {
                offline(B, { equipment });
                await B.sync.syncCharactersWithCloud(user);
            } else await edit(B, base({ ...receipt, equipment }));
            expect(cloudChar().equipment).toHaveLength(count);
            expect(B.store.getCharacter('taren')?.equipment).toEqual(equipment);
            expect(B.store.getSheetConflict()).toBeNull();
        });

        it('vendendo 15 zaini donati su 60 ne restano 45 dopo il salvataggio', async () => {
            const { getGear } = await import('../data');
            const { buildGearEquipmentItem } = await import('../utils/sheetCharacterActions');
            const { applySale } = await import('../utils/sellItems');
            const item = { ...buildGearEquipmentItem(getGear().find(g => g.name === 'Backpack')!), quantity: 60, instanceId };
            const original = base({ ...receipt, equipment: [item], currency: money(0) });
            await startSynced(original);
            const sold = applySale(original, [{ key: instanceId, quantity: 15, mode: 'half' }]);
            expect(sold.equipment).toHaveLength(45);
            await edit(B, sold);
            expect(cloudChar().equipment).toHaveLength(45);
            expect(cloudChar().currency).toEqual(sold.currency);
            expect(B.store.getCharacter('taren')?.equipment).toEqual(sold.equipment);
        });

        it.each([true, false])('spada donata con runa contro spada buttata, runa più recente %s', async runeLast => {
            const sword = { id: 'longsword', name: 'Spada', bulk: 1, instanceId };
            const original = base({ ...receipt, equipment: [sword], currency: { ...money(0), gp: 50 } });
            const upgraded = { equipment: [{ ...sword, runes: { potencyRune: 1 } }], currency: { ...money(0), gp: 15 } };
            const removed = { equipment: [] };
            await startSynced(original);
            await edit(A, base({ ...original, ...(runeLast ? removed : upgraded) }));
            offline(B, runeLast ? upgraded : removed);
            await B.sync.syncCharactersWithCloud(user);
            expect(B.store.getSheetConflict()?.other).toMatchObject(runeLast ? removed : upgraded);
            expect(cloudChar()).toMatchObject(runeLast ? upgraded : removed);
            await on(A).sync.syncCharactersWithCloud(user);
            expect(A.store.getCharacter('taren')?.equipment).toEqual(cloudChar().equipment);
        });

        it.each([true, false])('due doni, due round scalati solo su A, B offline %s', async offlineEdit => {
            const { getEffectLibrary } = await import('../data/effectLibrary');
            const { libraryEffectCounter } = await import('../utils/compositionDuration');
            const { applyGiftToCharacter } = await import('../utils/sessionGift');
            const effectId = getEffectLibrary().find(d => d.received && !d.partOf && libraryEffectCounter(d)?.rounds === 10)!.id;
            const gift = (c: Character, id: string) => applyGiftToCharacter(c, { id, fromName: 'GM', effect: { effectId } }, '', T0);
            const first = gift(warrior(), 'g1');
            expect(first.activeEffects).toMatchObject([{ id: 'gm:g1', roundsRemaining: 10 }]);
            await startSynced(first);
            const a = gift({ ...first, activeEffects: [{ ...first.activeEffects![0], roundsRemaining: 8 }] }, 'g2');
            const b = gift(first, 'g2');
            expect(a.activeEffects?.[0].id).toBe('gm:g2');
            expect(b.activeEffects?.[0].id).toBe('gm:g1');
            await edit(A, a);
            if (offlineEdit) {
                offline(B, { activeEffects: b.activeEffects, receivedSessionGiftIds: b.receivedSessionGiftIds });
                await B.sync.syncCharactersWithCloud(user);
            } else await edit(B, { ...b, updatedAt: later });
            await on(A).sync.syncCharactersWithCloud(user);
            const expected = { activeEffects: [{ id: 'gm:g2', effectId, roundsRemaining: 10 }], receivedSessionGiftIds: ['g1', 'g2'] };
            expect(cloudChar()).toMatchObject(expected);
            for (const d of [A, B]) expect(on(d).store.getCharacter('taren')).toMatchObject(expected);
            expect(B.store.getSheetConflict()).toBeNull();
        });
    });

    describe('QA29 ter', () => {
        const lost = () => { throw Object.assign(new Error('risposta persa'), { code: 'unavailable' }); };
        function reloadB() {
            // A new document has a different Storage object with the same bytes.
            const storage = makeStorage();
            for (const [k, v] of B.storage.data) storage.setItem(k, v);
            B.storage = storage;
            on(B);
            B.sync._resetFirebaseSyncForTests();
            B.store._resetCharacterStorageForTests();
            B.store.setCloudSynchronizer({
                save: c => B.sync.saveCharacterToCloud(c, user),
                delete: id => B.sync.deleteCharacterFromCloud(id, user),
            });
        }

        for (const mode of ['automatico', 'giro']) {
            it.each([false, true])(mode + ' perde la risposta e fallisce, ricarica %s', async reload => {
                await startSynced(base({ notes: '' }));
                await edit(A, base({ notes: 'A' }));
                h.afterWrite = lost;
                if (mode === 'automatico') await edit(B, base({ notes: 'B', updatedAt: later }));
                else {
                    offline(B, { notes: 'B' });
                    await expect(B.sync.syncCharactersWithCloud(user)).rejects.toThrow('risposta persa');
                }
                expect(cloudChar().notes).toBe('B');
                expect(B.store.getPendingSaves()).toContain('taren');
                expect(B.store.getSheetConflict()).toBeNull();
                if (reload) reloadB();
                await B.sync.syncCharactersWithCloud(user);
                expect(B.store.getSheetConflict()?.other?.notes).toBe('A');
                expect(B.store.getSheetConflict()?.copies).toHaveLength(1);
                B.store.dismissSheetConflict();
                await B.sync.syncCharactersWithCloud(user);
                expect(B.store.getSheetConflict()).toBeNull();
                expect(B.store.getPendingSaves()).toEqual([]);
            });
        }

        it.each(['', 'ab'])('modifica dopo risposta persa, nota finale «%s»', async notes => {
            await startSynced(base({ notes: '' }));
            h.afterWrite = lost;
            await edit(B, base({ notes: 'a' }));
            reloadB();
            change({ notes });
            await B.store.waitForCloudOps();
            expect(cloudChar().notes).toBe(notes);
            expect(B.store.getSheetConflict()).toBeNull();
        });

        const gold = (gp: number) => ({ ...money(0), gp });
        for (const arrived of [false, true]) {
            it.each(['oggetto', 'effetto'])(`B1627, dono %s dopo spesa di 5 mo, invio arrivato ${arrived}`, async kind => {
                await startSynced(base({ currency: gold(10) }));
                if (arrived) h.afterWrite = lost;
                else h.beforeCommit = lost;
                await edit(B, base({ currency: gold(5) }));
                h.beforeCommit = undefined;
                expect(B.store.getPendingSaves()).toContain('taren');
                await on(A).sync.syncCharactersWithCloud(user);
                expect(A.store.getCharacter('taren')?.currency).toEqual(gold(arrived ? 5 : 10));
                const gift = kind === 'oggetto'
                    ? { equipment: [{ ...fighter.equipment[0], instanceId: 'gift-x' }] }
                    : { activeEffects: [{ id: 'gm:x', effectId: 'bless' }] };
                offline(A, { ...gift, receivedSessionGiftIds: ['x'] });
                await A.sync.syncCharactersWithCloud(user);
                reloadB();
                await B.sync.syncCharactersWithCloud(user);
                const expected = { ...gift, currency: gold(5), receivedSessionGiftIds: ['x'] };
                expect(cloudChar()).toMatchObject(expected);
                expect(B.store.getCharacter('taren')).toMatchObject(expected);
                expect(B.store.getSheetConflict()).toBeNull();
                await on(A).sync.syncCharactersWithCloud(user);
                expect(A.store.getCharacter('taren')).toMatchObject(expected);
                expect(A.store.getSheetConflict()).toBeNull();
            });
        }

        it.each([false, true])('B1627, rimborso di 5 mo dopo la risposta persa, B più recente %s', async newerB => {
            await startSynced(base({ currency: gold(10) }));
            h.afterWrite = lost;
            await edit(B, base({ currency: gold(5) }));
            await on(A).sync.syncCharactersWithCloud(user);
            expect(A.store.getCharacter('taren')?.currency).toEqual(gold(5));
            offline(A, { currency: gold(10), receivedSessionGiftIds: ['coin_rimborso'] });
            await A.sync.syncCharactersWithCloud(user);
            if (newerB) offline(B, { notes: 'spada', updatedAt: '2100-01-01T00:00:00.000Z' });
            await on(B).sync.syncCharactersWithCloud(user);
            expect.soft(cloudChar()).toMatchObject({ currency: gold(newerB ? 5 : 10), receivedSessionGiftIds: ['coin_rimborso'] });
            expect(B.store.getSheetConflict()?.other?.currency).toEqual(gold(newerB ? 10 : 5));
            expect(B.store.getSheetConflict()?.copies).toHaveLength(1);
            B.store.dismissSheetConflict();
            await B.sync.syncCharactersWithCloud(user);
            expect(B.store.getSheetConflict()).toBeNull();
        });

        for (const arrived of [false, true]) {
            for (const undo of [false, true]) {
                it.each([5, 15])(`monete dopo invio incerto, arrivato ${arrived}, annullato ${undo}, saldo inviato %i`, async sent => {
                    await startSynced(base({ currency: gold(10) }));
                    if (arrived) h.afterWrite = lost;
                    else h.beforeCommit = lost;
                    await edit(B, base({ currency: gold(sent) }));
                    h.beforeCommit = undefined;
                    expect(B.store.getPendingSaves()).toContain('taren');
                    if (undo) offline(B, { currency: gold(10) });

                    await on(A).sync.syncCharactersWithCloud(user);
                    const beforeGift = arrived ? sent : 10;
                    expect(A.store.getCharacter('taren')?.currency).toEqual(gold(beforeGift));
                    const gift = { currency: gold(beforeGift + 3), receivedSessionGiftIds: ['coin_premio'], sessionGiftCredits: ['premio'] };
                    offline(A, { ...gift, updatedAt: '2100-01-01T00:00:00.000Z' });
                    await A.sync.syncCharactersWithCloud(user);
                    reloadB();
                    await B.sync.syncCharactersWithCloud(user);
                    expect.soft(cloudChar()).toMatchObject(gift);
                    expect.soft(B.store.getCharacter('taren')).toMatchObject(gift);
                    expect(B.store.getSheetConflict()?.other?.currency).toEqual(gold(undo ? 10 : sent));
                    expect(B.store.getSheetConflict()?.copies).toHaveLength(1);
                    B.store.dismissSheetConflict();
                    await B.sync.syncCharactersWithCloud(user);
                    expect(B.store.getSheetConflict()).toBeNull();
                    await on(A).sync.syncCharactersWithCloud(user);
                    expect(A.store.getCharacter('taren')).toMatchObject(gift);
                });
            }
        }

        it('monete dopo invio incerto, una nota più recente su B conserva la ricevuta e offre il saldo di A', async () => {
            await startSynced(base({ currency: gold(10) }));
            h.afterWrite = lost;
            await edit(B, base({ currency: gold(5) }));
            await on(A).sync.syncCharactersWithCloud(user);
            await edit(A, base({ ...A.store.getCharacter('taren'), currency: gold(8), receivedSessionGiftIds: ['coin_premio'] }));
            on(B);
            change({ notes: 'spada', updatedAt: later });
            await B.store.waitForCloudOps();
            expect(cloudChar()).toMatchObject({ currency: gold(5), notes: 'spada', receivedSessionGiftIds: ['coin_premio'] });
            expect(B.store.getSheetConflict()?.other?.currency).toEqual(gold(8));
        });

        it('monete dopo invio incerto, A riceve il dono prima del nuovo tentativo nella stessa transazione', async () => {
            await startSynced(base({ currency: gold(10) }));
            h.lostReply = true;
            h.afterWrite = () => {
                h.docs.set(path, { ...cloudChar(), currency: gold(8), receivedSessionGiftIds: ['coin_premio'], updatedAt: later });
            };
            await edit(B, base({ currency: gold(5) }));
            expect(cloudChar().currency).toEqual(gold(8));
            expect(B.store.getSheetConflict()?.other?.currency).toEqual(gold(5));
        });

        it('senza invio incerto la spesa indipendente si somma al dono senza avviso', async () => {
            await startSynced(base({ currency: gold(10) }));
            await edit(A, base({ currency: gold(13), receivedSessionGiftIds: ['coin_premio'] }));
            offline(B, { currency: gold(5) });
            await B.sync.syncCharactersWithCloud(user);
            expect(cloudChar()).toMatchObject({ currency: gold(8), receivedSessionGiftIds: ['coin_premio'] });
            expect(B.store.getSheetConflict()).toBeNull();
        });

        it.each([false, true])('B annulla dopo la risposta persa, A riceve la scheda e cambia la stessa nota %s', async conflict => {
            await startSynced(base({ notes: '', heroPoints: 1 }));
            h.afterWrite = lost;
            await edit(B, base({ notes: 'provvisoria', heroPoints: 1 }));
            expect(B.store.getPendingSaves()).toContain('taren');
            offline(B, { notes: '' });
            await on(A).sync.syncCharactersWithCloud(user);
            expect(A.store.getCharacter('taren')?.notes).toBe('provvisoria');
            offline(A, { heroPoints: 2, ...(conflict && { notes: 'A' }), updatedAt: '2100-01-01T00:00:00.000Z' });
            await A.sync.syncCharactersWithCloud(user);
            reloadB();
            await B.sync.syncCharactersWithCloud(user);
            const expected = { notes: conflict ? 'A' : '', heroPoints: 2 };
            expect(cloudChar()).toMatchObject(expected);
            expect(B.store.getCharacter('taren')).toMatchObject(expected);
            if (conflict) expect(B.store.getSheetConflict()?.other?.notes).toBe('');
            else expect(B.store.getSheetConflict()).toBeNull();
            expect(B.store.getPendingSaves()).toEqual([]);
            B.store.dismissSheetConflict();
            await B.sync.syncCharactersWithCloud(user);
            expect(B.store.getSheetConflict()).toBeNull();
            await on(A).sync.syncCharactersWithCloud(user);
            expect(A.store.getCharacter('taren')).toMatchObject(expected);
        });

        it('B ritenta l’annullamento prima che A cambi i punti eroe, cade anche il secondo invio', async () => {
            await startSynced(base({ notes: '', heroPoints: 1 }));
            h.afterWrite = lost;
            await edit(B, base({ notes: 'provvisoria', heroPoints: 1 }));
            h.beforeCommit = lost;
            change({ notes: '' });
            await B.store.waitForCloudOps();
            h.beforeCommit = undefined;
            expect(cloudChar().notes).toBe('provvisoria');
            await on(A).sync.syncCharactersWithCloud(user);
            offline(A, { heroPoints: 2 });
            await A.sync.syncCharactersWithCloud(user);
            reloadB();
            await B.sync.syncCharactersWithCloud(user);
            expect(cloudChar()).toMatchObject({ notes: '', heroPoints: 2 });
            expect(B.store.getSheetConflict()).toBeNull();
        });

        it('risposta persa con conflitto, poi nuovo invio automatico dopo un altro errore', async () => {
            await startSynced(base({ notes: '' }));
            await edit(A, base({ notes: 'A' }));
            h.afterWrite = lost;
            await edit(B, base({ notes: 'B', updatedAt: later }));
            h.afterWrite = lost;
            change({ notes: 'BC' });
            await B.store.waitForCloudOps();
            reloadB();
            change({ notes: 'BCD' });
            await B.store.waitForCloudOps();
            expect(cloudChar().notes).toBe('BCD');
            expect(B.store.getSheetConflict()?.copies?.map(c => c.row.name)).toEqual(['Taren']);
            expect(B.store.getSheetConflict()?.other?.notes).toBe('A');
        });

        it('un nuovo errore prima del commit non perde la risposta precedente', async () => {
            await startSynced(base({ notes: '' }));
            await edit(A, base({ notes: 'A' }));
            h.afterWrite = lost;
            await edit(B, base({ notes: 'B', updatedAt: later }));
            h.beforeCommit = lost;
            change({ notes: 'BC' });
            await B.store.waitForCloudOps();
            h.beforeCommit = undefined;
            expect(cloudChar().notes).toBe('B');
            reloadB();
            await B.sync.syncCharactersWithCloud(user);
            expect(cloudChar().notes).toBe('BC');
            expect(B.store.getSheetConflict()?.copies).toHaveLength(1);
            expect(B.store.getSheetConflict()?.other?.notes).toBe('A');
        });

        it('se il server prosegue dopo la risposta persa resta recuperabile anche la nota A', async () => {
            await startSynced(base({ notes: '' }));
            await edit(A, base({ notes: 'A' }));
            h.afterWrite = lost;
            await edit(B, base({ notes: 'B', updatedAt: later }));
            h.docs.set(path, { ...cloudChar(), notes: 'C', updatedAt: '2100-01-01T00:00:00.000Z' });
            await B.sync.syncCharactersWithCloud(user);
            expect(B.store.getCharacter('taren')?.notes).toBe('C');
            expect(B.store.getSheetConflict()?.copies).toContainEqual(expect.objectContaining({
                row: expect.objectContaining({ notes: 'A' }),
            }));
        });

        it('una seconda finestra che chiude il recupero non lascia un avviso doppio nella prima', async () => {
            await startSynced(base({ notes: '' }));
            await edit(A, base({ notes: 'A' }));
            h.afterWrite = lost;
            await edit(B, base({ notes: 'B', updatedAt: later }));
            // Open a second tab on B's disk with fresh module state.
            const old = A.storage;
            try {
                A.storage = B.storage;
                on(A);
                A.store._resetCharacterStorageForTests();
                await A.sync.syncCharactersWithCloud(user);
                expect(A.store.getSheetConflict()?.other?.notes).toBe('A');
                A.store.dismissSheetConflict();
                await on(B).sync.syncCharactersWithCloud(user);
                expect(B.store.getSheetConflict()).toBeNull();
            } finally { A.storage = old; }
        });

        it('le copie resistono alla quota fino alla ripresa nella stessa pagina', async () => {
            await startSynced(base({ notes: '' }));
            await edit(A, base({ notes: 'A' }));
            h.afterWrite = lost;
            await edit(B, base({ notes: 'B', updatedAt: later }));
            const write = B.storage.setItem;
            vi.spyOn(B.storage, 'setItem').mockImplementation((k, v) => {
                if (k === 'pf2e-characters' && B.storage.getItem('pf2e-sync-unconfirmed-sheets')) {
                    throw new DOMException('pieno', 'QuotaExceededError');
                }
                write(k, v);
            });
            change({ notes: 'BC' });
            await B.store.waitForCloudOps();
            expect(cloudChar().notes).toBe('BC');
            expect(B.store.getSheetConflict()?.other?.notes).toBe('A');
        });

        const bless = (id: string) => ({ id: 'gm:' + id, effectId: 'bless' });
        it('rimozione durante il primo invio e nuovo dono con id diverso', async () => {
            await startSynced(base({ activeEffects: [] }));
            const gift = { receivedSessionGiftIds: ['x'], activeEffects: [bless('x')] };
            await edit(A, base(gift));
            on(B);
            h.afterWrite = () => { change({ activeEffects: [] }); };
            change({ ...gift, updatedAt: later, notes: 'ponte' });
            await B.store.waitForCloudOps();
            await on(A).sync.syncCharactersWithCloud(user);
            expect(A.store.getCharacter('taren')?.activeEffects).toEqual([]);
            await edit(A, base({ ...A.store.getCharacter('taren'), receivedSessionGiftIds: ['x', 'y'],
                activeEffects: [bless('y')] }));
            await on(B).sync.syncCharactersWithCloud(user);
            expect(B.store.getCharacter('taren')?.activeEffects).toEqual([bless('y')]);
        });
        for (const removedFirst of [true, false]) {
            it('effetto tolto ' + (removedFirst ? 'prima del' : 'dopo il') + ' salvataggio dell’altro dispositivo', async () => {
                await startSynced(base({ activeEffects: [], notes: '' }));
                const gift = { receivedSessionGiftIds: ['x'], activeEffects: [bless('x')], notes: 'ponte' };
                const removed = { receivedSessionGiftIds: ['x'], activeEffects: [] };
                await edit(A, base(removedFirst ? removed : gift));
                offline(B, removedFirst ? gift : removed);
                await B.sync.syncCharactersWithCloud(user);
                await on(A).sync.syncCharactersWithCloud(user);
                expect(cloudChar()).toMatchObject({ ...removed, notes: 'ponte' });
                for (const d of [A, B]) expect(on(d).store.getCharacter('taren')).toMatchObject(removed);
                offline(B, { activeEffects: [bless('y')], receivedSessionGiftIds: ['x', 'y'],
                    updatedAt: '2100-01-01T00:00:00.000Z' });
                await B.sync.syncCharactersWithCloud(user);
                expect(cloudChar().activeEffects).toEqual([bless('y')]);
            });

            it.each([0, 15])('oggetto già sincronizzato buttato o venduto per %i mr, tolto prima ' + removedFirst, async price => {
                const receipt = { receivedSessionGiftIds: ['pacco'], sessionGiftCredits: ['abc'] };
                const original = { ...receipt, equipment: [{ ...fighter.equipment[0], instanceId: 'gift-abc' }], currency: money(100) };
                await startSynced(base(original));
                const annotated = { ...original, notes: 'ponte' };
                const removed = { ...receipt, equipment: [], currency: money(100 + price) };
                await edit(A, base(removedFirst ? removed : annotated));
                offline(B, removedFirst ? annotated : removed);
                await B.sync.syncCharactersWithCloud(user);
                await on(A).sync.syncCharactersWithCloud(user);
                expect(cloudChar()).toMatchObject({ ...removed, notes: 'ponte' });
                expect(B.store.getSheetConflict()).toBeNull();
            });
        }

        it('stesse monete già spese, conserva il saldo recente e offre l’altro una volta', async () => {
            await startSynced(base({ currency: money(100) }));
            await edit(A, base({ currency: money(130), receivedSessionGiftIds: ['coin_x'] }));
            offline(B, { currency: money(100), receivedSessionGiftIds: ['coin_x'] });
            await B.sync.syncCharactersWithCloud(user);
            expect(cloudChar().currency.cp).toBe(100);
            expect(B.store.getSheetConflict()?.other?.currency.cp).toBe(130);
            B.store.dismissSheetConflict();
            await B.sync.syncCharactersWithCloud(user);
            expect(B.store.getSheetConflict()).toBeNull();
        });
    });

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
