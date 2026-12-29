import {
    signInWithPopup,
    signOut,
    onAuthStateChanged,
    type User,
} from 'firebase/auth';
import { getCustomPackRevision, readBundledCharacter, withUsedCustomDefinitions } from '../utils/customPack';
import { getCustomGear, getCustomGearRevision } from '../utils/customGear';
import {
    collection,
    doc,
    runTransaction,
    getDocs,
    getDocsFromServer,
    waitForPendingWrites,
    serverTimestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';
import { loadGameData } from '../data/gameDataLoader';
import { encodeFirestoreDocument } from './firestoreArrays';
import { switchArchive } from './accountArchive';
export { switchArchive };
import { clearLocalGMItemLibrary, flushGMItemLibraryCloud } from './gmItemLibraryCloud';
import { clearLocalGMMonsters, flushGMMonstersCloud } from './gmMonstersCloud';
import { clearLocalGMEncounters, flushGMEncountersCloud } from './gmEncounterLibrary';
import {
    LogoutCloudSaveError,
    isLogoutCloudSaveError,
    UnsavedLocalChangesError,
    isUnsavedLocalChangesError,
} from './logoutCloudSaveError';
import type { Character } from '../types';
import { archiveAccepts, archiveGuard, archiveIsCurrent, archiveOwner } from '../utils/archiveSession';
import {
    canonical, matchesSyncMark, recordCharacterBase, setUnconfirmedSheet, syncBases, syncFingerprint, unconfirmedSheets, type SheetAttempt,
} from '../utils/syncBases';
import {
    loadCharacters,
    getCharacter,
    getLatestCharacter,
    baseForUndoneChanges,
    mergeSheetChanges,
    withoutRemovedGiftedEffects,
    reportCloudConflict,
    addPendingSave,
    upsertCharacter,
    sameCharacterContent,
    removeLocalCharacter,
    getPendingDeletes,
    getPendingDeleteTime,
    addPendingDelete,
    removePendingDelete,
    getPendingSaves,
    removePendingSave,
    flushCharacterStorage,
    waitForCloudOpsWithTimeout,
    getInflightSaveIds,
    trackInflightSave,
    getParkedDeletes,
    commitParkedDelete,
    dropParkedDelete,
    clearLocalCharacters,
    hasStorageSaveError,
} from '../utils/characterStorage';

export async function loginWithGoogle(): Promise<User> {
    const cred = await signInWithPopup(auth, googleProvider);
    return cred.user;
}

export async function logoutFirebase(): Promise<void> {
    await signOut(auth);
}

export { LogoutCloudSaveError, isLogoutCloudSaveError, UnsavedLocalChangesError, isUnsavedLocalChangesError };

export interface LogoutOptions {
    /** The user chose to leave although the local save is failing (after the export offer): the unsaved changes are lost. */
    discardUnsaved?: boolean;
    /** Explicit choices offered only after a rejected character save. */
    retryPending?: boolean;
    discardRejected?: boolean;
}

/**
 * Logout: push pending saves to the account that is still signed in, wait for in-flight writes,
 * sign out, then wipe the local archive so the next account does not inherit it.
 * If the final GM library / bestiary upload fails, it rejects with `LogoutCloudSaveError` BEFORE signing out,
 * so the account stays signed in and no local data is touched (the caller shows a message and the user can retry).
 * If the characters' local save is failing even after the flush (storage full/unavailable), the archive holds changes that exist nowhere
 * else: it rejects with `UnsavedLocalChangesError` before anything happens, unless `discardUnsaved` says the user accepted the loss.
 * The caller must reset the cloud synchronizer afterwards.
 */
export async function logoutAndClearLocal(options: LogoutOptions = {}): Promise<void> {
    const leavingUid = auth.currentUser?.uid;
    const epoch = accountEpoch;
    const checkAccount = () => {
        if (epoch !== accountEpoch || !archiveIsCurrent() || auth.currentUser?.uid !== leavingUid) throw new CloudSyncCancelledError();
    };
    // A sync still running would go on reading and writing queues/cloud for this account while the logout wipes the archive: let it
    // finish first (bounded; if it is stuck, the epoch bump before signOut makes it stop at its next step)
    await waitForRunningSync(SYNC_WAIT_ON_LOGOUT_MS);
    checkAccount();
    flushCharacterStorage();
    if (hasStorageSaveError() && !options.discardUnsaved) throw new UnsavedLocalChangesError();
    if (options.retryPending && getPendingSaves().length) {
        // Reconcile first: another device may have edited or deleted the character.
        try {
            await withTimeout(syncCharactersThrottled(auth.currentUser, { force: true })!, PENDING_WRITES_TIMEOUT_MS);
        } catch (error) {
            checkAccount();
            assertNoUnsettledCloudSave(options);
            throw new LogoutCloudSaveError(error);
        }
    }
    // Bounded: offline a write never settles, and the logout must not hang on it. A deletion still pending is no problem (it is in the
    // queue and is set aside below). A character SAVE still pending is: it has not been confirmed and the archive is about
    // to be wiped, so the logout is cancelled (account and local data untouched, like a failed GM upload) and the user can retry.
    // The sync's own uploads count too (they are registered like the autosaves').
    await waitForCloudOpsWithTimeout(PENDING_WRITES_TIMEOUT_MS);
    checkAccount();
    assertNoUnsettledCloudSave(options);
    try {
        await flushGMItemLibraryCloud();
        checkAccount();
        await flushGMMonstersCloud();
        checkAccount();
        await flushGMEncountersCloud();
    } catch (error) {
        throw new LogoutCloudSaveError(error);
    }
    // A save started while the GM data was uploading is checked again, then no sync of this account may act any more
    checkAccount();
    flushCharacterStorage();
    if (hasStorageSaveError() && !options.discardUnsaved) throw new UnsavedLocalChangesError();
    assertNoUnsettledCloudSave(options);
    cancelRunningCloudSync();
    const departing = accountEpoch;
    await logoutFirebase();
    // AuthProvider normally handles this synchronously in its observer. Never
    // clear the working copy a second time after another account has arrived.
    if (accountEpoch !== departing || !archiveIsCurrent()) return;
    if (leavingUid && archiveOwner() === leavingUid) {
        if (!switchArchive(leavingUid, null)) throw new UnsavedLocalChangesError();
        return;
    }
    clearLocalCharacters({ ownerUid: leavingUid });
    clearLocalGMItemLibrary();
    clearLocalGMMonsters();
    clearLocalGMEncounters();
}

function assertNoUnsettledCloudSave(options: LogoutOptions): void {
    const unsavedToCloud = [...new Set([...getInflightSaveIds(), ...getPendingSaves().filter(id => waitingForNetwork.has(id))])];
    if (unsavedToCloud.length > 0) {
        const names = unsavedToCloud.map(id => getCharacter(id)?.name ?? '');
        throw new LogoutCloudSaveError(new Error('Cloud save still pending'), [], [], names);
    }
    const rejected = new Set(getPendingSaves());
    if (!options.discardRejected && rejected.size) {
        const retryable: string[] = [];
        const divergent: string[] = [];
        for (const id of rejected) {
            const character = getCharacter(id);
            const group = character && divergentCopies.has(id) && divergentCopies.get(id) === character.updatedAt ? divergent : retryable;
            group.push(character?.name ?? '');
        }
        throw new LogoutCloudSaveError(new Error('Unconfirmed character changes'), retryable, divergent);
    }
}

/** How long the logout waits for a sync already running (a sync has its own bounded steps, plus the server reads). */
const SYNC_WAIT_ON_LOGOUT_MS = 15000;

async function waitForRunningSync(ms: number): Promise<void> {
    const running = inflightSync;
    if (!running) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<void>((resolve) => { timer = setTimeout(resolve, ms); });
    try {
        await Promise.race([running.then(() => undefined, () => undefined), timeout]);
    } finally {
        if (timer) clearTimeout(timer);
    }
}

/** Thrown by a sync that found, after waiting for the cloud, that its account is no longer the signed-in one (logout / account change). */
export class CloudSyncCancelledError extends Error {
    constructor() {
        super('Cloud sync cancelled: the account is no longer signed in');
        this.name = 'CloudSyncCancelledError';
    }
}

export function isCloudSyncCancelledError(error: unknown): error is CloudSyncCancelledError {
    return error instanceof CloudSyncCancelledError;
}

/** Bumped when an account leaves: a sync that started earlier compares it after every wait and stops (see `syncCharactersWithCloud`). */
let accountEpoch = 0;
// Offline autosaves now wait in the durable local queue instead of the SDK.
// Keep the same logout protection until the server can be checked.
const waitingForNetwork = new Set<string>();
// An edit advances updatedAt. Simply opening the sheet may replace the object at the same timestamp.
const divergentCopies = new Map<string, Character['updatedAt']>();
// Only successful sheet comparisons. Keep the two JSON snapshots, including
// updatedAt, since silent edits can change either copy without advancing it.
type EquivalentCopies = { local: string; cloud: string; revision: number; gear: string };
let comparisons: { uid: string; byId: Map<string, EquivalentCopies> } | undefined;

/** The signed-in account is leaving (or has left): every sync started before this call stops at its next step, touching nothing more. */
export function cancelRunningCloudSync(): void {
    waitingForNetwork.clear();
    divergentCopies.clear();
    comparisons = undefined;
    accountEpoch++;
    inflightSync = null;
    lastSyncStartedAt = 0;
    sheetWrites.clear();
    inflightTombstones.clear();
}

export function subscribeToAuth(callback: (user: User | null) => void): () => void {
    return onAuthStateChanged(auth, callback);
}

export function getCurrentFirebaseUser(): User | null {
    return auth.currentUser;
}

function readCloudCharacter(data: Record<string, unknown>): Character {
    const { updatedAtServer: _, _cloudUpdatedAt: __, deleted: ___, deletedAt: ____, ...charData } = data;
    return readBundledCharacter(charData);
}

const stamp = (c: Character) => Date.parse(c.updatedAt) || 0;

/** Returns the winning input by identity, a new combined sheet, or no
 * decision for a legacy tie (the caller compares prepared copies). */
async function reconcileSheet(uid: string, local: Character, cloud: Character, pending: boolean,
    alternatives: Set<Character>, recoveredBase?: Character, submittedInput?: Character): Promise<Character | undefined> {
    const newer = stamp(local) > stamp(cloud) ? local : cloud;
    const older = newer === cloud ? local : cloud;
    if (sameCharacterContent(local, cloud)) return newer;
    const winner = withoutRemovedGiftedEffects(newer, older);
    const confirmed = recoveredBase ?? syncBases<Character>('characters', uid).get(local.id);
    const base = confirmed && submittedInput && stamp(confirmed) < stamp(submittedInput) && stamp(submittedInput) < stamp(older)
        ? baseForUndoneChanges(confirmed, submittedInput, local, cloud) : confirmed;
    if (!base || stamp(older) < stamp(base)) {
        if (stamp(local) === stamp(cloud)) return undefined;
        if (pending && !matchesSyncMark('characters', uid)(cloud)) alternatives.add(older);
    }
    // Silent normalizations on opening aren't player edits.
    if (base && stamp(older) === stamp(base) && stamp(newer) === stamp(base)) return undefined;
    const merge = base && stamp(older) > stamp(base) && !sameCharacterContent(base, older);
    if (!merge && winner === newer) return newer;
    await loadGameData();
    const { deviceInputs, recalculateMergedSnapshot } = await import('../utils/characterUpdate');
    if (!archiveAccepts(uid) || getLatestCharacter(local.id)?.updatedAt !== local.updatedAt) throw new CloudSyncCancelledError();
    const combined = (row: Character) => ({
        ...recalculateMergedSnapshot(row), updatedAt: new Date(stamp(newer) + 1).toISOString(),
    });
    if (!merge) return combined(winner);
    const { original, edit, latest } = deviceInputs(base, withoutRemovedGiftedEffects(older, newer), winner);
    // A receipt identifies the gift, not its amount. A third balance may
    // already include the unconfirmed edit. Let ordinary conflicts decide.
    const cloudPurse = submittedInput && canonical(cloud.currency);
    const combineCurrency = !submittedInput || cloudPurse === canonical(confirmed?.currency) ||
        cloudPurse === canonical(submittedInput.currency);
    const merged = mergeSheetChanges(original, edit, latest, true, 'device',
        (_, copy) => alternatives.add(copy === edit ? older : newer), combineCurrency)!;
    if (sameCharacterContent(merged, newer)) return newer;
    return combined(merged);
}

function adoptCloudSheet(uid: string, character: Character): void {
    const saved = upsertCharacter(character, { immediate: true, fromCloud: true });
    if (saved.updatedAt !== character.updatedAt || !sameCharacterContent(saved, character)) return;
    removePendingSave(character.id);
    if (!hasStorageSaveError()) recordCharacterBase(uid, character.id, character);
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('pf2e-characters-synced'));
}

