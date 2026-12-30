/**
 * Inventory operations on weapon entries. Several copies of the same game weapon share `id`, so every
 * operation identifies the copy by `itemKey` (instanceId first, id for legacy entries) and leaves the others alone.
 */
import type { EquippedItem } from '../types';
import { matchesItemKey } from './equipmentInstance';
import { isInactiveGrantedItem } from './grantedItemsActive';

/** Removes only the copy identified by `key` (its customization goes with it, other copies keep theirs). */
export function removeWeaponCopy(equipment: EquippedItem[] | undefined, key: string): EquippedItem[] {
    return (equipment || []).filter(item => !matchesItemKey(item, key));
}

export function toggleCombinationMode(equipment: EquippedItem[] | undefined, key: string): EquippedItem[] {
    return (equipment || []).map(item => matchesItemKey(item, key) && !isInactiveGrantedItem(item) && item.wielded
        ? { ...item, wielded: { hands: item.wielded.hands, melee: !item.wielded.melee } }
        : item);
}

export function toggleWeaponSupport(equipment: EquippedItem[] | undefined, key: string): EquippedItem[] {
    return (equipment || []).map(item => matchesItemKey(item, key) && !isInactiveGrantedItem(item) && item.wielded
        ? { ...item, wielded: { ...item.wielded, stabilized: !item.wielded.stabilized } }
        : item);
}

/** Switches the grip (1 <-> 2 hands) of the wielded copy identified by `key`. */
export function toggleWeaponGrip(equipment: EquippedItem[] | undefined, key: string): EquippedItem[] {
    return (equipment || []).map(item => matchesItemKey(item, key) && !isInactiveGrantedItem(item) && item.wielded
        ? { ...item, wielded: { ...item.wielded, hands: item.wielded.hands === 2 ? 1 : 2 } }
        : item);
}

/**
 * Stows only the copy identified by `key` (no longer wielded, still in the inventory). `enhancedName` gives the
 * display name for that copy (runes/materials/custom name); returning undefined keeps the current name.
 */
export function stowWeaponCopy(
    equipment: EquippedItem[] | undefined,
    key: string,
    enhancedName?: (item: EquippedItem) => string | undefined
): EquippedItem[] {
    return (equipment || []).map(item => {
        if (!matchesItemKey(item, key) || isInactiveGrantedItem(item)) return item;
        const name = enhancedName?.(item);
        return name ? { ...item, name, wielded: undefined } : { ...item, wielded: undefined };
    });
}

/**
 * "Give/Buy a weapon the character already owns": wields ONE existing copy (the first not wielded yet, otherwise
 * the first) instead of adding a duplicate. Returns undefined when the character owns no copy.
 */
export function wieldExistingWeapon(equipment: EquippedItem[] | undefined, weaponId: string, hands: 1 | 2): EquippedItem[] | undefined {
    const list = equipment || [];
    const available = list.filter(item => item.id === weaponId && !isInactiveGrantedItem(item));
    const target = available.find(item => !item.wielded) ?? available[0];
    if (!target) return undefined;
    return list.map(item => (item === target ? { ...item, wielded: { hands }, containerId: undefined } : item));
}
