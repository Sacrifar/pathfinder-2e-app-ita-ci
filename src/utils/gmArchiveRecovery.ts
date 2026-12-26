import { archiveGuard, archiveOwner, invalidateGMReceipt } from './archiveSession';
import { savePairNoRetry, setItemNoRetry } from './safeStorage';

// Collisions share the owner, archive and millisecond. Treat exhaustion like
// a failed storage read so every caller aborts before replacing the original.
export function damagedKey(uid: string | null, key: string): string {
    const prefix = 'pf2e-damaged:' + JSON.stringify(uid) + ':' + key + ':' + Date.now();
    for (let n = 0; n < 32; n++) {
        const dest = n === 0 ? prefix : prefix + ':' + n;
        if (localStorage.getItem(dest) === null) return dest;
    }
    throw new Error('No free archive backup key');
}

export interface GMRecovery {
    key: string;
    tombstones: string;
    readable: () => boolean;
    event: string;
    download: (uid: string) => Promise<{ rows: unknown[]; tombstones: Record<string, number> }>;
}

/** Download only. Null means a successful read with nothing to restore, false means recovery failed. */
export async function recoverGMArchive(source: GMRecovery, fromCloud: boolean): Promise<boolean | null> {
    const current = archiveGuard();
    const uid = archiveOwner();
    const { key, tombstones } = source;
    try {
        const raw = localStorage.getItem(key);
        const deleted = localStorage.getItem(tombstones);
        if (!current() || raw === null || source.readable() || (fromCloud && !uid)) return false;
        const copy = fromCloud && uid ? await source.download(uid) : { rows: [], tombstones: {} };
        if (!current() || uid !== archiveOwner() || localStorage.getItem(key) !== raw
            || localStorage.getItem(tombstones) !== deleted || source.readable()) return false;
        if (fromCloud && !copy.rows.length && !Object.keys(copy.tombstones).length) return null;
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
