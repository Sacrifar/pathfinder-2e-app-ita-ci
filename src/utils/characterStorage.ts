import type { Character } from '../types';
import type { ActiveEffect } from '../types/character';
import { getClassNameById } from '../data/classMetadata';
import { CLASS_OWNED_FIELDS } from './classOwnedFields';
import { COMPANION_FIELDS, COMPANION_SOURCES } from './companionIds';
import { getEquippedShieldEntry } from './equippedDefense';
import { readBundledCharacter } from './customPack';
import { archiveGuard, archiveIsCurrent, archiveOwner, bindArchive } from './archiveSession';
import { forgetFailedCustomKey, getFailedCustomKeys, safeSetItem, setItemNoRetry, withStorageSpace } from './safeStorage';
import { canonical, clearSyncBases, recordCharacterBase, rememberOriginals } from './syncBases';

/**
 * Single owner of the 'pf2e-characters' localStorage key.
 * Reads go through an in-memory cache; writes update the cache immediately and
 * persist with a short debounce (or immediately with { immediate: true }).
 * Stored format is a plain JSON array of Character.
 */
export const CHARACTERS_STORAGE_KEY = 'pf2e-characters';
const DEBOUNCE_MS = 400;
const CLOUD_DEBOUNCE_MS = 1000;
/** localStorage key of the queue of cloud deletions (tombstones) that still have to be written */
export const PENDING_DELETES_KEY = 'pf2e-pending-deletes';

/** localStorage key of the queue of character ids whose cloud save failed and must be retried */
export const PENDING_SAVES_KEY = 'pf2e-pending-saves';

export interface CloudSynchronizer {
    save: (character: Character) => Promise<void>;
    delete: (id: string) => Promise<void>;
}

interface SaveOptions {
    immediate?: boolean;
}

type Field = keyof Character;
interface SheetEdit {
    automatic: boolean;
    recalculate: (merged: Character) => Character;
}

interface UpsertOptions extends SaveOptions {
    /** The sheet has checked its base against getLatestCharacter. Keep that disk snapshot until flush. */
    sheetEdit?: SheetEdit;
    /** Copy downloaded from the cloud: keep its updatedAt and never upload it back. */
    fromCloud?: boolean;
    /** Silent normalization (migration/recalculation when a sheet is opened): keep updatedAt, stay local-only. */
    silent?: boolean;
}

let cache: Character[] | null = null;
let cachedRaw: string | null | undefined;
let dirty = false;
/** Characters changed / deleted by this tab since the last successful write (used to merge another tab's changes after a failure). */
const unsavedIds = new Set<string>();
// Only sheet gestures have a known base. Imports and explicit replacements keep their own semantics.
const sheetEdits = new Map<string, { base: Character; automatic: Set<Field>; recalculate: SheetEdit['recalculate'] }>();
const unsavedDeletes = new Map<string, number>();
let timer: ReturnType<typeof setTimeout> | null = null;
let listenersRegistered = false;

let cloudSynchronizer: CloudSynchronizer | null = null;
let cloudSaveTimer: ReturnType<typeof setTimeout> | null = null;
const pendingCloudSaves = new Map<string, Character>();
const inflightCloudOps = new Set<Promise<unknown>>();

function trackCloudOp(op: Promise<unknown>): void {
    inflightCloudOps.add(op);
    const done = () => { inflightCloudOps.delete(op); };
    op.then(done, done);
}

/** Resolves once every cloud save/delete started so far has settled (success or failure). */
export async function waitForCloudOps(): Promise<void> {
    while (inflightCloudOps.size > 0) {
        await Promise.allSettled(Array.from(inflightCloudOps));
    }
}

/**
 * Like waitForCloudOps, but gives up after `timeoutMs` (a cloud write that never settles, e.g. offline, must not block the
 * caller forever; the loop stops too, also for operations started while waiting). Resolves true when everything settled,
 * false on timeout. Unfinished saves/deletes stay in the pending queues and are retried by the next sync.
 */
export async function waitForCloudOpsWithTimeout(timeoutMs: number): Promise<boolean> {
    let expired = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<false>((resolve) => {
        timer = setTimeout(() => { expired = true; resolve(false); }, timeoutMs);
    });
    const drain = (async (): Promise<true> => {
        while (!expired && inflightCloudOps.size > 0) {
            await Promise.allSettled(Array.from(inflightCloudOps));
        }
        return true;
    })();
    try {
        return await Promise.race([drain, timeout]);
    } finally {
        if (timer) clearTimeout(timer);
    }
}

/**
 * Queue of ids persisted under one localStorage key (pending cloud deletions / saves), shared by every tab. B608: it is written through
 * `safeSetItem`, so a full or blocked storage raises the common save-error notice. The queue is kept as DELTAS (`adds` / `removes`: what
 * this tab changed and could not write yet), never as a full copy: every read and every write merges the deltas with the storage as it is
 * RIGHT NOW (union for adds, targeted removal for removes), so an id another tab wrote in the meantime is neither lost nor overwritten
 * by a stale snapshot. The notice's retry also recomputes the merge at retry time. Once the write works (or the key is no longer failed)
 * the storage holds the queue again and the deltas are dropped.
 */
interface IdQueue {
    key: string;
    /** Optional second key holding `{ id: ISO time }` for the queued ids (see `QueueEntry`). The ids key never holds anything but strings. */
    timesKey?: string;
    adds: Set<string>;
    removes: Set<string>;
    /** Time attached to an unwritten add or an unwritten time (ISO string): see `QueueEntry`. */
    addTimes: Map<string, string>;
}

/**
 * One queue item. The ids key is ALWAYS a plain array of id strings (the original format): a tab still running the previous version of the
 * app reads only strings and rewrites the queue from them, so any other shape in that key would be erased by it (a deletion made offline
 * would then come back after the next sync). The deletion queue keeps the ORIGINAL deletion time (a retry after a reload writes the tombstone
 * with it instead of the retry time) in a SEPARATE key (`PENDING_DELETE_TIMES_KEY`, `{ id: ISO }`): an old reader ignores it, and the new reader
 * only trusts a time for an id that is in the queue. A `{ id, at }` item written by the intermediate version is still read (the time is
 * kept) and is rewritten as id + separate time at the next write.
 */
interface QueueEntry {
    id: string;
    at?: string;
}

/** localStorage key of the original deletion times of the queued deletions: `{ [characterId]: ISO string }` */
export const PENDING_DELETE_TIMES_KEY = 'pf2e-pending-delete-times';

const pendingDeletesQueue: IdQueue = { key: PENDING_DELETES_KEY, timesKey: PENDING_DELETE_TIMES_KEY, adds: new Set(), removes: new Set(), addTimes: new Map() };
const pendingSavesQueue: IdQueue = { key: PENDING_SAVES_KEY, adds: new Set(), removes: new Set(), addTimes: new Map() };

function clearDeltas(queue: IdQueue): void {
    queue.adds.clear();
    queue.removes.clear();
    queue.addTimes.clear();
}

/** True while the queue's ids key, or its times key, is a key whose last write failed. */
function queueKeyFailed(queue: IdQueue): boolean {
    const failedKeys = getFailedCustomKeys();
    return failedKeys.includes(queue.key) || (queue.timesKey !== undefined && failedKeys.includes(queue.timesKey));
}

