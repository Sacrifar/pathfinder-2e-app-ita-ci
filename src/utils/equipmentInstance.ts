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

/** Unique key of an inventory entry (instanceId, or id for legacy items). */
export function itemKey(item: InstanceKeyed): string {
    return item.instanceId || item.id;
}

/** True when `item` is the entry identified by `key` (instanceId first, id as legacy fallback). */
export function matchesItemKey(item: InstanceKeyed, key: string): boolean {
    return item.instanceId ? item.instanceId === key : item.id === key;
}

/** True when `item` is stowed in `container` (containerId may hold instanceId or legacy id). */
export function isInContainer(item: { containerId?: string }, container: InstanceKeyed): boolean {
    if (!item.containerId) return false;
    if (container.instanceId) return item.containerId === container.instanceId || item.containerId === container.id;
    return item.containerId === container.id;
}
