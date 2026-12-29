import { sanitizeGMItemLibrary, type GMItemLibraryEntry } from './gmItemLibrary';
import { getPendingCustomValue, safeSetItem, setItemNoRetry } from './safeStorage';

export const GM_ITEM_LIBRARY_TOMBSTONES_KEY = 'pf2e-gm-item-library-tombstones';
export const GM_ITEM_LIBRARY_SYNCED_EVENT = 'pf2e-gm-item-library-synced';

/** id -> deletion time (ms since epoch) */
export type GMLibraryTombstones = Record<string, number>;

export interface GMLibrarySnapshot {
    entries: GMItemLibraryEntry[];
    tombstones: GMLibraryTombstones;
}

export interface GMLibraryMergeResult extends GMLibrarySnapshot {
    /** Live entries the cloud lacks or has older. */
    uploadEntries: GMItemLibraryEntry[];
    /** Tombstones the cloud lacks or has older. */
    uploadTombstones: Array<{ id: string; deletedAt: number }>;
    /** True when the merged state differs from the local one (so storage and UI must be refreshed). */
    changedLocal: boolean;
}

function finiteTime(value: unknown): number | undefined {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

export function sanitizeTombstones(value: unknown): GMLibraryTombstones {
    const out: GMLibraryTombstones = {};
    if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
    for (const [id, at] of Object.entries(value as Record<string, unknown>)) {
        const time = finiteTime(at);
        if (id && time !== undefined) out[id] = time;
    }
    return out;
}

/**
 * Cloud documents -> snapshot. Every entry goes through the library sanitizer; corrupted docs are skipped.
 * Tombstones are `{ deleted: true, deletedAt }` (ms number or ISO string tolerated).
 */
export function parseCloudLibraryDocs(docs: ReadonlyArray<{ id: string; data: unknown }>): GMLibrarySnapshot {
    const raw: unknown[] = [];
    const tombstones: GMLibraryTombstones = {};
    for (const { id: docId, data } of docs) {
        if (!data || typeof data !== 'object' || Array.isArray(data)) continue;
        const d = data as Record<string, unknown>;
        const id = typeof d.id === 'string' && d.id ? d.id : docId;
        if (d.deleted === true) {
            const parsed = typeof d.deletedAt === 'string' ? Date.parse(d.deletedAt) : d.deletedAt;
            tombstones[id] = finiteTime(parsed) ?? 0;
            continue;
        }
        raw.push({ id, item: d.item, createdAt: d.createdAt, updatedAt: d.updatedAt });
    }
    return { entries: sanitizeGMItemLibrary(raw), tombstones };
}

function sortedPairs(map: GMLibraryTombstones): Array<[string, number]> {
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
}

/** Pure merge: newest `updatedAt` wins; a tombstone beats an entry not modified after it. */
export function mergeGMItemLibrary(local: GMLibrarySnapshot, cloud: GMLibrarySnapshot): GMLibraryMergeResult {
    const localMap = new Map(local.entries.map(e => [e.id, e]));
    const cloudMap = new Map(cloud.entries.map(e => [e.id, e]));
    const ids = new Set<string>([
        ...localMap.keys(), ...cloudMap.keys(), ...Object.keys(local.tombstones), ...Object.keys(cloud.tombstones),
    ]);

    const live = new Map<string, GMItemLibraryEntry>();
    const tombstones: GMLibraryTombstones = {};
    const uploadEntries: GMItemLibraryEntry[] = [];
    const uploadTombstones: Array<{ id: string; deletedAt: number }> = [];

    for (const id of ids) {
        const le = localMap.get(id);
        const ce = cloudMap.get(id);
        const best = le && ce ? (ce.updatedAt > le.updatedAt ? ce : le) : (le ?? ce);
        const lt = local.tombstones[id];
        const ct = cloud.tombstones[id];
        const tomb = lt === undefined ? ct : ct === undefined ? lt : Math.max(lt, ct);

        if (best && (tomb === undefined || best.updatedAt > tomb)) {
            live.set(id, best);
            if (!ce || best.updatedAt > ce.updatedAt) uploadEntries.push(best);
        } else if (tomb !== undefined) {
            tombstones[id] = tomb;
            if (ct === undefined || ct < tomb || ce) uploadTombstones.push({ id, deletedAt: tomb });
        }
    }

    // Local order first, then entries new from the cloud by creation time.
    const entries = [
        ...local.entries.filter(e => live.has(e.id)).map(e => live.get(e.id)!),
        ...[...live.values()].filter(e => !localMap.has(e.id)).sort((a, b) => a.createdAt - b.createdAt),
    ];

    const changedLocal = JSON.stringify(entries) !== JSON.stringify(local.entries)
        || JSON.stringify(sortedPairs(tombstones)) !== JSON.stringify(sortedPairs(local.tombstones));
    return { entries, tombstones, uploadEntries, uploadTombstones, changedLocal };
}

/** Tombstones after a local mutation: removed ids get one, ids present again lose it. */
export function applyLocalChangeToTombstones(
    previous: readonly GMItemLibraryEntry[], next: readonly GMItemLibraryEntry[],
    tombstones: GMLibraryTombstones, now = Date.now(),
): GMLibraryTombstones {
    const out = { ...tombstones };
    const nextIds = new Set(next.map(e => e.id));
    for (const e of previous) if (!nextIds.has(e.id)) out[e.id] = now;
    for (const id of nextIds) delete out[id];
    return out;
}

export function loadGMTombstones(): GMLibraryTombstones {
    // B607: the pending (unsaved) value wins over the stale stored one, see loadMonsterTombstones.
    try { return sanitizeTombstones(JSON.parse(getPendingCustomValue(GM_ITEM_LIBRARY_TOMBSTONES_KEY) ?? localStorage.getItem(GM_ITEM_LIBRARY_TOMBSTONES_KEY) ?? '{}')); }
    catch { return {}; }
}

export function saveGMTombstones(tombstones: GMLibraryTombstones, retry = true): boolean {
    // B607: via safeSetItem (see saveMonsterTombstones); `retry: false` for the sync merge.
    const json = JSON.stringify(tombstones);
    return retry ? safeSetItem(GM_ITEM_LIBRARY_TOMBSTONES_KEY, json) : setItemNoRetry(GM_ITEM_LIBRARY_TOMBSTONES_KEY, json);
}