function readStoredTimes(timesKey: string | undefined): Record<string, string> {
    if (!timesKey) return {};
    try {
        const raw = localStorage.getItem(timesKey);
        if (!raw) return {};
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
        const times: Record<string, string> = {};
        for (const [id, at] of Object.entries(parsed)) if (typeof at === 'string') times[id] = at;
        return times;
    } catch {
        return {};
    }
}

function readStoredEntries(queue: IdQueue): QueueEntry[] {
    try {
        const raw = localStorage.getItem(queue.key);
        if (!raw) return [];
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const times = readStoredTimes(queue.timesKey);
        const entries: QueueEntry[] = [];
        for (const item of parsed) {
            if (typeof item === 'string') {
                entries.push(times[item] ? { id: item, at: times[item] } : { id: item });
            } else if (item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string') {
                // Intermediate format { id, at }: the time inside the item wins over a separate one
                const { id, at } = item as { id: string; at?: unknown };
                const known = typeof at === 'string' ? at : times[id];
                entries.push(known ? { id, at: known } : { id });
            }
        }
        return entries;
    } catch {
        return [];
    }
}

/** The queue as it stands now: the storage as it is at this moment, plus this tab's unwritten adds, minus its unwritten removes. */
function mergedEntries(queue: IdQueue): QueueEntry[] {
    const entries = readStoredEntries(queue)
        .filter((entry) => !queue.removes.has(entry.id))
        // A time this tab could not write yet is newer than the stored one
        .map((entry) => (queue.addTimes.has(entry.id) ? { id: entry.id, at: queue.addTimes.get(entry.id) } : entry));
    for (const id of queue.adds) {
        if (entries.some((entry) => entry.id === id)) continue;
        const at = queue.addTimes.get(id);
        entries.push(at ? { id, at } : { id });
    }
    return entries;
}

function serializeIds(entries: QueueEntry[]): string {
    return JSON.stringify(entries.map((entry) => entry.id));
}

/** The times object to store, or null when no queued id has a time. */
function serializeTimes(entries: QueueEntry[]): string | null {
    const times: Record<string, string> = {};
    for (const entry of entries) if (entry.at) times[entry.id] = entry.at;
    return Object.keys(times).length > 0 ? JSON.stringify(times) : null;
}

function readIdQueue(queue: IdQueue): string[] {
    if ((queue.adds.size > 0 || queue.removes.size > 0 || queue.addTimes.size > 0) && !queueKeyFailed(queue)) clearDeltas(queue);
    return mergedEntries(queue).map((entry) => entry.id);
}

function removeKey(key: string): void {
    try {
        localStorage.removeItem(key);
    } catch (error) {
        console.error(`Failed to clear "${key}"`, error);
    }
}

/** Never throws. The deltas stay in memory when the storage refuses the write (the common notice is raised by safeSetItem). */
function persistIdQueue(queue: IdQueue): void {
    const merged = mergedEntries(queue);
    if (merged.length === 0 && !queueKeyFailed(queue)) {
        clearDeltas(queue);
        removeKey(queue.key);
        if (queue.timesKey) removeKey(queue.timesKey);
        return;
    }
    // Empty queue while the key is failed: write "[]" (tiny) so the failure is cleared and no stale queue is left in the storage
    const idsWritten = safeSetItem(queue.key, serializeIds(merged), () => serializeIds(mergedEntries(queue)));
    let timesWritten = true;
    if (queue.timesKey) {
        const times = serializeTimes(merged);
        if (times === null) {
            removeKey(queue.timesKey);
            forgetFailedCustomKey(queue.timesKey);
        } else {
            const timesKey = queue.timesKey;
            timesWritten = safeSetItem(timesKey, times, () => serializeTimes(mergedEntries(queue)) ?? '{}');
        }
    }
    if (idsWritten) {
        queue.adds.clear();
        queue.removes.clear();
    }
    // An unwritten time stays in memory (and takes precedence on read) until its key is written
    if (idsWritten && timesWritten) queue.addTimes.clear();
}

function addToQueue(queue: IdQueue, id: string, at?: string): void {
    // An id already queued keeps its entry (and its original time)
    if (readIdQueue(queue).includes(id)) return;
    queue.removes.delete(id);
    queue.adds.add(id);
    if (at) queue.addTimes.set(id, at);
    else queue.addTimes.delete(id);
    persistIdQueue(queue);
}

function removeFromQueue(queue: IdQueue, id: string): void {
    if (!readIdQueue(queue).includes(id)) return;
    queue.adds.delete(id);
    queue.addTimes.delete(id);
    queue.removes.add(id);
    persistIdQueue(queue);
}

export function getPendingDeletes(): string[] {
    return readIdQueue(pendingDeletesQueue);
}

/** The original deletion time (ISO string) recorded for a queued deletion; undefined for ids queued without one (older queues). */
export function getPendingDeleteTime(id: string): string | undefined {
    readIdQueue(pendingDeletesQueue);
    return mergedEntries(pendingDeletesQueue).find((entry) => entry.id === id)?.at;
}

/** Queue a cloud deletion; `deletedAt` (ISO) is the moment the user deleted the character, kept for retries. */
export function addPendingDelete(id: string, deletedAt?: string): void {
    addToQueue(pendingDeletesQueue, id, deletedAt);
}

export function removePendingDelete(id: string): void {
    removeFromQueue(pendingDeletesQueue, id);
}

export function getPendingSaves(): string[] {
    return readIdQueue(pendingSavesQueue);
}

export function addPendingSave(id: string): void {
    addToQueue(pendingSavesQueue, id);
}

/** Last write of an archive transfer. No retry callback may survive a rollback. */
export function persistRestoredSaves(characters: Character[], remember: (key: string) => void): boolean {
    const pending = new Set(getPendingSaves());
    const before = pending.size;
    for (const c of characters) pending.add(c.id);
    // Another tab may already have claimed the shared owner while this tab
    // was still debouncing a character created without an account.
    for (const id of unsavedIds) pending.add(id);
    if (pending.size === before && !queueKeyFailed(pendingSavesQueue)) return true;
    remember(PENDING_SAVES_KEY);
    if (!setItemNoRetry(PENDING_SAVES_KEY, JSON.stringify([...pending]))) return false;
    clearDeltas(pendingSavesQueue);
    return true;
}

export function removePendingSave(id: string): void {
    removeFromQueue(pendingSavesQueue, id);
}

export function setCloudSynchronizer(sync: CloudSynchronizer | null): void {
    // Pre-auth edits are in the durable queue. At login the initial merge
    // reconciles them with the server, never send them straight from a timer.
    if (sync && !cloudSynchronizer) pendingCloudSaves.clear();
    cloudSynchronizer = sync;
}

function flushCloudSaves(): void {
    if (cloudSaveTimer !== null) {
        clearTimeout(cloudSaveTimer);
        cloudSaveTimer = null;
    }
    if (!cloudSynchronizer || pendingCloudSaves.size === 0 || !archiveIsCurrent()) return;
    const current = archiveGuard();
    const charsToSave = Array.from(pendingCloudSaves.values());
    pendingCloudSaves.clear();
    for (const char of charsToSave) {
        const op: Promise<void> = cloudSynchronizer.save(char).then(() => {
            if (current() && getCharacter(char.id)?.updatedAt === char.updatedAt) removePendingSave(char.id);
        }).catch((err) => {
            console.error(`Failed to auto-save character ${char.id} to cloud:`, err);
            // Retried on the next sync / foreground / online
            if (current() && getCharacter(char.id)?.updatedAt === char.updatedAt) addPendingSave(char.id);
        });
        trackInflightSave(char.id, op);
    }
}

