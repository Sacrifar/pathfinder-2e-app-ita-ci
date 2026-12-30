// Inventory classification shared by the Gear panel (components/desktop/GearPanel.tsx) and the print sheet
// (utils/printInventory.ts). Moved out of the panel without changing behaviour: the panel calls these functions, so the
// sections, the item names and the wealth have ONE source. Pure: no React, no hooks.
import type { Character, EquippedItem, ArmorCustomization } from '../types';
import { getSlottedArmorEntry, getEquippedShieldEntry } from './equippedDefense';
import { getArmor, getShields, getGear, getWeapons, isInventoryContainer } from '../data/pf2e-loader';
import { getEquippedArmorDisplayName } from './armorName';
import { getEquippedShieldDisplayName } from './shieldName';
import { getEquippedWeaponDisplayName } from './weaponName';
import { isInContainer, itemKey, matchesItemKey } from './equipmentInstance';
import { isInactiveGrantedItem, shownEquipment } from './grantedItemsActive';

export type InventorySection = 'worn' | 'ready' | 'stowed';

/** Defense is a display position, not a second, persistent way to wear the copy. */
export function getDefenseEntries(character: Character): ReadonlySet<EquippedItem> {
    return new Set([getSlottedArmorEntry(character), getEquippedShieldEntry(character)]
        .filter((e): e is EquippedItem => !!e && !e.temporaryOf));
}

export function getItemSection(item: EquippedItem, inDefense = false): InventorySection {
    if (inDefense || item.wielded || item.worn || item.invested) return 'worn';
    if (item.containerId) return 'stowed';
    return 'ready';
}

/**
 * An invested item is listed as worn (`getItemSection`) and keeps counting in the investiture limit: it cannot be moved to Ready or into a
 * container (by drag and drop or by the position selector) until it is uninvested.
 */
export function isCarryMoveBlocked(item: Pick<EquippedItem, 'invested' | 'grantedInactive'>, target: InventorySection): boolean {
    return isInactiveGrantedItem(item) || (!!item.invested && target !== 'worn');
}

/** The entry moved to a carrying position (drag and drop, or the position selector) */
export function movedToSection(item: EquippedItem, target: InventorySection, containerId?: string): EquippedItem {
    if (isInactiveGrantedItem(item)) return item;
    switch (target) {
        case 'worn':
            return { ...item, worn: true, containerId: undefined };
        case 'ready':
            return { ...item, worn: false, containerId: undefined };
        case 'stowed':
            // put away: a weapon in a container is not in hand any more
            return { ...item, worn: false, containerId, wielded: undefined };
    }
}

export function getInventoryContainers(equipment: EquippedItem[]): EquippedItem[] {
    return equipment.filter(e => !isInactiveGrantedItem(e) && isInventoryContainer(e));
}

/**
 * Items worn or invested (active wielded weapons live in the Weapons panel, not here). An INACTIVE granted weapon that is
 * wielded is listed here too: the Weapons panel only shows it as a grey card, and this is where it can be seen and removed.
 */
export function getWornItems(equipment: EquippedItem[], defense?: ReadonlySet<EquippedItem>): EquippedItem[] {
    return shownEquipment(equipment).filter(item => getItemSection(item, defense?.has(item)) === 'worn' && (!item.wielded || !!item.grantedInactive));
}

/** Items carried but not stowed; the Hardlight barrier's temporary shield lives in the Defense slot, not in the inventory. */
export function getReadyItems(equipment: EquippedItem[], containers = getInventoryContainers(equipment), defense?: ReadonlySet<EquippedItem>): EquippedItem[] {
    return shownEquipment(equipment).filter(item => !item.temporaryOf && getItemSection(item, defense?.has(item)) !== 'worn'
        && (!item.containerId || !containers.some(parent => isInContainer(item, parent, equipment))));
}

/** Follow all child links, including ambiguous legacy ids. Imported cycles terminate at the visited set. */
export function excludedStowTargets(item: EquippedItem, containers: EquippedItem[]): Set<string> {
    const excluded = new Set([itemKey(item)]);
    const pending = [item];
    while (pending.length) {
        const parent = pending.pop()!;
        for (const child of containers) {
            if (!excluded.has(itemKey(child)) && isInContainer(child, parent)) {
                excluded.add(itemKey(child));
                pending.push(child);
            }
        }
    }
    return excluded;
}

/** Items stowed in the container identified by `containerId` (instanceId, or id for older saves). */
export function getContainerContents(equipment: EquippedItem[], containerId: string): EquippedItem[] {
    const container = equipment.find(e => matchesItemKey(e, containerId)) ?? equipment.find(e => e.id === containerId) ?? { id: containerId };
    return shownEquipment(equipment).filter(item => isInContainer(item, container, equipment));
}

/** Display name of an inventory entry (custom name, rune-enhanced armor and shield names, localized catalog name). */
export function getInventoryItemName(item: EquippedItem, language: 'en' | 'it'): string {
    const armorData = getArmor().find(a => a.id === item.id);
    const shieldData = getShields().find(s => s.id === item.id);
    const ln = (e: { name: string; nameIt?: string }) => (language === 'it' && e.nameIt ? e.nameIt : e.name);

    // Check for custom name first
    const customization = item.customization as ArmorCustomization | undefined;
    if (customization?.customName) return customization.customName;

    // Use enhanced name for armor and shields
    if (armorData) return getEquippedArmorDisplayName(item, ln(armorData), { language });
    if (shieldData) return getEquippedShieldDisplayName(item, ln(shieldData), { language });

    const gearItem = getGear().find(g => g.id === item.id);
    if (gearItem) return ln(gearItem);

    // Weapons are recomposed from the entry too: the stored `name` of an older sheet keeps the words of that time
    const weapon = getWeapons().find(w => w.id === item.id);
    if (weapon) return getEquippedWeaponDisplayName(item, ln(weapon), { language });

    return item.name;
}

/** Same name: the call sites that need the recomposed one on purpose */
export const getRecomposedItemName = getInventoryItemName;

/**
 * The options of a dropdown that picks one inventory entry: the recomposed name in the interface language, with a number when two entries read the same
 * («Longsword», «Longsword · 2»), so that the player can tell the two copies apart. The value is the entry's key (instanceId).
 */
export function getInventoryEntryOptions(entries: EquippedItem[], language: 'en' | 'it'): Array<{ value: string; label: string }> {
    const seen = new Map<string, number>();
    return shownEquipment(entries).map(entry => {
        const name = getInventoryItemName(entry, language);
        const n = (seen.get(name) ?? 0) + 1;
        seen.set(name, n);
        return { value: itemKey(entry), label: n > 1 ? `${name} · ${n}` : name };
    });
}

/** Total wealth in gp (10 cp = 1 sp, 10 sp = 1 gp, 1 pp = 10 gp). */
export function getTotalWealthGp(currency: { cp: number; sp: number; gp: number; pp: number }): number {
    return currency.cp / 100 + currency.sp / 10 + currency.gp + currency.pp * 10;
}
