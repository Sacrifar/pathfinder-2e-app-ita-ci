import type { Character, EquippedItem, ArmorCustomization, WeaponCustomization, ShieldCustomization, WeaponRunes, ArmorRunes, ShieldRunes } from '../types';
import { getArmor, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { FUNDAMENTAL_RUNES, PROPERTY_RUNES } from '../data/weaponRunes';
import { ARMOR_FUNDAMENTAL_RUNES, ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { SHIELD_FUNDAMENTAL_RUNES, SHIELD_PROPERTY_RUNES } from '../data/shieldRunes';
import { ALL_MATERIALS } from '../data/weaponMaterials';
import { getCustomMaterialById } from './customMaterials';
import { getMaterialItemLevel, getMaterialItemPrice } from './materialCost';
import { itemKey, matchesItemKey, isInContainer } from './equipmentInstance';
import { isInactiveGrantedItem } from './grantedItemsActive';
import { getSlottedArmorEntry, getEquippedShieldEntry } from './equippedDefense';
import { containerCopies, pendingSaleLines, stackQuantity as getStackQuantity } from './containerCopies';
import { armorRunesBeyondBase, shieldRunesBeyondBase, weaponRunesBeyondBase, withBaseRunes, withoutBombRunes } from './baseRunes';
import { runePrice } from './runePrice';
import type { Currency } from './currency';
import { addCoins, cpToCoins } from './coinPurse';

/**
 * Selling items (Player Core, Equipment > Price): an item sells for half its Price; coins, gems, art objects and
 * raw materials / trade goods are exchanged for their full Price. An item with no Price ("-") cannot be sold.
 *
 * All the arithmetic is done in "mills" (1/1000 of a copper piece): half the price of a single arrow (1 sp for 10)
 * is 0.5 cp, so integer copper would lose it. Only the final total is rounded down to whole copper pieces.
 */

const MILLS_PER_CP = 1000;
const CP_PER_GP = 100;
const MILLS_PER_GP = MILLS_PER_CP * CP_PER_GP;

export type SellMode = 'half' | 'full';

export interface SellRequest {
    /** Inventory entry key (`itemKey`) */
    key: string;
    /** How many of the stack to sell (clamped to the stack size) */
    quantity: number;
    /** Overrides the rule default (e.g. trade goods / raw materials sold at full Price) */
    mode?: SellMode;
}

export interface SellLine {
    key: string;
    name: string;
    quantity: number;
    mode: SellMode;
    /** Full Price of one unit, in gp */
    unitPriceGp: number;
    /** Full Price of one unit, in mills of copper (before applying the half-Price rule) */
    unitFullMills: number;
    /** What the whole line pays, in mills of copper */
    totalMills: number;
}

export interface SellQuote {
    lines: SellLine[];
    /** Sum of the lines, in mills */
    totalMills: number;
    /** Whole copper pieces paid (the sub-copper fraction is dropped) */
    totalCp: number;
    /** Mills dropped by rounding down to whole copper */
    droppedMills: number;
    coins: Currency;
}

const toMills = (gp: number): number => Math.round(gp * MILLS_PER_GP);

/** The list price already includes the original runes. A removed rune reduces resale only. */
function weaponRunesPrice(runes?: WeaponRunes): number {
    return runePrice(FUNDAMENTAL_RUNES.potency, runes?.potencyRune)
        + runePrice(FUNDAMENTAL_RUNES.striking, runes?.strikingRune)
        + (runes?.propertyRunes ?? []).reduce((sum, id) => sum + (PROPERTY_RUNES[id]?.price ?? 0), 0);
}

function armorRunesPrice(runes?: ArmorRunes): number {
    return runePrice(ARMOR_FUNDAMENTAL_RUNES.potency, runes?.potencyRune)
        + runePrice(ARMOR_FUNDAMENTAL_RUNES.resilient, runes?.resilientRune)
        + (runes?.propertyRunes ?? []).reduce((sum, id) => sum + (ARMOR_PROPERTY_RUNES[id]?.price ?? 0), 0);
}

/**
 * Full Price of one unit of an inventory entry, in gp: base Price of the game item (homebrew: its own Price) plus
 * etched runes, special material and Large size, with the same tables the weapon/armor/shield option modals charge.
 * Ammunition and the few consumables sold in lots are priced per single piece (inventory quantities count pieces).
 */
export function getItemUnitPriceGp(item: EquippedItem): number {
    if (item.custom) return Math.max(0, Number(item.custom.priceGp) || 0);

    const weapon = getWeapons().find(w => w.id === item.id);
    if (weapon) {
        const custom = item.customization as WeaponCustomization | undefined;
        const runes = withBaseRunes(item).runes as WeaponRunes | undefined;
        const price = getMaterialItemPrice(custom?.material, custom?.materialGrade, { kind: 'weapon', bulk: weapon.bulk, basePrice: weapon.priceGp }, custom?.isLarge ? 2 : 1);
        return Math.max(0, price + weaponRunesPrice(runes) - weaponRunesPrice(weapon.baseRunes));
    }

    const armor = getArmor().find(a => a.id === item.id);
    if (armor) {
        const runes = withBaseRunes(item).runes as ArmorRunes | undefined;
        const custom = item.customization as ArmorCustomization | undefined;
        const price = getMaterialItemPrice(custom?.material, custom?.materialGrade, { kind: 'armor', bulk: armor.bulk, basePrice: armor.priceGp });
        return Math.max(0, price + armorRunesPrice(runes) - armorRunesPrice(armor.baseRunes));
    }

    const shield = getShields().find(s => s.id === item.id);
    if (shield) {
        // The reinforcing rune built into a specific shield is already part of its Price
        const runes = withBaseRunes(item).runes as ShieldRunes | undefined;
        const custom = item.customization as ShieldCustomization | undefined;
        const price = getMaterialItemPrice(custom?.material, custom?.materialGrade, { kind: 'shield', bulk: shield.bulk, basePrice: shield.priceGp, itemName: shield.name });
        return Math.max(0, price + runePrice(SHIELD_FUNDAMENTAL_RUNES.reinforcing, runes?.reinforcingRune)
            - runePrice(SHIELD_FUNDAMENTAL_RUNES.reinforcing, shield.baseRunes?.reinforcingRune)
            + (runes?.propertyRunes ?? []).reduce((sum, id) => sum + (SHIELD_PROPERTY_RUNES[id]?.price ?? 0), 0)
            + weaponRunesPrice(runes?.weaponRunes));
    }

    const gear = getGear().find(g => g.id === item.id);
    if (gear) return gear.priceGp / (gear.qty ?? 1);

    return 0;
}

const runeLevel = <T extends { value: number | string; level: number }>(table: readonly T[], value: number | string | undefined): number =>
    table.find(r => r.value === value)?.level ?? 0;
const propertyRuneLevels = (table: Record<string, { level: number }>, ids: string[] | undefined): number[] =>
    (ids ?? []).map(id => table[id]?.level ?? 0);
const weaponRuneLevels = (runes: WeaponRunes | undefined): number[] => [
    runeLevel(FUNDAMENTAL_RUNES.potency, runes?.potencyRune),
    runeLevel(FUNDAMENTAL_RUNES.striking, runes?.strikingRune),
    ...propertyRuneLevels(PROPERTY_RUNES, runes?.propertyRunes),
];

/**
 * Level of a weapon, armor or shield of the inventory: the highest among the base item, the grade of its material and the
 * runes etched on it (GM Core, «Runes»; precious material tables). The «Item Level» the player wrote in the weapon options
 * wins. Undefined for every other entry (its level is that of the catalog item).
 */
export function getItemLevel(item: EquippedItem): number | undefined {
    const custom = item.customization as (WeaponCustomization & ArmorCustomization & ShieldCustomization) | undefined;

    const weapon = getWeapons().find(w => w.id === item.id);
    if (weapon) {
        if (custom?.itemLevel !== undefined) return custom.itemLevel;
        // A bomb has no runes, as in its name and in its numbers
        const runes = withoutBombRunes(weapon, weaponRunesBeyondBase(item.id, item.runes as WeaponRunes | undefined));
        return Math.max(weapon.level, getMaterialItemLevel(custom?.material, custom?.materialGrade), ...weaponRuneLevels(runes));
    }

    const armor = getArmor().find(a => a.id === item.id);
    if (armor) {
        const runes = armorRunesBeyondBase(item.id, item.runes as ArmorRunes | undefined);
        return Math.max(armor.level, getMaterialItemLevel(custom?.material, custom?.materialGrade, { kind: 'armor' }),
            runeLevel(ARMOR_FUNDAMENTAL_RUNES.potency, runes?.potencyRune),
            runeLevel(ARMOR_FUNDAMENTAL_RUNES.resilient, runes?.resilientRune),
            ...propertyRuneLevels(ARMOR_PROPERTY_RUNES, runes?.propertyRunes));
    }

    const shield = getShields().find(s => s.id === item.id);
    if (shield) {
        const runes = shieldRunesBeyondBase(item.id, item.runes as ShieldRunes | undefined);
        return Math.max(shield.level, getMaterialItemLevel(custom?.material, custom?.materialGrade, { kind: 'shield', itemName: shield.name }),
            runeLevel(SHIELD_FUNDAMENTAL_RUNES.reinforcing, runes?.reinforcingRune),
            ...propertyRuneLevels(SHIELD_PROPERTY_RUNES, runes?.propertyRunes),
            ...weaponRuneLevels(runes?.weaponRunes));
    }

    return undefined;
}

/**
 * True when the entry carries an official material whose Price is not listed (the `price: 0` placeholders of weaponMaterials.ts):
 * its unit price above does not include the material, so the sale shows a note instead of silently counting it as 0 gp.
 */
export function hasUnlistedMaterialPrice(item: EquippedItem): boolean {
    if (item.custom) return false;
    const material = (item.customization as { material?: string } | undefined)?.material;
    if (!material || material === 'none' || getCustomMaterialById(material)) return false;
    return ALL_MATERIALS[material]?.price === 0;
}

/** Rule default: coins, gems, art objects (treasure) pay their full Price, everything else half. */
export function getDefaultSellMode(item: EquippedItem): SellMode {
    if (item.custom) return item.custom.category === 'treasure' ? 'full' : 'half';
    return getGear().find(g => g.id === item.id)?.category === 'treasure' ? 'full' : 'half';
}

/** An entry with a Price of 0 has nothing to sell (no Price / free). */
export function isSellable(item: EquippedItem): boolean {
    return !isInactiveGrantedItem(item) && toMills(getItemUnitPriceGp(item)) > 0;
}

export { cpToCoins };

export { getStackQuantity };

function matchesEquipped(character: Character, item: EquippedItem, slot: 'armor' | 'shield'): boolean {
    // Defense can fall back to a newly acquired copy after the previous instance was deleted.
    if (item.id !== (slot === 'armor' ? character.equippedArmor : character.equippedShield)) return false;
    const equipped = slot === 'armor' ? getSlottedArmorEntry(character) : getEquippedShieldEntry(character);
    return equipped === item || (!!item.instanceId && equipped?.instanceId === item.instanceId);
}

/** Is this entry the armor / shield currently worn, wielded as a weapon, or invested (in use)? */
export function isItemInUse(character: Character, item: EquippedItem): boolean {
    return !!item.wielded || !!item.invested || matchesEquipped(character, item, 'armor') || matchesEquipped(character, item, 'shield');
}

/** Price the requested lines without touching the character. Unknown, unsellable or empty lines are skipped. */
export function quoteSale(character: Character, requests: SellRequest[]): SellQuote {
    const equipment = character.equipment ?? [];
    const seen = new Set<string>();
    const lines: SellLine[] = [];
    for (const request of requests) {
        if (seen.has(request.key)) continue;
        const item = equipment.find(e => matchesItemKey(e, request.key));
        if (!item || isInactiveGrantedItem(item)) continue;
        const quantity = Math.min(getStackQuantity(item), Math.max(0, Math.floor(request.quantity)));
        const unitPriceGp = getItemUnitPriceGp(item);
        if (quantity < 1 || toMills(unitPriceGp) <= 0) continue;
        seen.add(request.key);
        const mode = request.mode ?? getDefaultSellMode(item);
        const unitMills = mode === 'full' ? toMills(unitPriceGp) : toMills(unitPriceGp) / 2;
        lines.push({ key: request.key, name: item.name, quantity, mode, unitPriceGp, unitFullMills: toMills(unitPriceGp), totalMills: unitMills * quantity });
    }
    const totalMills = Math.round(lines.reduce((sum, line) => sum + line.totalMills, 0));
    const totalCp = Math.floor(totalMills / MILLS_PER_CP);
    return { lines, totalMills, totalCp, droppedMills: totalMills - totalCp * MILLS_PER_CP, coins: cpToCoins(totalCp) };
}

/**
 * Sell the requested lines: the quantity leaves the inventory (a whole stack removes the entry) and the proceeds are
 * added to the purse as optimally converted coins on top of what the character already holds.
 *
 * Entries in use are unequipped consistently when their whole stack goes: the worn armor / carried shield slot is
 * cleared (as the Defense panel does), a wielded or invested entry simply disappears with its flags. Items stowed in a
 * sold container return to the open inventory. Returns the same character when nothing is sellable.
 */
export function applySale(character: Character, requests: SellRequest[]): Character {
    const quote = quoteSale(character, requests);
    if (quote.lines.length === 0) return character;

    return settleSale(character, quote.lines, quote.coins);
}

/** A split sale has a fixed total. Reject the whole quote if a selected copy is now suspended. */
export function hasSuspendedSaleItem(character: Character, lines: SellRequest[]): boolean {
    return lines.some(line => character.equipment.some(e => matchesItemKey(e, line.key) && isInactiveGrantedItem(e)));
}

/** Use the original total even when a stack is missing or the price has changed. */
export function completePendingSale(character: Character): Character {
    const sale = character.pendingSale;
    if (!sale) return character;
    const payout = Math.min(sale.totalCp, Math.max(0, Math.floor(sale.sellerCp)));
    const lines = pendingSaleLines(character.equipment ?? [], sale.lines);
    if (hasSuspendedSaleItem(character, lines)) return character;
    return settleSale({ ...character, pendingSale: undefined }, lines, cpToCoins(payout));
}

function settleSale(character: Character, lines: SellRequest[], coins: Currency): Character {
    const equipment = character.equipment ?? [];
    const sold = new Map(lines.map(line => [line.key, line.quantity]));
    const removed: EquippedItem[] = [];
    const nextEquipment: EquippedItem[] = [];
    const handled = new Set<string>();
    const used = new Set(equipment.map(itemKey));
    for (const item of equipment) {
        const key = itemKey(item);
        const quantity = sold.get(key);
        // Legacy entries without instanceId can share a key: only the first one (the one that was quoted) is sold
        if (quantity === undefined || handled.has(key)) { nextEquipment.push(item); continue; }
        handled.add(key);
        const left = getStackQuantity(item) - quantity;
        if (left > 0) nextEquipment.push(...containerCopies({ ...item, quantity: left }, used));
        else removed.push(item);
    }
    // Items inside a sold container go back to the open inventory
    const finalEquipment = nextEquipment.map(item =>
        item.containerId && removed.some(container => container.isContainer && isInContainer(item, container, equipment))
            ? { ...item, containerId: undefined }
            : item);

    let next: Character = {
        ...character,
        equipment: finalEquipment,
        currency: addCoins(character.currency, coins),
    };
    if (removed.some(item => matchesEquipped(character, item, 'armor'))) {
        next = {
            ...next,
            equippedArmor: undefined,
            equippedArmorInstanceId: undefined,
            armorClass: { ...next.armorClass, acBonus: 0, itemBonus: 0, dexCap: 99 },
        };
    }
    if (removed.some(item => matchesEquipped(character, item, 'shield'))) {
        next = { ...next, equippedShield: undefined, equippedShieldInstanceId: undefined, shieldState: undefined };
    }
    return next;
}

export interface ProceedsSplit {
    /** Copper pieces for each recipient, in the order of the shares */
    recipientCp: number[];
    /** What stays with the seller: his own share plus the remainder that does not divide evenly */
    sellerCp: number;
}

/**
 * Even division of a sale between the seller and `recipients` other characters (common fund), in copper pieces:
 * everybody gets floor(total / (recipients + 1)); the remainder stays with the seller, so no copper is lost.
 * Pure helper: the coins reach the other members as session coin gifts (services/gmSession.ts sendSessionCoinGifts).
 */
export function splitProceeds(totalCp: number, recipients: number): ProceedsSplit {
    const total = Math.max(0, Math.floor(totalCp));
    const others = Math.max(0, Math.floor(recipients));
    const share = Math.floor(total / (others + 1));
    return { recipientCp: Array.from({ length: others }, () => share), sellerCp: total - share * others };
}