/**
 * The pending queue survives a reload. This subset is still waiting for a response in this tab:
 * the logout must wait for these requests before offering to export rejected changes.
 */
const inflightSaves = new Map<string, Promise<void>>();
export function getInflightSaveIds(): string[] {
    return Array.from(inflightSaves.keys());
}

/** After another tab has switched accounts, only this tab's outstanding edits still belong to the old one. */
export function unconfirmedCharacters(memoryOnly: boolean): Character[] {
    const ids = new Set([...pendingCloudSaves.keys(), ...getInflightSaveIds()]);
    if (!memoryOnly) for (const id of getPendingSaves()) ids.add(id);
    // At cold start the owner's archive isn't open to the UI yet. Read the
    // original directly, before the next account can claim the shared keys.
    const source = memoryOnly ? cache ?? [] : archiveIsCurrent() ? loadCharacters() : readFromStorage();
    const local = new Map(source.map(c => [c.id, c]));
    // Only fall back to the queued objects when another owner already
    // replaced the shared keys. Otherwise the refreshed list includes all
    // surviving edits, including those still waiting for a local write.
    if (memoryOnly) for (const [id, c] of pendingCloudSaves) local.set(id, c);
    return [...local.values()].filter(c => ids.has(c.id));
}

/**
 * Registers a cloud save started outside the debounced autosave (the sync's own uploads) as in flight: the logout waits for it
 * (`waitForCloudOps*`) and, if it never settles, refuses to wipe the archive (`getInflightSaveIds`). The outcome stays the caller's:
 * the returned promise is `op` itself.
 */
export function trackInflightSave(id: string, op: Promise<void>): Promise<void> {
    inflightSaves.set(id, op);
    const settled = () => { if (inflightSaves.get(id) === op) inflightSaves.delete(id); };
    void op.then(settled, settled);
    trackCloudOp(op);
    return op;
}

function parseCharacters(raw: string | null | undefined): Character[] {
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(readBundledCharacter) : [];
}

function readFromStorage(): Character[] {
    try {
        const raw = localStorage.getItem(CHARACTERS_STORAGE_KEY);
        const characters = parseCharacters(raw);
        if (archiveIsCurrent()) cachedRaw = raw;
        return characters;
    } catch (error) {
        console.error('Failed to parse saved characters', error);
        return [];
    }
}

/** Why the local write failed: storage full (QuotaExceededError and its legacy variants) or any other exception. */
export interface StorageSaveError {
    reason: 'quota' | 'unavailable';
    error: unknown;
}

export type SaveResult = { ok: true } | ({ ok: false } & StorageSaveError);

const OK: SaveResult = { ok: true };

let saveError: StorageSaveError | null = null;
const saveErrorListeners = new Set<() => void>();

function setSaveError(next: StorageSaveError | null): void {
    if (saveError === next) return;
    saveError = next;
    saveErrorListeners.forEach((listener) => listener());
}

/** Current local save failure (null while saving works). Stable reference between changes. */
export function getStorageSaveError(): StorageSaveError | null {
    return saveError;
}

export function hasStorageSaveError(): boolean {
    return saveError !== null;
}

/** Number of local writes that succeeded so far: tells a real save apart from an error cleared by clearLocalCharacters() (logout). */
let successfulWrites = 0;
export function getSuccessfulSaveCount(): number {
    return successfulWrites;
}

export function subscribeStorageSaveError(listener: () => void): () => void {
    saveErrorListeners.add(listener);
    return () => { saveErrorListeners.delete(listener); };
}

function isQuotaError(error: unknown): boolean {
    if (!error || typeof error !== 'object') return false;
    const { name, code } = error as { name?: unknown; code?: unknown };
    return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || code === 22 || code === 1014;
}

function writeToStorage(): SaveResult {
    if (!cache || !archiveIsCurrent()) return OK;
    try {
        // Serialize first so a change arriving during that work is also seen.
        let raw = JSON.stringify(cache);
        if (cachedRaw !== undefined && cachedRaw !== localStorage.getItem(CHARACTERS_STORAGE_KEY)) {
            refreshCharacters();
            if (typeof window !== 'undefined') window.dispatchEvent(new Event('pf2e-characters-synced'));
            if (!dirty) return OK;
            raw = JSON.stringify(cache);
        }
        withStorageSpace(CHARACTERS_STORAGE_KEY, () => localStorage.setItem(CHARACTERS_STORAGE_KEY, raw));
        cachedRaw = raw;
        dirty = false;
        unsavedIds.clear();
        sheetEdits.clear();
        unsavedDeletes.clear();
        successfulWrites += 1;
        setSaveError(null);
        return OK;
    } catch (error) {
        // Keep the cache (and the dirty flag) so a later flush can retry
        console.error('Failed to persist characters (storage full or unavailable)', error);
        const failure: StorageSaveError = { reason: isQuotaError(error) ? 'quota' : 'unavailable', error };
        setSaveError(failure);
        return { ok: false, ...failure };
    }
}

function clearTimer(): void {
    if (timer !== null) {
        clearTimeout(timer);
        timer = null;
    }
}

/** Persist any pending write synchronously. Never throws: a failed local write is returned (and published via getStorageSaveError). */
export function flushCharacterStorage(): SaveResult {
    clearTimer();
    const result = dirty ? writeToStorage() : (saveError ? { ok: false as const, ...saveError } : OK);
    flushCloudSaves();
    return result;
}

/** Storage events may have arrived while this tab was bound to a different owner. */
export function refreshCharacters(): void {
    storedKeys.clear();
    if (!dirty) {
        cache = null;
        cachedRaw = undefined;
        return;
    }
    // Compare with the last *disk* snapshot, not with the edited cache. A
    // missing id is a deletion only if it was present in that snapshot.
    const before = new Map(parseCharacters(cachedRaw).map(c => [c.id, c]));
    let disk: Character[];
    try {
        const raw = localStorage.getItem(CHARACTERS_STORAGE_KEY);
        disk = parseCharacters(raw);
        cachedRaw = raw;
    } catch {
        // A failed read is not a deletion.
        return;
    }
    const merged = new Map(disk.map(c => [c.id, c]));
    for (const [id, at] of unsavedDeletes) {
        const other = merged.get(id);
        if (other && timeOf(other.updatedAt) > at) unsavedDeletes.delete(id);
        else merged.delete(id);
    }
    for (const c of cache ?? []) {
        if (!unsavedIds.has(c.id)) continue;
        const old = before.get(c.id);
        const other = merged.get(c.id);
        const pending = sheetEdits.get(c.id);
        if (old && pending) {
            const result = mergeSheetChanges(old, c, other, pending.automatic);
            if (result && result !== other) {
                // Only a real rebase needs fresh derived values. Never run sheet
                // logic on ordinary flushes, adoptions or explicit replacements.
                const saved = result === c ? c : stampEdit(pending.recalculate(result), c, other);
                if (other) pending.base = other;
                merged.set(c.id, saved);
                if (pendingCloudSaves.has(c.id)) pendingCloudSaves.set(c.id, saved);
            } else {
                unsavedIds.delete(c.id);
                sheetEdits.delete(c.id);
                pendingCloudSaves.delete(c.id);
            }
            continue;
        }
        // On a tie keep the committed change. An unchanged disk row must
        // still allow a silent normalization, even with no valid timestamp.
        const wins = other
            ? timeOf(c.updatedAt) > timeOf(other.updatedAt)
                || (timeOf(c.updatedAt) === timeOf(other.updatedAt) && old && sameCharacterContent(old, other))
            : !old;
        if (wins) merged.set(c.id, c);
        else {
            unsavedIds.delete(c.id);
            pendingCloudSaves.delete(c.id);
        }
    }
    cache = [...merged.values()];
    if (!unsavedIds.size && !unsavedDeletes.size) {
        dirty = false;
        setSaveError(null);
    }
}

