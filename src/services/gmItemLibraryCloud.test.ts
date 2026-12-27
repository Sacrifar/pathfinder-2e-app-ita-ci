import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCustomEquippedItem, emptyCustomItemForm } from '../utils/customItems';
import { getDocsFromServer, setDoc } from 'firebase/firestore';

const h = vi.hoisted(() => ({
    docs: new Map<string, Record<string, unknown>>(),
    failSet: false,
    fetchGate: null as Promise<void> | null,
    writeGate: null as Promise<void> | null,
    auth: { currentUser: null as null | { uid: string } },
}));

vi.mock('firebase/firestore', () => ({
    collection: (_db: unknown, ...p: string[]) => p.join('/'),
    doc: (_db: unknown, ...p: string[]) => p.join('/'),
    setDoc: vi.fn(async (ref: string, data: Record<string, unknown>) => {
        if (h.writeGate) await h.writeGate;
        if (h.failSet) throw new Error('offline');
        h.docs.set(ref, data);
    }),
    getDocsFromServer: vi.fn(async (coll: string) => {
        const entries = Array.from(h.docs.entries()).filter(([k]) => k.startsWith(coll + '/'));
        if (h.fetchGate) await h.fetchGate;
        return {
            forEach: (cb: (d: { id: string; data: () => unknown }) => void) =>
                entries.forEach(([k, v]) => cb({ id: k.split('/').pop()!, data: () => v })),
        };
    }),
}));
vi.mock('./firebase', () => ({ auth: h.auth, db: {} }));

import {
    _resetGMLibrarySyncForTests, clearLocalGMItemLibrary, flushGMItemLibraryCloud,
    notifyGMItemLibraryChanged, syncGMItemLibraryThrottled, syncGMItemLibraryWithCloud,
} from './gmItemLibraryCloud';
import { GM_ITEM_LIBRARY_KEY, loadGMItemLibrary, saveGMItemLibrary, type GMItemLibraryEntry } from '../utils/gmItemLibrary';
import { GM_ITEM_LIBRARY_SYNCED_EVENT, GM_ITEM_LIBRARY_TOMBSTONES_KEY, loadGMTombstones } from '../utils/gmItemLibrarySync';

function deferred() {
    let resolve!: () => void;
    let reject!: (err: Error) => void;
    const promise = new Promise<void>((r, j) => { resolve = r; reject = j; });
    return { promise, resolve, reject };
}

const entry = (id: string, updatedAt: number, name = id): GMItemLibraryEntry =>
    ({ id, item: createCustomEquippedItem({ ...emptyCustomItemForm(), name }), createdAt: 1, updatedAt });

