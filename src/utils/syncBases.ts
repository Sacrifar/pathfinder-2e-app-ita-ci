import { setItemNoRetry, syncBaseKeys, syncMarkKeys } from './safeStorage';
import { creatureTextKeyOfNormalized as fingerprint } from './creatureTextKey';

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
    memory.delete(group);
    try { localStorage.removeItem(key(group)); } catch { /* storage disabled */ }
    try { localStorage.removeItem(syncMarkKeys[group]); } catch { /* storage disabled */ }
}

// A fingerprint can rule out a second edit, never reconstruct a merge.
// Keep it separately so evicting large snapshots doesn't erase that evidence.
const mark = (row: Row) => fingerprint(canonical(row)!);
// A quota retry can discard both caches during the very edit we are
// sending. Retain the small index for this archive until logout.
const memory = new Map<Group, { storage: Storage; uid: string | null; marks: Map<string, string> }>();
function readMarks(group: Group, uid: string | null): Map<string, string> {
    try {
        const saved = JSON.parse(localStorage.getItem(syncMarkKeys[group]) ?? 'null');
        if (saved?.uid === uid && Array.isArray(saved.marks)) return new Map(saved.marks);
        const cached = memory.get(group);
        if (!saved && cached?.storage === localStorage && (cached.uid === uid || cached.uid === null)) return new Map(cached.marks);
    } catch { /* missing evidence means unknown */ }
    return new Map();
}

function writeMarks(group: Group, uid: string | null, marks: Map<string, string>): void {
    const k = syncMarkKeys[group];
    try {
        const entries = [...marks].slice(-1024);
        memory.set(group, { storage: localStorage, uid, marks: new Map(entries) });
        if (uid === null) return;
        const raw = JSON.stringify({ uid, marks: entries });
        if (localStorage.getItem(k) === raw) return;
        if (!marks.size || !setItemNoRetry(k, raw)) localStorage.removeItem(k);
    } catch { /* optional cache */ }
}

export function matchesSyncMark(group: Group, uid: string) {
    const marks = readMarks(group, uid);
    return (row: Row) => marks.has(row.id) && marks.get(row.id) === mark(row);
}

// The first edit can precede the first sync. Remember its starting
// point, without promoting an unconfirmed edit to a common ancestor.
export function rememberOriginals(group: Group, uid: string | null, rows: readonly Row[]): void {
    const marks = readMarks(group, uid);
    const size = marks.size;
    for (const row of rows) if (!marks.has(row.id)) marks.set(row.id, mark(row));
    if (marks.size !== size) writeMarks(group, uid, marks);
    else if (typeof localStorage !== 'undefined') memory.set(group, { storage: localStorage, uid, marks });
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

export function saveSyncBases(group: Group, uid: string, rows: Iterable<Row>, partial = false): void {
    let all = [...rows];
    if (group !== 'characters') {
        const marks = partial ? readMarks(group, uid) : new Map<string, string>();
        for (const row of all) marks.set(row.id, mark(row));
        writeMarks(group, uid, marks);
        if (partial) {
            const previous = syncBases(group, uid);
            for (const row of all) previous.delete(row.id);
            all = [...previous.values(), ...all];
        }
    }
    const kept: string[] = [];
    let remaining = limits[group];
    for (const row of all.reverse()) {
        const json = JSON.stringify(row);
        if (json.length > remaining) continue;
        kept.push(json);
        remaining -= json.length + 1;
    }
    const raw = `{"uid":${JSON.stringify(uid)},"rows":[${kept.reverse().join(',')}]}`;
    // Never queue a retry for an obsolete base, or keep it after a failed write.
    try { if (localStorage.getItem(key(group)) === raw) return; } catch { return; }
    if (!kept.length || !setItemNoRetry(key(group), raw)) {
        try { localStorage.removeItem(key(group)); } catch { /* storage disabled */ }
    }
}

export function recordCharacterBase(uid: string, id: string, row?: Row, fillOnly = false): void {
    const marks = readMarks('characters', uid);
    if (row) {
        const next = mark(row);
        if (next !== marks.get(id)) {
            marks.set(id, next);
            writeMarks('characters', uid, marks);
        }
    } else if (marks.delete(id)) writeMarks('characters', uid, marks);
    const bases = syncBases<Row>('characters', uid);
    if (!row && !bases.has(id)) return;
    if (row && canonical(bases.get(id)) === canonical(row)) return;
    // An idle sync must not rotate all the entries of a full cache.
    if (fillOnly && row && !bases.has(id) && JSON.stringify([...bases.values(), row]).length > limits.characters) return;
    bases.delete(id);
    if (row) bases.set(id, row);
    saveSyncBases('characters', uid, bases.values());
}
