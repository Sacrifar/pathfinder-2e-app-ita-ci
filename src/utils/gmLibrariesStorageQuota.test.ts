import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// I servizi cloud (clearLocal…) importano firebase: qui servono solo i loro clearLocal, quindi tutto è finto.
vi.mock('firebase/firestore', () => ({
    collection: vi.fn(), doc: vi.fn(), setDoc: vi.fn(), getDocFromServer: vi.fn(), getDocsFromServer: vi.fn(),
}));
vi.mock('../services/firebase', () => ({ auth: { currentUser: null }, db: {} }));

import { clearLocalGMEncounters } from '../services/gmEncounterLibrary';
import { clearLocalGMItemLibrary } from '../services/gmItemLibraryCloud';
import { clearLocalGMMonsters } from '../services/gmMonstersCloud';
import { createGMMonster } from '../data/gmMonsters';
import { createCustomEquippedItem, emptyCustomItemForm } from './customItems';
import { addEncounter, creatureLine, GM_ENCOUNTER_LIBRARY_KEY, loadGMEncounters, saveGMEncounters } from './gmEncounterLibrary';
import { GM_ENCOUNTER_TOMBSTONES_KEY, saveEncounterTombstones } from './gmEncounterLibrarySync';
import { addGMItemLibraryEntry, GM_ITEM_LIBRARY_KEY, loadGMItemLibrary, saveGMItemLibrary } from './gmItemLibrary';
import { GM_ITEM_LIBRARY_TOMBSTONES_KEY, saveGMTombstones } from './gmItemLibrarySync';
import { GM_MONSTERS_KEY, loadGMMonsters, saveGMMonsters } from './gmMonsterStorage';
import { applyLocalMonsterChangeToTombstones, GM_MONSTER_TOMBSTONES_KEY, loadMonsterTombstones, saveMonsterTombstones } from './gmMonsterSync';
import { _resetSafeStorageForTests, getFailedCustomKeys, hasCustomSaveError, retryCustomSaves } from './safeStorage';

// B607: bestiario, libreria oggetti, libreria incontri e le loro lapidi di sync scrivono con safeSetItem: con localStorage pieno la
// chiave entra fra quelle fallite dell'avviso comune di salvataggio e la riprova riuscita la toglie e scrive il dato.

let store: Map<string, string>;
let full: boolean;

function quotaError() {
    const error = new Error('quota');
    error.name = 'QuotaExceededError';
    return error;
}