// Autosaves must check the server too. In particular, never put a blind
// replacement in the SDK's offline queue ahead of the reconnect sync.
export async function saveCharacterToCloud(character: Character, user?: User | null): Promise<void> {
    const activeUser = user || auth.currentUser;
    if (!activeUser) throw new Error('User not authenticated');
    await commitSheet(character, activeUser, true);
}

// A later edit must compare against the previous acknowledgement, even
// when autosave and the reconnect sync overlap. Other ids are independent.
const sheetWrites = new Map<string, ReturnType<typeof sendSheet>>();
function commitSheet(character: Character, activeUser: User, pending: boolean) {
    const key = activeUser.uid + '/' + character.id;
    const write = sendSheet(character, activeUser, pending, sheetWrites.get(key));
    sheetWrites.set(key, write);
    const release = () => { if (sheetWrites.get(key) === write) sheetWrites.delete(key); };
    void write.then(release, release);
    return write;
}

async function sendSheet(character: Character, activeUser: User, pending: boolean, previous?: Promise<unknown>) {
    const { uid } = activeUser;
    if (!archiveAccepts(uid)) throw new CloudSyncCancelledError();
    const current = archiveGuard();
    const epoch = accountEpoch;
    const id = character.id;
    const stored = getLatestCharacter(id);
    const check = () => {
        if (!current() || epoch !== accountEpoch || !archiveAccepts(uid)) throw new CloudSyncCancelledError();
        return !stored || getLatestCharacter(id)?.updatedAt === character.updatedAt;
    };
    if (previous) {
        await previous.catch(() => undefined); // the original caller handles its own error
        if (!check()) return;
    }
    const ref = doc(db, 'users', uid, 'characters', id);
    const prior = unconfirmedSheets(uid).get(id);
    let observed: SheetAttempt | undefined;
    let submitted: { result: Character; alternatives: Set<Character>; uploaded: boolean } | undefined;
    const outcome = await runTransaction(db, async tx => {
        const data = (await tx.get(ref)).data();
        const unchanged = check();
        const cloud = data && !data.deleted ? readCloudCharacter(data) : undefined;
        // A lost response can repeat a successful commit. Only carry its
        // conflict copies forward if the server actually has that result.
        if (submitted && cloud && cloud.updatedAt === submitted.result.updatedAt &&
            sameCharacterContent(cloud, submitted.result)) return submitted;
        if (!unchanged) return;
        if (data?.deleted && stamp(character) <= Date.parse(data.deletedAt || data.updatedAt)) {
            return { removed: true } as const;
        }
        const alternatives = new Set<Character>();
        // A later call (even after reload) can observe the previous commit.
        // Rebase subsequent edits on the submitted input only after this read.
        // The SDK can retry a lost response before we persist the attempt.
        // An exact repeat of that write already returned above.
        let unmatchedInput = submitted ? character : undefined;
        if (prior && cloud) {
            const signature = syncFingerprint(cloud);
            const match = prior.result === signature ? prior : prior.observed?.result === signature ? prior.observed : undefined;
            unmatchedInput = match ? undefined : prior.input ?? unmatchedInput;
            // A second interruption can follow a read that already confirmed
            // the first write. Keep that evidence even if A has since edited.
            observed = match ? { result: match.result, input: match.input ?? cloud } : prior.observed;
        }
        const result = cloud ? await reconcileSheet(uid, character, cloud, pending, alternatives,
            observed?.input, unmatchedInput) : character;
        if (!check()) return;
        if (!result) throw new Error('Cloud copies diverge at the same timestamp');
        // The server may already have advanced again. Keep any displaced
        // copy available, without treating an unverified write as a base.
        for (const other of prior?.alternatives ?? []) {
            if (!sameCharacterContent(other, result) && ![...alternatives].some(c => sameCharacterContent(other, c))) {
                alternatives.add(other);
            }
        }
        if (result !== cloud) {
            // Full replacement also drops removed map keys and obsolete tombstones.
            tx.set(ref, {
                ...encodeFirestoreDocument({ ...withUsedCustomDefinitions(result), _cloudUpdatedAt: new Date().toISOString() }, 'customPack'),
                updatedAtServer: serverTimestamp(),
            });
            submitted = { result, alternatives, uploaded: true };
        }
        return { result, alternatives, uploaded: result !== cloud };
    }, { maxAttempts: 4 }).catch(error => {
        const unchanged = check();
        if (unchanged && error?.code === 'unavailable') waitingForNetwork.add(id);
        if (submitted && getLatestCharacter(id) && error?.code !== 'permission-denied' && !isInvalidCloudDocument(error)) {
            setUnconfirmedSheet(uid, id, {
                id, result: syncFingerprint(submitted.result), observed,
                input: character,
                alternatives: [...submitted.alternatives],
            });
        }
        throw error;
    });
    if (!outcome) return;
    if (!check()) {
        if ('result' in outcome && outcome.uploaded && getLatestCharacter(id)) {
            // The newer local edit started from the submitted input, not
            // from any remote changes that were merged into the response.
            recordCharacterBase(uid, id, character);
            if (prior) setUnconfirmedSheet(uid, id);
            for (const other of outcome.alternatives) reportCloudConflict(outcome.result.name, other);
        }
        return;
    }
    waitingForNetwork.delete(id);
    if (prior) setUnconfirmedSheet(uid, id);
    if ('removed' in outcome) {
        recordCharacterBase(uid, id);
        removeLocalCharacter(id);
        if (typeof window !== 'undefined') window.dispatchEvent(new Event('pf2e-characters-synced'));
        return { removed: true, uploaded: false, downloaded: false };
    }
    const { result, alternatives, uploaded } = outcome;
    for (const other of alternatives) reportCloudConflict(result.name, other);
    if (result !== character) adoptCloudSheet(uid, result);
    else if (stored) {
        removePendingSave(id);
        recordCharacterBase(uid, id, result);
    }
    return { uploaded, downloaded: result !== character, removed: false };
}

