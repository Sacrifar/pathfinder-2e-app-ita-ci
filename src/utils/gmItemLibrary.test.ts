import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCustomEquippedItem, emptyCustomItemForm } from './customItems';
import {
    addGMItemLibraryEntry, copyGMItem, GM_ITEM_LIBRARY_KEY, loadGMItemLibrary,
    removeGMItemLibraryEntry, sanitizeGMItemLibrary, saveGMItemLibrary, updateGMItemLibraryEntry,
} from './gmItemLibrary';
import { _resetSafeStorageForTests } from './safeStorage';

const makeItem = () => createCustomEquippedItem({
    ...emptyCustomItemForm(), name: 'Lantern of Dawn', description: 'Glows.',
    level: 3, bulk: 'L', quantity: 2, traits: 'magical, light',
    isContainer: true, capacity: 6,
});

describe('GM item library', () => {
    let storage: Map<string, string>;
    beforeEach(() => {
        storage = new Map();
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => storage.get(key) ?? null,
            setItem: (key: string, value: string) => { storage.set(key, value); },
        });
    });
    afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); _resetSafeStorageForTests(); });

    it('loads an empty library when nothing is stored', () => {
        expect(loadGMItemLibrary()).toEqual([]);
    });

    it.each(['{broken', 'null', '42', '{}', '"text"'])('tolerates malformed JSON or root data: %s', raw => {
        storage.set(GM_ITEM_LIBRARY_KEY, raw);
        expect(loadGMItemLibrary()).toEqual([]);
    });

    it('round-trips custom data and stable identities through the dedicated storage key', () => {
        const entries = addGMItemLibraryEntry([], makeItem(), 1234);
        expect(saveGMItemLibrary(entries)).toBe(true);
        expect([...storage.keys()]).toEqual(['pf2e-gm-item-library']);
        expect(loadGMItemLibrary()).toEqual(entries);
        expect(loadGMItemLibrary()[0].item.custom).not.toBe(entries[0].item.custom);
    });

    it('preserves valid entries around invalid ones and drops duplicate library IDs', () => {
        const [entry] = addGMItemLibraryEntry([], makeItem(), 100);
        storage.set(GM_ITEM_LIBRARY_KEY, JSON.stringify([
            null, [], {}, { ...entry, item: null }, { ...entry, id: '' },
            { ...entry, item: { ...entry.item, custom: [] } },
            { ...entry, item: { ...entry.item, name: 5 } },
            { ...entry, item: { ...entry.item, id: 'rope' } },
            entry, { ...entry, createdAt: 999 },
        ]));
        expect(loadGMItemLibrary()).toEqual([entry]);
    });

    it('sanitizes custom data and numeric fields without importing inventory or combat state', () => {
        const [entry] = addGMItemLibraryEntry([], makeItem());
        const [clean] = sanitizeGMItemLibrary([{
            ...entry, createdAt: -5,
            item: {
                ...entry.item, bulk: -1, quantity: 2.7, capacity: Infinity,
                containerId: 'some-bag', wielded: 'both', worn: true, invested: true,
                custom: { description: 99, level: -2, priceGp: NaN, category: 'weapon', traits: ['magical', null, 2] },
            },
        }]);
        expect(clean.createdAt).toBe(0);
        expect(clean.item).toMatchObject({ bulk: 0, quantity: 2, capacity: 0, worn: false, invested: false });
        expect(clean.item).not.toHaveProperty('containerId');
        expect(clean.item).not.toHaveProperty('wielded');
        expect(clean.item.custom).toEqual({
            description: '', level: 0, priceGp: 0, category: 'equipment', rarity: 'common', traits: ['magical'],
        });
    });

    it('handles inaccessible storage and quota failure without throwing or mutating data', () => {
        const entries = addGMItemLibraryEntry([], makeItem());
        const snapshot = JSON.stringify(entries);
        vi.stubGlobal('localStorage', {
            getItem: () => { throw new Error('blocked'); },
            setItem: () => { throw new Error('quota'); },
        });
        expect(loadGMItemLibrary()).toEqual([]);
        expect(saveGMItemLibrary(entries)).toBe(false);
        expect(JSON.stringify(entries)).toBe(snapshot);
    });

    it('adds and duplicates without mutating or sharing custom data with the source', () => {
        const item = makeItem();
        const original: ReturnType<typeof loadGMItemLibrary> = [];
        const first = addGMItemLibraryEntry(original, item, 123);
        const duplicated = addGMItemLibraryEntry(first, first[0].item, 456);
        expect(original).toEqual([]);
        expect(first).toHaveLength(1);
        expect(duplicated).toHaveLength(2);
        expect(duplicated[1].id).not.toBe(first[0].id);
        expect(duplicated[1].item.id).not.toBe(first[0].item.id);
        expect(duplicated[1].item.instanceId).not.toBe(first[0].item.instanceId);
        expect(first[0].item.id).not.toBe(item.id);
        duplicated[1].item.custom!.traits.push('new');
        expect(first[0].item.custom!.traits).toEqual(['magical', 'light']);
        expect(item.custom!.traits).toEqual(['magical', 'light']);
        expect(duplicated.map(entry => entry.createdAt)).toEqual([123, 456]);
    });

    it('updates only the requested template while retaining its identities and creation date', () => {
        const entries = addGMItemLibraryEntry(addGMItemLibraryEntry([], makeItem(), 100), makeItem(), 200);
        const snapshot = JSON.stringify(entries);
        const replacement = { ...makeItem(), name: 'Updated', bulk: 2, quantity: 4 };
        const updated = updateGMItemLibraryEntry(entries, entries[0].id, replacement);
        expect(updated[0]).toMatchObject({
            id: entries[0].id, createdAt: 100,
            item: { id: entries[0].item.id, instanceId: entries[0].item.instanceId, name: 'Updated', bulk: 2, quantity: 4 },
        });
        expect(updated[1]).toBe(entries[1]);
        expect(updated[0].item.custom).not.toBe(replacement.custom);
        expect(JSON.stringify(entries)).toBe(snapshot);
        expect(updateGMItemLibraryEntry(entries, 'missing', replacement)).toEqual(entries);
    });

    it('removes only the requested template and preserves the original array', () => {
        const entries = addGMItemLibraryEntry(addGMItemLibraryEntry([], makeItem()), makeItem());
        expect(removeGMItemLibraryEntry(entries, entries[0].id)).toEqual([entries[1]]);
        expect(entries).toHaveLength(2);
        expect(removeGMItemLibraryEntry(entries, 'missing')).toEqual(entries);
    });

    it('creates independent gifts with new item and instance IDs, retaining the library and container properties', () => {
        const entries = addGMItemLibraryEntry([], makeItem());
        const snapshot = JSON.stringify(entries);
        const template = entries[0].item;
        const a = copyGMItem(template, 5);
        const b = copyGMItem(template, 3);
        expect(new Set([template.id, a.id, b.id]).size).toBe(3);
        expect(new Set([template.instanceId, a.instanceId, b.instanceId]).size).toBe(3);
        expect(a).toMatchObject({ name: template.name, isContainer: true, capacity: 6, quantity: 5, custom: template.custom });
        expect(b.quantity).toBe(3);
        a.custom!.traits.push('changed');
        expect(b.custom!.traits).toEqual(['magical', 'light']);
        expect(JSON.stringify(entries)).toBe(snapshot);
    });

    it.each([0, -10, NaN, Infinity])('normalizes an invalid delivery quantity %s', quantity => {
        expect(copyGMItem(makeItem(), quantity).quantity).toBe(1);
    });

    it('rejects non-custom items instead of storing invalid templates', () => {
        const { custom: _custom, ...plain } = makeItem();
        expect(() => copyGMItem(plain)).toThrow('Invalid custom item');
        expect(() => addGMItemLibraryEntry([], plain)).toThrow('Invalid custom item');
        expect(() => updateGMItemLibraryEntry([], 'any', plain)).toThrow('Invalid custom item');
    });
});
