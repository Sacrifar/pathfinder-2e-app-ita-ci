import type { Character } from '../types';
import { ARCHIVE_OWNER_KEY, archiveOwner, bindArchive, gmConfirmed, invalidateGMReceipt, parkedKey } from '../utils/archiveSession';
import {
    CHARACTERS_STORAGE_KEY, addPendingSave, clearLocalCharacters, getPendingSaves, loadCharacters, saveCharacters, unconfirmedCharacters,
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

function readParked(uid: string): Parked {
    const key = parkedKey(uid);
    let raw: string | null;
    try { raw = localStorage.getItem(key); } catch { return {}; }
    if (raw === null) return {};
    try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)
            || ('characters' in parsed && !Array.isArray(parsed.characters))
            || ('items' in parsed && !Array.isArray(parsed.items?.entries))
            || ('monsters' in parsed && !Array.isArray(parsed.monsters?.monsters))
            || ('encounters' in parsed && !Array.isArray(parsed.encounters?.encounters))) throw new Error('Invalid archive');
        return parsed;
    } catch {
        // Keep the original bytes available for manual recovery, even when the
        // normal archive is subsequently used for another pending save.
        const backup = key + ':damaged:' + Date.now();
        if (!setItemNoRetry(key, raw)) return {};
        localStorage.removeItem(key);
        if (!setItemNoRetry(backup, raw)) {
            setItemNoRetry(key, raw);
            throw new Error('Cannot preserve damaged archive');
        }
        return {};
    }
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

const collections = {
    characters: [CHARACTERS_STORAGE_KEY],
    items: [GM_ITEM_LIBRARY_KEY, GM_ITEM_LIBRARY_TOMBSTONES_KEY],
    monsters: [GM_MONSTERS_KEY, GM_MONSTER_TOMBSTONES_KEY],
    encounters: [GM_ENCOUNTER_LIBRARY_KEY, GM_ENCOUNTER_TOMBSTONES_KEY],
};

function writeParked(uid: string, copy: Parked): boolean {
    if (Object.keys(copy).length) return setItemNoRetry(parkedKey(uid), JSON.stringify(copy));
    localStorage.removeItem(parkedKey(uid));
    return true;
}

// Keep rollback bytes in RAM, not in the same quota. Transfer one collection at
// a time. If a later move fails, undo earlier moves too, so the owner can reopen
// the original archive without having to park or restore anything.
function transfer(uid: string, move: (remember: (key: string) => void) => boolean): boolean {
    const originals = new Map<string, string | null>();
    const remember = (key: string) => originals.set(key, localStorage.getItem(key));
    remember(parkedKey(uid));
    try {
        if (move(remember)) return true;
    } catch (error) {
        console.error('Archive transfer failed', error);
    }
    for (const [key, value] of originals) {
        if (localStorage.getItem(key) !== value) localStorage.removeItem(key);
    }
    for (const [key, value] of originals) {
        if (value !== null && localStorage.getItem(key) === null && !setItemNoRetry(key, value)) {
            console.error('Cannot restore archive key', key);
        }
    }
    return false;
}

function park(uid: string, memoryOnly: boolean, expired?: Character[]): boolean {
    const pending = expired ?? unconfirmedCharacters(memoryOnly);
    if (memoryOnly && !pending.length) return true;
    const copy = readParked(uid);
    if (memoryOnly) return writeParked(uid, { ...copy, characters: newest(pending, copy.characters ?? []) });
    const needed = ([key, tombs]: string[]) => getPendingCustomValue(key) || getPendingCustomValue(tombs)
        || (!gmConfirmed(key, uid) && (localStorage.getItem(key) || localStorage.getItem(tombs)));
    return transfer(uid, remember => {
        const move = (keys: string[]) => {
            // A browser can still allow removeItem but refuse *every* setItem,
            // including rollback. Test a same-size write before removing anything.
            if (!setItemNoRetry(ARCHIVE_OWNER_KEY, uid)) return false;
            for (const key of keys) {
                remember(key);
                localStorage.removeItem(key);
            }
            return writeParked(uid, copy);
        };
        if (pending.length) {
            copy.characters = newest(pending, copy.characters ?? []);
            if (!move(collections.characters)) return false;
        }
        if (needed(collections.items)) {
            copy.items = items();
            if (!move(collections.items)) return false;
        }
        if (needed(collections.monsters)) {
            copy.monsters = monsters();
            if (!move(collections.monsters)) return false;
        }
        if (needed(collections.encounters)) {
            copy.encounters = encounters();
            if (!move(collections.encounters)) return false;
        }
        return true;
    });
}

