import { collection, doc, getDocsFromServer, setDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db } from './firebase';
import { archiveAccepts, archiveIsCurrent, gmReceipt } from '../utils/archiveSession';
import { boundedWrite, CloudWriteTimeoutError, resetBoundedWrites } from './cloudSyncEngine';
import { forgetFailedCustomKey } from '../utils/safeStorage';
import { GM_ITEM_LIBRARY_KEY, readGMItemLibrary, saveGMItemLibrary, type GMItemLibraryEntry } from '../utils/gmItemLibrary';
import {
    applyLocalChangeToTombstones, GM_ITEM_LIBRARY_SYNCED_EVENT, GM_ITEM_LIBRARY_TOMBSTONES_KEY, loadGMTombstones, mergeGMItemLibrary,
    parseCloudLibraryDocs, saveGMTombstones,
} from '../utils/gmItemLibrarySync';

/** Stored at users/{uid}/gmItemLibrary/{entryId}; covered by the existing owner-only users/{uid}/** rule. */
const COLLECTION = 'gmItemLibrary';
let sessionEpoch = 0;
const activeSyncs = new Set<Promise<GMLibrarySyncResult | null>>();

function clean<T>(data: T): T {
    return JSON.parse(JSON.stringify(data)) as T;
}

export interface GMLibrarySyncResult {
    uploaded: number;
    downloaded: boolean;
}

/**
 * Local-first two-way sync. Local storage is re-read right after the cloud fetch so edits made while
 * the request was in flight are merged, not lost. Anything failing to upload stays newer locally and
 * is retried by the next sync. Without a user it does nothing.
 */
export function syncGMItemLibraryWithCloud(user?: User | null): Promise<GMLibrarySyncResult | null> {
    const pending = syncLibrary(user, sessionEpoch);
    activeSyncs.add(pending);
    const settled = () => { activeSyncs.delete(pending); };
    void pending.then(settled, settled);
    return pending;
}

async function downloadItems(uid: string) {
    const snapshot = await getDocsFromServer(collection(db, 'users', uid, COLLECTION));
    const docs: Array<{ id: string; data: unknown }> = [];
    snapshot.forEach(d => docs.push({ id: d.id, data: d.data() }));
    return parseCloudLibraryDocs(docs);
}

export const itemRecovery = {
    key: GM_ITEM_LIBRARY_KEY, tombstones: GM_ITEM_LIBRARY_TOMBSTONES_KEY, event: GM_ITEM_LIBRARY_SYNCED_EVENT,
    readable: () => readGMItemLibrary().ok,
    async download(uid: string) {
        const { entries, tombstones } = await downloadItems(uid);
        return { rows: entries, tombstones };
    },
};

async function syncLibrary(user: User | null | undefined, epoch: number): Promise<GMLibrarySyncResult | null> {
    const activeUser = user || auth.currentUser;
    if (!activeUser || !archiveAccepts(activeUser.uid)) return null;
    const stale = () => epoch !== sessionEpoch || !archiveAccepts(activeUser.uid);
    const cloud = await downloadItems(activeUser.uid);
    if (stale()) return null;

    const loaded = readGMItemLibrary();
    if (!loaded.ok) return null;
    const local = { entries: loaded.entries, tombstones: loadGMTombstones() };
    const merged = mergeGMItemLibrary(local, cloud);

    let downloaded = false;
    if (merged.changedLocal && saveGMItemLibrary(merged.entries, false) && saveGMTombstones(merged.tombstones, false)) {
        downloaded = true;
    }

    const { confirm, unchanged } = gmReceipt(GM_ITEM_LIBRARY_KEY, GM_ITEM_LIBRARY_TOMBSTONES_KEY, activeUser.uid);
    let uploaded = 0;
    for (const entry of merged.uploadEntries) {
        if (stale() || !unchanged()) return null;
        const data = clean({ id: entry.id, item: entry.item, createdAt: entry.createdAt, updatedAt: entry.updatedAt, deleted: false });
        const ref = doc(db, 'users', activeUser.uid, COLLECTION, entry.id);
        await boundedWrite(`users/${activeUser.uid}/${COLLECTION}/${entry.id}`, data, () => setDoc(ref, data));
        uploaded++;
    }
    for (const { id, deletedAt } of merged.uploadTombstones) {
        if (stale() || !unchanged()) return null;
        const data = { id, deleted: true, deletedAt, updatedAt: deletedAt };
        const ref = doc(db, 'users', activeUser.uid, COLLECTION, id);
        await boundedWrite(`users/${activeUser.uid}/${COLLECTION}/${id}`, data, () => setDoc(ref, data));
        uploaded++;
    }
    if (stale()) return null;
    if (!merged.changedLocal || downloaded) confirm();
    if (downloaded && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(GM_ITEM_LIBRARY_SYNCED_EVENT));
    return { uploaded, downloaded };
}

