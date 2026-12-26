import type { EquippedItem } from '../types/character';

/**
 * Per-copy identity for equipment items.
 * `EquippedItem.id` is the game-data id (shared by identical items), so
 * lookups of a specific inventory entry must use `instanceId` with fallback to `id`.
 */
export interface InstanceKeyed {
    id: string;
    instanceId?: string;
}

let counter = 0;

export function generateInstanceId(): string {
    counter = (counter + 1) % 1_000_000;
    return `inst-${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Keep generated keys within the storage limit for affixedTo, including collision suffixes. */
export function reserveKey(base: string, used: Set<string>): string {
    let key = base.slice(0, 60);
    for (let n = 2; used.has(key); n++) {
        const suffix = '-' + n;
        key = base.slice(0, 60 - suffix.length) + suffix;
    }
    used.add(key);
    return key;
}

/** Reopening the same legacy snapshot in another tab must name the same copies alike, whether the whole sheet is
 * migrated (containerCopies.migrateInventory) or only its keys are pinned on disk (characterUpdate).
 * A new acquisition still gets a fresh id from generateInstanceId. */
export function withLegacyInstanceIds<T extends InstanceKeyed>(items: T[], used = new Set(items.map(itemKey))): T[] {
    if (!items.some(item => !item.instanceId)) return items;
    return items.map((item, index) => item.instanceId ? item
        : { ...item, instanceId: reserveKey(`legacy-${index}-${item.id}`, used) });
}

/** Unique key of an inventory entry (instanceId, or id for legacy items). */
export function itemKey(item: InstanceKeyed): string {
    return item.instanceId || item.id;
}

/** True when `item` is the entry identified by `key` (instanceId first, id as legacy fallback). */
export function matchesItemKey(item: InstanceKeyed, key: string): boolean {
    return item.instanceId ? item.instanceId === key : item.id === key;
}

/** True when `item` is stowed in `container` (containerId may hold instanceId or legacy id). */
export function isInContainer(
    item: Pick<EquippedItem, 'containerId' | 'worn' | 'invested' | 'wielded'>,
    container: InstanceKeyed,
    equipment?: readonly InstanceKeyed[],
): boolean {
    if (!item.containerId || item.worn || item.invested || item.wielded) return false;
    if (item.containerId === container.instanceId) return true;
    if (item.containerId !== container.id) return false;
    // Never let an id fallback claim another copy's exact link. Without the list
    // (cycle detection), keep considering all ambiguous links.
    if (!equipment) return true;
    const owner = equipment.find(e => e.instanceId === item.containerId) ?? equipment.find(e => e.id === item.containerId);
    return !owner || owner === container;
}
