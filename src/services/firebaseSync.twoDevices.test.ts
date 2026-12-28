import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import type { Character } from '../types';

// Two devices (PC + phone) sharing one Firestore account: each has its own localStorage and module state.
const h = vi.hoisted(() => ({ docs: new Map<string, Record<string, unknown>>() }));

vi.mock('firebase/auth', () => ({ signInWithPopup: vi.fn(), signOut: vi.fn(), onAuthStateChanged: vi.fn() }));
vi.mock('firebase/firestore', () => {
    const snapshot = (coll: string) => {
        const entries = Array.from(h.docs.entries()).filter(([k]) => k.startsWith(coll + '/'));
        return {
            forEach: (cb: (d: { id: string; data: () => Record<string, unknown> }) => void) =>
                entries.forEach(([k, v]) => cb({ id: k.split('/').pop()!, data: () => JSON.parse(JSON.stringify(v)) })),
        };
    };
    return {
        collection: (_db: unknown, ...p: string[]) => p.join('/'),
        doc: (_db: unknown, ...p: string[]) => p.join('/'),
        deleteField: () => '__DELETE__',
        serverTimestamp: () => '__TS__',
        setDoc: vi.fn(async (ref: string, data: Record<string, unknown>, opts?: { merge?: boolean }) => {
            const prev = opts?.merge ? (h.docs.get(ref) ?? {}) : {};
            h.docs.set(ref, { ...prev, ...JSON.parse(JSON.stringify(data)) });
        }),
        getDocs: vi.fn(async (coll: string) => snapshot(coll)),
        getDocFromServer: vi.fn(async (ref: string) => ({ exists: () => h.docs.has(ref), data: () => structuredClone(h.docs.get(ref)) })),
        getDocsFromServer: vi.fn(async (coll: string) => snapshot(coll)),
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
