/**
 * Failed writes of the custom-data keys (custom gear, pack, pets…). This store is SEPARATE from the characters archive's
 * one (characterStorage's `hasStorageSaveError`): the share-link import, the notice's collapse and the logout only care
 * about the characters; the language reload also waits for the custom keys (it retries them and re-checks this store
 * before reloading); the notice shows a variant of its text when only a custom key failed.
 */
export interface CustomSaveError {
    reason: 'quota' | 'unavailable';
    conflict?: boolean;
    keys: string[];
    /** Counts the failure episodes: +1 every time the error appears after having been clear (a reduced notice belongs to one episode). */
    episode: number;
}

interface WriteGuard {
    check: (value: string) => false | 'conflict' | (() => void);
    /** Re-run the archive's merge against the latest disk contents. */
    retry: () => void;
}

interface FailedKey {
    guard?: WriteGuard;
    conflict?: boolean;
    reason: CustomSaveError['reason'];
    canRetry?: () => boolean;
    /** Gives the CURRENT value to write (the in-memory library), never a snapshot taken when the write failed. */
    current: () => string;
}

const failed = new Map<string, FailedKey>();
const listeners = new Set<() => void>();
let published: CustomSaveError | null = null;
let episodeCount = 0;

function isQuota(error: unknown): boolean {
    const e = error as { name?: string; code?: number } | null;
    return !!e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || e.code === 1014);
}

export const syncBaseKeys = {
    characters: 'pf2e-sync-base-characters',
    monsters: 'pf2e-sync-base-monsters',
    encounters: 'pf2e-sync-base-encounters',
};
export const syncMarkKeys = {
    characters: 'pf2e-sync-mark-characters',
    monsters: 'pf2e-sync-mark-monsters',
    encounters: 'pf2e-sync-mark-encounters',
};
export const gmEditKeys = {
    monsters: 'pf2e-sync-edits-monsters',
    encounters: 'pf2e-sync-edits-encounters',
};
const unconfirmedSheetsKey = 'pf2e-sync-unconfirmed-sheets';

// Only keep a tab-local fallback when the disk write failed or this tab
// evicted it. A different tab may have already consumed a durable record.
let recoveryBackup: { storage?: Storage; raw: string } | undefined;
export function readSheetRecovery(): string | null {
    let storage: Storage | undefined;
    try {
        storage = localStorage;
        const saved = storage.getItem(unconfirmedSheetsKey);
        if (saved !== null) return saved;
    } catch { /* unavailable */ }
    return recoveryBackup && recoveryBackup.storage === storage ? recoveryBackup.raw : null;
}

export function writeSheetRecovery(raw?: string): void {
    recoveryBackup = undefined;
    let storage: Storage | undefined;
    try {
        storage = localStorage;
        if (raw && raw.length <= 256_000 && setItemNoRetry(unconfirmedSheetsKey, raw)) return;
        storage.removeItem(unconfirmedSheetsKey);
    } catch { /* unavailable */ }
    if (raw) recoveryBackup = { storage, raw };
}

/** Reclaim disposable snapshots before failing a user write. Never evict
 * another snapshot just to make room for a cache write. */
export function withStorageSpace(key: string, write: () => void): void {
    try { write(); }
    catch (error) {
        const keys = [...Object.values(syncBaseKeys), ...Object.values(syncMarkKeys)];
        if (!isQuota(error) || keys.includes(key) || Object.values(gmEditKeys).includes(key) || key === unconfirmedSheetsKey) throw error;
        let freed = false;
        for (const cache of keys) {
            if (localStorage.getItem(cache) === null) continue;
            localStorage.removeItem(cache);
            freed = true;
        }
        if (freed) {
            try { write(); return; }
            catch (retry) { if (!isQuota(retry)) throw retry; }
        }
        freed = false;
        for (const index of [...Object.values(gmEditKeys), unconfirmedSheetsKey]) {
            const raw = localStorage.getItem(index);
            if (raw === null) continue;
            if (index === unconfirmedSheetsKey) recoveryBackup = { storage: localStorage, raw };
            localStorage.removeItem(index);
            freed = true;
        }
        if (!freed) throw error;
        write();
    }
}

function publish(): void {
    let next: CustomSaveError | null = null;
    if (failed.size > 0) {
        const entries = Array.from(failed.entries());
        if (!published) episodeCount += 1;
        next = {
            conflict: entries.some(([, f]) => f.conflict),
            reason: entries.some(([, f]) => f.reason === 'quota') ? 'quota' : 'unavailable',
            keys: entries.map(([k]) => k),
            episode: episodeCount,
        };
    }
    published = next;
    listeners.forEach((listener) => listener());
}