describe('librerie GM con localStorage pieno (B607)', () => {
    beforeEach(() => {
        store = new Map();
        full = false;
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => store.get(key) ?? null,
            setItem: (key: string, value: string) => { if (full) throw quotaError(); store.set(key, value); },
            removeItem: (key: string) => { store.delete(key); },
        });
        vi.spyOn(console, 'error').mockImplementation(() => {});
        _resetSafeStorageForTests();
    });
    afterEach(() => {
        _resetSafeStorageForTests();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    const monster = { ...createGMMonster(), id: 'm1', name: 'Goblin' };
    const itemEntries = () => addGMItemLibraryEntry([], createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Lanterna' }), 1000);
    const encounters = () => addEncounter([], {
        name: 'Imboscata', creatures: [creatureLine(monster, 'Goblin', 2)], hazards: [],
    }, 100, 'e1')!;

    it('un mostro che non si salva entra fra le chiavi fallite; la riprova lo scrive e toglie l\'avviso', () => {
        full = true;
        expect(saveGMMonsters([monster])).toBe(false);
        expect(getFailedCustomKeys()).toEqual([GM_MONSTERS_KEY]);
        expect(store.has(GM_MONSTERS_KEY)).toBe(false);
        full = false;
        retryCustomSaves();
        expect(hasCustomSaveError()).toBe(false);
        expect(loadGMMonsters()).toEqual({ monsters: [monster], ok: true });
    });

    it('un oggetto della libreria che non si salva entra fra le chiavi fallite; la riprova lo scrive', () => {
        const entries = itemEntries();
        full = true;
        expect(saveGMItemLibrary(entries)).toBe(false);
        expect(getFailedCustomKeys()).toEqual([GM_ITEM_LIBRARY_KEY]);
        full = false;
        retryCustomSaves();
        expect(hasCustomSaveError()).toBe(false);
        expect(loadGMItemLibrary()).toEqual(entries);
    });

    it('un incontro che non si salva entra fra le chiavi fallite; la riprova lo scrive', () => {
        const list = encounters();
        full = true;
        expect(saveGMEncounters(list)).toBe(false);
        expect(getFailedCustomKeys()).toEqual([GM_ENCOUNTER_LIBRARY_KEY]);
        full = false;
        retryCustomSaves();
        expect(hasCustomSaveError()).toBe(false);
        expect(loadGMEncounters()).toEqual(list);
    });

    it('le lapidi dei tre archivi passano dall\'avviso comune e la riprova le scrive', () => {
        full = true;
        expect(saveMonsterTombstones({ m1: 5 })).toBe(false);
        expect(saveGMTombstones({ i1: 6 })).toBe(false);
        expect(saveEncounterTombstones({ e1: 7 })).toBe(false);
        expect(getFailedCustomKeys().sort()).toEqual([GM_ENCOUNTER_TOMBSTONES_KEY, GM_ITEM_LIBRARY_TOMBSTONES_KEY, GM_MONSTER_TOMBSTONES_KEY].sort());
        full = false;
        retryCustomSaves();
        expect(hasCustomSaveError()).toBe(false);
        expect(JSON.parse(store.get(GM_MONSTER_TOMBSTONES_KEY)!)).toEqual({ m1: 5 });
        expect(JSON.parse(store.get(GM_ITEM_LIBRARY_TOMBSTONES_KEY)!)).toEqual({ i1: 6 });
        expect(JSON.parse(store.get(GM_ENCOUNTER_TOMBSTONES_KEY)!)).toEqual({ e1: 7 });
    });

    it('un salvataggio riuscito dopo un fallimento toglie la chiave senza bisogno della riprova', () => {
        full = true;
        saveGMMonsters([monster]);
        full = false;
        expect(saveGMMonsters([monster, { ...monster, id: 'm2' }])).toBe(true);
        expect(hasCustomSaveError()).toBe(false);
        expect(loadGMMonsters().monsters.map(m => m.id)).toEqual(['m1', 'm2']);
    });

    it('retry=false (stato di prima mantenuto, merge del sync): niente chiave fallita, niente avviso, e non tocca il valore in attesa di un altro salvataggio', () => {
        full = true;
        expect(saveGMItemLibrary(itemEntries(), false)).toBe(false);
        expect(saveGMEncounters(encounters(), false)).toBe(false);
        expect(saveGMTombstones({ i1: 6 }, false)).toBe(false);
        expect(hasCustomSaveError()).toBe(false);
        // il valore in attesa del bestiario (modifica della pagina) non viene sostituito dal merge del sync
        expect(saveGMMonsters([monster])).toBe(false);
        expect(saveGMMonsters([], false)).toBe(false);
        full = false;
        retryCustomSaves();
        expect(loadGMMonsters().monsters.map(m => m.id)).toEqual(['m1']);
    });

    it('logout (clearLocal… dei tre servizi): la riprova non riporta i dati dell\'account precedente', () => {
        full = true;
        saveGMMonsters([monster]);
        saveMonsterTombstones({ m1: 5 });
        saveGMItemLibrary(itemEntries());
        saveGMTombstones({ i1: 6 });
        saveGMEncounters(encounters());
        saveEncounterTombstones({ e1: 7 });
        expect(getFailedCustomKeys()).toHaveLength(6);
        clearLocalGMMonsters();
        clearLocalGMItemLibrary();
        clearLocalGMEncounters();
        expect(hasCustomSaveError()).toBe(false);
        full = false;
        retryCustomSaves();
        for (const key of [GM_MONSTERS_KEY, GM_MONSTER_TOMBSTONES_KEY, GM_ITEM_LIBRARY_KEY, GM_ITEM_LIBRARY_TOMBSTONES_KEY, GM_ENCOUNTER_LIBRARY_KEY, GM_ENCOUNTER_TOMBSTONES_KEY]) {
            expect(store.has(key)).toBe(false);
        }
    });

    it('una scrittura riuscita (anche senza riprova, es. merge del sync) toglie il valore fallito in attesa: la riprova non lo riscrive sopra', () => {
        full = true;
        saveGMMonsters([monster]); // V1 in attesa
        expect(getFailedCustomKeys()).toEqual([GM_MONSTERS_KEY]);
        full = false;
        expect(saveGMMonsters([{ ...monster, id: 'm9' }], false)).toBe(true);
        expect(hasCustomSaveError()).toBe(false);
        retryCustomSaves();
        expect(loadGMMonsters().monsters.map(m => m.id)).toEqual(['m9']);
    });

    it('lapide in attesa (scrittura fallita): sync e modifiche successive la vedono, quindi l\'elemento cancellato non risorge', () => {
        saveGMMonsters([monster]);
        full = true;
        saveGMMonsters([]);
        saveMonsterTombstones(applyLocalMonsterChangeToTombstones([monster], [], loadMonsterTombstones(), 100));
        expect(loadMonsterTombstones()).toEqual({ m1: 100 });
        const m2 = { ...monster, id: 'm2' };
        saveMonsterTombstones(applyLocalMonsterChangeToTombstones([m2], [], loadMonsterTombstones(), 200));
        expect(loadMonsterTombstones()).toEqual({ m1: 100, m2: 200 });
        full = false;
        retryCustomSaves();
        expect(JSON.parse(store.get(GM_MONSTER_TOMBSTONES_KEY)!)).toEqual({ m1: 100, m2: 200 });
    });

    it('la riprova scrive l\'ultimo valore tentato, non il primo fallito', () => {
        full = true;
        saveGMMonsters([monster]);
        saveGMMonsters([monster, { ...monster, id: 'm2' }]);
        full = false;
        retryCustomSaves();
        expect(loadGMMonsters().monsters.map(m => m.id)).toEqual(['m1', 'm2']);
    });
});
