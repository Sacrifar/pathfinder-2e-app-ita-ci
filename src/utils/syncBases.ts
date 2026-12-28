import { setItemNoRetry } from './safeStorage';

// Disposable, device-only snapshots. Keep one owner, one generation per row
// and a bounded tail per collection, even for very large bestiaries.
const limits = { characters: 256_000, monsters: 96_000, encounters: 48_000 };
type Group = keyof typeof limits;
type Row = { id: string; updatedAt?: string | number };
const key = (group: Group) => 'pf2e-sync-base-' + group;

export function clearSyncBases(group: Group): void {
    try { localStorage.removeItem(key(group)); } catch { /* storage disabled */ }
}

export function syncBases<T extends Row>(group: Group, uid: string): Map<string, T> {
    const result = new Map<string, T>();
    try {
        const saved = JSON.parse(localStorage.getItem(key(group)) ?? 'null');
        if (saved?.uid === uid && Array.isArray(saved.rows)) {
            for (const row of saved.rows) {
                if (typeof row?.id !== 'string' || typeof row.name !== 'string') continue;
                if (group === 'characters' ? typeof row.updatedAt === 'string' && Number.isFinite(Date.parse(row.updatedAt))
                    : row.updatedAt === undefined || Number.isFinite(row.updatedAt)) result.set(row.id, row);
            }
        }
    } catch { /* a missing or unreadable cache is never a common ancestor */ }
    return result;
}

export function saveSyncBases(group: Group, uid: string, rows: Iterable<Row>): void {
    const kept: string[] = [];
    let remaining = limits[group];
    for (const row of [...rows].reverse()) {
        const json = JSON.stringify(row);
        if (json.length > remaining) continue;
        kept.push(json);
        remaining -= json.length + 1;
    }
    const raw = `{"uid":${JSON.stringify(uid)},"rows":[${kept.reverse().join(',')}]}`;
    // Never queue a retry for an obsolete base, or keep it after a failed write.
    if (!kept.length || !setItemNoRetry(key(group), raw)) clearSyncBases(group);
}

export function recordCharacterBase(uid: string, id: string, row?: Row): void {
    const bases = syncBases<Row>('characters', uid);
    if (!row && !bases.has(id)) return;
    if (row && JSON.stringify(bases.get(id)) === JSON.stringify(row)) return;
    bases.delete(id);
    if (row) bases.set(id, row);
    saveSyncBases('characters', uid, bases.values());
}
