import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../types';

const fb = vi.hoisted(() => ({
    auth: { currentUser: { uid: 'owner' } as { uid: string } | null },
    setDoc: vi.fn<(ref: string, data: Record<string, unknown>) => Promise<void>>(),
    getDocFromServer: vi.fn<(ref: string) => Promise<{ exists: () => boolean; data: () => Record<string, unknown> }>>(),
    deleteDoc: vi.fn<(ref: unknown) => Promise<void>>(),
    getDocs: vi.fn<(q: unknown) => Promise<{ docs: { ref: string; data: () => Record<string, unknown> }[] }>>(),
}));
vi.mock('./firebase', () => ({ auth: fb.auth, db: {} }));
vi.mock('firebase/firestore', () => {
    class Timestamp {
        constructor(private readonly ms: number) {}
        static fromDate(d: Date) { return new Timestamp(d.getTime()); }
        toMillis() { return this.ms; }
    }
    return {
        Timestamp,
        serverTimestamp: () => 'server-time',
        doc: (_db: unknown, ...path: string[]) => path.join('/'),
        collection: (_db: unknown, name: string) => ({ collection: name }),
        where: (field: string, op: string, value: unknown) => ({ where: [field, op, value] }),
        limit: (n: number) => ({ limit: n }),
        query: (...parts: unknown[]) => ({ query: parts }),
        setDoc: fb.setDoc, getDocFromServer: fb.getDocFromServer, deleteDoc: fb.deleteDoc, getDocs: fb.getDocs,
    };
});

// No vi.resetModules() here on purpose: with isolate:false a reset forces any later file that imports the REAL
// services/firebase.ts (e.g. gmMonsterStorage.test) to evaluate it a second time in the same worker, and
// initializeFirestore() then throws "already been called with different options". Nothing else loads shareCloud, so
// the first import below is evaluated fresh with the mocks above.
let cloud: typeof import('./shareCloud');
let share: typeof import('../utils/shareLink');
beforeAll(async () => {
    cloud = await import('./shareCloud');
    share = await import('../utils/shareLink');
});

// Il `window` stubbato nei beforeEach sotto deve sparire a fine di ogni test: con isolate:false resterebbe nel worker e i file
// successivi che montano un albero con fakeReactRoot (mountFake) vedrebbero un `window` senza HTMLIFrameElement
// ("Right-hand side of 'instanceof' is not an object", poi "Should not already be working").
afterEach(() => { vi.unstubAllGlobals(); });

const err = (code: string) => Object.assign(new Error(code), { code });
const snap = (data: Record<string, unknown> | undefined) => ({ exists: () => !!data, data: () => data as Record<string, unknown> });