function registerListeners(): void {
    if (listenersRegistered || typeof window === 'undefined') return;
    listenersRegistered = true;
    window.addEventListener('beforeunload', (event?: BeforeUnloadEvent) => {
        flushCharacterStorage();
        // Unsaved changes would be lost: ask the browser for confirmation
        if (saveError && event) {
            event.preventDefault();
            event.returnValue = '';
        }
    });
    window.addEventListener('pagehide', flushCharacterStorage);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushCharacterStorage();
    });
    window.addEventListener('storage', (e: StorageEvent) => {
        if (e.key === null || e.key === CHARACTERS_STORAGE_KEY) {
            if (!archiveIsCurrent()) return;
            refreshCharacters();
            if (dirty) window.dispatchEvent(new Event('pf2e-characters-changed'));
        }
    });
}

/** All stored characters (cached). Do not mutate the returned array. */
export function loadCharacters(): Character[] {
    registerListeners();
    if (!archiveIsCurrent()) return [];
    if (cache === null) cache = readFromStorage();
    return cache;
}

export function getCharacter(id: string): Character | undefined {
    return loadCharacters().find((c) => c.id === id);
}

/** In-memory state is always updated. With `immediate` returns the write outcome; otherwise the write is debounced and failures surface via getStorageSaveError. */
export function saveCharacters(list: Character[], options: SaveOptions = {}): SaveResult {
    registerListeners();
    // Track what this tab changed since the last successful write (by object identity against the previous cache)
    const previous = new Map((cache ?? []).map((c) => [c.id, c]));
    for (const c of list) {
        if (previous.get(c.id) !== c) { unsavedIds.add(c.id); unsavedDeletes.delete(c.id); }
        previous.delete(c.id);
    }
    previous.forEach((c, id) => {
        unsavedIds.delete(id);
        sheetEdits.delete(id);
        unsavedDeletes.set(id, Math.max(Date.now(), timeOf(c.updatedAt) + 1));
    });
    cache = list;
    dirty = true;
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('pf2e-characters-changed'));
    if (options.immediate) return flushCharacterStorage();
    clearTimer();
    timer = setTimeout(() => {
        timer = null;
        flushCharacterStorage();
    }, DEBOUNCE_MS);
    return OK;
}

function contentKey(character: Character): string {
    const { updatedAt: _updatedAt, ...rest } = character;
    return canonical(rest)!;
}

/** Content key of each stored copy at the time it was stored (detects later in-place mutations of that same object). */
const storedKeys = new Map<string, { object: Character; key: string }>();

function storedKeyOf(existing: Character): string {
    const snapshot = storedKeys.get(existing.id);
    return snapshot && snapshot.object === existing ? snapshot.key : contentKey(existing);
}

/** True when two characters differ at most by `updatedAt` (key order and undefined fields ignored). */
export function sameCharacterContent(a: Character, b: Character): boolean {
    return contentKey(a) === contentKey(b);
}

export type ConflictCopy =
    | { group: 'characters'; row: Character }
    | { group: 'monsters'; row: import('../data/gmMonsters').GMMonster }
    | { group: 'encounters'; row: import('./gmEncounterLibrary').GMEncounter };
type SheetConflict = { name: string; deleted: boolean; cloud?: boolean; other?: Character; copies?: ConflictCopy[] };
let sheetConflict: SheetConflict | null = null;
const queuedConflicts: SheetConflict[] = [];
export function reportCloudConflict(name: string, other: Character): void {
    reportConflictCopy(name, { group: 'characters', row: other });
}

export function reportConflictCopy(name: string, copy: ConflictCopy): void {
    const previous = sheetConflict?.cloud ? sheetConflict : queuedConflicts[0];
    const copies = previous?.copies ?? [];
    if (copies.some(c => c.group === copy.group && c.row.id === copy.row.id && canonical(c.row) === canonical(copy.row))) return;
    const notice = { name, deleted: false, cloud: true, other: copy.group === 'characters' ? copy.row : undefined, copies: [...copies, copy] };
    if (sheetConflict && !sheetConflict.cloud) queuedConflicts[0] = notice;
    else sheetConflict = notice;
    saveErrorListeners.forEach(listener => listener());
}
export const getSheetConflict = () => sheetConflict;
export function dismissSheetConflict(): void {
    if (!sheetConflict) return;
    sheetConflict = queuedConflicts.shift() ?? null;
    saveErrorListeners.forEach(listener => listener());
}

// A change on either side can invalidate a reference on the other. Overlap
// between groups is intentional and does not make the groups transitive.
const linkedFields: Field[][] = [
    ['equipment', 'equippedArmor', 'equippedArmorInstanceId', 'armorClass', 'equippedShield',
        'equippedShieldInstanceId', 'shieldHpBlessing'],
    ['shieldState', 'equippedShield', 'equippedShieldInstanceId', 'shieldHpBlessing'],
    ['equipment', 'loadedAmmo'],
    ['equipment', 'pendingSale'],
    ['classId', 'classSpecializationId', 'classSkillChoice', 'classKeyAbility'],
    ['secondaryClassId', 'secondaryClassSpecializationId', 'secondaryClassSkillChoice'],
    ['ancestryId', 'ancestrySize', 'heritageId', 'heritageChoice', 'heritageChoices', 'heritageGrantPicks', 'heritageSkillChoice'],
    ['backgroundId', 'backgroundChoice', 'backgroundChoices', 'backgroundSkillChoice', 'backgroundLoreChoice'],
    ['deityId', 'deitySkillChoice', 'clericDomains', 'divineFontChoice', 'sanctification'],
    ['spellcasting', 'spellbook', 'wizardSpellbook', 'wizardSpellBlending', 'wizardSpellSubstitution'],
    ['hitPoints', 'tempHpFromEffect'],
];

// Compare the part that actually changed, not the mere presence of Drained
// or Dying. Both slugs and Foundry ids occur in saved sheets.
const hpConditions = new Set(['dying', 'yZRUzMqrMmfLu0V1', 'drained', '4D2KBtexWXa6oUMR']);
const hpConditionKey = (pg: Character) => canonical((pg.conditions ?? []).filter(c => hpConditions.has(c.id)));

function invalidatesOther(base: Character, next: Character, changed: Set<Field>, other: Set<Field>): boolean {
    if (changed.has('conditions') && other.has('hitPoints') && hpConditionKey(base) !== hpConditionKey(next)) return true;
    if (changed.has('equipment') && other.has('shieldState') &&
        canonical(getEquippedShieldEntry(base)) !== canonical(getEquippedShieldEntry(next))) return true;
    // Only the departing class loses its own fields. A thesis and a change
    // of the other class do not invalidate each other.
    for (const slot of ['classId', 'secondaryClassId'] as const) {
        if (!changed.has(slot) || !base[slot]) continue;
        const name = getClassNameById(base[slot]);
        if (name && CLASS_OWNED_FIELDS[name]?.some(key => other.has(key))) return true;
    }
    return false;
}

