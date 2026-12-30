import { mergeGMFields } from '../utils/gmArchiveEditor';
import { canonical, matchesSyncMark, saveSyncBases, syncBases } from '../utils/syncBases';

type ArchiveRow = { id: string; name: string; updatedAt?: number };

// On a timestamp tie the local version stays local, with no upload. Don't
// certify that version (or the entire library) if the server still differs.
export function confirmGMRows<T extends ArchiveRow>(group: 'monsters' | 'encounters', uid: string,
    rows: T[], cloud: T[], confirm: () => void): void {
    const remote = new Map(cloud.map(row => [row.id, row]));
    const confirmed = rows.filter(row => {
        const other = remote.get(row.id);
        return !other || (row.updatedAt ?? 0) > (other.updatedAt ?? 0) || canonical(row) === canonical(other);
    });
    const partial = confirmed.length !== rows.length;
    if (!partial) confirm();
    saveSyncBases(group, uid, confirmed, partial);
}

// Called only for live pairs. The collection merge still owns tombstones,
// legacy imports, order and the list of documents to send.
export function gmSyncFields<T extends ArchiveRow>(group: 'monsters' | 'encounters', uid: string,
    confirmed: boolean, recover: (name: string, row: T) => void) {
    const bases = syncBases<T>(group, uid);
    const unchanged = matchesSyncMark(group, uid);
    return (local: T, cloud: T): T => {
        const latest = (cloud.updatedAt ?? 0) > (local.updatedAt ?? 0) ? cloud : local;
        const older = latest === cloud ? local : cloud;
        const base = bases.get(local.id);
        const time = latest.updatedAt ?? 0;
        const keys = Object.keys({ ...base, ...local, ...cloud }) as (keyof T)[];
        const different = keys.filter(k => k !== 'updatedAt' && canonical(local[k]) !== canonical(cloud[k]));
        if (!different.length) return latest;
        if (!base || (older.updatedAt ?? 0) < (base.updatedAt ?? 0)) {
            if (!confirmed && !unchanged(cloud) && !unchanged(local)) recover(latest.name, older);
            return latest;
        }
        if (older.updatedAt === base.updatedAt) return latest;
        if (different.some(k => canonical(base[k]) !== canonical(local[k]) &&
            canonical(base[k]) !== canonical(cloud[k]))) recover(latest.name, older);
        // The shared editor compares serialized fields. Give unchanged fields
        // the base representation so Firestore's map ordering is immaterial.
        const edited = { ...latest };
        for (const key of keys) if (canonical(base[key]) === canonical(latest[key])) edited[key] = base[key];
        const merged = mergeGMFields(base, edited, older);
        if (different.every(k => canonical(merged[k]) === canonical(latest[k]))) return latest;
        return { ...merged, updatedAt: time + 1 };
    };
}