describe('createShortShare', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        fb.auth.currentUser = { uid: 'owner' };
        fb.setDoc.mockReset().mockResolvedValue(undefined);
        fb.getDocs.mockReset().mockResolvedValue({ docs: [] });
        vi.stubGlobal('window', { location: { origin: 'https://example.test' } });
    });

    it('stores the compressed payload in shares/{id} and returns the #s= link', async () => {
        const c = createEmptyCharacter();
        c.name = 'Corto';
        const result = await cloud.createShortShare(c);
        expect(result.id).toMatch(/^[A-Za-z0-9]{10}$/);
        expect(result.url).toBe(`https://example.test/#s=${result.id}`);
        expect(fb.setDoc).toHaveBeenCalledTimes(1);
        const [ref, data] = fb.setDoc.mock.calls[0];
        expect(ref).toBe(`shares/${result.id}`);
        expect(Object.keys(data).sort()).toEqual(['createdAt', 'expiresAt', 'id', 'ownerUid', 'payload']);
        expect(data).toMatchObject({ id: result.id, ownerUid: 'owner', createdAt: 'server-time' });
        const expires = (data.expiresAt as { toMillis(): number }).toMillis();
        expect(expires - Date.now()).toBeGreaterThan(29.9 * 86400000);
        expect(expires - Date.now()).toBeLessThanOrEqual(30 * 86400000);
        // the payload decodes back to the character (same path as a long link)
        expect(await share.decodeSharePayload(data.payload as string)).toMatchObject({ name: 'Corto', id: c.id });
    });

    it('requires a signed-in user: no write, error not-signed-in', async () => {
        fb.auth.currentUser = null;
        await expect(cloud.createShortShare(createEmptyCharacter())).rejects.toMatchObject({ code: 'not-signed-in' });
        expect(fb.setDoc).not.toHaveBeenCalled();
    });

    it('retries with another id after permission-denied (id collision) and gives up after 3 attempts', async () => {
        fb.setDoc.mockRejectedValueOnce(err('permission-denied')).mockResolvedValueOnce(undefined);
        const ok = await cloud.createShortShare(createEmptyCharacter());
        expect(fb.setDoc).toHaveBeenCalledTimes(2);
        expect(fb.setDoc.mock.calls[0][0]).not.toBe(fb.setDoc.mock.calls[1][0]);
        expect(ok.id).toBe(fb.setDoc.mock.calls[1][0].replace('shares/', ''));

        fb.setDoc.mockReset().mockRejectedValue(err('permission-denied'));
        await expect(cloud.createShortShare(createEmptyCharacter())).rejects.toMatchObject({ code: 'failed' });
        expect(fb.setDoc).toHaveBeenCalledTimes(3);
    });

    it('maps a network failure to offline and any other failure to failed, without retrying', async () => {
        fb.setDoc.mockRejectedValue(err('unavailable'));
        await expect(cloud.createShortShare(createEmptyCharacter())).rejects.toMatchObject({ code: 'offline' });
        expect(fb.setDoc).toHaveBeenCalledTimes(1);
        fb.setDoc.mockReset().mockRejectedValue(err('internal'));
        await expect(cloud.createShortShare(createEmptyCharacter())).rejects.toMatchObject({ code: 'failed' });
    });

    it('is offline without touching the network when the browser says so', async () => {
        vi.stubGlobal('navigator', { onLine: false });
        try {
            await expect(cloud.createShortShare(createEmptyCharacter())).rejects.toMatchObject({ code: 'offline' });
            expect(fb.setDoc).not.toHaveBeenCalled();
        } finally {
            vi.unstubAllGlobals();
        }
    });

    it('refuses a payload over the allowed size (too-large) before writing', async () => {
        const c = createEmptyCharacter();
        // incompressible junk: random text far beyond 400k characters once deflated and base64-encoded
        c.name = Array.from({ length: 700_000 }, () => Math.random().toString(36).slice(2, 4)).join('');
        await expect(cloud.createShortShare(c)).rejects.toMatchObject({ code: 'too-large' });
        expect(fb.setDoc).not.toHaveBeenCalled();
    });
});

describe('readShortShare', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        fb.getDocFromServer.mockReset();
    });

    async function storedPayload(name: string) {
        const c = createEmptyCharacter();
        c.name = name;
        return { c, payload: await share.encodeSharePayload(c) };
    }

    it('reads and decodes a live share', async () => {
        const { c, payload } = await storedPayload('Remoto');
        fb.getDocFromServer.mockResolvedValue(snap({ payload, expiresAt: { toMillis: () => Date.now() + 1000 } }));
        const out = await cloud.readShortShare('abcDEF1234');
        expect(fb.getDocFromServer).toHaveBeenCalledWith('shares/abcDEF1234');
        expect(out).toMatchObject({ name: 'Remoto', id: c.id });
    });

    it('missing document, rules refusal (expired) and a malformed id are all not-found', async () => {
        fb.getDocFromServer.mockResolvedValueOnce(snap(undefined));
        await expect(cloud.readShortShare('abcDEF1234')).rejects.toMatchObject({ code: 'not-found' });
        fb.getDocFromServer.mockRejectedValueOnce(err('permission-denied'));
        await expect(cloud.readShortShare('abcDEF1234')).rejects.toMatchObject({ code: 'not-found' });
        await expect(cloud.readShortShare('../x')).rejects.toMatchObject({ code: 'not-found' });
        expect(fb.getDocFromServer).toHaveBeenCalledTimes(2);
    });

    it('a share whose expiresAt already passed is not-found even if the server returned it', async () => {
        const { payload } = await storedPayload('Scaduto');
        const { Timestamp } = await import('firebase/firestore');
        fb.getDocFromServer.mockResolvedValue(snap({ payload, expiresAt: Timestamp.fromDate(new Date(Date.now() - 1000)) }));
        await expect(cloud.readShortShare('abcDEF1234')).rejects.toMatchObject({ code: 'not-found' });
    });

    it('network failure is offline', async () => {
        fb.getDocFromServer.mockRejectedValue(err('unavailable'));
        await expect(cloud.readShortShare('abcDEF1234')).rejects.toMatchObject({ code: 'offline' });
    });

    it('a document with a broken payload is invalid', async () => {
        fb.getDocFromServer.mockResolvedValue(snap({ payload: 'v1.@@@not-base64' }));
        await expect(cloud.readShortShare('abcDEF1234')).rejects.toMatchObject({ code: 'invalid' });
        fb.getDocFromServer.mockResolvedValue(snap({ payload: 42 }));
        await expect(cloud.readShortShare('abcDEF1234')).rejects.toMatchObject({ code: 'invalid' });
    });
});

