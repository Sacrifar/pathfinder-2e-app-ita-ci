import { sanitizeEncounterLibrary, type GMEncounter } from './gmEncounterLibrary';
import { isValidCloudId } from './gmEncounterLibraryId';
import { getPendingCustomValue, safeSetItem, setItemNoRetry } from './safeStorage';

export const GM_ENCOUNTER_TOMBSTONES_KEY = 'pf2e-gm-encounter-tombstones';
export const GM_ENCOUNTERS_SYNCED_EVENT = 'pf2e-gm-encounters-synced';
/** Account a cui appartengono gli incontri su questo dispositivo: se cambia, la copia locale non si carica sul nuovo account. */
export const GM_ENCOUNTER_OWNER_KEY = 'pf2e-gm-encounter-owner';

/** id -> momento dell'eliminazione (ms) */
export type GMEncounterTombstones = Record<string, number>;

export interface GMEncounterSnapshot {
    encounters: GMEncounter[];
    tombstones: GMEncounterTombstones;
}

export interface GMEncounterMergeResult extends GMEncounterSnapshot {
    /** Incontri che il cloud non ha o ha piu' vecchi. */
    uploadEncounters: GMEncounter[];
    /** Lapidi che il cloud non ha o ha piu' vecchie. */
    uploadTombstones: Array<{ id: string; deletedAt: number }>;
    /** Vero se lo stato fuso differisce da quello locale (vanno aggiornati archivio e schermata). */
    changedLocal: boolean;
}

function finiteTime(value: unknown): number | undefined {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

export function sanitizeEncounterTombstones(value: unknown): GMEncounterTombstones {
    const out: GMEncounterTombstones = {};
    if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
    for (const [id, at] of Object.entries(value as Record<string, unknown>)) {
        const time = finiteTime(at);
        if (isValidCloudId(id) && time !== undefined) out[id] = time;
    }
    return out;
}

/** Documenti del cloud -> istantanea. I documenti rovinati si saltano. Una lapide e' `{ deleted: true, deletedAt }` (ms o testo ISO). */
export function parseCloudEncounterDocs(docs: ReadonlyArray<{ id: string; data: unknown }>): GMEncounterSnapshot {
    const raw: unknown[] = [];
    const tombstones: GMEncounterTombstones = {};
    for (const { id: docId, data } of docs) {
        if (!data || typeof data !== 'object' || Array.isArray(data)) continue;
        const d = data as Record<string, unknown>;
        const id = isValidCloudId(d.id) ? d.id : docId;
        if (d.deleted === true) {
            const parsed = typeof d.deletedAt === 'string' ? Date.parse(d.deletedAt) : d.deletedAt;
            tombstones[id] = finiteTime(parsed) ?? 0;
            continue;
        }
        const encounter = d.encounter && typeof d.encounter === 'object' ? (d.encounter as Record<string, unknown>) : {};
        raw.push({ ...encounter, id, updatedAt: finiteTime(d.updatedAt) ?? encounter.updatedAt });
    }
    return { encounters: sanitizeEncounterLibrary(raw), tombstones };
}

function sortedPairs(map: GMEncounterTombstones): Array<[string, number]> {
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
}

/**
 * Fusione pura per id: vince la modifica piu' recente (a parita' resta la copia locale); una lapide batte un incontro non modificato
 * dopo di lei; nient'altro viene mai tolto.
 */
export function mergeEncounterLibrary(local: GMEncounterSnapshot, cloud: GMEncounterSnapshot,
    reconcile?: (local: GMEncounter, cloud: GMEncounter) => GMEncounter): GMEncounterMergeResult {
    const localMap = new Map(local.encounters.map(e => [e.id, e]));
    const cloudMap = new Map(cloud.encounters.map(e => [e.id, e]));
    const ids = new Set<string>([
        ...localMap.keys(), ...cloudMap.keys(), ...Object.keys(local.tombstones), ...Object.keys(cloud.tombstones),
    ]);

    const live = new Map<string, GMEncounter>();
    const tombstones: GMEncounterTombstones = {};
    const uploadEncounters: GMEncounter[] = [];
    const uploadTombstones: Array<{ id: string; deletedAt: number }> = [];

    for (const id of ids) {
        const le = localMap.get(id);
        const ce = cloudMap.get(id);
        const best = le && ce ? (ce.updatedAt > le.updatedAt ? ce : le) : (le ?? ce);
        const lt = local.tombstones[id];
        const ct = cloud.tombstones[id];
        const tomb = lt === undefined ? ct : ct === undefined ? lt : Math.max(lt, ct);

        if (best && (tomb === undefined || best.updatedAt > tomb)) {
            const row = le && ce && reconcile ? reconcile(le, ce) : best;
            live.set(id, row);
            if (!ce || row.updatedAt > ce.updatedAt) uploadEncounters.push(row);
        } else if (tomb !== undefined) {
            tombstones[id] = tomb;
            if (ct === undefined || ct < tomb || ce) uploadTombstones.push({ id, deletedAt: tomb });
        }
    }

    // Prima l'ordine locale, poi i nuovi dal cloud per data di creazione.
    const encounters = [
        ...local.encounters.filter(e => live.has(e.id)).map(e => live.get(e.id)!),
        ...[...live.values()].filter(e => !localMap.has(e.id)).sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id)),
    ];

    const changedLocal = JSON.stringify(encounters) !== JSON.stringify(local.encounters)
        || JSON.stringify(sortedPairs(tombstones)) !== JSON.stringify(sortedPairs(local.tombstones));
    return { encounters, tombstones, uploadEncounters, uploadTombstones, changedLocal };
}

/** Lapidi dopo una modifica locale: gli id tolti ne ricevono una, quelli tornati la perdono. */
export function applyLocalEncounterChangeToTombstones(
    previous: readonly GMEncounter[], next: readonly GMEncounter[], tombstones: GMEncounterTombstones, now = Date.now(),
): GMEncounterTombstones {
    const out = { ...tombstones };
    const nextIds = new Set(next.map(e => e.id));
    for (const e of previous) if (!nextIds.has(e.id)) out[e.id] = Math.max(now, e.updatedAt + 1);
    for (const id of nextIds) delete out[id];
    return out;
}

export function loadEncounterTombstones(): GMEncounterTombstones {
    // B607: the pending (unsaved) value wins over the stale stored one, see loadMonsterTombstones.
    try { return sanitizeEncounterTombstones(JSON.parse(getPendingCustomValue(GM_ENCOUNTER_TOMBSTONES_KEY) ?? localStorage.getItem(GM_ENCOUNTER_TOMBSTONES_KEY) ?? '{}')); }
    catch { return {}; }
}

export function saveEncounterTombstones(tombstones: GMEncounterTombstones, retry = true): boolean {
    // B607: via safeSetItem (see saveMonsterTombstones); `retry: false` for the sync merge.
    const json = JSON.stringify(tombstones);
    return retry ? safeSetItem(GM_ENCOUNTER_TOMBSTONES_KEY, json) : setItemNoRetry(GM_ENCOUNTER_TOMBSTONES_KEY, json);
}