describe('gmItemLibraryCloud', () => {
    let storage: Map<string, string>;
    beforeEach(() => {
        h.docs.clear(); h.failSet = false; h.auth.currentUser = { uid: 'u1' };
        h.fetchGate = null; h.writeGate = null;
        vi.clearAllMocks();
        storage = new Map();
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => storage.get(k) ?? null,
            setItem: (k: string, v: string) => { storage.set(k, v); },
            removeItem: (k: string) => { storage.delete(k); },
        });
        vi.stubGlobal('window', { dispatchEvent: vi.fn() });
        _resetGMLibrarySyncForTests();
    });
    afterEach(() => {
        _resetGMLibrarySyncForTests();
        vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks();
    });

    it('does nothing without a user', async () => {
        h.auth.currentUser = null;
        saveGMItemLibrary([entry('a', 1)]);
        expect(await syncGMItemLibraryWithCloud()).toBeNull();
        expect(syncGMItemLibraryThrottled({ force: true })).toBeNull();
        expect(h.docs.size).toBe(0);
    });

    it('uploads local entries under users/{uid}/gmItemLibrary and downloads cloud ones', async () => {
        saveGMItemLibrary([entry('l', 5)]);
        h.docs.set('users/u1/gmItemLibrary/c', { id: 'c', item: entry('c', 6).item, createdAt: 1, updatedAt: 6 });
        const res = await syncGMItemLibraryWithCloud();
        expect(res).toEqual({ uploaded: 1, downloaded: true });
        expect(h.docs.get('users/u1/gmItemLibrary/l')).toMatchObject({ id: 'l', updatedAt: 5, deleted: false });
        expect(loadGMItemLibrary().map(e => e.id)).toEqual(['l', 'c']);
    });

    it('propagates a local deletion as a tombstone and wins over a second device', async () => {
        saveGMItemLibrary([entry('a', 5)]);
        await syncGMItemLibraryWithCloud();
        notifyGMItemLibraryChanged([entry('a', 5)], []);
        saveGMItemLibrary([]);
        await syncGMItemLibraryWithCloud();
        expect(h.docs.get('users/u1/gmItemLibrary/a')).toMatchObject({ deleted: true });
        storage.clear();
        saveGMItemLibrary([entry('a', 5)]);
        await syncGMItemLibraryWithCloud();
        expect(loadGMItemLibrary()).toEqual([]);
        expect(Object.keys(loadGMTombstones())).toEqual(['a']);
    });

    it('keeps local data when the upload fails and retries on the next sync', async () => {
        saveGMItemLibrary([entry('a', 5)]);
        h.failSet = true;
        await expect(syncGMItemLibraryWithCloud()).rejects.toThrow('offline');
        expect(loadGMItemLibrary().map(e => e.id)).toEqual(['a']);
        h.failSet = false;
        await syncGMItemLibraryWithCloud();
        expect(h.docs.has('users/u1/gmItemLibrary/a')).toBe(true);
    });

    it('ignores corrupted cloud docs', async () => {
        saveGMItemLibrary([entry('a', 5)]);
        h.docs.set('users/u1/gmItemLibrary/bad', { id: 'bad', item: 42 });
        await syncGMItemLibraryWithCloud();
        expect(loadGMItemLibrary().map(e => e.id)).toEqual(['a']);
    });

    it('debounced push after a mutation uploads it', async () => {
        vi.useFakeTimers();
        saveGMItemLibrary([entry('n', 9)]);
        notifyGMItemLibraryChanged([], [entry('n', 9)]);
        await vi.advanceTimersByTimeAsync(1000);
        expect(h.docs.has('users/u1/gmItemLibrary/n')).toBe(true);
    });

    it('flush uploads debounced entries and tombstones before clearing the archive', async () => {
        vi.useFakeTimers();
        saveGMItemLibrary([entry('n', 9)]);
        notifyGMItemLibraryChanged([entry('deleted', 5)], [entry('n', 9)]);
        await flushGMItemLibraryCloud();
        expect(h.docs.get('users/u1/gmItemLibrary/n')).toMatchObject({ id: 'n', deleted: false });
        expect(h.docs.get('users/u1/gmItemLibrary/deleted')).toMatchObject({ deleted: true });
        expect(loadGMItemLibrary()).toHaveLength(1);
        clearLocalGMItemLibrary();
        expect(storage.has(GM_ITEM_LIBRARY_KEY)).toBe(false);
        expect(storage.has(GM_ITEM_LIBRARY_TOMBSTONES_KEY)).toBe(false);
        expect(window.dispatchEvent).toHaveBeenLastCalledWith(expect.objectContaining({ type: GM_ITEM_LIBRARY_SYNCED_EVENT }));
        await vi.runAllTimersAsync();
        expect(getDocsFromServer).toHaveBeenCalledTimes(1);
    });

    it('flush drains a scheduled retry immediately', async () => {
        vi.useFakeTimers();
        vi.spyOn(console, 'error').mockImplementation(() => {});
        saveGMItemLibrary([entry('a', 5)]);
        h.failSet = true;
        await syncGMItemLibraryThrottled({ force: true });
        h.failSet = false;
        await flushGMItemLibraryCloud();
        expect(h.docs.has('users/u1/gmItemLibrary/a')).toBe(true);
        await vi.runAllTimersAsync();
        expect(getDocsFromServer).toHaveBeenCalledTimes(2);
    });

    it('flush retries transient failures and rejects persistent failures without clearing data', async () => {
        saveGMItemLibrary([entry('a', 5)]);
        vi.mocked(setDoc).mockRejectedValueOnce(new Error('transient'));
        await flushGMItemLibraryCloud();
        expect(h.docs.has('users/u1/gmItemLibrary/a')).toBe(true);
        saveGMItemLibrary([entry('b', 6)]);
        h.failSet = true;
        await expect(flushGMItemLibraryCloud()).rejects.toThrow('offline');
        expect(loadGMItemLibrary().map(e => e.id)).toContain('b');
    });

    it('flush waits for an in-flight write and includes edits made while waiting', async () => {
        vi.useFakeTimers();
        const gate = deferred();
        h.writeGate = gate.promise;
        saveGMItemLibrary([entry('a', 5)]);
        const running = syncGMItemLibraryThrottled({ force: true });
        await vi.advanceTimersByTimeAsync(0);
        let flushed = false;
        const flushing = flushGMItemLibraryCloud().then(() => { flushed = true; });
        saveGMItemLibrary([entry('a', 5), entry('b', 6)]);
        notifyGMItemLibraryChanged([entry('a', 5)], [entry('a', 5), entry('b', 6)]);
        await vi.advanceTimersByTimeAsync(0);
        expect(flushed).toBe(false);
        h.writeGate = null;
        gate.resolve();
        await running;
        await flushing;
        expect(h.docs.has('users/u1/gmItemLibrary/b')).toBe(true);
        expect(vi.getTimerCount()).toBe(0);
    });

    it('clear discards entries, tombstones and debounce without uploading', async () => {
        vi.useFakeTimers();
        saveGMItemLibrary([entry('a', 5)]);
        notifyGMItemLibraryChanged([entry('deleted', 1)], [entry('a', 5)]);
        clearLocalGMItemLibrary();
        h.auth.currentUser = { uid: 'u2' };
        await vi.runAllTimersAsync();
        expect(loadGMItemLibrary()).toEqual([]);
        expect(loadGMTombstones()).toEqual({});
        expect(getDocsFromServer).not.toHaveBeenCalled();
        expect(setDoc).not.toHaveBeenCalled();
    });

    it('clear cancels a scheduled retry and resets throttle for the next account', async () => {
        vi.useFakeTimers();
        vi.spyOn(console, 'error').mockImplementation(() => {});
        saveGMItemLibrary([entry('a', 5)]);
        h.failSet = true;
        await syncGMItemLibraryThrottled({ force: true });
        clearLocalGMItemLibrary();
        h.auth.currentUser = { uid: 'u2' }; h.failSet = false;
        await vi.runAllTimersAsync();
        expect(getDocsFromServer).toHaveBeenCalledTimes(1);
        await syncGMItemLibraryThrottled();
        expect(getDocsFromServer).toHaveBeenCalledTimes(2);
        expect(setDoc).toHaveBeenCalledTimes(1);
    });

    it.each([false, true])('a late fetch after clear cannot restore data or rerun (managed: %s)', async (managed) => {
        vi.useFakeTimers();
        const gate = deferred();
        h.fetchGate = gate.promise;
        h.docs.set('users/u1/gmItemLibrary/cloud', { ...entry('cloud', 9) });
        h.docs.set('users/u1/gmItemLibrary/deleted', { id: 'deleted', deleted: true, deletedAt: 10 });
        const running = managed
            ? syncGMItemLibraryThrottled({ force: true })!
            : syncGMItemLibraryWithCloud();
        if (managed) syncGMItemLibraryThrottled({ force: true });
        clearLocalGMItemLibrary();
        h.auth.currentUser = { uid: 'u2' };
        h.fetchGate = null;
        gate.resolve();
        expect(await running).toBeNull();
        await vi.runAllTimersAsync();
        expect(loadGMItemLibrary()).toEqual([]);
        expect(loadGMTombstones()).toEqual({});
        expect(storage.size).toBe(0);
        expect(setDoc).not.toHaveBeenCalled();
        expect(getDocsFromServer).toHaveBeenCalledTimes(1);
    });

    it('a late failed sync cannot schedule a retry after clear', async () => {
        vi.useFakeTimers();
        const gate = deferred();
        h.fetchGate = gate.promise;
        const running = syncGMItemLibraryThrottled({ force: true });
        clearLocalGMItemLibrary();
        h.auth.currentUser = { uid: 'u2' }; h.fetchGate = null;
        gate.reject(new Error('offline'));
        await running;
        await vi.runAllTimersAsync();
        expect(getDocsFromServer).toHaveBeenCalledTimes(1);
        expect(storage.size).toBe(0);
    });

    it('clear stops remaining uploads after an in-flight write settles', async () => {
        vi.useFakeTimers();
        const gate = deferred();
        h.writeGate = gate.promise;
        saveGMItemLibrary([entry('a', 5), entry('b', 6)]);
        notifyGMItemLibraryChanged([entry('deleted', 1)], [entry('a', 5), entry('b', 6)]);
        const running = syncGMItemLibraryThrottled({ force: true });
        await vi.advanceTimersByTimeAsync(0);
        expect(setDoc).toHaveBeenCalledTimes(1);
        clearLocalGMItemLibrary();
        h.auth.currentUser = { uid: 'u2' }; h.writeGate = null;
        gate.resolve();
        await running;
        await vi.runAllTimersAsync();
        expect(setDoc).toHaveBeenCalledTimes(1);
        expect(storage.size).toBe(0);
    });
});
