import type { Character } from '../types';
import { readBundledCharacter } from '../utils/customPack';
import { ARCHIVE_OWNER_KEY, archiveIsCurrent, archiveOwner, bindArchive, gmConfirmed, invalidateGMReceipt, parkedKey } from '../utils/archiveSession';
import {
    CHARACTERS_STORAGE_KEY, addPendingSave, clearLocalCharacters, loadCharacters, persistRestoredSaves,
    refreshCharacters, saveCharacters, unconfirmedCharacters,
} from '../utils/characterStorage';
import { getPendingCustomValue, setItemNoRetry, writeWithoutRetry } from '../utils/safeStorage';
import { damagedKey } from '../utils/gmArchiveRecovery';
import { GM_ITEM_LIBRARY_KEY, loadGMItemLibrary, readGMItemLibrary, sanitizeGMItemLibrary, saveGMItemLibrary } from '../utils/gmItemLibrary';
import { GM_ITEM_LIBRARY_TOMBSTONES_KEY, loadGMTombstones, mergeGMItemLibrary, saveGMTombstones, type GMLibrarySnapshot } from '../utils/gmItemLibrarySync';
import { GM_MONSTERS_KEY, isGMMonster, loadGMMonsters, saveGMMonsters } from '../utils/gmMonsterStorage';
import { GM_MONSTER_TOMBSTONES_KEY, loadMonsterTombstones, mergeGMMonsters, saveMonsterTombstones, type GMMonsterSnapshot } from '../utils/gmMonsterSync';
import { GM_ENCOUNTER_LIBRARY_KEY, loadGMEncounters, readGMEncounters, sanitizeEncounterLibrary, saveGMEncounters } from '../utils/gmEncounterLibrary';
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

function readParked(raw: string | null): { copy: Parked; damaged?: string } {
    if (raw === null) return { copy: {} };
    // Validate each collection separately. A broken snapshot must not hide
    // pending characters or prevent the other snapshots from being restored.
    const copy: Parked = {};
    try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            const rows = parsed.monsters?.monsters;
            if (Array.isArray(rows) && rows.every(isGMMonster) && new Set(rows.map(m => m.id)).size === rows.length) {
                copy.monsters = { monsters: rows, tombstones: parsed.monsters.tombstones ?? {} };
            }
            const items = parsed.items?.entries;
            if (Array.isArray(items) && sanitizeGMItemLibrary(items).length === items.length) {
                copy.items = { entries: items, tombstones: parsed.items.tombstones ?? {} };
            }
            const encounters = parsed.encounters?.encounters;
            if (Array.isArray(encounters) && sanitizeEncounterLibrary(encounters).length === encounters.length) {
                copy.encounters = { encounters, tombstones: parsed.encounters.tombstones ?? {} };
            }
            for (const name of Object.keys(copy)) delete parsed[name];
            if (Array.isArray(parsed.characters)) {
                const valid = (c: Character) => c && typeof c.id === 'string';
                copy.characters = parsed.characters.filter(valid);
                parsed.characters = parsed.characters.filter((c: Character) => !valid(c));
                if (!parsed.characters.length) delete parsed.characters;
            }
            return { copy, damaged: Object.keys(parsed).length ? JSON.stringify(parsed) : undefined };
        }
    } catch { /* preserve the whole original below */ }
    return { copy: {}, damaged: raw };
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

const gmReaders = {
    items: readGMItemLibrary,
    monsters: loadGMMonsters,
    encounters: readGMEncounters,
};
const gmNames = Object.keys(gmReaders) as (keyof typeof gmReaders)[];
const rawKey = (uid: string, key: string) => 'pf2e-unreadable:' + JSON.stringify(uid) + ':' + key;
type Remember = (key: string) => void;

function moveRaw(uid: string, remember: Remember, from: string, to: string): boolean {
    const raw = localStorage.getItem(from);
    if (raw === null) return true;
    remember(from);
    remember(to);
    return moveCollection(uid, () => setItemNoRetry(to, raw), () => {
        localStorage.removeItem(from);
        return true;
    });
}

function writeParked(uid: string, copy: Parked): boolean {
    if (Object.keys(copy).length) return setItemNoRetry(parkedKey(uid), JSON.stringify(copy));
    localStorage.removeItem(parkedKey(uid));
    return true;
}

// Keep the source on disk until the destination exists. If both copies do
// not fit, check that writes are still allowed before freeing space and retrying.
function moveCollection(uid: string, write: () => boolean, release: () => boolean): boolean {
    if (write()) return release();
    return setItemNoRetry(ARCHIVE_OWNER_KEY, uid) && release() && write();
}

