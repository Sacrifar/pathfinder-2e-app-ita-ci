import { describe, expect, it } from 'vitest';
import type { EquippedItem } from '../types';
import { upsertEquipmentItem } from './upsertEquipmentItem';

const copy = (instanceId: string | undefined, extra: Partial<EquippedItem> = {}): EquippedItem =>
    ({ id: 'leather-armor', instanceId, name: 'Leather Armor', bulk: 1, ...extra }) as EquippedItem;

describe('upsertEquipmentItem', () => {
    it('updates only the copy with the same instanceId, not the other copies with the same id', () => {
        const equipment = [copy('a'), copy('b'), copy('c')];
        const result = upsertEquipmentItem(equipment, copy('b', { runes: { potencyRune: 2 } }));
        expect(result[1].runes).toEqual({ potencyRune: 2 });
        expect(result[0].runes).toBeUndefined();
        expect(result[2].runes).toBeUndefined();
        expect(result).toHaveLength(3);
    });

    it('falls back to the id for legacy entries without instanceId', () => {
        const result = upsertEquipmentItem([copy(undefined), { id: 'other', name: 'Other', bulk: 0 } as EquippedItem], copy(undefined, { name: 'New' }));
        expect(result[0].name).toBe('New');
        expect(result[1].name).toBe('Other');
    });

    it('appends the item when it is not in the inventory', () => {
        expect(upsertEquipmentItem(undefined, copy('x'))).toHaveLength(1);
        expect(upsertEquipmentItem([copy('a')], copy('b'))).toHaveLength(2);
    });

    it('does not match an entry with another instanceId just because the id is the same', () => {
        const result = upsertEquipmentItem([copy('a')], copy('b'));
        expect(result.map(e => e.instanceId)).toEqual(['a', 'b']);
    });
});
