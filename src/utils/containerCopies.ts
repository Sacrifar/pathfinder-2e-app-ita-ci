import type { Character, EquippedItem } from '../types/character';
import { getArmor, getGearById, getShields, getWeapons } from '../data/pf2e-loader';
import { isGameDataReady } from '../data/gameDataStore';
import { itemKey } from './equipmentInstance';

const MAX_SEPARATE_COPIES = 50;

/** Only an unrecognized old entry may rely on a name. A custom item's checkbox is authoritative. */
export function isInventoryContainer(item: EquippedItem): boolean {
    if (item.custom) return !!item.isContainer;
    const ready = isGameDataReady();
    const gear = ready ? getGearById(item.id) : undefined;
    if (gear) return !!gear.isContainer;
    if (!item.isContainer && !/backpack|pouch|bag of/i.test(item.name)) return false;
    return !ready || !(getWeapons().some(w => w.id === item.id)
        || getArmor().some(a => a.id === item.id) || getShields().some(s => s.id === item.id));
}

/** Restore catalog storage before splitting copies, without altering unknown or homebrew gear. */
export function withCatalogStorage(item: EquippedItem): EquippedItem {
    if (item.custom || !isGameDataReady()) return item;
    const gear = getGearById(item.id);
    if (gear?.isContainer) return { ...item, isContainer: true, capacity: gear.capacity };
    if (!item.isContainer || isInventoryContainer(item)) return item;
    const { isContainer: _flag, capacity: _capacity, bulkReduction: _reduction, ...rest } = item;
    return rest;
}

export function stackQuantity(item: Pick<EquippedItem, 'quantity'>): number {
    return Number.isFinite(item.quantity) ? Math.max(1, Math.floor(item.quantity!)) : 1;
}

// Keep generated keys within the storage limit for affixedTo, including collision suffixes.
function reserve(base: string, used: Set<string>): string {
    let key = base.slice(0, 60);
    for (let n = 2; used.has(key); n++) {
        const suffix = '-' + n;
        key = base.slice(0, 60 - suffix.length) + suffix;
    }
    used.add(key);
    return key;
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
            instanceId: reserve(`copy-${n}-${itemKey(item)}`, used),
            isContainer: true, capacity: item.capacity, bulkReduction: item.bulkReduction,
            custom: item.custom, containerId: item.containerId, worn: false, invested: false,
        });
    }
    return copies;
}

/** Pin old catalog references before adding copies. The same save must normalize identically offline and in sync. */
export function migrateInventory(character: Character): void {
    const used = new Set(character.equipment.map(itemKey));
    const first = new Map<string, string>();
    const entries = character.equipment.map((item, index) => {
        const instanceId = item.instanceId || reserve(`legacy-${index}-${item.id}`, used);
        if (!first.has(item.id)) first.set(item.id, instanceId);
        return { ...withCatalogStorage(item), instanceId };
    });
    const instances = new Set(entries.map(e => e.instanceId));
    const invalidTargets = new Set(entries.filter(e => isGameDataReady() && !isInventoryContainer(e)).map(e => e.instanceId));
    const pin = (key: string) => !key || instances.has(key) ? key : first.get(key) ?? key;
    const split = new Map<string, EquippedItem[]>();
    character.equipment = entries.flatMap(item => {
        if (item.containerId) item.containerId = pin(item.containerId);
        if (item.containerId && invalidTargets.has(item.containerId)) delete item.containerId;
        if (item.affixedTo) item.affixedTo = pin(item.affixedTo);
        const copies = containerCopies(item, used);
        if (copies.length > 1) split.set(item.instanceId, copies);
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
        // A sale awaiting confirmation still refers to the old stack. Keep the original
        // (and its contents) on a partial sale, and preserve the agreed proceeds and receipt.
        character.pendingSale = { ...sale, lines: sale.lines.flatMap(line => {
            const key = pin(line.key);
            const copies = split.get(key);
            return copies && line.quantity > 0 ? copies.slice(-line.quantity).map(e => ({ ...line, key: itemKey(e), quantity: 1 })) : [{ ...line, key }];
        }) };
    }
}