export interface CloudCharacters {
    /** Live characters */
    alive: Character[];
    /** Tombstones: character id -> deletion time (ms since epoch) */
    deletedIds: Map<string, number>;
}

/**
 * Load all characters for the authenticated user from Cloud Firestore.
 * Tombstone documents ({ deleted: true }) are separated from live characters.
 */
export async function loadCharactersFromCloud(
    user?: User | null,
    options: { fromServer?: boolean } = {},
): Promise<CloudCharacters> {
    const activeUser = user || auth.currentUser;
    if (!activeUser) {
        return { alive: [], deletedIds: new Map() };
    }

    const charsCollRef = collection(db, 'users', activeUser.uid, 'characters');
    const current = archiveGuard();
    const epoch = accountEpoch;
    // fromServer: bypass the persistent cache, so an unreachable backend throws instead of returning stale data
    const snapshot = options.fromServer ? await getDocsFromServer(charsCollRef) : await getDocs(charsCollRef);
    if (!current() || epoch !== accountEpoch) throw new CloudSyncCancelledError();

    const alive: Character[] = [];
    const deletedIds = new Map<string, number>();
    snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.deleted === true) {
            const deletedMs = new Date(data.deletedAt || data.updatedAt || 0).getTime();
            deletedIds.set(data.id || docSnap.id, Number.isNaN(deletedMs) ? 0 : deletedMs);
            return;
        }
        alive.push(readCloudCharacter(data));
    });

    return { alive, deletedIds };
}

