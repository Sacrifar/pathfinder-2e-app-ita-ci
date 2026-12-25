import type { Character } from '../types';
import { ARCHIVE_OWNER_KEY, archiveOwner, bindArchive, gmConfirmed, invalidateGMReceipt } from '../utils/archiveSession';
import {
    addPendingSave, clearLocalCharacters, getPendingSaves, loadCharacters, saveCharacters, unconfirmedCharacters,
} from '../utils/characterStorage';
import { getPendingCustomValue, setItemNoRetry } from '../utils/safeStorage';
import { GM_ITEM_LIBRARY_KEY, loadGMItemLibrary, saveGMItemLibrary } from '../utils/gmItemLibrary';
import { GM_ITEM_LIBRARY_TOMBSTONES_KEY, loadGMTombstones, mergeGMItemLibrary, saveGMTombstones, type GMLibrarySnapshot } from '../utils/gmItemLibrarySync';
import { GM_MONSTERS_KEY, loadGMMonsters, saveGMMonsters } from '../utils/gmMonsterStorage';
import { GM_MONSTER_TOMBSTONES_KEY, loadMonsterTombstones, mergeGMMonsters, saveMonsterTombstones, type GMMonsterSnapshot } from '../utils/gmMonsterSync';
import { GM_ENCOUNTER_LIBRARY_KEY, loadGMEncounters, saveGMEncounters } from '../utils/gmEncounterLibrary';
import { GM_ENCOUNTER_TOMBSTONES_KEY, loadEncounterTombstones, mergeEncounterLibrary, saveEncounterTombstones, type GMEncounterSnapshot } from '../utils/gmEncounterLibrarySync';
import { clearLocalGMItemLibrary } from './gmItemLibraryCloud';
import { clearLocalGMMonsters } from './gmMonstersCloud';
import { clearLocalGMEncounters } from './gmEncounterLibrary';

interface Parked {
    characters?: Character[];
    items?: GMLibrarySnapshot;
    monsters?: GMMonsterSnapshot;
    encounters?: GMEncounterSnapshot;
}

const parkedKey = (uid: string) => 'pf2e-parked-archive:' + uid;
function readParked(uid: string): Parked {
    return JSON.parse(localStorage.getItem(parkedKey(uid)) ?? '{}');
}

function newest(local: Character[], incoming: Character[]): Character[] {
    const characters = new Map(local.map(c => [c.id, c]));
    for (const c of incoming) {
        const other = characters.get(c.id);
        if (!other || (Date.parse(c.updatedAt) || 0) > (Date.parse(other.updatedAt) || 0)) characters.set(c.id, c);
    }
    return [...characters.values()];
}

const items = () => ({ entries: loadGMItemLibrary(), tombstones: loadGMTombstones() });
const monsters = () => ({ monsters: loadGMMonsters().monsters, tombstones: loadMonsterTombstones() });
const encounters = () => ({ encounters: loadGMEncounters(), tombstones: loadEncounterTombstones() });

function park(uid: string, memoryOnly: boolean): boolean {
    const pending = unconfirmedCharacters(memoryOnly);
    if (memoryOnly && !pending.length) return true;
    const copy = readParked(uid);
    if (pending.length) copy.characters = newest(pending, copy.characters ?? []);
    const needed = (key: string, tombs: string) => !memoryOnly && (
        getPendingCustomValue(key) || getPendingCustomValue(tombs)
        || (!gmConfirmed(key, uid) && (localStorage.getItem(key) || localStorage.getItem(tombs)))
    );
    if (needed(GM_ITEM_LIBRARY_KEY, GM_ITEM_LIBRARY_TOMBSTONES_KEY)) copy.items = items();
    if (needed(GM_MONSTERS_KEY, GM_MONSTER_TOMBSTONES_KEY)) copy.monsters = monsters();
    if (needed(GM_ENCOUNTER_LIBRARY_KEY, GM_ENCOUNTER_TOMBSTONES_KEY)) copy.encounters = encounters();
    // Never erase the originals on quota failure. A retry must not run under a different account.
    return !Object.keys(copy).length || setItemNoRetry(parkedKey(uid), JSON.stringify(copy));
}

function restore(uid: string, firstLogin: boolean): boolean {
    const copy = readParked(uid);
    if (copy.characters && !saveCharacters(newest(loadCharacters(), copy.characters), { immediate: true }).ok) return false;
    // Local-only characters need protection even when the very first cloud read fails.
    const pending = new Set(getPendingSaves());
    for (const c of firstLogin ? loadCharacters() : copy.characters ?? []) {
        if (!pending.has(c.id)) addPendingSave(c.id);
    }
    if (copy.items) {
        const merged = mergeGMItemLibrary(items(), copy.items);
        if (!saveGMItemLibrary(merged.entries, false) || !saveGMTombstones(merged.tombstones, false)) return false;
    }
    if (copy.monsters) {
        const merged = mergeGMMonsters(monsters(), copy.monsters);
        if (!saveGMMonsters(merged.monsters, false) || !saveMonsterTombstones(merged.tombstones, false)) return false;
    }
    if (copy.encounters) {
        const merged = mergeEncounterLibrary(encounters(), copy.encounters);
        if (!saveGMEncounters(merged.encounters, false) || !saveEncounterTombstones(merged.tombstones, false)) return false;
    }
    localStorage.removeItem(parkedKey(uid));
    return true;
}

/** Run synchronously before enabling ANY synchronizer. Another tab may already have switched the shared keys. */
export function switchArchive(previous: string | null, next: string | null): boolean {
    const stored = archiveOwner();
    if (previous && previous !== stored) {
        if (!park(previous, true)) return false;
        clearLocalCharacters({ memoryOnly: true });
        clearLocalGMItemLibrary(true);
        clearLocalGMMonsters(true);
        clearLocalGMEncounters(true);
    }
    if (stored && stored !== next) {
        if (!park(stored, false)) return false;
        clearLocalCharacters({ ownerUid: stored });
        clearLocalGMItemLibrary();
        clearLocalGMMonsters();
        clearLocalGMEncounters();
        for (const key of [GM_ITEM_LIBRARY_KEY, GM_MONSTERS_KEY, GM_ENCOUNTER_LIBRARY_KEY]) invalidateGMReceipt(key);
        localStorage.removeItem(ARCHIVE_OWNER_KEY);
    }
    if (next && next !== stored && !setItemNoRetry(ARCHIVE_OWNER_KEY, next)) return false;
    bindArchive(next);
    return !next || restore(next, next !== stored);
}
