/**
 * Bulk carried and the Encumbered state it causes (Player Core: more than 5 + Str modifier Bulk
 * = Encumbered: clumsy 1 and a 10 ft penalty to all Speeds; more than 10 + Str modifier = Overloaded).
 */

import type { Character, EquippedItem } from '../types';
import { getArmor, getGearById, type LoadedGear } from '../data/pf2e-loader';
import { getEffectiveEquippedArmor } from './inventorArmor';
import { getEquippedArmorEntry } from './equippedDefense';
import { isFortified } from '../data/armorRuneEffects';
import { bulkToLight, sumBulk, totalBulkValue } from './bulk';
import { getBulkLimitAddends, getHeavyArmorBulkReduction, getWornArmorBulkReduction } from './equipmentRules';
import { isInContainer } from './equipmentInstance';
import { getToggledBulk } from './itemToggleStats';
import { activeEquipment } from './grantedItemsActive';
import { getAbilityModifier } from './abilityModifier';

function gearUnitBulk(item: EquippedItem, gear: LoadedGear | undefined): number {
    if (gear?.heldOrStowed !== undefined && (item.containerId || !(item.worn || item.invested))) return gear.heldOrStowed;
    return item.bulk || 0;
}

/** Inventory quantities count projectiles individually; common ammunition has Light Bulk per ten. */
export function getEquipmentItemBulk(item: EquippedItem): number {
    const gear = getGearById(item.id);
    return gearUnitBulk(item, gear) * Math.floor((item.quantity ?? 1) / (gear?.bulkPer ?? 1));
}

/** Armor carried instead of worn (Player Core, Armor Statistics; Foundry `Bulk.increment`): negligible → Light, Light → 1, else +1. */
function carriedArmorBulk(bulk: number): number {
    if (bulk <= 0) return 0.1;
    return bulk < 1 ? 1 : bulk + 1;
}

/**
 * The one reading of an inventory entry's Bulk as this character carries it, for the total, the backpack rows, the item detail,
 * print, text export and armor options. `item.bulk` stays the listed value (for armor: the worn one): nothing here is saved.
 * `unit`: one piece; `total`: the whole stack.
 */
export function getBulkReader(character: Character): { unit: (item: EquippedItem) => number; total: (item: EquippedItem) => number } {
    const armorById = new Map(getArmor().map(a => [a.id, a]));
    // The worn armor is the entry in the Defense slot (as for AC), whatever the entry's `worn` flag says. An older sheet
    // with no entry for it counts the one it is given.
    const wornEntry = getEquippedArmorEntry(character);
    const isWornArmor = (item: EquippedItem) => !!character.equippedArmor && item.id === character.equippedArmor
        && (!wornEntry || wornEntry === item || (!!item.instanceId && item.instanceId === wornEntry.instanceId));
    // Armored Regiment Training: each heavy armor counts as lighter (never below 0)
    const heavyArmorReduction = getHeavyArmorBulkReduction(character);
    // Warpriest's Armor: the worn armor of 2 Bulk or more counts as lighter (minimum 1 Bulk)
    const wornArmorReduction = getWornArmorBulkReduction(character);
    // Heavy Construction (inventor Power Suit): the worn innovation armor is heavy and weighs 3 Bulk
    const effective = getEffectiveEquippedArmor(character);
    const altered = effective && armorById.get(effective.id)?.category !== effective.category ? effective : undefined;

    const armorBulk = (item: EquippedItem, category: string, worn: boolean): number => {
        const alteredNow = worn ? altered : undefined;
        let bulk = alteredNow ? alteredNow.bulk : item.bulk || 0;
        // Fortification rune: the armor's Bulk +1, worn or carried (a Bulk typed by the player stays as typed)
        const runes = (item.runes as { propertyRunes?: string[] } | undefined)?.propertyRunes;
        if (isFortified(runes) && (item.customization as { bulkOverride?: number } | undefined)?.bulkOverride === undefined) bulk += 1;
        if (!worn) bulk = carriedArmorBulk(bulk);
        if (worn && wornArmorReduction > 0 && bulk >= 2) return Math.max(1, bulk - wornArmorReduction);
        const heavy = (alteredNow?.category ?? category) === 'heavy';
        return heavy && heavyArmorReduction > 0 ? Math.max(0, bulk - heavyArmorReduction) : bulk;
    };
    const unit = (item: EquippedItem): number => {
        // The item's own toggle (Sapling Shield expanded: 4, Walking Cauldron walking: 0): read every time, never saved in the entry (lotto H2)
        const toggled = getToggledBulk(character, item);
        if (toggled !== undefined) return toggled;
        const armor = armorById.get(item.id);
        return armor ? armorBulk(item, armor.category, isWornArmor(item)) : gearUnitBulk(item, getGearById(item.id));
    };
    const total = (item: EquippedItem): number => {
        const quantity = item.quantity ?? 1;
        const toggled = getToggledBulk(character, item);
        if (toggled !== undefined) return toggled * quantity;
        const armor = armorById.get(item.id);
        if (!armor) return getEquipmentItemBulk(item);
        if (!isWornArmor(item) || quantity < 1) return armorBulk(item, armor.category, false) * quantity;
        // Only one piece of the stack is worn
        return sumBulk([armorBulk(item, armor.category, true), armorBulk(item, armor.category, false) * (quantity - 1)]);
    };
    return { unit, total };
}

