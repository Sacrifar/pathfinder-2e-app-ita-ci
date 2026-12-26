// Inventory for the print sheet (/sheet/:id/print). No classification of its own: names, containers and wealth come from
// utils/inventoryData.ts (the Gear panel's functions) and the totals from getBulkStatus, the number behind the panel's bar.
import type { Character } from '../types';
import { getGear, getWeapons } from '../data/pf2e-loader';
import { itemKey, isInContainer } from './equipmentInstance';
import { formatBulk } from './bulk';
import { getBulkReader, getBulkStatus } from './encumbrance';
import { getGeneralFeatStats } from './generalFeatEffects';
import { getDefenseEntries, getInventoryContainers, getInventoryItemName, getItemSection, getTotalWealthGp } from './inventoryData';
import { activeEquipment, countInvestedItems } from './grantedItemsActive';

/** Group of the printed inventory: held in hand, worn, consumables, gems and art, everything else. */
export type InventoryGroupId = 'held' | 'worn' | 'consumables' | 'treasure' | 'other';

export interface InventoryPrintRow {
    key: string;
    name: string;
    quantity: number;
    /** Bulk of the whole stack (quantity included), in the sheet's format: "-", "L", "2", "1; 3 L" */
    bulkLabel: string;
    invested: boolean;
    /** Name of the container the item is stowed in, if any */
    container?: string;
}

export interface InventoryPrintGroup {
    id: InventoryGroupId;
    items: InventoryPrintRow[];
}

export interface InventoryPrintData {
    groups: InventoryPrintGroup[];
    /** Same numbers as the Gear panel's bar (getBulkStatus) */
    bulk: { current: number; encumberedAfter: number; max: number; label: string };
    invested: { count: number; max: number };
    wealth: { cp: number; sp: number; gp: number; pp: number; totalGp: number };
}

/**
 * Alchemical bombs (and any other thrown consumable) are weapons in the data, not gear, so the gear category misses them.
 * The Gear panel has no section for them either (an unwielded weapon is just a "ready" item); on paper they are used up like
 * potions and elixirs, so they go with the consumables. A wielded bomb still stays in "held".
 */
function isConsumableWeapon(itemId: string): boolean {
    const weapon = getWeapons().find(w => w.id === itemId);
    return !!weapon && (weapon.group === 'bomb' || weapon.traits.includes('consumable'));
}

/**
 * The inventory as the printed sheet lists it: items in hand (wielded), worn or invested, consumables, gems and art
 * (gear category "treasure") and everything else, each with its stack bulk. A wielded or worn item stays in "held"/"worn"
 * even if it is a consumable; items stowed in a container carry the container's name.
 */
export function getInventoryGroups(character: Character, language: 'en' | 'it'): InventoryPrintData {
    // A granted item whose source is below the level / invalid is not part of the printed inventory (nor of its Bulk / investiture count)
    const equipment = activeEquipment(character.equipment);
    const defense = getDefenseEntries(character);
    const gear = getGear();
    const containers = getInventoryContainers(equipment);
    const bulkOf = getBulkReader(character);
    const groups: Record<InventoryGroupId, InventoryPrintRow[]> = { held: [], worn: [], consumables: [], treasure: [], other: [] };

    for (const item of equipment) {
        // The Hardlight barrier's temporary shield lives in the Defense slot, not in the inventory
        if (item.temporaryOf) continue;
        const section = getItemSection(item, defense.has(item));
        const container = section === 'stowed' ? containers.find(c => isInContainer(item, c, equipment)) : undefined;
        const row: InventoryPrintRow = {
            key: itemKey(item),
            name: getInventoryItemName(item, language),
            quantity: item.quantity ?? 1,
            bulkLabel: formatBulk(bulkOf.total(item), '-'),
            invested: !!item.invested,
            ...(container ? { container: getInventoryItemName(container, language) } : {}),
        };
        const category = gear.find(g => g.id === item.id)?.category;
        let id: InventoryGroupId;
        if (item.wielded) id = 'held';
        else if (section === 'worn') id = 'worn';
        else if (category === 'consumable' || isConsumableWeapon(item.id)) id = 'consumables';
        else if (category === 'treasure') id = 'treasure';
        else id = 'other';
        groups[id].push(row);
    }

    const status = getBulkStatus(character);
    const currency = character.currency || { cp: 0, sp: 0, gp: 0, pp: 0 };
    return {
        groups: (Object.keys(groups) as InventoryGroupId[]).map(id => ({ id, items: groups[id] })),
        bulk: { current: status.currentBulk, encumberedAfter: status.encumberedBulk, max: status.maxBulk, label: formatBulk(status.currentBulk, '0') },
        // the same count as the screen: a wayfinder and its invested aeon stone are one item (countInvestedItems)
        invested: { count: countInvestedItems(character.equipment), max: getGeneralFeatStats(character).investitureMax },
        wealth: { ...currency, totalGp: getTotalWealthGp(currency) },
    };
}