// Keep rollback bytes in RAM, not in the same quota. Transfer one collection at
// a time. If a later move fails, undo earlier moves too, so the owner can reopen
// the original archive without having to park or restore anything.
function transfer(uid: string, direction: 'park' | 'restore', move: (remember: Remember, copy: Parked) => boolean, newOwner = false): boolean {
    const originals = new Map<string, string | null>();
    const remember = (key: string) => {
        if (!originals.has(key)) originals.set(key, localStorage.getItem(key));
    };
    const key = parkedKey(uid);
    remember(key);
    // At first login the new owner's key also consumes quota needed for rollback.
    if (newOwner) originals.set(ARCHIVE_OWNER_KEY, null);
    try {
        const { copy, damaged } = readParked(originals.get(key) ?? null);
        const separate = (text: string) => {
            const backup = damagedKey(uid, key);
            remember(backup);
            // A late tab may be parking edits after another account took ownership.
            // Probe the source itself, never change the shared owner here.
            if (setItemNoRetry(backup, text)) return writeParked(uid, copy);
            return setItemNoRetry(key, originals.get(key)!) && writeParked(uid, copy) && setItemNoRetry(backup, text);
        };
        if ((damaged === undefined || separate(damaged)) && move(remember, copy)) return true;
    } catch (error) {
        console.error('Archive transfer failed', error);
    }
    // Roll back source first too. The parked key was remembered first and
    // is the source only when restoring. Fall back to the tight-quota path below.
    const entries = [...originals];
    if (direction === 'park') entries.reverse();
    for (const [key, value] of entries) {
        if (value !== null && localStorage.getItem(key) !== value && !setItemNoRetry(key, value)) break;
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
    const needed = ([key, tombs]: string[]) => getPendingCustomValue(key) || getPendingCustomValue(tombs)
        || (!gmConfirmed(key, uid) && (localStorage.getItem(key) || localStorage.getItem(tombs)));
    return transfer(uid, 'park', (remember, copy) => {
        if (memoryOnly) return writeParked(uid, { ...copy, characters: newest(pending, copy.characters ?? []) });
        const move = (keys: string[]) => {
            keys.forEach(remember);
            return moveCollection(uid, () => writeParked(uid, copy), () => {
                for (const key of keys) localStorage.removeItem(key);
                return true;
            });
        };
        if (pending.length) {
            copy.characters = newest(pending, copy.characters ?? []);
            if (!move(collections.characters)) return false;
        }
        // Even a confirmed copy may have become unreadable. Keep its exact bytes
        // and deletion history together, without synthesizing an empty library.
        const unreadable = gmNames.filter(name => !gmReaders[name]().ok);
        for (const name of unreadable) {
            for (const key of collections[name]) {
                const parked = rawKey(uid, key);
                if (localStorage.getItem(parked) !== null && !moveRaw(uid, remember, parked, damagedKey(uid, key))) return false;
                if (!moveRaw(uid, remember, key, parked)) return false;
            }
        }
        if (!unreadable.includes('items') && needed(collections.items)) {
            copy.items = items();
            if (!move(collections.items)) return false;
        }
        if (!unreadable.includes('monsters') && needed(collections.monsters)) {
            copy.monsters = monsters();
            if (!move(collections.monsters)) return false;
        }
        if (!unreadable.includes('encounters') && needed(collections.encounters)) {
            copy.encounters = encounters();
            if (!move(collections.encounters)) return false;
        }
        return true;
    });
}

function restore(uid: string, firstLogin: boolean, memoryOnly: boolean): boolean {
    refreshCharacters();
    // With read-only storage, keep the parked bytes in place. saveCharacters
    // updates the tab's cache and surfaces the normal persistence warning.
    if (memoryOnly) {
        let raw: string | null;
        try { raw = localStorage.getItem(parkedKey(uid)); } catch { return true; }
        const characters = readParked(raw).copy.characters?.map(readBundledCharacter) ?? [];
        if (characters.length) saveCharacters(newest(loadCharacters(), characters), { immediate: true });
        for (const c of firstLogin ? loadCharacters() : characters) addPendingSave(c.id);
        return true;
    }
    return transfer(uid, 'restore', (remember, copy) => {
        for (const name of gmNames) {
            const keys = collections[name];
            const key = keys[0];
            // A real local list (including []) wins over damaged parked bytes.
            // An absent key is different: bring back the owner's unreadable copy.
            if (localStorage.getItem(rawKey(uid, key)) !== null) {
                const keep = !!copy[name] || localStorage.getItem(key) !== null;
                for (const k of keys) {
                    if (!moveRaw(uid, remember, rawKey(uid, k), keep ? damagedKey(uid, k) : k)) return false;
                }
            }
            if (copy[name] && !gmReaders[name]().ok) {
                for (const k of keys) if (!moveRaw(uid, remember, k, damagedKey(uid, k))) return false;
            }
        }
        const move = (name: keyof Parked, write: () => boolean) => {
            collections[name].forEach(remember);
            return moveCollection(uid, write, () => {
                delete copy[name];
                return writeParked(uid, copy);
            });
        };
        if (copy.items) {
            const merged = mergeGMItemLibrary(items(), copy.items);
            if (!move('items', () => saveGMItemLibrary(merged.entries, false) && saveGMTombstones(merged.tombstones, false))) return false;
        }
        if (copy.monsters) {
            const merged = mergeGMMonsters(monsters(), copy.monsters);
            if (!move('monsters', () => saveGMMonsters(merged.monsters, false) && saveMonsterTombstones(merged.tombstones, false))) return false;
        }
        if (copy.encounters) {
            const merged = mergeEncounterLibrary(encounters(), copy.encounters);
            if (!move('encounters', () => saveGMEncounters(merged.encounters, false) && saveEncounterTombstones(merged.tombstones, false))) return false;
        }
        const characters = copy.characters?.map(readBundledCharacter) ?? [];
        const merged = newest(loadCharacters(), characters);
        // Stage on disk only. A failed transfer must not leave a timer, cache or
        // retry callback that can write the rolled-back list under a new owner.
        if (copy.characters && !move('characters', () => setItemNoRetry(CHARACTERS_STORAGE_KEY, JSON.stringify(merged)))) return false;
        if (!persistRestoredSaves(firstLogin ? merged : characters, remember)) return false;
        if (characters.length) refreshCharacters();
        return true;
    }, firstLogin);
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
        if (archiveIsCurrent()) {
            refreshCharacters();
            // The expiry snapshot from Auth may predate another tab's last write.
            if (expired) expired = loadCharacters();
        }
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
    const status = next && writeWithoutRetry(ARCHIVE_OWNER_KEY, next);
    if (status === 'quota') return false;
    const memoryOnly = status === 'unavailable';
    bindArchive(next, memoryOnly);
    if (!next || restore(next, next !== stored, memoryOnly)) return true;
    if (next !== stored) bindArchive(null);
    return false;
}