export const GM_SYNC_MIN_INTERVAL_MS = 30000;
const RETRY_DELAYS_MS = [2000, 8000, 30000];
const SAVE_DEBOUNCE_MS = 500;

let inflight: Promise<GMLibrarySyncResult | null> | null = null;
let rerunRequested = false;
let lastStartedAt = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let flushing = false;

function scheduleRun(attempt: number, delay: number): void {
    clearTimeout(timer);
    const epoch = sessionEpoch;
    timer = setTimeout(() => {
        timer = undefined;
        if (epoch === sessionEpoch) void run(attempt);
    }, delay);
}

function run(attempt: number, flush = false): Promise<GMLibrarySyncResult | null> {
    if (inflight) { rerunRequested = true; return inflight; }
    const epoch = sessionEpoch;
    lastStartedAt = Date.now();
    const p: Promise<GMLibrarySyncResult | null> = syncGMItemLibraryWithCloud()
        .catch(err => {
            if (epoch !== sessionEpoch) return null;
            if (flush) throw err;
            console.error('GM item library cloud sync failed:', err);
            if (!flushing && attempt < RETRY_DELAYS_MS.length) {
                scheduleRun(attempt + 1, RETRY_DELAYS_MS[attempt]);
            }
            return null;
        })
        .finally(() => {
            if (epoch !== sessionEpoch) return;
            if (inflight === p) inflight = null;
            if (rerunRequested && !flushing) { rerunRequested = false; void run(0); }
        });
    inflight = p;
    return p;
}

/** Opening the library / foreground / login / online: skipped inside the throttle window unless forced. */
export function syncGMItemLibraryThrottled(options: { force?: boolean } = {}): Promise<GMLibrarySyncResult | null> | null {
    if (!auth.currentUser) return null;
    if (flushing) { if (options.force) rerunRequested = true; return inflight; }
    if (inflight) { if (options.force) rerunRequested = true; return inflight; }
    if (!options.force && Date.now() - lastStartedAt < GM_SYNC_MIN_INTERVAL_MS) return null;
    return run(0);
}

/** Call after every successful local mutation: records tombstones for removals, then pushes (debounced, with retry). */
export function notifyGMItemLibraryChanged(previous: readonly GMItemLibraryEntry[], next: readonly GMItemLibraryEntry[]): void {
    if (!archiveIsCurrent()) return;
    saveGMTombstones(applyLocalChangeToTombstones(previous, next, loadGMTombstones()));
    if (!auth.currentUser) return;
    if (flushing) { rerunRequested = true; return; }
    scheduleRun(0, SAVE_DEBOUNCE_MS);
}

/** Drain pending work before sign-out, bypassing debounce, throttle and retry delays.
 * A failed final upload rejects so the caller keeps the account and local data intact.
 */
export async function flushGMItemLibraryCloud(): Promise<void> {
    if (!readGMItemLibrary().ok) return;
    const epoch = sessionEpoch;
    flushing = true;
    clearTimeout(timer); timer = undefined;
    try {
        await Promise.allSettled([...activeSyncs]);
        if (inflight) await inflight;
        let attempt = 0;
        do {
            if (epoch !== sessionEpoch || !auth.currentUser) return;
            rerunRequested = false;
            try {
                await run(0, true);
                attempt = 0;
            } catch (err) {
                // A write that timed out means offline: retrying now would only wait again, the caller must know right away
                if (err instanceof CloudWriteTimeoutError || attempt++ >= RETRY_DELAYS_MS.length) throw err;
                rerunRequested = true;
            }
        } while (rerunRequested);
    } finally {
        if (epoch === sessionEpoch) flushing = false;
    }
}

function resetSyncSession(): void {
    sessionEpoch++;
    resetBoundedWrites();
    activeSyncs.clear();
    flushing = false;
    inflight = null; rerunRequested = false; lastStartedAt = 0; clearTimeout(timer); timer = undefined;
}

/** Discard the previous account's local archive without uploading deletions. */
export function clearLocalGMItemLibrary(memoryOnly = false): void {
    resetSyncSession();
    // B607: see clearLocalGMMonsters.
    forgetFailedCustomKey(GM_ITEM_LIBRARY_KEY);
    forgetFailedCustomKey(GM_ITEM_LIBRARY_TOMBSTONES_KEY);
    if (memoryOnly) return;
    localStorage.removeItem(GM_ITEM_LIBRARY_KEY);
    localStorage.removeItem(GM_ITEM_LIBRARY_TOMBSTONES_KEY);
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(GM_ITEM_LIBRARY_SYNCED_EVENT));
}

/** Test helper. */
export function _resetGMLibrarySyncForTests(): void {
    resetSyncSession();
}
