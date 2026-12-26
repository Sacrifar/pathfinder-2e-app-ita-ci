import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createGMMonster } from '../data/gmMonsters';
import { GM_MONSTERS_KEY, loadGMMonsters, saveGMMonsters } from './gmMonsterStorage';
import { GM_ENCOUNTER_LIBRARY_KEY, saveGMEncounters } from './gmEncounterLibrary';
import { GM_ITEM_LIBRARY_KEY, saveGMItemLibrary } from './gmItemLibrary';
import { saveLibraryPair } from './gmEncounterLibraryBackup';
import { _resetSafeStorageForTests, getFailedCustomKeys, retryCustomSaves } from './safeStorage';

const data = new Map<string, string>();
let blocked = '';
beforeEach(() => {
    _resetSafeStorageForTests();
    data.clear();
    blocked = '';
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => {
            if (key === blocked) throw new DOMException('full', 'QuotaExceededError');
            data.set(key, value);
        },
        removeItem: (key: string) => data.delete(key),
    });
});
afterEach(() => {
    _resetSafeStorageForTests();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

for (const [key, save] of [
    [GM_MONSTERS_KEY, () => saveGMMonsters([createGMMonster()])],
    [GM_ENCOUNTER_LIBRARY_KEY, () => saveGMEncounters([])],
    [GM_ITEM_LIBRARY_KEY, () => saveGMItemLibrary([])],
] as const) {
    it('Riprova controlla di nuovo la leggibilità di ' + key, () => {
        blocked = key;
        expect(save()).toBe(false);
        blocked = '';
        data.set(key, '{');
        retryCustomSaves();
        expect(data.get(key)).toBe('{');
        expect(getFailedCustomKeys()).toContain(key);
        data.set(key, '[]');
        retryCustomSaves();
        expect(getFailedCustomKeys()).toEqual([]);
    });
}

it('un import fallito conserva la modifica del GM da riprovare e la chiave assente', () => {
    const monster = createGMMonster();
    blocked = GM_MONSTERS_KEY;
    expect(saveGMMonsters([monster])).toBe(false);
    blocked = GM_ENCOUNTER_LIBRARY_KEY;
    expect(saveLibraryPair({ monsters: [monster, createGMMonster()], encounters: [] })).toBe(false);
    expect(data.has(GM_MONSTERS_KEY)).toBe(false);
    expect(getFailedCustomKeys()).toEqual([GM_MONSTERS_KEY]);
    retryCustomSaves();
    expect(loadGMMonsters().monsters).toEqual([monster]);
});