const companionFields: Field[] = ['pets', 'minionStates', 'companionSupport', 'inventorConstruct', ...Object.values(COMPANION_FIELDS)];

// Each card, its conditions and Support share one identity, even when
// removing the card did not clear any state on the original sheet.
function changedCompanions(base: Character, next: Character, fields: Set<Field>): Set<string> {
    const ids = new Set<string>();
    if (fields.has('pets')) {
        const before = new Map(base.pets?.map(p => [p.id, p]));
        const after = new Map(next.pets?.map(p => [p.id, p]));
        for (const id of new Set([...before.keys(), ...after.keys()])) {
            if (canonical(before.get(id)) !== canonical(after.get(id))) ids.add(id);
        }
    }
    if (fields.has('minionStates')) {
        for (const id of new Set([...Object.keys(base.minionStates ?? {}), ...Object.keys(next.minionStates ?? {})])) {
            if (canonical(base.minionStates?.[id]) !== canonical(next.minionStates?.[id])) ids.add(id);
        }
    }
    if (fields.has('companionSupport')) {
        const before = new Set(base.companionSupport);
        const after = new Set(next.companionSupport);
        for (const id of [...before, ...after]) if (before.has(id) !== after.has(id)) ids.add(id);
    }
    for (const source of COMPANION_SOURCES) if (fields.has(COMPANION_FIELDS[source])) ids.add(`class-companion-${source}`);
    if (fields.has('inventorConstruct')) ids.add('construct');
    return ids;
}

// Resolve only shared collections. All other fields use the usual whole-field
// copy below. A collision on any card still rejects the entire gesture.
function mergeCompanions(base: Character, edit: Character, latest: Character, local: Set<Field>, remote: Set<Field>, result: Character): boolean {
    if (!companionFields.some(k => local.has(k)) || !companionFields.some(k => remote.has(k))) return true;
    const mine = changedCompanions(base, edit, local);
    const theirs = changedCompanions(base, latest, remote);
    if ([...mine].some(id => theirs.has(id))) return false;
    if (local.has('pets') && remote.has('pets')) {
        // PetsPanel edits in place, removes by id and appends new cards.
        // Preserve the saved order and reject ambiguous ids or a local reorder.
        if (!edit.pets || !latest.pets) return false;
        const previous = base.pets ?? [];
        const cards = new Map(latest.pets.map(p => [p.id, p]));
        const original = new Set(previous.map(p => p.id));
        const kept = new Set(edit.pets.map(p => p.id));
        if (cards.size !== latest.pets.length || original.size !== previous.length || kept.size !== edit.pets.length) return false;
        const order = [...original].filter(id => kept.has(id)).concat([...kept].filter(id => !original.has(id)));
        if (order.some((id, i) => edit.pets[i].id !== id)) return false;
        for (const id of original) if (!kept.has(id)) cards.delete(id);
        for (const pet of edit.pets) if (mine.has(pet.id)) cards.set(pet.id, pet);
        result.pets = [...cards.values()];
        local.delete('pets');
    }
    if (local.has('minionStates') && remote.has('minionStates')) {
        const states = new Map(Object.entries(latest.minionStates ?? {}));
        for (const id of mine) {
            const state = edit.minionStates?.[id];
            if (state) states.set(id, state);
            else states.delete(id);
        }
        if (states.size) result.minionStates = Object.fromEntries(states);
        else delete result.minionStates;
        local.delete('minionStates');
    }
    if (local.has('companionSupport') && remote.has('companionSupport')) {
        result.companionSupport = [...(latest.companionSupport ?? []).filter(id => !mine.has(id)),
            ...(edit.companionSupport ?? []).filter(id => mine.has(id))];
        local.delete('companionSupport');
    }
    return true;
}

function changedFields(base: Character, next: Character): Set<Field> {
    const keys = new Set([...Object.keys(base), ...Object.keys(next)] as Field[]);
    for (const key of keys) {
        if (key === 'updatedAt' || base[key] === next[key] || canonical(base[key]) === canonical(next[key])) keys.delete(key);
    }
    return keys;
}

/** When the server has moved on, the submitted sheet isn't a confirmed
 * ancestor. Only use its intermediate values to distinguish a local undo
 * from a field the player never touched. Keep the confirmed date. */
export function baseForUndoneChanges(base: Character, submitted: Character, local: Character, cloud: Character): Character {
    const result = { ...base };
    for (const key of changedFields(base, submitted)) {
        if (canonical(local[key]) !== canonical(base[key]) || canonical(cloud[key]) === canonical(base[key])) continue;
        if (key in submitted) Object.assign(result, { [key]: submitted[key] });
        else delete result[key];
    }
    return result;
}

// A recast can leave different deliveries active on each device. Let
// mergeGiftedEffects choose between them while either casting is active.
export function withoutRemovedGiftedEffects(source: Character, other: Character): Character {
    if (!source.activeEffects?.length || !other.receivedSessionGiftIds?.length) return source;
    const receipts = new Set(other.receivedSessionGiftIds);
    const active = new Set(other.activeEffects?.filter(e => e.id.startsWith('gm:')).map(e => e.effectId));
    const effects = source.activeEffects.filter(e =>
        !e.id.startsWith('gm:') || !receipts.has(e.id.slice(3)) || active.has(e.effectId));
    return effects.length === source.activeEffects.length ? source : { ...source, activeEffects: effects };
}

// A gift appends an instance. Preserve these additions even when the
// original list was edited on both devices. Never infer identity by name.
function mergeAdditions<T>(before: T[], mine: T[], theirs: T[], key: (entry: T) => string | undefined) {
    const original = new Set(before.map(key));
    const current = new Map(theirs.map(entry => [key(entry), entry]));
    const ids = new Set(mine.map(key));
    if (original.has(undefined) || ids.has(undefined) || current.has(undefined) ||
        original.size !== before.length || ids.size !== mine.length || current.size !== theirs.length) return;
    const existing = (entry: T) => original.has(key(entry));
    const mineOld = mine.filter(existing);
    const theirsOld = theirs.filter(existing);
    const mineChanged = canonical(before) !== canonical(mineOld);
    const theirsChanged = canonical(before) !== canonical(theirsOld);
    const added = mine.filter(entry => !existing(entry));
    if (!added.length && theirsOld.length === theirs.length) return;
    const collision = added.some(entry => current.has(key(entry)) && canonical(current.get(key(entry))) !== canonical(entry));
    const extra = added.filter(entry => !current.has(key(entry)));
    const rows = [...theirs, ...extra];
    const mineWithAdditions = [...mineOld, ...theirs.filter(entry => !existing(entry)), ...extra];
    return { rows, mineWithAdditions, mineChanged, theirsChanged, collision };
}

// Different deliveries can activate the same effect. As in activateGiftedEffect,
// keep the longer duration for equal picks, otherwise the latest gift.
// Manual instances (e.g. two energy types) are independent.
function mergeGiftedEffects(rows: ActiveEffect[], latest: Character): ActiveEffect[] {
    const active = new Map<string, ActiveEffect>();
    const recent = new Set(latest.activeEffects?.map(e => e.id));
    for (const effect of rows) {
        if (!effect.id.startsWith('gm:')) continue;
        const other = active.get(effect.effectId);
        const same = other && effect.rank === other.rank && canonical(effect.choices ?? {}) === canonical(other.choices ?? {});
        if (!other || (same ? (effect.roundsRemaining ?? Infinity) > (other.roundsRemaining ?? Infinity) : recent.has(effect.id))) {
            active.set(effect.effectId, effect);
        }
    }
    return rows.filter(e => !e.id.startsWith('gm:') || active.get(e.effectId) === e);
}

