import { collection, doc, getDocFromServer, getDocsFromServer, setDoc } from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { auth, db } from './firebase';
import { decodeFirestoreDocument, encodeFirestoreDocument } from './firestoreArrays';
import { archiveIsCurrent, gmConfirmed, gmReceipt } from '../utils/archiveSession';
import { reportConflictCopy } from '../utils/characterStorage';
import type { GMMonster } from '../data/gmMonsters';
import { GM_MONSTERS_KEY, isGMMonster, loadGMMonsters, normalizeGMMonster, saveGMMonsters } from '../utils/gmMonsterStorage';
import {
    applyLocalMonsterChangeToTombstones, GM_MONSTER_TOMBSTONES_KEY, GM_MONSTERS_SYNCED_EVENT, loadMonsterTombstones,
    mergeGMMonsters, monsterStamp, parseCloudMonsterDocs, saveMonsterTombstones,
} from '../utils/gmMonsterSync';
import { forgetFailedCustomKey } from '../utils/safeStorage';
import { boundedWrite, createCloudSync } from './cloudSyncEngine';
import { confirmGMRows, gmSyncFields } from './gmSyncFields';
import { clearSyncBases, rememberGMOriginals, saveSyncBases } from '../utils/syncBases';

/**
 * The Bestiary of a GM account lives in users/{uid}/gmMonsters/{monsterId}, one document per monster (covered by the
 * owner-only users/{uid}/** rule). localStorage stays the working copy and the fallback when signed out or offline.
 * Before this the whole list was one document, users/{uid}/data/gmMonsters: it is still read (never written) so old
 * cloud data is imported once.
 */
const COLLECTION = 'gmMonsters';
const LEGACY_DOC = ['data', 'gmMonsters'] as const;

export interface GMMonstersSyncResult {
    uploaded: number;
    downloaded: boolean;
}

async function readLegacyMonsters(uid: string): Promise<GMMonster[]> {
    try {
        const snap = await getDocFromServer(doc(db, 'users', uid, ...LEGACY_DOC));
        const data = snap.exists() ? snap.data() : null;
        return Array.isArray(data?.monsters) ? (data.monsters as unknown[]).filter(isGMMonster).map(normalizeGMMonster) : [];
    } catch (e) {
        console.warn('Legacy GM monsters document unavailable:', e);
        return [];
    }
}

async function downloadMonsters(uid: string) {
    const snapshot = await getDocsFromServer(collection(db, 'users', uid, COLLECTION));
    const legacy = await readLegacyMonsters(uid);
    const docs: Array<{ id: string; data: unknown }> = [];
    snapshot.forEach(d => docs.push({ id: d.id, data: decodeFirestoreDocument(d.data(), 'monster') }));
    return { cloud: parseCloudMonsterDocs(docs), legacy };
}

export const monsterRecovery = {
    key: GM_MONSTERS_KEY, tombstones: GM_MONSTER_TOMBSTONES_KEY, event: GM_MONSTERS_SYNCED_EVENT,
    readable: () => loadGMMonsters().ok,
    async download(uid: string) {
        const { cloud, legacy } = await downloadMonsters(uid);
        const { monsters, tombstones } = mergeGMMonsters({ monsters: [], tombstones: {} }, cloud, legacy);
        return { rows: monsters, tombstones };
    },
};

/**
 * Local-first two-way sync. Local storage is re-read right after the cloud fetch so edits made while the request was
 * in flight are merged, not lost. Monsters only on this device (first login, offline edits) are uploaded; monsters only
 * in the cloud (another browser) are downloaded. Without a user, or with unreadable local data, it does nothing.
 */
