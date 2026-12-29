import { setItemNoRetry, syncBaseKeys } from './safeStorage';

/** Canonical serialization (sorted keys, no undefined). */
export function canonical(value: unknown): string | undefined {
    return JSON.stringify(value, (_k, value) => {
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            const record = value as Record<string, unknown>;
            return Object.fromEntries(Object.keys(record).sort().map((k) => [k, record[k]]));
        }
        return value;
    });
}

// Disposable, device-only snapshots. Keep one owner, one generation per row
// and a bounded tail per collection, even for very large bestiaries.
const limits = { characters: 256_000, monsters: 96_000, encounters: 48_000 };
type Group = keyof typeof limits;
type Row = { id: string; updatedAt?: string | number };
const key = (group: Group) => syncBaseKeys[group];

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
    try { if (localStorage.getItem(key(group)) === raw) return; } catch { return; }
    if (!kept.length || !setItemNoRetry(key(group), raw)) clearSyncBases(group);
}

export function recordCharacterBase(uid: string, id: string, row?: Row, fillOnly = false): void {
    const bases = syncBases<Row>('characters', uid);
    if (!row && !bases.has(id)) return;
    if (row && canonical(bases.get(id)) === canonical(row)) return;
    // An idle sync must not rotate all the entries of a full cache.
    if (fillOnly && row && !bases.has(id) && JSON.stringify([...bases.values(), row]).length > limits.characters) return;
    bases.delete(id);
    if (row) bases.set(id, row);
    saveSyncBases('characters', uid, bases.values());
}