// An acknowledged delivery travels with its balance. Only independent
// receipts justify combining deltas. A retry or a superset already includes
// the shared coins. Ordinary competing edits to the purse still conflict.
function mergeDeliveries(base: Character, edit: Character, latest: Character, local: Set<Field>, remote: Set<Field>,
    result: Character, conflict: (name: string, other: Character) => void, combineCurrency: boolean): void {
    const receipts = (c: Character) => c.receivedSessionGiftIds ?? [];
    const seen = new Set(receipts(base));
    const mine = receipts(edit).filter(id => !seen.has(id));
    const theirs = receipts(latest).filter(id => !seen.has(id));
    if (!mine.length && !theirs.length) return;
    const uniqueMine = mine.filter(id => !theirs.includes(id));
    const uniqueTheirs = theirs.filter(id => !mine.includes(id));
    // Only coin receipts represent a payment. A shared item or effect
    // must not suppress a purchase on the other device.
    const coin = (id: string) => id.startsWith('coin_');
    const sharedCoin = mine.some(id => coin(id) && theirs.includes(id));
    const shared = uniqueMine.length < mine.length;
    if (!combineCurrency) {
        // A refund can restore the original balance. The new receipt still
        // counts as an edit for ordinary conflict detection on either side.
        if (mine.some(coin)) local.add('currency');
        if (theirs.some(coin)) remote.add('currency');
    } else if (base.currency && edit.currency && latest.currency && (!shared || mine.some(coin) || theirs.some(coin))) {
        if (!sharedCoin) {
            const purse = { ...latest.currency };
            for (const coin of ['cp', 'sp', 'gp', 'pp'] as const) {
                purse[coin] += edit.currency[coin] - base.currency[coin];
                if (!Number.isSafeInteger(purse[coin]) || purse[coin] < 0) return;
            }
            result.currency = purse;
            local.delete('currency');
        } else {
            // A shared payment cannot be subtracted from the two deltas:
            // receipts contain no amounts. Preserve the more complete purse
            // and make the other one recoverable, even for nested batches.
            const mineExtra = uniqueMine.some(coin);
            const theirsExtra = uniqueTheirs.some(coin);
            const keepMine = mineExtra && !theirsExtra;
            result.currency = keepMine ? edit.currency : latest.currency;
            if (canonical(edit.currency) !== canonical(latest.currency)) conflict(latest.name, keepMine ? latest : edit);
            local.delete('currency');
        }
    }
    result.receivedSessionGiftIds = [...new Set([...receipts(latest), ...uniqueMine])];
    local.delete('receivedSessionGiftIds');
    if (edit.sessionGiftCredits || latest.sessionGiftCredits) {
        result.sessionGiftCredits = [...new Set([...(edit.sessionGiftCredits ?? []), ...(latest.sessionGiftCredits ?? [])])].slice(-30);
        local.delete('sessionGiftCredits');
    }
}

/** Rebase one gesture as a unit. A device snapshot can contain many
 * gestures, so discard only conflicting fields and their dependencies. */
export function mergeSheetChanges(base: Character, edit: Character, latest: Character | undefined,
    automatic: boolean | ReadonlySet<Field> = false, source: 'gesture' | 'device' = 'gesture',
    conflict: (name: string, other: Character) => void = reportCloudConflict, combineCurrency = true): Character | undefined {
    const device = source === 'device';
    if (!latest) {
        reportConflict(edit, true);
        return undefined;
    }
    if (base === latest) return edit;
    const remote = changedFields(base, latest);
    if (!remote.size) return edit;
    const local = changedFields(base, edit);
    const result = { ...latest };
    // Both possible winners include all additions. Only changes to the old
    // rows participate in the ordinary conflict and dependency checks.
    let candidate = edit;
    if (device) {
        candidate = { ...edit };
        for (const field of ['equipment', 'activeEffects'] as const) {
            if (!local.has(field) && !remote.has(field)) continue;
            const lists = field === 'equipment'
                ? mergeAdditions(base.equipment ?? [], edit.equipment ?? [], latest.equipment ?? [], item => item.instanceId)
                : mergeAdditions(base.activeEffects ?? [], edit.activeEffects ?? [], latest.activeEffects ?? [], effect => effect.id);
            if (!lists) continue;
            Object.assign(result, { [field]: lists.rows });
            Object.assign(candidate, { [field]: lists.mineWithAdditions });
            if (field === 'activeEffects') {
                result.activeEffects = mergeGiftedEffects(result.activeEffects!, latest);
                candidate.activeEffects = mergeGiftedEffects(candidate.activeEffects!, latest);
            }
            if (!lists.mineChanged) local.delete(field);
            if (!lists.theirsChanged) remote.delete(field);
            if (lists.collision) conflict(latest.name, edit);
        }
        mergeDeliveries(base, edit, latest, local, remote, result, conflict, combineCurrency);
    }
    // Two listeners can produce the same transition. Two clicks on +, even
    // with identical results, are distinct intents and must still conflict.
    for (const key of local) {
        const fromListener = typeof automatic === 'boolean' ? automatic : automatic.has(key);
        if (fromListener && remote.has(key) && canonical(candidate[key]) === canonical(result[key])) {
            local.delete(key);
            remote.delete(key);
        }
    }
    if (!local.size) return device ? result : latest;
    const blocked = new Set<Field>();
    if (!mergeCompanions(base, edit, latest, local, remote, result)) {
        for (const key of companionFields) if (local.has(key)) blocked.add(key);
    }
    for (const key of local) {
        const one = new Set([key]);
        if (remote.has(key) || invalidatesOther(base, edit, one, remote) || invalidatesOther(base, latest, remote, one) ||
            linkedFields.some(group => group.includes(key) && group.some(k => remote.has(k)))) blocked.add(key);
    }
    if (blocked.size) {
        if (!device) {
            reportConflict(edit, false);
            return latest;
        }
        conflict(latest.name, edit);
        for (const key of blocked) local.delete(key);
    }
    for (const key of local) {
        if (key in candidate) Object.assign(result, { [key]: candidate[key] });
        else delete result[key];
    }
    // Neither window saw the other addition. Keep the two new companions
    // distinct when the next load merges duplicates from legacy saves.
    for (const field of Object.values(COMPANION_FIELDS)) {
        const state = result[field];
        if (base[field] || !state || state.separateFromPets) continue;
        const other = local.has(field) ? latest : edit;
        if (other.pets?.some(p => p.type === 'animal-companion' && !base.pets?.some(old => old.id === p.id))) {
            result[field] = { ...state, separateFromPets: true };
        }
    }
    return result;
}

function reportConflict(edit: Character, deleted: boolean): void {
    if (sheetConflict?.cloud) queuedConflicts.unshift(sheetConflict);
    sheetConflict = { name: edit.name, deleted };
    saveErrorListeners.forEach(listener => listener());
}

function timeOf(value: string | undefined): number {
    return value ? Date.parse(value) || 0 : 0;
}

