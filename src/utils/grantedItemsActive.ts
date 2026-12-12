/**
 * Leaf module (types only, plus the leaf `wayfinderSlots` → `data/wayfinders` + `equipmentInstance`: safe to use from `activeRules`,
 * `encumbrance`, `equipmentRules`... without import cycles): which inventory entries take part in rules and numbers.
 *
 * A granted item whose source is below the character level / temporarily invalid is kept in `character.equipment` with
 * all its state but flagged `grantedInactive` (see grantedItems.ts). Whoever reads `character.equipment` for rules,
 * Bulk, investiture count, spells or Strikes must go through these helpers (or filter `grantedInactive` itself).
 */

import type { EquippedItem } from '../types';
import { isWayfinderHost, resonatingWayfinders, stonesIn } from './wayfinderSlots';

/** A granted entry whose source is below the level / temporarily invalid: kept, but outside every rule and statistic. */
export function isInactiveGrantedItem(item: Pick<EquippedItem, 'grantedInactive'>): boolean {
    return !!item.grantedInactive;
}

/** Inventory without the inactive granted entries: what recalculation and every rule / number reader works on. */
export function activeEquipment(equipment: EquippedItem[] | undefined): EquippedItem[] {
    return (equipment || []).filter(e => !e.grantedInactive);
}

/**
 * The items that give benefits (rules, spells, senses, activations): the active inventory without the wayfinders in destructive
 * interference and the stones in their slots. GM Core, Wayfinder: «If you have more than one wayfinder with an invested aeon stone on your
 * person at a given time, destructive interference from their resonance prevents you from gaining benefits from any of them».
 * They stay in `activeEquipment` (Bulk, hands, the investiture limit: they are still invested).
 */
export function ruleEquipment(equipment: EquippedItem[] | undefined): EquippedItem[] {
    const active = activeEquipment(equipment);
    const resonating = resonatingWayfinders(active);
    if (resonating.length <= 1) return active;
    const silenced = new Set(resonating.flatMap(host => [host, ...stonesIn(active, host)]));
    return active.filter(item => !silenced.has(item));
}

/**
 * Invested items that count against the investiture limit (an inactive granted item does not).
 * An invested wayfinder and the invested aeon stones in its slots count as one item, two for the Bi-Resonant Wayfinder with two stones
 * (data/wayfinders.ts): one less for each invested wayfinder holding at least one invested stone.
 */
export function countInvestedItems(equipment: EquippedItem[] | undefined): number {
    const active = activeEquipment(equipment);
    const sharing = active.filter(h => isWayfinderHost(h) && h.invested && stonesIn(active, h).some(s => s.invested)).length;
    return active.filter(e => e.invested).length - sharing;
}
