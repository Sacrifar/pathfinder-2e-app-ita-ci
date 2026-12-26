import { archiveGuard, archiveOwner, invalidateGMReceipt } from './archiveSession';
import { savePairNoRetry, setItemNoRetry } from './safeStorage';

// Keep the original string outside the JSON archive (no escaping or parsing).
export function damagedKey(uid: string | null, key: string): string {
    const prefix = 'pf2e-damaged:' + JSON.stringify(uid) + ':' + key + ':' + Date.now();
    let dest = prefix;
    for (let n = 1; localStorage.getItem(dest) !== null; n++) dest = prefix + ':' + n;
    return dest;
}

export interface GMRecovery {
    key: string;
    tombstones: string;
    readable: () => boolean;
    event: string;
    download: (uid: string) => Promise<{ rows: unknown[]; tombstones: Record<string, number> }>;
}

/** Recovery is download-only. A failed fetch, concurrent edit or account change leaves the working copy alone. */
export async function recoverGMArchive(source: GMRecovery, fromCloud: boolean): Promise<boolean> {
    const current = archiveGuard();
    const uid = archiveOwner();
    const { key, tombstones } = source;
    try {
        const raw = localStorage.getItem(key);
        const deleted = localStorage.getItem(tombstones);
        if (!current() || raw === null || source.readable() || (fromCloud && !uid)) return false;
        const copy = fromCloud && uid ? await source.download(uid) : { rows: [], tombstones: {} };
        if (fromCloud && !copy.rows.length && !Object.keys(copy.tombstones).length) return false;
        if (!current() || uid !== archiveOwner() || localStorage.getItem(key) !== raw
            || localStorage.getItem(tombstones) !== deleted || source.readable()) return false;
        const backup = damagedKey(uid, key);
        const history = damagedKey(uid, tombstones);
        if (!setItemNoRetry(backup, raw)) return false;
        if ((deleted !== null && !setItemNoRetry(history, deleted))
            || !savePairNoRetry([key, JSON.stringify(copy.rows)], [tombstones, JSON.stringify(copy.tombstones)])) {
            // If storage was disabled during rollback, retain the last safe copy.
            if (localStorage.getItem(key) === raw) localStorage.removeItem(backup);
            if (localStorage.getItem(tombstones) === deleted) localStorage.removeItem(history);
            return false;
        }
        invalidateGMReceipt(key);
        window.dispatchEvent(new CustomEvent(source.event));
        return true;
    } catch { return false; }
}