/**
 * Delete a character from Cloud Firestore by overwriting its document with a tombstone,
 * so other devices learn about the deletion instead of re-uploading the character.
 * The id is queued in PENDING_DELETES_KEY BEFORE the write and removed only once the write is confirmed.
 * Transactions cannot enqueue blind SDK writes offline. The durable local
 * queue is retried when connectivity returns.
 * The queue also keeps the time of the deletion: a retry passes it as `deletedAt`, so the tombstone is dated when the user
 * deleted the character, not when the retry ran (a later edit elsewhere must still win over it, a stale one must not).
 * A write already in flight for the same id is not queued again: callers share its promise.
 */
export function deleteCharacterFromCloud(characterId: string, user?: User | null, deletedAt?: string): Promise<void> {
    const activeUser = user || auth.currentUser;
    if (!activeUser) return Promise.resolve();

    if (!archiveAccepts(activeUser.uid)) return Promise.reject(new CloudSyncCancelledError());
    recordCharacterBase(activeUser.uid, characterId);
    if (comparisons?.uid === activeUser.uid) comparisons.byId.delete(characterId);
    const flightKey = `${activeUser.uid}/${characterId}`;
    const inflight = inflightTombstones.get(flightKey);
    if (inflight) return inflight;

    const now = deletedAt ?? getPendingDeleteTime(characterId) ?? new Date().toISOString();
    const current = archiveGuard();
    const epoch = accountEpoch;
    const charDocRef = doc(db, 'users', activeUser.uid, 'characters', characterId);
    addPendingDelete(characterId, now);
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve();
    const write: Promise<void> = (async () => {
        const confirmed = await runTransaction(db, async tx => {
            const data = (await tx.get(charDocRef)).data();
            if (!current() || epoch !== accountEpoch) throw new CloudSyncCancelledError();
            const updated = Date.parse(data?.deletedAt || data?.updatedAt);
            if (data?.deleted && updated >= Date.parse(now)) return true;
            if (updated > Date.parse(now)) return false;
            tx.set(charDocRef, { id: characterId, deleted: true, deletedAt: now, updatedAt: now });
            return true;
        }, { maxAttempts: 4 });
        if (!confirmed || !current() || epoch !== accountEpoch) return;
        const queued = getPendingDeleteTime(characterId);
        if (queued && queued !== now) return;
        removePendingDelete(characterId);
        if (!getLatestCharacter(characterId)) removePendingSave(characterId);
    })();
    // Free the id once the write settles (resolved or rejected); the derived promise carries the same outcome to every caller.
    const tracked: Promise<void> = write.finally(() => {
        if (inflightTombstones.get(flightKey) === tracked) inflightTombstones.delete(flightKey);
    });
    inflightTombstones.set(flightKey, tracked);
    return tracked;
}

