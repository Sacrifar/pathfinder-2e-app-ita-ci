import type { GMMonster } from '../data/gmMonsters';
import { isGMMonster, normalizeGMMonster } from './gmMonsterStorage';
import { getPendingCustomValue, safeSetItem, setItemNoRetry } from './safeStorage';

export const GM_MONSTER_TOMBSTONES_KEY = 'pf2e-gm-monster-tombstones';
export const GM_MONSTERS_SYNCED_EVENT = 'pf2e-gm-monsters-synced';

/** id -> deletion time (ms since epoch) */
export type GMMonsterTombstones = Record<string, number>;

export interface GMMonsterSnapshot {
    monsters: GMMonster[];
    tombstones: GMMonsterTombstones;
}

export interface GMMonsterMergeResult extends GMMonsterSnapshot {
    /** Live monsters the cloud lacks or has older. */
    uploadMonsters: GMMonster[];
    /** Tombstones the cloud lacks or has older. */
    uploadTombstones: Array<{ id: string; deletedAt: number }>;
    /** True when the merged state differs from the local one (so storage and UI must be refreshed). */
    changedLocal: boolean;
}

function finiteTime(value: unknown): number | undefined {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

/** A monster never edited since the cloud sync existed has no stamp: it counts as the oldest copy. */
export function monsterStamp(monster: Pick<GMMonster, 'updatedAt'>): number {
    return finiteTime(monster.updatedAt) ?? 0;
}

export function sanitizeMonsterTombstones(value: unknown): GMMonsterTombstones {
    const out: GMMonsterTombstones = {};
    if (!value || typeof value !== 'object' || Array.isArray(value)) return out;
    for (const [id, at] of Object.entries(value as Record<string, unknown>)) {
        const time = finiteTime(at);
        if (id && time !== undefined) out[id] = time;
    }
    return out;
}

/** Cloud documents -> snapshot. Corrupted documents are skipped. Tombstones are `{ deleted: true, deletedAt }`. */
export function parseCloudMonsterDocs(docs: ReadonlyArray<{ id: string; data: unknown }>): GMMonsterSnapshot {
    const monsters: GMMonster[] = [];
    const tombstones: GMMonsterTombstones = {};
    for (const { id: docId, data } of docs) {
        if (!data || typeof data !== 'object' || Array.isArray(data)) continue;
        const d = data as Record<string, unknown>;
        const id = typeof d.id === 'string' && d.id ? d.id : docId;
        if (d.deleted === true) {
            const parsed = typeof d.deletedAt === 'string' ? Date.parse(d.deletedAt) : d.deletedAt;
            tombstones[id] = finiteTime(parsed) ?? 0;
            continue;
        }
        if (!isGMMonster(d.monster) || d.monster.id !== id) continue;
        const monster = normalizeGMMonster(d.monster);
        const stamp = finiteTime(d.updatedAt) ?? monsterStamp(monster);
        const { updatedAt: _ignored, ...rest } = monster;
        monsters.push(stamp > 0 ? { ...rest, updatedAt: stamp } : rest);
    }
    return { monsters, tombstones };
}

function sortedPairs(map: GMMonsterTombstones): Array<[string, number]> {
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
}

/**
 * Pure merge by id: the newest `updatedAt` wins (a tie keeps the local copy); a tombstone beats a monster not edited
 * after it; nothing else is ever removed. `legacy` are the monsters of the old single-document cloud copy: they only
 * fill ids that neither side knows (and that nobody deleted), so they are imported once and never override anything.
 */
export function mergeGMMonsters(local: GMMonsterSnapshot, cloud: GMMonsterSnapshot, legacy: readonly GMMonster[] = [],
    reconcile?: (local: GMMonster, cloud: GMMonster) => GMMonster): GMMonsterMergeResult {
    const localMap = new Map(local.monsters.map(m => [m.id, m]));
    const cloudMap = new Map(cloud.monsters.map(m => [m.id, m]));
    const ids = new Set<string>([
        ...localMap.keys(), ...cloudMap.keys(), ...Object.keys(local.tombstones), ...Object.keys(cloud.tombstones),
    ]);

    const live = new Map<string, GMMonster>();
    const tombstones: GMMonsterTombstones = {};
    const uploadMonsters: GMMonster[] = [];
    const uploadTombstones: Array<{ id: string; deletedAt: number }> = [];

    for (const id of ids) {
        const lm = localMap.get(id);
        const cm = cloudMap.get(id);
        const best = lm && cm ? (monsterStamp(cm) > monsterStamp(lm) ? cm : lm) : (lm ?? cm);
        const lt = local.tombstones[id];
        const ct = cloud.tombstones[id];
        const tomb = lt === undefined ? ct : ct === undefined ? lt : Math.max(lt, ct);

        if (best && (tomb === undefined || monsterStamp(best) > tomb)) {
            const row = lm && cm && reconcile ? reconcile(lm, cm) : best;
            live.set(id, row);
            if (!cm || monsterStamp(row) > monsterStamp(cm)) uploadMonsters.push(row);
        } else if (tomb !== undefined) {
            tombstones[id] = tomb;
            if (ct === undefined || ct < tomb || cm) uploadTombstones.push({ id, deletedAt: tomb });
        }
    }

    const legacyOnly: GMMonster[] = [];
    for (const m of legacy) {
        if (!m || live.has(m.id) || tombstones[m.id] !== undefined || legacyOnly.some(x => x.id === m.id)) continue;
        live.set(m.id, m);
        legacyOnly.push(m);
        uploadMonsters.push(m);
    }

    // Local order first, then the ones new from the cloud by last edit.
    const monsters = [
        ...local.monsters.filter(m => live.has(m.id)).map(m => live.get(m.id)!),
        ...[...live.values()].filter(m => !localMap.has(m.id)).sort((a, b) => monsterStamp(a) - monsterStamp(b) || a.id.localeCompare(b.id)),
    ];

    const changedLocal = JSON.stringify(monsters) !== JSON.stringify(local.monsters)
        || JSON.stringify(sortedPairs(tombstones)) !== JSON.stringify(sortedPairs(local.tombstones));
    return { monsters, tombstones, uploadMonsters, uploadTombstones, changedLocal };
}

/** Tombstones after a local change: removed ids get one, ids present again lose it. */
export function applyLocalMonsterChangeToTombstones(
    previous: readonly GMMonster[], next: readonly GMMonster[], tombstones: GMMonsterTombstones, now = Date.now(),
): GMMonsterTombstones {
    const out = { ...tombstones };
    const nextIds = new Set(next.map(m => m.id));
    for (const m of previous) if (!nextIds.has(m.id)) out[m.id] = Math.max(now, monsterStamp(m) + 1);
    for (const id of nextIds) delete out[id];
    return out;
}

export function loadMonsterTombstones(): GMMonsterTombstones {
    // B607: a tombstone whose write failed (quota) is still pending in memory: it wins over the stale stored value, otherwise the sync
    // would not see the deletion and the monster would come back from the cloud.
    try { return sanitizeMonsterTombstones(JSON.parse(getPendingCustomValue(GM_MONSTER_TOMBSTONES_KEY) ?? localStorage.getItem(GM_MONSTER_TOMBSTONES_KEY) ?? '{}')); }
    catch { return {}; }
}

export function saveMonsterTombstones(tombstones: GMMonsterTombstones, retry = true): boolean {
    // B607: via safeSetItem, a lost tombstone would make a deleted monster come back from the cloud; the failure reaches the common
    // notice. `retry: false` for the sync merge (its result is not adopted when the write fails).
    const json = JSON.stringify(tombstones);
    return retry ? safeSetItem(GM_MONSTER_TOMBSTONES_KEY, json) : setItemNoRetry(GM_MONSTER_TOMBSTONES_KEY, json);
}
