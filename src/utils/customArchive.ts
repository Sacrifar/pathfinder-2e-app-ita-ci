import { archiveOwner } from './archiveSession';
import { damagedKey } from './gmArchiveRecovery';
import { safeSetItem, setItemNoRetry } from './safeStorage';

type Row = { id: string };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Apply only the changes made in this tab. A concurrent change to the same entry
 * must be resolved by the user, never by overwriting the other tab's copy. */
function mergeChanges<T extends object>(before: T, next: T, disk: T): T | undefined {
    const result = { ...disk };
    const byId = (rows: unknown) => new Map((rows as Row[] | undefined)?.map(row => [row.id, row]));
    for (const key of Object.keys(next) as (keyof T)[]) {
        if (!Array.isArray(next[key])) continue;
        const old = byId(before[key]);
        const mine = byId(next[key]);
        const current = byId(disk[key]);
        for (const id of new Set([...old.keys(), ...mine.keys()])) {
            const row = mine.get(id);
            if (same(row, old.get(id)) || same(row, current.get(id))) continue;
            if (!same(current.get(id), old.get(id))) return undefined;
            if (row) current.set(id, row);
            else current.delete(id);
        }
        result[key] = [...current.values()] as T[keyof T];
    }
    return result;
}

export function customArchive<T extends object>(key: string, empty: () => T,
    sanitize: (data: unknown) => { library: T; rejected: number }) {
    let baseline: { raw: string | null; library: T; damaged: boolean } | undefined;
    let backup: string | undefined;
    let conflict = false;

    function parse(raw: string | null) {
        if (raw === null) return { raw, library: empty(), damaged: false };
        try {
            const data = JSON.parse(raw);
            const { library, rejected } = sanitize(data);
            const lists = Object.keys(library).filter(k => k !== 'version');
            const damaged = !!rejected || !lists.some(k => Array.isArray(data[k]))
                || lists.some(k => k in data && !Array.isArray(data[k]));
            return { raw, library, damaged };
        } catch {
            return { raw, library: empty(), damaged: true };
        }
    }

    function read() {
        backup = undefined;
        conflict = false;
        try {
            baseline = parse(typeof localStorage === 'undefined' ? null : localStorage.getItem(key));
            return baseline.library;
        } catch {
            baseline = undefined;
            return empty();
        }
    }

    function save(next: T, current: () => T) {
        if (!baseline) read();
        let value = sanitize(next).library;
        try {
            const raw = localStorage.getItem(key);
            if (baseline && raw !== baseline.raw) {
                const disk = parse(raw);
                const merged = disk.damaged ? undefined : mergeChanges(baseline.library, value, disk.library);
                if (merged) {
                    baseline = disk;
                    value = merged;
                }
            }
        } catch { /* The guarded write below reports unavailable storage. */ }

        // Guard both the initial write and explicit Retry. A failed backup
        // leaves the original intact and the edited library available for export.
        const guard = (serialized: string) => {
            const raw = localStorage.getItem(key);
            if (!baseline || raw !== baseline.raw) {
                conflict = true;
                return false;
            }
            if (baseline.damaged && raw !== null) {
                if (!backup || localStorage.getItem(backup) !== raw) {
                    const dest = damagedKey(archiveOwner(), key);
                    if (!setItemNoRetry(dest, raw)) return false;
                    backup = dest;
                }
                if (localStorage.getItem(key) !== raw) return false;
            }
            // Update the baseline only after setItem succeeds, including on retry.
            return () => {
                baseline = parse(serialized);
                conflict = false;
            };
        };
        safeSetItem(key, JSON.stringify(value), () => JSON.stringify(current()), undefined, guard);
        return value;
    }

    function unchanged() {
        try { return !!baseline && localStorage.getItem(key) === baseline.raw; }
        catch { return false; }
    }

    return { read, save, unchanged, reset: () => { baseline = undefined; }, warning: () => conflict ? 'customPackUi.conflict'
        : baseline?.damaged || !baseline ? 'customPackUi.damaged' : backup ? 'customPackUi.backedUp' : undefined };
}
