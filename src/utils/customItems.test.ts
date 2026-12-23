import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types/character';
import {
    applyCustomItemValues, createCustomEquippedItem, customItemToFormValues, emptyCustomItemForm,
    parseBulkInput, resolveItemDisplay,
} from './customItems';
import { getEquipmentItemBulk, getBulkStatus } from './encumbrance';

const form = () => ({
    ...emptyCustomItemForm(), name: 'Lantern of Dawn', bulk: 'L', level: 3, priceGp: 12.5,
    description: 'Glows.', traits: 'Magical, light', usage: 'held in 1 hand', category: 'consumable' as const, rarity: 'rare',
});

describe('custom items', () => {
    it('parses bulk including L and negligible', () => {
        expect(parseBulkInput('L')).toBe(0.1);
        expect(parseBulkInput('l')).toBe(0.1);
        expect(parseBulkInput('-')).toBe(0);
        expect(parseBulkInput('')).toBe(0);
        expect(parseBulkInput('2')).toBe(2);
        expect(parseBulkInput('1; 3 L')).toBe(1.3);
        expect(parseBulkInput('abc')).toBeUndefined();
    });

    it('creates an entry with a custom- id and normalized data', () => {
        const item = createCustomEquippedItem(form());
        expect(item.id.startsWith('custom-')).toBe(true);
        expect(item.instanceId).toBeTruthy();
        expect(item.bulk).toBe(0.1);
        expect(item.custom).toEqual({
            description: 'Glows.', level: 3, priceGp: 12.5, category: 'consumable', rarity: 'rare',
            traits: ['magical', 'light'], usage: 'held in 1 hand',
        });
    });

    it('edits in place keeping id and instanceId, and round-trips through the form', () => {
        const item = createCustomEquippedItem(form());
        const edited = applyCustomItemValues(item, { ...customItemToFormValues(item), name: 'Renamed', bulk: '2', isContainer: true, capacity: 6 });
        expect(edited.id).toBe(item.id);
        expect(edited.instanceId).toBe(item.instanceId);
        expect(edited.name).toBe('Renamed');
        expect(edited.bulk).toBe(2);
        expect(edited.isContainer).toBe(true);
        expect(edited.capacity).toBe(6);
        expect(edited.custom?.category).toBe('backpack');
        expect(customItemToFormValues(item).bulk).toBe('L');
    });

    it('resolves display data from custom or from game lookup', () => {
        const custom = createCustomEquippedItem(form());
        expect(resolveItemDisplay(custom, () => undefined)).toMatchObject({ name: 'Lantern of Dawn', level: 3, isCustom: true });
        const game = { id: 'rope', name: 'Rope', bulk: 0.1 } as never;
        expect(resolveItemDisplay(game, () => undefined)).toBeNull();
        const gear = { name: 'Rope', level: 0, priceGp: 0.5, bulk: 0.1, rarity: 'common', traits: [], description: 'x' };
        expect(resolveItemDisplay(game, () => gear)).toMatchObject({ name: 'Rope', isCustom: false });
    });

    it('migrateCharacter keeps a custom item and sanitizes bad data', () => {
        const base = createEmptyCharacter();
        const item = createCustomEquippedItem(form());
        const migrated = migrateCharacter({ ...base, equipment: [item, { id: 'custom-bad', name: 'Bad', bulk: 0, custom: { level: 'x', category: 'weapon', traits: ['a', 3] } }] });
        expect(migrated.equipment[0].custom).toEqual(item.custom);
        expect(migrated.equipment[1].custom).toEqual({ description: '', level: 0, priceGp: 0, category: 'equipment', rarity: 'common', traits: ['a'] });
        const plain = migrateCharacter({ ...base, equipment: [{ id: 'rope', name: 'Rope', bulk: 0.1 }] });
        expect('custom' in plain.equipment[0]).toBe(false);
    });

    it('survives a JSON round-trip', () => {
        const base = createEmptyCharacter();
        const item = createCustomEquippedItem(form());
        const restored = migrateCharacter(JSON.parse(JSON.stringify({ ...base, equipment: [item] })));
        expect(restored.equipment[0]).toMatchObject({ id: item.id, name: 'Lantern of Dawn', bulk: 0.1, custom: item.custom });
    });

    it('counts custom bulk (L and negligible) without game data', () => {
        const light = createCustomEquippedItem(form());
        expect(getEquipmentItemBulk({ ...light, quantity: 3 })).toBeCloseTo(0.3);
        const base = createEmptyCharacter();
        expect(getBulkStatus({ ...base, equipment: [{ ...light, quantity: 10 }] }).currentBulk).toBe(1);
        expect(getEquipmentItemBulk(createCustomEquippedItem({ ...form(), bulk: '-' }))).toBe(0);
    });
});