describe('purge of expired shares', () => {
    const expiredDoc = (id: string, offsetMs: number) => ({
        ref: `shares/${id}`,
        data: () => ({ expiresAt: { toMillis: () => Date.now() + offsetMs } }),
    });
    // The mock Timestamp class is what `instanceof` checks: build the docs from it
    const tsDoc = async (id: string, offsetMs: number) => {
        const { Timestamp } = await import('firebase/firestore');
        return { ref: `shares/${id}`, data: () => ({ expiresAt: Timestamp.fromDate(new Date(Date.now() + offsetMs)) }) };
    };

    beforeEach(() => {
        vi.clearAllMocks();
        fb.auth.currentUser = { uid: 'owner' };
        fb.setDoc.mockReset().mockResolvedValue(undefined);
        fb.deleteDoc.mockReset().mockResolvedValue(undefined);
        fb.getDocs.mockReset().mockResolvedValue({ docs: [] });
        vi.stubGlobal('window', { location: { origin: 'https://example.test' } });
    });

    it('queries the owner\'s shares and deletes only the expired ones', async () => {
        fb.getDocs.mockResolvedValue({ docs: [await tsDoc('old1', -1000), await tsDoc('live', 100000), expiredDoc('fake', -1)] });
        await cloud.purgeExpiredSharesForCurrentUser();
        expect(JSON.stringify(fb.getDocs.mock.calls[0][0])).toContain('"ownerUid","==","owner"');
        expect(fb.deleteDoc).toHaveBeenCalledTimes(1);
        expect(fb.deleteDoc).toHaveBeenCalledWith('shares/old1');
    });

    it('createShortShare triggers the cleanup after a successful write', async () => {
        await cloud.createShortShare(createEmptyCharacter());
        await vi.waitFor(() => expect(fb.getDocs).toHaveBeenCalledTimes(1));
    });

    it('cleanup errors never reach the caller', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        fb.getDocs.mockRejectedValue(err('permission-denied'));
        await expect(cloud.createShortShare(createEmptyCharacter())).resolves.toMatchObject({ url: expect.any(String) });
        await vi.waitFor(() => expect(warn).toHaveBeenCalled());
        warn.mockRestore();
    });

    it('does nothing when signed out', async () => {
        fb.auth.currentUser = null;
        await cloud.purgeExpiredSharesForCurrentUser();
        expect(fb.getDocs).not.toHaveBeenCalled();
    });
});

describe('deleteShortShare', () => {
    it('deletes shares/{id} and ignores malformed ids', async () => {
        fb.deleteDoc.mockReset().mockResolvedValue(undefined);
        await cloud.deleteShortShare('abcDEF1234');
        expect(fb.deleteDoc).toHaveBeenCalledWith('shares/abcDEF1234');
        await cloud.deleteShortShare('bad');
        expect(fb.deleteDoc).toHaveBeenCalledTimes(1);
    });
});
