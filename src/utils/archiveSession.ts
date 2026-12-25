import { setItemNoRetry } from './safeStorage';

// Separate from the Firebase download hint: the owner survives an expired login.
export const ARCHIVE_OWNER_KEY = 'pf2e-archive-owner';

export function archiveOwner(): string | null {
    try { return localStorage.getItem(ARCHIVE_OWNER_KEY); } catch { return null; }
}

// Each tab binds its writers to the archive it opened. Check the shared key too:
// another tab can have switched already, before the storage/Auth events reach us.
let owner: string | null | undefined;
let generation = 0;

export function bindArchive(uid: string | null | undefined): void {
    if (owner && owner !== uid) generation++;
    owner = uid;
}

export function archiveIsCurrent(): boolean {
    return owner === undefined || owner === archiveOwner();
}

export function archiveAccepts(uid: string): boolean {
    const stored = archiveOwner();
    return archiveIsCurrent() && (!stored || stored === uid);
}

/** Capture before awaiting a file, lock, network response or delayed UI callback. */
export function archiveGuard(): () => boolean {
    const mine = generation;
    return () => mine === generation && archiveIsCurrent();
}

// A successful GM sync covers the pair (library, tombstones) as read for that
// merge. A later edit invalidates the receipt, even while uploads are pending.
export function invalidateGMReceipt(key: string): void {
    try { localStorage.removeItem(key + '-confirmed'); } catch { /* storage unavailable */ }
}

export function gmConfirmed(key: string, uid: string): boolean {
    return localStorage.getItem(key + '-confirmed') === uid;
}

export function gmReceipt(key: string, tombstones: string, uid: string): () => void {
    const current = archiveGuard();
    try {
        const data = localStorage.getItem(key);
        const deleted = localStorage.getItem(tombstones);
        return () => {
            if (current() && archiveOwner() === uid && data === localStorage.getItem(key)
                && deleted === localStorage.getItem(tombstones)) setItemNoRetry(key + '-confirmed', uid);
        };
    } catch { return () => undefined; }
}
