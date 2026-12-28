import { mergeGMFields } from '../utils/gmArchiveEditor';
import { reportCloudConflict } from '../utils/characterStorage';
import { syncBases } from '../utils/syncBases';

type ArchiveRow = { id: string; name: string; updatedAt?: number };

// Called only for live pairs. The collection merge still owns tombstones,
// legacy imports, order and the list of documents to send.
export function gmSyncFields<T extends ArchiveRow>(group: 'monsters' | 'encounters', uid: string) {
    const bases = syncBases<T>(group, uid);
    return (local: T, cloud: T): T => {
        const latest = (cloud.updatedAt ?? 0) >= (local.updatedAt ?? 0) ? cloud : local;
        const older = latest === cloud ? local : cloud;
        const base = bases.get(local.id);
        const time = latest.updatedAt ?? 0;
        const keys = Object.keys({ ...base, ...local, ...cloud }) as (keyof T)[];
        const different = keys.filter(k => k !== 'updatedAt' && JSON.stringify(local[k]) !== JSON.stringify(cloud[k]));
        if (!different.length) return latest;
        if (!base || (older.updatedAt ?? 0) < (base.updatedAt ?? 0)) {
            reportCloudConflict(latest.name);
            return latest;
        }
        if (older.updatedAt === base.updatedAt) return latest;
        if (different.some(k => JSON.stringify(base[k]) !== JSON.stringify(local[k]) &&
            JSON.stringify(base[k]) !== JSON.stringify(cloud[k]))) reportCloudConflict(latest.name);
        const merged = mergeGMFields(base, latest, older);
        if (different.every(k => JSON.stringify(merged[k]) === JSON.stringify(latest[k]))) return latest;
        return { ...merged, updatedAt: time + 1 };
    };
}
