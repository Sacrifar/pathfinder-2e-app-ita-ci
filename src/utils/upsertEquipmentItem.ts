import type { EquippedItem } from '../types';
import { itemKey, matchesItemKey } from './equipmentInstance';

/**
 * Replace the inventory entry identified by `itemKey(item)` (instanceId first, id as legacy fallback) or append it
 * when missing. Only that one copy changes: other copies of the same game item (same `id`) keep their own runes
 * and customization.
 */
export function upsertEquipmentItem(equipment: EquippedItem[] | undefined, item: EquippedItem): EquippedItem[] {
    const list = equipment || [];
    const key = itemKey(item);
    if (!list.some(entry => matchesItemKey(entry, key))) return [...list, item];
    return list.map(entry => (matchesItemKey(entry, key) ? item : entry));
}
