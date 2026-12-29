import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
    safeSetItem, hasCustomSaveError, getFailedCustomKeys, getCustomSaveError, subscribeCustomSaveError, retryCustomSaves,
    _resetSafeStorageForTests,
} from './safeStorage';
import { _resetCharacterStorageForTests, flushCharacterStorage, getStorageSaveError, hasStorageSaveError } from './characterStorage';
import {
    resetCustomGearCache, sanitizeCustomWeapon, upsertCustomGear, getCustomGear, CUSTOM_GEAR_STORAGE_KEY,
} from './customGear';
import { emptyCustomPets, resetCustomPetsCache, setCustomPets, CUSTOM_PETS_STORAGE_KEY } from './customPets';
import { emptyCustomPack, resetCustomPackCache, setCustomPack, CUSTOM_PACK_STORAGE_KEY } from './customPack';

const quota = () => new DOMException('full', 'QuotaExceededError');
const weapon = (id: string, name: string) => sanitizeCustomWeapon({ id, name, category: 'martial', group: 'sword', diceNumber: 1, die: 8, damageType: 'slashing', hands: 1 })!;

describe('safeSetItem (custom-data keys, separate from the characters archive)', () => {
    let data: Map<string, string>;
    let failWith: unknown;

    beforeEach(() => {
        _resetCharacterStorageForTests();
        _resetSafeStorageForTests();
        data = new Map();
        failWith = null;
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
            setItem: (k: string, v: string) => {
                if (failWith) throw failWith;
                data.set(k, v);
            },
            removeItem: (k: string) => { data.delete(k); },
        });
        vi.spyOn(console, 'error').mockImplementation(() => {});
        resetCustomGearCache();
        resetCustomPetsCache();
        resetCustomPackCache();
    });

    it('libera le tre basi anche per salvare altri dati dell’utente', () => {
        for (const group of ['characters', 'monsters', 'encounters']) data.set('pf2e-sync-base-' + group, 'base');
        vi.spyOn(localStorage, 'setItem').mockImplementation((k, v) => {
            if (data.size) throw quota();
            data.set(k, v);
        });
        expect(safeSetItem('pack', 'dati')).toBe(true);
        expect([...data]).toEqual([['pack', 'dati']]);
    });

    afterEach(() => {
        _resetCharacterStorageForTests();
        _resetSafeStorageForTests();
        resetCustomGearCache();
        resetCustomPetsCache();
        resetCustomPackCache();
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    it('stores the value and raises no error when setItem works', () => {
        expect(safeSetItem('k', 'v')).toBe(true);
        expect(data.get('k')).toBe('v');
        expect(hasCustomSaveError()).toBe(false);
    });

    it('QuotaExceededError: no exception, error logged, only the custom store reports it', () => {
        failWith = quota();
        const listener = vi.fn();
        subscribeCustomSaveError(listener);
        expect(() => safeSetItem('k', 'v')).not.toThrow();
        expect(safeSetItem('k', 'v')).toBe(false);
        expect(console.error).toHaveBeenCalled();
        expect(hasCustomSaveError()).toBe(true);
        expect(getFailedCustomKeys()).toEqual(['k']);
        expect(getCustomSaveError()?.reason).toBe('quota');
        expect(listener).toHaveBeenCalled();
        // the characters' state is untouched: language reload, link import, collapse and logout keep seeing "no error"
        expect(hasStorageSaveError()).toBe(false);
        expect(getStorageSaveError()).toBeNull();
    });

    it('another exception is reported as unavailable', () => {
        failWith = new Error('SecurityError');
        safeSetItem('k', 'v');
        expect(getCustomSaveError()?.reason).toBe('unavailable');
        expect(hasStorageSaveError()).toBe(false);
    });

    it('blocked storage: reaching localStorage itself throws SecurityError -> still no exception, error recorded', () => {
        const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
        Object.defineProperty(globalThis, 'localStorage', {
            configurable: true,
            get() { throw new DOMException('denied', 'SecurityError'); },
        });
        try {
            expect(() => safeSetItem('k', 'v')).not.toThrow();
            expect(safeSetItem('k', 'v')).toBe(false);
            expect(console.error).toHaveBeenCalled();
            expect(getFailedCustomKeys()).toEqual(['k']);
            expect(getCustomSaveError()?.reason).toBe('unavailable');
        } finally {
            if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
            else delete (globalThis as { localStorage?: unknown }).localStorage;
        }
    });

    it('without localStorage at all it does not throw either', () => {
        vi.stubGlobal('localStorage', undefined);
        expect(() => safeSetItem('k', 'v')).not.toThrow();
        expect(safeSetItem('k', 'v')).toBe(false);
    });

    it('a later successful write of the same key clears the error', () => {
        failWith = quota();
        safeSetItem('k', 'old');
        failWith = null;
        expect(safeSetItem('k', 'new')).toBe(true);
        expect(hasCustomSaveError()).toBe(false);
        expect(getCustomSaveError()).toBeNull();
        expect(data.get('k')).toBe('new');
    });

    it('a failed key keeps the error while another key succeeds', () => {
        failWith = quota();
        safeSetItem('a', '1');
        failWith = null;
        safeSetItem('b', '2');
        expect(hasCustomSaveError()).toBe(true);
        expect(getFailedCustomKeys()).toEqual(['a']);
    });

    it('retry writes the CURRENT value of the library, not the one of the failed write', () => {
        failWith = quota();
        upsertCustomGear('weapons', weapon('custom:old-blade', 'Old Blade'));
        // the user keeps editing while storage is still failing: the in-memory library changes
        upsertCustomGear('weapons', weapon('custom:new-blade', 'New Blade'));
        failWith = null;
        retryCustomSaves();
        const stored = JSON.parse(data.get(CUSTOM_GEAR_STORAGE_KEY)!);
        expect(stored.weapons.map((w: { id: string }) => w.id).sort()).toEqual(['custom:new-blade', 'custom:old-blade']);
        expect(JSON.stringify(stored)).toBe(JSON.stringify(getCustomGear()));
        expect(hasCustomSaveError()).toBe(false);
    });

    it('retry reads the module again: a library changed after the failure (no write attempted) is what gets written', () => {
        failWith = quota();
        upsertCustomGear('weapons', weapon('custom:a', 'A'));
        // library replaced in memory without a new write attempt (e.g. a sync adopting another tab's data)
        resetCustomGearCache();
        data.set(CUSTOM_GEAR_STORAGE_KEY, JSON.stringify({ weapons: [weapon('custom:b', 'B')], armors: [], shields: [] }));
        failWith = null;
        retryCustomSaves();
        expect(JSON.parse(data.get(CUSTOM_GEAR_STORAGE_KEY)!).weapons.map((w: { id: string }) => w.id)).toEqual(['custom:b']);
    });

    it('NEVER retried by the characters\' flush (page hide / tab switch): another tab\'s newer value is not overwritten', () => {
        failWith = quota();
        upsertCustomGear('weapons', weapon('custom:mine', 'Mine'));
        failWith = null;
        data.set(CUSTOM_GEAR_STORAGE_KEY, 'newer value written by another tab');
        flushCharacterStorage();
        expect(data.get(CUSTOM_GEAR_STORAGE_KEY)).toBe('newer value written by another tab');
        expect(hasCustomSaveError()).toBe(true); // still waiting for the explicit retry
    });

    it('saving a custom weapon with a failing setItem keeps the in-memory library and the explicit retry stores it', () => {
        failWith = quota();
        expect(() => upsertCustomGear('weapons', weapon('custom:test-blade', 'Test Blade'))).not.toThrow();
        expect(hasCustomSaveError()).toBe(true);
        expect(data.has(CUSTOM_GEAR_STORAGE_KEY)).toBe(false);
        failWith = null;
        retryCustomSaves();
        expect(JSON.parse(data.get(CUSTOM_GEAR_STORAGE_KEY)!).weapons).toHaveLength(1);
        expect(hasCustomSaveError()).toBe(false);
    });

    it('custom pets and custom pack saves feed the custom store too (and never the characters one)', () => {
        failWith = quota();
        expect(() => setCustomPets(emptyCustomPets())).not.toThrow();
        expect(() => setCustomPack(emptyCustomPack())).not.toThrow();
        expect(getFailedCustomKeys().sort()).toEqual([CUSTOM_PACK_STORAGE_KEY, CUSTOM_PETS_STORAGE_KEY].sort());
        expect(hasStorageSaveError()).toBe(false);
        failWith = null;
        retryCustomSaves();
        expect(data.has(CUSTOM_PETS_STORAGE_KEY)).toBe(true);
        expect(data.has(CUSTOM_PACK_STORAGE_KEY)).toBe(true);
        expect(hasCustomSaveError()).toBe(false);
    });
});