function stampEdit(character: Character, existing: Character, latest?: Character): Character {
    const now = Math.max(Date.now(), timeOf(existing.updatedAt) + 1, timeOf(character.updatedAt) + 1, timeOf(latest?.updatedAt) + 1);
    return { ...character, updatedAt: new Date(now).toISOString() };
}

// Establish the disk snapshot at the time of a real edit or deletion,
// independently of the clock and of any storage events still queued.
function currentListForEdit(): Character[] {
    try {
        if (cachedRaw !== undefined && cachedRaw !== localStorage.getItem(CHARACTERS_STORAGE_KEY)) refreshCharacters();
    } catch { /* The persistence attempt will report unavailable storage. */ }
    return loadCharacters();
}

/** Before opening or settling a sale, include edits still in memory and disk changes whose event is queued. */
export function getLatestCharacter(id: string): Character | undefined {
    return currentListForEdit().find(c => c.id === id);
}

/**
 * Replace the character with the same id, or append it. Also schedules automatic cloud save.
 * - Identical content (updatedAt aside): nothing is written, uploaded or notified; the stored copy is returned.
 * - Real change: `updatedAt` is bumped (strictly newer than the stored copy), so sync can tell which copy is newer.
 * - `fromCloud` / `silent`: see UpsertOptions.
 * Returns the character actually stored (carries the final `updatedAt`).
 */
export function upsertCharacter(character: Character, options: UpsertOptions = {}): Character {
    if (!archiveIsCurrent()) return character;
    // The immediate write below flushes the debounce too. Never upload an older
    // edit over the cloud copy that just won the merge.
    if (options.fromCloud) pendingCloudSaves.delete(character.id);
    let list = loadCharacters();
    const existing = list.find(c => c.id === character.id);
    const keepTimestamp = options.fromCloud || options.silent;

    const key = contentKey(character);
    if (existing && storedKeyOf(existing) === key) {
        // Same content: only a cloud copy with a newer timestamp is worth adopting (so the next sync sees them equal)
        if (!options.fromCloud || timeOf(character.updatedAt) === timeOf(existing.updatedAt)) {
            if (storedKeys.get(existing.id)?.object !== existing) storedKeys.set(existing.id, { object: existing, key });
            // Nothing new to store, but an earlier write that failed (storage full) is retried by an immediate save
            if (options.immediate && dirty) {
                flushCharacterStorage();
                return getCharacter(existing.id) ?? existing;
            }
            return existing;
        }
    }

    let stored = character;
    if (!keepTimestamp && existing) {
        if (!options.sheetEdit) list = currentListForEdit();
        const owner = archiveOwner();
        if ((cloudSynchronizer || owner) && !getPendingSaves().includes(existing.id)) {
            rememberOriginals('characters', owner, [existing]);
        }
        stored = stampEdit(character, existing, list.find(c => c.id === character.id));
    } else if (options.silent && existing && !character.updatedAt) {
        stored = { ...character, updatedAt: existing.updatedAt };
    }
    storedKeys.set(stored.id, { object: stored, key });

    const index = list.findIndex(c => c.id === stored.id);
    if (options.sheetEdit && existing) {
        // A gesture and a listener can share the same debounce in either order.
        const pending = sheetEdits.get(stored.id);
        const base = pending?.base ?? existing;
        const automatic = pending?.automatic ?? new Set<Field>();
        if (options.sheetEdit.automatic) {
            // A tick on top of a manual edit to the same field cannot make
            // that gesture idempotent. Only mark fields still at their base.
            for (const field of changedFields(existing, stored)) {
                if (base === existing || canonical(base[field]) === canonical(existing[field])) automatic.add(field);
            }
        } else {
            for (const field of automatic) if (canonical(existing[field]) !== canonical(stored[field])) automatic.delete(field);
        }
        sheetEdits.set(stored.id, { base, automatic, recalculate: options.sheetEdit.recalculate });
    } else sheetEdits.delete(stored.id);
    const next = index >= 0 ? list.map((c, i) => (i === index ? stored : c)) : [...list, stored];
    saveCharacters(next, options);
    if (options.immediate && !cache?.includes(stored)) return getCharacter(stored.id) ?? stored;

    // Automatic cloud sync if enabled (a cloud download or a silent normalization is not a user change)
    if ((cloudSynchronizer || archiveOwner()) && !options.fromCloud && !options.silent) {
        // The tab may be closed before Firestore answers, or even before the debounce.
        addPendingSave(stored.id);
        // Retain the actual copy in this tab if another tab changes owners
        // and replaces the shared storage before our first auth response.
        pendingCloudSaves.set(stored.id, stored);
        // The owner can edit before Firebase loads. The first merge must compare
        // both timestamps before sending anything, even after a pagehide.
        if (!cloudSynchronizer) return stored;
        if (options.immediate) {
            flushCloudSaves();
        } else {
            if (cloudSaveTimer !== null) clearTimeout(cloudSaveTimer);
            cloudSaveTimer = setTimeout(() => {
                cloudSaveTimer = null;
                flushCloudSaves();
            }, CLOUD_DEBOUNCE_MS);
        }
    }
    return stored;
}

/** Delete character from local storage and automatically remove from cloud. */
export function deleteCharacter(id: string): void {
    if (!archiveIsCurrent()) return;
    const owner = archiveOwner();
    if (owner) recordCharacterBase(owner, id);
    pendingCloudSaves.delete(id);
    const list = currentListForEdit();
    const seen = list.find(c => c.id === id);
    const deletedAt = Math.max(Date.now(), timeOf(seen?.updatedAt) + 1);
    saveCharacters(list.filter((c) => c.id !== id), { immediate: true });

    // Automatic cloud deletion if enabled
    removePendingSave(id);
    inflightSaves.delete(id);
    if (cloudSynchronizer || owner) addPendingDelete(id, new Date(deletedAt).toISOString());
    if (cloudSynchronizer) {
        trackCloudOp(cloudSynchronizer.delete(id).catch((err) => {
            console.error(`Failed to auto-delete character ${id} from cloud:`, err);
        }));
    }
}

/** Remove a character from local storage only (no cloud deletion). Used when the cloud says it was deleted. */
export function removeLocalCharacter(id: string): void {
    pendingCloudSaves.delete(id);
    saveCharacters(loadCharacters().filter((c) => c.id !== id), { immediate: true });
    inflightSaves.delete(id);
    removePendingSave(id);
}

/**
 * Wipe the local archive (used on logout so the next account does not inherit it):
 * characters key, in-memory cache, debounce timers, pending cloud saves and the pending-deletes queue.
 * The cloud synchronizer is NOT reset here: callers flush first, then call setCloudSynchronizer(null).
 * `ownerUid` (the account that is leaving): its cloud deletions not yet confirmed are set aside (parked) for it instead of being dropped.
 * At its next sign-in the sync checks the cloud and then either puts them back into the queue (`commitParkedDelete`) or forgets them
 * (`dropParkedDelete`); without `ownerUid` they are dropped as before.
 */