/** Share one outstanding transaction per account and character. */
const inflightTombstones = new Map<string, Promise<void>>();

/** Resolves with the promise's outcome, or rejects after `ms` (the write itself stays queued in the SDK). */
async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Timed out waiting for the cloud deletion (offline?)')), ms);
    });
    try {
        return await Promise.race([promise, timeout]);
    } finally {
        if (timer) clearTimeout(timer);
    }
}

const PENDING_WRITES_TIMEOUT_MS = 10000;

/** Test helper: reset module state (in-flight tombstone writes). */
export function _resetFirebaseSyncForTests(): void {
    sheetWrites.clear();
    waitingForNetwork.clear();
    divergentCopies.clear();
    comparisons = undefined;
    inflightTombstones.clear();
    inflightSync = null;
}

async function waitForPendingWritesWithTimeout(ms: number): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Timed out waiting for pending writes (offline?)')), ms);
    });
    try {
        await Promise.race([waitForPendingWrites(db), timeout]);
    } finally {
        if (timer) clearTimeout(timer);
    }
}

export function isInvalidCloudDocument(error: unknown): boolean {
    return (error as { code?: string } | null)?.code === 'invalid-argument';
}

// Opening a sheet or changing a custom library can save a local normalization at
// the same updatedAt. Adopting another tab's or the cloud's copy is read-only.
// Incomplete libraries keep the original snapshot. Compare both prepared views on a tie.
async function loadSheetComparison() {
    try {
        await loadGameData();
        const { prepareStoredCharacter } = await import('../utils/prepareStoredCharacter');
        return (local: Character, cloud: Character) => {
            try {
                return sameCharacterContent(prepareStoredCharacter(structuredClone(local)), prepareStoredCharacter(structuredClone(cloud)));
            } catch (error) {
                console.warn('Cannot compare stored characters', local.id, error);
                return false;
            }
        };
    } catch (error) {
        // Missing data or an unreadable sheet must never confirm an unverified copy.
        console.warn('Cannot load sheet comparison', error);
        return () => false;
    }
}

export interface CloudSyncSummary {
    uploaded: number;
    downloaded: number;
    removed: number;
    /** Rejected copies still waiting for a later sync, in archive order. */
    rejected: string[];
    rejectedIds: string[];
}

