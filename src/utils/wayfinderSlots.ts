/**
 * Aeon stones slotted in wayfinders (fix-investiti-2; rules in data/wayfinders.ts). The link is saved on the stone,
 * `EquippedItem.affixedTo` = key of the wayfinder copy (the same field as a spellheart's host: spellheartAffix.ts reads it only
 * for spellhearts), and read again every time: a wayfinder sold or lost holds nothing.
 * Pure functions over the inventory, with no game-data import: `grantedItemsActive.countInvestedItems` uses them.
 */
import type { Character, EquippedItem } from '../types/character';
import { WAYFINDER_SLOTS, isAeonStoneName } from '../data/wayfinders';
import { itemKey, matchesItemKey } from './equipmentInstance';

export const isWayfinderHost = (item: Pick<EquippedItem, 'id' | 'custom'>): boolean => !item.custom && WAYFINDER_SLOTS[item.id] !== undefined;
export const isAeonStone = (item: Pick<EquippedItem, 'name' | 'custom'>): boolean => !item.custom && isAeonStoneName(item.name);
export const wayfinderSlots = (item: Pick<EquippedItem, 'id' | 'custom'>): number => (item.custom ? 0 : WAYFINDER_SLOTS[item.id] ?? 0);

/** The stones in this wayfinder's slots: the first ones of the inventory that point at it, as many as it has slots */
export function stonesIn(equipment: readonly EquippedItem[], host: EquippedItem): EquippedItem[] {
    const key = itemKey(host);
    return equipment.filter(i => isAeonStone(i) && i.affixedTo === key).slice(0, wayfinderSlots(host));
}

/** The wayfinder this stone points at, if it is still in the inventory */
export function wayfinderOf(equipment: readonly EquippedItem[], stone: EquippedItem): EquippedItem | undefined {
    return stone.affixedTo ? equipment.find(h => isWayfinderHost(h) && itemKey(h) === stone.affixedTo) : undefined;
}

/** Invested wayfinders with at least one invested stone in their slots: the ones that resonate (more than one: interference) */
export function resonatingWayfinders(equipment: readonly EquippedItem[]): EquippedItem[] {
    return equipment.filter(h => isWayfinderHost(h) && h.invested && stonesIn(equipment, h).some(s => s.invested));
}

/**
 * Whether the resonant power of this stone works: `not-slotted` (in no wayfinder of the inventory), `no-room` (the wayfinder's slots
 * are taken by other stones), `not-invested` (the stone or the wayfinder is not invested), `interference` (more than one wayfinder with an
 * invested stone), `active`. `equipment` is the active inventory (grantedItemsActive.activeEquipment).
 */
export type ResonanceStatus = 'not-slotted' | 'no-room' | 'not-invested' | 'interference' | 'active';

/**
 * One slot of the wayfinder `hostKey`: takes out the stone `previousKey` (if it is the one there) and puts in `stoneKey`
 * (taken out of any other wayfinder it was in). `stoneKey` absent: the slot is emptied.
 */
export function setWayfinderStone(character: Character, hostKey: string, previousKey: string | undefined, stoneKey: string | undefined): Character {
    const equipment = character.equipment.map(item => {
        if (stoneKey && matchesItemKey(item, stoneKey)) return { ...item, affixedTo: hostKey };
        if (previousKey && matchesItemKey(item, previousKey) && item.affixedTo === hostKey) {
            const { affixedTo: _out, ...rest } = item;
            return rest;
        }
        return item;
    });
    return { ...character, equipment };
}

export function resonanceOf(equipment: readonly EquippedItem[], stone: EquippedItem): ResonanceStatus {
    const host = wayfinderOf(equipment, stone);
    if (!host) return 'not-slotted';
    if (!stonesIn(equipment, host).some(s => itemKey(s) === itemKey(stone))) return 'no-room';
    if (!stone.invested || !host.invested) return 'not-invested';
    return resonatingWayfinders(equipment).length > 1 ? 'interference' : 'active';
}