export function clearLocalCharacters(options: { ownerUid?: string; memoryOnly?: boolean } = {}): void {
    if (!options.memoryOnly) clearSyncBases('characters');
    queuedConflicts.length = 0;
    clearTimer();
    if (cloudSaveTimer !== null) {
        clearTimeout(cloudSaveTimer);
        cloudSaveTimer = null;
    }
    pendingCloudSaves.clear();
    inflightCloudOps.clear();
    inflightSaves.clear();
    cache = null;
    cachedRaw = undefined;
    dirty = false;
    unsavedIds.clear();
    sheetEdits.clear();
    unsavedDeletes.clear();
    storedKeys.clear();
    dismissSheetConflict();
    setSaveError(null);
    if (options.memoryOnly) {
        for (const queue of [pendingDeletesQueue, pendingSavesQueue]) {
            clearDeltas(queue);
            forgetFailedCustomKey(queue.key);
            if (queue.timesKey) forgetFailedCustomKey(queue.timesKey);
        }
        return;
    }
    try {
        localStorage.removeItem(CHARACTERS_STORAGE_KEY);
    } catch (error) {
        console.error('Failed to clear local characters', error);
    }
    // Deletions the cloud has not confirmed yet belong to the account that made them: set them aside for it (after the archive is gone, so
    // a storage that was full has room again) before the queue is wiped
    if (options.ownerUid) parkPendingDeletes(options.ownerUid);
    // The next account must not inherit the queues, nor their unwritten deltas or a failed-key entry
    wipeIdQueue(pendingDeletesQueue);
    wipeIdQueue(pendingSavesQueue);
}

/**
 * localStorage key of the unconfirmed deletions set aside at logout: `{ [uid]: { [characterId]: ISO time or "" } }`. They are not part of the
 * queue (the next account must not see them). When the same account signs in again they stay here until the sync has checked the cloud
 * (`getParkedDeletes`), then `commitParkedDelete` moves them back into the queue or `dropParkedDelete` forgets them.
 */
export const PARKED_DELETES_KEY = 'pf2e-parked-deletes';

type ParkedDeletes = Record<string, Record<string, string>>;

function readParkedDeletes(): ParkedDeletes {
    try {
        const raw = localStorage.getItem(PARKED_DELETES_KEY);
        if (!raw) return {};
        const parsed: unknown = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
        const result: ParkedDeletes = {};
        for (const [uid, entries] of Object.entries(parsed)) {
            if (!entries || typeof entries !== 'object' || Array.isArray(entries)) continue;
            const ids: Record<string, string> = {};
            for (const [id, at] of Object.entries(entries)) ids[id] = typeof at === 'string' ? at : '';
            if (Object.keys(ids).length > 0) result[uid] = ids;
        }
        return result;
    } catch {
        return {};
    }
}

/** Plain write (no retry notice): the parked deletions belong to an account that is leaving, a notice for the next one would be wrong. */
function writeParkedDeletes(parked: ParkedDeletes): boolean {
    if (Object.keys(parked).length === 0) {
        removeKey(PARKED_DELETES_KEY);
        return true;
    }
    const written = setItemNoRetry(PARKED_DELETES_KEY, JSON.stringify(parked));
    if (!written) console.error('Failed to set aside the unconfirmed cloud deletions of the leaving account');
    return written;
}

/** Moves the queued (unconfirmed) cloud deletions under `ownerUid`; the queue itself is not touched. */
function parkPendingDeletes(ownerUid: string): void {
    const entries = mergedEntries(pendingDeletesQueue);
    if (entries.length === 0) return;
    const parked = readParkedDeletes();
    const mine = { ...(parked[ownerUid] ?? {}) };
    for (const entry of entries) mine[entry.id] = mine[entry.id] || entry.at || '';
    parked[ownerUid] = mine;
    writeParkedDeletes(parked);
}

/**
 * The deletions this account set aside at logout, with their original times (`at` is undefined for entries parked without one, e.g. from
 * an older queue of plain ids). Read-only: the entry stays parked until `commitParkedDelete` / `dropParkedDelete` is called for it, so a
 * sync that could not check the cloud yet leaves them where they are (they never reach the ordinary retry queue unchecked).
 */
export function getParkedDeletes(ownerUid: string): Array<{ id: string; at?: string }> {
    const mine = readParkedDeletes()[ownerUid];
    if (!mine) return [];
    return Object.entries(mine).map(([id, at]) => (at ? { id, at } : { id }));
}

/** Removes one parked entry (empty accounts disappear) and writes the store back. */
function removeParkedEntry(ownerUid: string, id: string): void {
    const parked = readParkedDeletes();
    const mine = parked[ownerUid];
    if (!mine || !(id in mine)) return;
    delete mine[id];
    if (Object.keys(mine).length === 0) delete parked[ownerUid];
    writeParkedDeletes(parked);
}

/**
 * Puts a parked deletion back into the queue with its original time, so the sync writes the tombstone. Call it only after the cloud was
 * checked (see `syncCharactersWithCloud`). Returns whether the id is in the queue now. The parked entry is dropped only once the queue is
 * WRITTEN: with a full storage the queue lives in memory alone (a reload before the retry would lose the deletion), and the parked copy
 * is then the only durable one (the next sign-in restores it again, adding an id is idempotent).
 */
export function commitParkedDelete(ownerUid: string, id: string): boolean {
    const at = readParkedDeletes()[ownerUid]?.[id];
    if (at === undefined) return false;
    addPendingDelete(id, at || undefined);
    if (!getPendingDeletes().includes(id)) return false;
    if (!queueKeyFailed(pendingDeletesQueue)) removeParkedEntry(ownerUid, id);
    return true;
}

/**
 * Forgets a parked deletion that must not be written (the cloud copy was edited after it, or the cloud already has the tombstone).
 * If an earlier `commitParkedDelete` could not write the queue (full storage), the entry is both parked and in the in-memory queue: the
 * queued copy (same original time) goes too, otherwise the next retry would write that stale tombstone over the newer copy. A deletion
 * the user made since (another time) is a different entry and stays.
 */
export function dropParkedDelete(ownerUid: string, id: string): void {
    const at = readParkedDeletes()[ownerUid]?.[id];
    if (at === undefined) return;
    removeParkedEntry(ownerUid, id);
    if (getPendingDeletes().includes(id) && getPendingDeleteTime(id) === (at || undefined)) removePendingDelete(id);
}

/**
 * Logout: drop the queue entirely (unwritten deltas, stored key and failed-key entry). The key is forgotten WITHOUT writing anything:
 * a still-rejecting storage would keep it failed (notice and retry carried over to the next account), and a "[]" write is pointless
 * once the key is removed.
 */
function wipeIdQueue(queue: IdQueue): void {
    clearDeltas(queue);
    removeKey(queue.key);
    forgetFailedCustomKey(queue.key);
    if (queue.timesKey) {
        removeKey(queue.timesKey);
        forgetFailedCustomKey(queue.timesKey);
    }
}

/** Test helper: reset module state. */
export function _resetCharacterStorageForTests(): void {
    queuedConflicts.length = 0;
    bindArchive(undefined);
    clearTimer();
    cache = null;
    cachedRaw = undefined;
    dirty = false;
    unsavedIds.clear();
    sheetEdits.clear();
    unsavedDeletes.clear();
    saveError = null;
    sheetConflict = null;
    saveErrorListeners.clear();
    storedKeys.clear();
    if (cloudSaveTimer !== null) {
        clearTimeout(cloudSaveTimer);
        cloudSaveTimer = null;
    }
    pendingCloudSaves.clear();
    inflightCloudOps.clear();
    inflightSaves.clear();
    cloudSynchronizer = null;
    clearDeltas(pendingDeletesQueue);
    clearDeltas(pendingSavesQueue);
}
