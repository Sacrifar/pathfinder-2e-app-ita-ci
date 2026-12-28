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
        vi.stubGlobal('window', { addEventListener: () => {}, dispatchEvent: () => true });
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
            d.store._resetCharacterStorageForTests();
            d.store.setCloudSynchronizer({
                save: c => d.sync.saveCharacterToCloud(c, user),
                delete: id => d.sync.deleteCharacterFromCloud(id, user),
            });
        }
    });
    afterEach(() => { vi.unstubAllGlobals(); });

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
