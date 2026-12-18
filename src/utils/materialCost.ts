import type { MaterialGrade } from '../types/character';
import { ALL_MATERIALS } from '../data/weaponMaterials';
import { officialMaterialPrice, type MaterialItemKind } from '../data/materialPrices';
import { getCustomMaterialById, getCustomMaterialGradeData, getCustomMaterialPrice } from './customMaterials';

export interface MaterialItemContext {
    /** Weapon (default), armor or shield */
    kind?: MaterialItemKind;
    /** Listed Bulk of the base item */
    bulk?: number;
    /** Price of the base item in gp */
    basePrice?: number;
    /** English name of the base item (shield type) */
    itemName?: string;
    /** 2 for an item that already is Large (upgrade cost) */
    multiplier?: number;
}

/**
 * Price of the non-magical item made of `material`: official precious materials replace the base Price (GM Core),
 * homebrew and the other materials add their own Price to it. `multiplier` is 2 for a Large item.
 */
export function getMaterialItemPrice(material: string | undefined, grade: MaterialGrade | undefined, ctx: MaterialItemContext, multiplier = 1): number {
    const base = ctx.basePrice ?? 0;
    if (!material || material === 'none') return base * multiplier;
    const homebrew = getCustomMaterialById(material);
    if (homebrew) return base * multiplier + getCustomMaterialPrice(homebrew, grade, ctx.bulk);
    const official = officialMaterialPrice(material, grade, ctx.kind ?? 'weapon', ctx.bulk, ctx.itemName);
    // A base Price above the material's is a specific item, not a plain one: the material is paid on top, never free
    if (official) return (base < official.price ? official.price : base + official.price) * multiplier;
    return base * multiplier + (ALL_MATERIALS[material]?.price ?? 0);
}

/** Item level the material gives at that grade (same tables and order as the Price above) */
export function getMaterialItemLevel(material: string | undefined, grade: MaterialGrade | undefined, ctx: Pick<MaterialItemContext, 'kind' | 'itemName'> = {}): number {
    if (!material || material === 'none') return 0;
    const homebrew = getCustomMaterialById(material);
    if (homebrew) return getCustomMaterialGradeData(homebrew, grade).minLevel;
    return officialMaterialPrice(material, grade, ctx.kind ?? 'weapon', 0, ctx.itemName)?.level ?? ALL_MATERIALS[material]?.level ?? 0;
}

/**
 * True when the material being added has no listed Price (the `price: 0` placeholders of weaponMaterials.ts): «Buy» cannot charge it, so it
 * must not apply it either. A material already on the item is not bought again; a homebrew material at 0 gp is free on purpose.
 */
export function isMaterialPriceMissing(oldMaterial?: string, newMaterial?: string): boolean {
    if (!newMaterial || newMaterial === 'none' || newMaterial === oldMaterial) return false;
    return !getCustomMaterialById(newMaterial) && ALL_MATERIALS[newMaterial]?.price === 0;
}

/** Extra gp to pay when switching from oldMaterial to newMaterial or to a better grade (never negative). */
export function getMaterialUpgradeCost(
    oldMaterial?: string, newMaterial?: string,
    opts: MaterialItemContext & { oldGrade?: MaterialGrade; newGrade?: MaterialGrade } = {},
): number {
    if (!newMaterial || newMaterial === 'none') return 0;
    if (newMaterial === oldMaterial && opts.newGrade === opts.oldGrade) return 0;
    const newPrice = getMaterialItemPrice(newMaterial, opts.newGrade, opts, opts.multiplier);
    const oldPrice = getMaterialItemPrice(oldMaterial, opts.oldGrade, opts, opts.multiplier);
    return Math.max(0, Math.round((newPrice - oldPrice) * 100) / 100);
}