export interface BulkStatus {
    /** Bulk carried (in the Light-aware unit of utils/bulk.ts), after container reductions */
    currentBulk: number;
    totalBulkReduction: number;
    encumberedBulk: number;
    maxBulk: number;
    isEncumbered: boolean;
    isOverloaded: boolean;
}

export function getBulkStatus(character: Character): BulkStatus {
    const bulkOf = getBulkReader(character);
    // A granted item whose source is below the level / invalid stays in the inventory but weighs nothing
    const equipment: EquippedItem[] = activeEquipment(character.equipment);
    const strMod = getAbilityModifier(character.abilityScores?.str ?? 10);
    const addends = getBulkLimitAddends(character);
    const maxBulk = 10 + strMod + addends.max;
    const encumberedBulk = 5 + strMod + addends.encumberedAfter;

    // Worn containers and extradimensional spaces reduce their contents, never their own Bulk.
    let totalBulkReduction = 0;
    for (const container of equipment) {
        const gearData = getGearById(container.id);
        if (!gearData?.bulkReduction || gearData.bulkReduction <= 0) continue;
        if (!gearData.isContainer) continue;
        // Even a small extradimensional space (Pathfinder's Pouch: 1) keeps its contents weightless.
        const worn = !container.containerId && (container.worn || container.invested);
        if (!worn && !gearData.traits.includes('extradimensional')) continue;
        const inside = equipment.filter(item => isInContainer(item, container));
        const bulkInside = sumBulk(inside.map(bulkOf.total));
        totalBulkReduction = sumBulk([totalBulkReduction, Math.min(gearData.bulkReduction, bulkInside)]);
    }

    const rawBulk = sumBulk(equipment.map(bulkOf.total));
    // Subtract in Light units: sumBulk() clamps negative values to 0, so it can't take a negative addend
    const currentBulk = Math.max(0, bulkToLight(rawBulk) - bulkToLight(totalBulkReduction)) / 10;
    return {
        currentBulk,
        totalBulkReduction,
        encumberedBulk,
        maxBulk,
        // Limits compare whole Bulk (10 Light = 1 Bulk, leftover Light is ignored)
        isEncumbered: totalBulkValue(currentBulk) > encumberedBulk,
        isOverloaded: totalBulkValue(currentBulk) > maxBulk,
    };
}

/** Encumbered (also when Overloaded) because of the carried Bulk. */
export function isEncumberedByBulk(character: Character): boolean {
    return getBulkStatus(character).isEncumbered;
}

/** Speed after the Encumbered penalty: -10 ft, but never below 5 ft (and never raised). */
export function applyEncumberedSpeedPenalty(speed: number, reduction = 0): number {
    // `reduction`: Unburdened Iron deducts 5 feet from the penalty (-10 becomes -5)
    return Math.max(Math.min(speed, 5), speed - Math.max(0, 10 - reduction));
}