/** Downloads may already be committed locally when the account cannot write. */
export class CloudSyncDeniedError extends Error {
    readonly code = 'permission-denied';
    constructor(cause: unknown, readonly result: CloudSyncSummary) {
        super('Cloud writes denied', { cause });
    }
}

/**
 * Two-way synchronization between Local Storage and Cloud Firestore:
 * - Cloud characters newer than local (or missing locally) are imported to local storage.
 * - Local characters newer than cloud (or missing in cloud) are uploaded to Firestore.
 * - Cloud tombstones remove the local copy, unless it was modified after the deletion (then it is restored).
 * Returns the final merged list of characters.
 */
export async function syncCharactersWithCloud(user?: User | null): Promise<CloudSyncSummary & {
    merged: Character[];
    /** Ids whose local and cloud copies have the same updatedAt but different content (neither is overwritten) */
    conflicts: string[];
}> {
    const activeUser = user || auth.currentUser;
    if (!activeUser) {
        throw new Error('User not authenticated');
    }

    // 0. Retry cloud deletions that failed earlier (offline, etc.)
    //    Retries run in parallel and the whole step is bounded: offline a write never settles, and it must not hang the sync
    //    (nor take 10 s per queued id). Each retry keeps the original deletion time; a write still in flight is reused, not queued again.
    //    Deletions this account made offline before it signed out come back first (they were set aside at logout).
    //    Those may be old (days or months): before writing their tombstone the cloud is looked at, and a copy that another device edited
    //    AFTER the deletion is kept (the tombstone is dropped), as the sync does for a local copy edited after a cloud tombstone.
    //    Leave the entry parked until the initial check succeeds. The transaction
    //    checks again at commit time, including ordinary retries.
    //    An entry without a deletion time (an older queue of plain ids) cannot be compared: a live cloud copy is kept, no tombstone.
    //    Every wait below can outlive the account (logout, account change): after each one `ensureActive` stops the sync before it moves
    //    an entry between the queues or writes anything, so nothing of this account leaks into the next one's queue or cloud paths.
    const startEpoch = accountEpoch;
    const ensureActive = (): void => {
        const signedIn = auth.currentUser;
        if (startEpoch !== accountEpoch || !archiveAccepts(activeUser.uid)
            || (signedIn && signedIn.uid !== activeUser.uid)) throw new CloudSyncCancelledError();
    };
    ensureActive();
    if (comparisons?.uid !== activeUser.uid) comparisons = { uid: activeUser.uid, byId: new Map() };
    const equivalentCopies = comparisons.byId;
    const parkedDeletes = getParkedDeletes(activeUser.uid);
    const heldBack = new Set<string>();
    if (parkedDeletes.length > 0) {
        let cloud: CloudCharacters | null = null;
        try {
            cloud = await loadCharactersFromCloud(activeUser, { fromServer: true });
        } catch (err) {
            // Cloud unreachable: nothing is written for these ids now (they stay parked, and the live copy is not downloaded meanwhile)
            console.error('Could not check the cloud before retrying the deletions set aside at logout:', err);
            parkedDeletes.forEach(({ id }) => heldBack.add(id));
        }
        ensureActive();
        if (cloud) {
            for (const { id, at } of parkedDeletes) {
                const deletedMs = Date.parse(at ?? '');
                const liveCopy = cloud.alive.find((c) => c.id === id);
                const keepLiveCopy = liveCopy !== undefined && (Number.isNaN(deletedMs) || Date.parse(liveCopy.updatedAt ?? '') > deletedMs);
                // A tombstone already in the cloud needs no second write either
                if (keepLiveCopy || cloud.deletedIds.has(id)) dropParkedDelete(activeUser.uid, id);
                else commitParkedDelete(activeUser.uid, id);
            }
        }
    }
    const retryIds = getPendingDeletes().filter((id) => !heldBack.has(id));
    if (retryIds.length > 0) {
        const retries = retryIds.map((id) => deleteCharacterFromCloud(id, activeUser, getPendingDeleteTime(id)));
        try {
            const outcomes = await withTimeout(Promise.allSettled(retries), PENDING_WRITES_TIMEOUT_MS);
            outcomes.forEach((outcome, index) => {
                if (outcome.status === 'rejected') console.error(`Retry of cloud deletion for character ${retryIds[index]} failed:`, outcome.reason);
            });
        } catch (err) {
            console.error('Retry of cloud deletions did not finish in time:', err);
        }
        ensureActive();
    }
    // Ids whose tombstone is still not confirmed: the cloud may still hold the live document, which must not be downloaded back
    const stillDeleting = new Set([...getPendingDeletes(), ...heldBack]);

    // Cache reads include pending local writes: make sure they reached the server first (bounded, so offline cannot hang)
    await waitForPendingWritesWithTimeout(PENDING_WRITES_TIMEOUT_MS);
    ensureActive();

    const presentBeforeRead = new Set(loadCharacters().map(c => c.id));
    const { alive: cloudAll, deletedIds } = await loadCharactersFromCloud(activeUser, { fromServer: true });
    ensureActive();
    // A newer explicit edit supersedes a deletion. Retire that request
    // only after recovering the winning document from the server.
    for (const row of cloudAll) {
        if (!stillDeleting.has(row.id) || heldBack.has(row.id)) continue;
        const at = getPendingDeleteTime(row.id);
        if (at && stamp(row) > Date.parse(at)) {
            stillDeleting.delete(row.id);
            removePendingDelete(row.id);
        }
    }
    waitingForNetwork.clear();
    const localList = loadCharacters();
    const cloudList = cloudAll.filter(c => !stillDeleting.has(c.id));
    // The sync's uploads are registered as in-flight saves, like the autosaves': the logout waits for them or refuses to wipe the archive
    let uploaded = 0;
    const failed = new Set<string>();
    const invalid = new Set<string>();
    let denied: unknown;
    const uploadChar = async (char: Character): Promise<void> => {
        const pending = getPendingSaves().includes(char.id);
        addPendingSave(char.id);
        try {
            await trackInflightSave(char.id, commitSheet(char, activeUser, pending).then(outcome => {
                if (outcome?.uploaded) uploaded++;
                if (outcome?.downloaded) downloaded++;
                if (outcome?.removed) removed++;
            }));
        } catch (error) {
            ensureActive();
            // A permission error may affect the whole account. Only classify it
            // as document-specific if another upload succeeds in this round.
            if ((error as { code?: string } | null)?.code === 'permission-denied') denied = error;
            else if (isInvalidCloudDocument(error)) invalid.add(char.id);
            else throw error;
            failed.add(char.id);
        }
    };

    const localMap = new Map(localList.map(c => [c.id, c]));
    const cloudMap = new Map(cloudList.map(c => [c.id, c]));
    for (const id of equivalentCopies.keys()) {
        if (!localMap.has(id) || !cloudMap.has(id) || deletedIds.has(id)) equivalentCopies.delete(id);
    }

    let downloaded = 0;
    let removed = 0;
    const conflicts: string[] = [];
    let samePreparedContent: Awaited<ReturnType<typeof loadSheetComparison>> | undefined;
    // Re-importing bundled gear advances its revision even if all ids already
    // exist. Share one snapshot across the characters in this sync.
    let gear: { revision: number; json: string } | undefined;
    const gearKey = () => {
        const revision = getCustomGearRevision();
        if (gear?.revision !== revision) gear = { revision, json: JSON.stringify(getCustomGear()) };
        return gear.json;
    };

    // 1. Process all local characters
    const uncertain = unconfirmedSheets(activeUser.uid);
    for (const [id, snapshot] of localMap.entries()) {
        ensureActive();
        const localChar = getLatestCharacter(id);
        if (!localChar || localChar.updatedAt !== snapshot.updatedAt) continue;
        divergentCopies.delete(id);
        const cloudChar = cloudMap.get(id);
        // Even equal copies may be the result of a lost acknowledgement.
        // Serialize the recovery with autosave and re-read in the transaction.
        if (uncertain.has(id) && cloudChar && !stillDeleting.has(id)) {
            await uploadChar(localChar);
            continue;
        }
        const previous = equivalentCopies.get(id);
        if (previous && cloudChar && previous.revision === getCustomPackRevision() && previous.gear === gearKey()
            && previous.local === JSON.stringify(localChar) && previous.cloud === JSON.stringify(cloudChar)) {
            removePendingSave(id);
            continue;
        }
        equivalentCopies.delete(id);
        const deletedAt = deletedIds.get(id);
        if (deletedAt !== undefined) {
            const localTime = new Date(localChar.updatedAt || 0).getTime();
            if (localTime > deletedAt) {
                // Modified after the deletion -> restore, overwriting the tombstone
                await uploadChar(localChar);
            } else {
                // Deleted elsewhere -> drop the local copy without touching the cloud
                recordCharacterBase(activeUser.uid, id);
                removeLocalCharacter(id);
                removed++;
            }
        } else if (!cloudChar) {
            // Missing in cloud -> upload
            await uploadChar(localChar);
        } else {
            const localTime = new Date(localChar.updatedAt || 0).getTime();
            const cloudTime = new Date(cloudChar.updatedAt || 0).getTime();

            const alternatives = new Set<Character>();
            const result = await reconcileSheet(activeUser.uid, localChar, cloudChar,
                getPendingSaves().includes(id), alternatives);
            ensureActive();
            if (getLatestCharacter(id)?.updatedAt !== localChar.updatedAt) continue;
            if (result && result !== cloudChar) {
                // Use the original local edit, never a merge based on a stale collection read.
                await uploadChar(localChar);
            } else if (result && (cloudTime > localTime || alternatives.size)) {
                for (const other of alternatives) reportCloudConflict(cloudChar.name, other);
                adoptCloudSheet(activeUser.uid, cloudChar);
                downloaded++;
            } else {
                let same = sameCharacterContent(localChar, cloudChar);
                if (!same && localTime === cloudTime) {
                    samePreparedContent ??= await loadSheetComparison();
                    ensureActive();
                    // Opening the sheet during the download can replace the cached
                    // object. Skipping it here would upload it unchecked in step 3.
                    const current = getCharacter(id);
                    if (!current || current.updatedAt !== localChar.updatedAt) continue;
                    same = samePreparedContent(current, cloudChar);
                    if (same) equivalentCopies.set(id, {
                        local: JSON.stringify(current), cloud: JSON.stringify(cloudChar),
                        revision: getCustomPackRevision(), gear: gearKey(),
                    });
                }
                if (same) {
                    removePendingSave(id);
                    recordCharacterBase(activeUser.uid, id, cloudChar, true);
                } else {
                    // Neither can be proven older, so neither overwrites the other until one is edited.
                    conflicts.push(id);
                    divergentCopies.set(id, localChar.updatedAt);
                    addPendingSave(id);
                }
            }
        }
    }

    // 2. Process cloud characters that are missing locally
    ensureActive();
    for (const [id, cloudChar] of cloudMap.entries()) {
        // A deletion made during the collection read may already have
        // finished, leaving neither a local row nor a pending tombstone.
        if (!presentBeforeRead.has(id) && !localMap.has(id) && !getCharacter(id) && !getPendingDeletes().includes(id)) {
            adoptCloudSheet(activeUser.uid, cloudChar);
            downloaded++;
        }
    }

    // 3. Retry cloud saves that failed earlier and were not already uploaded by the merge above
    //    A restore may have arrived since step 1. Its transaction rechecks the tombstone.
    for (const id of getPendingSaves()) {
        ensureActive();
        if (failed.has(id) || conflicts.includes(id)) continue;
        const localChar = loadCharacters().find(c => c.id === id);
        if (!localChar) {
            removePendingSave(id);
            continue;
        }
        try {
            await uploadChar(localChar);
        } catch (err) {
            console.error(`Retry of cloud save for character ${id} failed:`, err);
        }
    }

    ensureActive();
    const finalMerged = loadCharacters();
    const pending = new Set(getPendingSaves());
    const generalDenial = denied && !uploaded;
    const individual = generalDenial ? invalid : failed;
    const waiting = finalMerged.filter(c => individual.has(c.id) && pending.has(c.id));
    const summary = {
        uploaded, downloaded, removed,
        rejected: waiting.map(c => c.name), rejectedIds: waiting.map(c => c.id),
    };
    if (conflicts.length > 0) console.warn('Cloud sync: local and cloud copies diverge with the same timestamp', conflicts);
    if (generalDenial) throw new CloudSyncDeniedError(denied, summary);
    return { ...summary, merged: finalMerged, conflicts };
}

