import type { Character, EquippedItem, PendingSale } from '../types/character';
import { itemKey, reserveKey, withLegacyInstanceIds } from './equipmentInstance';

const MAX_SEPARATE_COPIES = 50;

export function stackQuantity(item: Pick<EquippedItem, 'quantity'>): number {
    return Number.isFinite(item.quantity) ? Math.max(1, Math.floor(item.quantity!)) : 1;
}

/** Split only inventory entries. A gift in transit remains one payload with one receipt. */
export function containerCopies(item: EquippedItem, used: Set<string>): EquippedItem[] {
    if (!item.isContainer) return [item];
    const quantity = stackQuantity(item);
    const count = quantity <= MAX_SEPARATE_COPIES ? quantity : 1;
    const first = { ...item, quantity: count === 1 ? quantity : 1 };
    const copies = [first];
    // The definition (including a custom item's price) belongs to every copy. The grant,
    // contents, activation state and player choices belong only to the original instance.
    for (let n = 2; n <= count; n++) {
        copies.push({
            id: item.id, name: item.name, bulk: item.bulk, quantity: 1,
            instanceId: reserveKey(`copy-${n}-${itemKey(item)}`, used),
            isContainer: true, capacity: item.capacity, bulkReduction: item.bulkReduction,
            custom: item.custom, containerId: item.containerId, worn: false, invested: false,
        });
    }
    return copies;
}

// The caller supplies these only once game data is ready. Importing the loader here would close a cycle with character.ts.
interface StorageCatalog {
    withCatalogStorage(item: EquippedItem): EquippedItem;
    isInventoryContainer(item: EquippedItem): boolean;
}

/** Pin old catalog references before adding copies. The same save must normalize identically offline and in sync. */
export function migrateInventory(character: Character, catalog: StorageCatalog | undefined): void {
    const used = new Set(character.equipment.map(itemKey));
    const first = new Map<string, string>();
    const entries = withLegacyInstanceIds(character.equipment, used).map(item => {
        const instanceId = itemKey(item);
        if (!first.has(item.id)) first.set(item.id, instanceId);
        return { ...(catalog ? catalog.withCatalogStorage(item) : item), instanceId };
    });
    const instances = new Set(entries.map(e => e.instanceId));
    const invalidTargets = new Set(entries.filter(e => catalog && !catalog.isInventoryContainer(e)).map(e => e.instanceId));
    const pin = (key: string) => !key || instances.has(key) ? key : first.get(key) ?? key;
    const split = new Map<string, EquippedItem[]>();
    character.equipment = entries.flatMap(item => {
        if (item.containerId) item.containerId = pin(item.containerId);
        if (item.containerId && invalidTargets.has(item.containerId)) delete item.containerId;
        if (item.affixedTo) item.affixedTo = pin(item.affixedTo);
        const copies = containerCopies(item, used);
        if (copies.length > 1 && character.pendingSale) {
            // Index the actual reserved keys, including truncations and collision suffixes.
            for (const copy of copies) split.set(itemKey(copy), copies);
        }
        return copies;
    });
    if (character.grantedItemLedger) {
        character.grantedItemLedger = Object.fromEntries(Object.entries(character.grantedItemLedger).map(([key, value]) => {
            if (!value || instances.has(value)) return [key, value];
            const granted = entries.find(e => e.id === value && e.grantedBy === key.split('|')[0]);
            return [key, granted?.instanceId ?? pin(value)];
        }));
    }
    const sale = character.pendingSale;
    if (sale && Array.isArray(sale.lines)) {
        // A one-piece line pinned to an instance may already name the first
        // copy on a partially migrated save. Only a catalog key still denotes the pile.
        const pinned = sale.lines.map(line => {
            const key = pin(line.key);
            if (line.quantity === 1 && key !== line.key) {
                const copies = split.get(key);
                if (copies) return { ...line, key: itemKey(copies[copies.length - 1]) };
            }
            return { ...line, key };
        });
        character.pendingSale = { ...sale, lines: pendingSaleLines(character.equipment, pinned, split) };
    }
}

/** Recover older mixed saves too: a divided inventory with a stack quote, or two
 * lines on the last copy (the former migration moved the first line there). */
export function pendingSaleLines(equipment: EquippedItem[], lines: PendingSale['lines'], split = new Map<string, EquippedItem[]>()) {
    const byKey = new Map<string, PendingSale['lines'][number]>();
    for (const line of lines) {
        const previous = byKey.get(line.key);
        byKey.set(line.key, previous ? { ...previous, quantity: previous.quantity + line.quantity } : line);
    }
    const reserved = new Set(byKey.keys());
    return [...byKey.values()].flatMap(line => {
        if (line.quantity <= 1) return [line];
        const stack = split.get(line.key);
        const item = equipment.find(e => itemKey(e) === line.key);
        if (!item?.isContainer || stackQuantity(item) > 1) return [line];

        // Only use siblings generated from this instance. Never sell an unrelated
        // acquisition of the same catalog item or take another line's exact copy.
        const original = stack ? itemKey(stack[0]) : line.key.replace(/^copy-\d+-/, '');
        const group = stack ?? equipment.filter(e =>
            e.id === item.id && (itemKey(e) === original || itemKey(e).replace(/^copy-\d+-/, '') === original));
        const available = group.filter(e => !reserved.has(itemKey(e)));
        // A partial stack sale keeps the original with its contents. A repeated
        // child key instead needs the original back in the sale.
        const copies = original === line.key
            ? [item, ...available].slice(-line.quantity)
            : [item, ...available.slice(0, line.quantity - 1)];
        return copies.map(copy => {
            const key = itemKey(copy);
            reserved.add(key);
            return { ...line, key, quantity: 1 };
        });
    });
}