/**
 * `localStorage.setItem` that never throws, not even when reaching `localStorage` itself throws (SecurityError with blocked
 * storage). On failure it logs, remembers the key in the custom-save-error store and returns false. `current` (optional)
 * gives the value to write again on an explicit retry; without it the last value passed here is used.
 */
export function safeSetItem(key: string, value: string, current?: () => string, canRetry?: () => boolean, guard?: WriteGuard): boolean {
    let conflict = false;
    try {
        const commit = guard?.check(value);
        if (commit === false || commit === 'conflict') {
            conflict = commit === 'conflict';
            throw new Error('Storage write blocked');
        }
        withStorageSpace(key, () => localStorage.setItem(key, value));
        commit?.();
        if (failed.delete(key)) publish();
        return true;
    } catch (error) {
        try {
            console.error(`Failed to persist "${key}" (storage full or unavailable)`, error);
        } catch {
            // nothing else to do
        }
        failed.set(key, { reason: isQuota(error) ? 'quota' : 'unavailable', conflict, current: current ?? (() => value), canRetry, guard });
        publish();
        return false;
    }
}

/**
 * Plain write that never throws and never touches the failed-keys store: for callers that ROLL BACK on failure (they keep their
 * previous state, so a notice whose retry would write the rejected value is wrong) and for sync merges (a stale merge must not
 * replace the pending value of a page edit). Returns false when the write did not happen.
 */
export function setItemNoRetry(key: string, value: string, staged = false): boolean {
    return writeWithoutRetry(key, value, staged) === 'ok';
}

/** An unavailable store permits a memory-only session. A full, writable store needs rollback. */
export function writeWithoutRetry(key: string, value: string, staged = false): 'ok' | 'quota' | 'unavailable' {
    try {
        withStorageSpace(key, () => localStorage.setItem(key, value));
        // B607: a successful write is the newest state of the key: the failed value waiting for a retry is obsolete (a retry would
        // write it over this one, e.g. over a newer import or sync merge).
        if (!staged && failed.delete(key)) publish();
        return 'ok';
    } catch (error) {
        return isQuota(error) ? 'quota' : 'unavailable';
    }
}

/** Synchronous two-key import. Do not clear pending edits or notify subscribers between writes. */
export function savePairNoRetry(first: [string, string], second: [string, string]): boolean {
    try {
        const before = localStorage.getItem(first[0]);
        if (!setItemNoRetry(...first, true)) return false;
        if (!setItemNoRetry(...second, true)) {
            if (before === null) localStorage.removeItem(first[0]);
            else setItemNoRetry(first[0], before, true);
            return false;
        }
        const hadFirst = failed.delete(first[0]);
        if (failed.delete(second[0]) || hadFirst) publish();
        return true;
    } catch { return false; }
}

/**
 * Drops a key from the failed ones WITHOUT writing it: for code that discards the data on purpose (logout clears the previous
 * account's libraries), so a later retry cannot bring the old value back.
 */
export function forgetFailedCustomKey(key: string): void {
    if (failed.delete(key)) publish();
}

/**
 * The in-memory value of a key whose last write failed (what a retry would write), or null when the key is not failed. Readers of
 * data that must not lose an unsaved change (sync tombstones) prefer it over the stale stored value.
 */
export function getPendingCustomValue(key: string): string | null {
    const entry = failed.get(key);
    if (!entry) return null;
    try {
        return entry.current();
    } catch {
        return null;
    }
}

/** True while at least one custom key could not be written. */
export function hasCustomSaveError(): boolean {
    return failed.size > 0;
}

export function getFailedCustomKeys(): string[] {
    return Array.from(failed.keys());
}

/** Stable reference between changes (null while every custom key saves). */
export function getCustomSaveError(): CustomSaveError | null {
    return published;
}

export function subscribeCustomSaveError(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}

/**
 * Explicit retry: writes the CURRENT value of every failed key. Only runs when asked: by the notice's button and by the
 * language reload (flushAllSaves, before reloading), never on page hide / tab switch.
 */
export function retryCustomSaves(): void {
    for (const [key, { current, canRetry, guard }] of Array.from(failed.entries())) {
        let value: string;
        try {
            if (canRetry && !canRetry()) continue;
            if (guard) { guard.retry(); continue; }
            value = current();
        } catch {
            continue;
        }
        safeSetItem(key, value, current, canRetry);
    }
}

export function _resetSafeStorageForTests(): void {
    recoveryBackup = undefined;
    failed.clear();
    published = null;
    listeners.clear();
}