/** Minimum delay between background (foreground/online triggered) syncs */
export const BACKGROUND_SYNC_MIN_INTERVAL_MS = 30000;

type SyncResult = Awaited<ReturnType<typeof syncCharactersWithCloud>>;
let inflightSync: Promise<SyncResult> | null = null;
let syncUid: string | undefined;
let lastSyncStartedAt = 0;

/**
 * Sync guarded against concurrency (a running sync is reused) and, unless `force` is set,
 * throttled to one run per BACKGROUND_SYNC_MIN_INTERVAL_MS. Returns null when skipped by the throttle.
 */
export function syncCharactersThrottled(
    user?: User | null,
    options: { force?: boolean } = {},
): Promise<SyncResult> | null {
    const uid = (user || auth.currentUser)?.uid;
    if (uid && (!archiveAccepts(uid) || (auth.currentUser && uid !== auth.currentUser.uid))) {
        return Promise.reject(new CloudSyncCancelledError());
    }
    if (uid !== syncUid) {
        if (syncUid) cancelRunningCloudSync();
        syncUid = uid;
    }
    if (inflightSync) return inflightSync;
    const now = Date.now();
    if (!options.force && now - lastSyncStartedAt < BACKGROUND_SYNC_MIN_INTERVAL_MS) return null;
    const previousStart = lastSyncStartedAt;
    lastSyncStartedAt = now;
    const run = syncCharactersWithCloud(user).catch((err) => {
        // A failed sync must not block the next foreground/online retry
        if (inflightSync === run) lastSyncStartedAt = previousStart;
        throw err;
    }).finally(() => {
        if (inflightSync === run) inflightSync = null;
    });
    inflightSync = run;
    return run;
}

/**
 * Sync fired when the network comes back ('online' event). With anything waiting in the local queues (deletions not written yet, saves
 * not confirmed) it bypasses the 30 s limit: offline a deletion is only in the local queue (no setDoc) and a sync that failed offline
 * leaves the limit at the last successful one, so a throttled run could return null and the tombstone would not reach the cloud for the whole
 * session. With empty queues the normal limit applies (a flapping connection does not cause a burst of syncs).
 */
export function syncCharactersOnReconnect(user?: User | null): Promise<SyncResult> | null {
    const queued = getPendingDeletes().length > 0 || getPendingSaves().length > 0;
    return syncCharactersThrottled(user, { force: queued });
}

/** Test helper: reset throttle state. */
export function _resetSyncThrottleForTests(): void {
    inflightSync = null;
    lastSyncStartedAt = 0;
}