function restore(uid: string, firstLogin: boolean, memoryOnly: boolean): boolean {
    const copy = readParked(uid);
    const characters = copy.characters ?? [];
    // With read-only storage, keep the parked bytes in place. saveCharacters
    // updates the tab's cache and surfaces the normal persistence warning.
    if (memoryOnly && characters.length) saveCharacters(newest(loadCharacters(), characters), { immediate: true });
    if (!memoryOnly && Object.keys(copy).length && !transfer(uid, remember => {
        const release = (name: keyof Parked) => {
            collections[name].forEach(remember);
            delete copy[name];
            return writeParked(uid, copy);
        };
        if (copy.items) {
            const merged = mergeGMItemLibrary(items(), copy.items);
            if (!release('items') || !saveGMItemLibrary(merged.entries, false) || !saveGMTombstones(merged.tombstones, false)) return false;
        }
        if (copy.monsters) {
            const merged = mergeGMMonsters(monsters(), copy.monsters);
            if (!release('monsters') || !saveGMMonsters(merged.monsters, false) || !saveMonsterTombstones(merged.tombstones, false)) return false;
        }
        if (copy.encounters) {
            const merged = mergeEncounterLibrary(encounters(), copy.encounters);
            if (!release('encounters') || !saveGMEncounters(merged.encounters, false) || !saveEncounterTombstones(merged.tombstones, false)) return false;
        }
        if (copy.characters) {
            const merged = newest(loadCharacters(), characters);
            if (!release('characters') || !saveCharacters(merged, { immediate: true }).ok) return false;
        }
        return true;
    })) return false;
    const pending = new Set(getPendingSaves());
    for (const c of firstLogin ? loadCharacters() : characters) {
        if (!pending.has(c.id)) addPendingSave(c.id);
    }
    return true;
}

interface SwitchOptions {
    discard?: boolean;
    interrupted?: boolean;
    expired?: Character[];
}

/** Run synchronously before enabling ANY synchronizer. Another tab may already have switched the shared keys. */
export function switchArchive(previous: string | null, next: string | null, { discard, interrupted, expired }: SwitchOptions = {}): boolean {
    const stored = archiveOwner();
    if (previous && (previous !== stored || interrupted)) {
        if (!discard && !park(previous, true)) return false;
        clearLocalCharacters({ memoryOnly: true });
        clearLocalGMItemLibrary(true);
        clearLocalGMMonsters(true);
        clearLocalGMEncounters(true);
    }
    if (stored && stored !== next) {
        if (!discard && !park(stored, false, expired)) return false;
        clearLocalCharacters({ ownerUid: stored });
        clearLocalGMItemLibrary();
        clearLocalGMMonsters();
        clearLocalGMEncounters();
        for (const key of [GM_ITEM_LIBRARY_KEY, GM_MONSTERS_KEY, GM_ENCOUNTER_LIBRARY_KEY]) invalidateGMReceipt(key);
        localStorage.removeItem(ARCHIVE_OWNER_KEY);
    }
    // Without writable storage a signed-in user can still work from the cloud
    // in this tab. The normal save-error notice protects unpersisted changes.
    const memoryOnly = !!next && !setItemNoRetry(ARCHIVE_OWNER_KEY, next);
    bindArchive(next, memoryOnly);
    return !next || restore(next, next !== stored, memoryOnly);
}