async function syncMonsters(isStale: () => boolean, user?: User | null): Promise<GMMonstersSyncResult | null> {
    const activeUser = user || auth.currentUser;
    if (!activeUser) return null;
    const { cloud, legacy } = await downloadMonsters(activeUser.uid);
    if (isStale()) return null;

    const loaded = loadGMMonsters();
    if (!loaded.ok) return null; // never overwrite data we cannot read
    const merged = mergeGMMonsters({ monsters: loaded.monsters, tombstones: loadMonsterTombstones() }, cloud, legacy,
        gmSyncFields<GMMonster>('monsters', activeUser.uid, gmConfirmed(GM_MONSTERS_KEY, activeUser.uid),
            (name, row) => reportConflictCopy(name, { group: 'monsters', row })));

    let downloaded = false;
    if (merged.changedLocal && saveGMMonsters(merged.monsters, false) && saveMonsterTombstones(merged.tombstones, false)) downloaded = true;

    const { confirm, unchanged } = gmReceipt(GM_MONSTERS_KEY, GM_MONSTER_TOMBSTONES_KEY, activeUser.uid);
    let uploaded = 0;
    const sent: GMMonster[] = [];
    for (const monster of merged.uploadMonsters) {
        if (isStale() || !unchanged()) return null;
        const data = encodeFirestoreDocument({ id: monster.id, monster, updatedAt: monsterStamp(monster), deleted: false }, 'monster');
        const ref = doc(db, 'users', activeUser.uid, COLLECTION, monster.id);
        await boundedWrite(`users/${activeUser.uid}/${COLLECTION}/${monster.id}`, data, () => setDoc(ref, data));
        uploaded++;
        sent.push(monster);
        if (!isStale() && !unchanged()) {
            saveSyncBases('monsters', activeUser.uid, sent, true);
            return null;
        }
    }
    for (const { id, deletedAt } of merged.uploadTombstones) {
        if (isStale() || !unchanged()) return null;
        const data = { id, deleted: true, deletedAt, updatedAt: deletedAt };
        const ref = doc(db, 'users', activeUser.uid, COLLECTION, id);
        await boundedWrite(`users/${activeUser.uid}/${COLLECTION}/${id}`, data, () => setDoc(ref, data));
        uploaded++;
    }
    if (isStale()) return null;
    if ((!merged.changedLocal || downloaded) && unchanged()) {
        confirmGMRows('monsters', activeUser.uid, merged.monsters, cloud.monsters, confirm);
    }
    if (downloaded && typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(GM_MONSTERS_SYNCED_EVENT));
    return { uploaded, downloaded };
}

const engine = createCloudSync<GMMonstersSyncResult>(syncMonsters);

export const syncGMMonstersWithCloud = engine.sync;
/** Opening the Bestiary / login / foreground: skipped inside the throttle window unless forced. */
export const syncGMMonstersThrottled = engine.throttled;
/** Drain pending work before sign-out; a failed final upload rejects so the caller keeps the account and local data.
 *  Accounts that never used the Bestiary (nothing local, no tombstones) skip the cloud round entirely. */
export async function flushGMMonstersCloud(): Promise<void> {
    const loaded = loadGMMonsters();
    if (!loaded.ok || (loaded.monsters.length === 0 && Object.keys(loadMonsterTombstones()).length === 0)) return;
    await engine.flush();
}

/** Call after every local change (create, edit, delete): records tombstones for removals, then pushes (debounced, with retry). */
export function notifyGMMonstersChanged(previous: readonly GMMonster[], next: readonly GMMonster[]): void {
    if (!archiveIsCurrent()) return;
    if (auth.currentUser) rememberGMOriginals('monsters', auth.currentUser.uid, previous, next);
    saveMonsterTombstones(applyLocalMonsterChangeToTombstones(previous, next, loadMonsterTombstones()));
    engine.notifyChanged();
}

/** Discard the previous account's local Bestiary without uploading deletions. */
export function clearLocalGMMonsters(memoryOnly = false): void {
    engine.reset();
    // B607: a failed write of the old account's data must not be retried (it would bring the data back and upload it to the new account).
    forgetFailedCustomKey(GM_MONSTERS_KEY);
    forgetFailedCustomKey(GM_MONSTER_TOMBSTONES_KEY);
    if (memoryOnly) return;
    clearSyncBases('monsters');
    localStorage.removeItem(GM_MONSTERS_KEY);
    localStorage.removeItem(GM_MONSTER_TOMBSTONES_KEY);
    if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(GM_MONSTERS_SYNCED_EVENT));
}

/** Test helper. */
export function _resetGMMonstersSyncForTests(): void {
    engine.reset();
}
