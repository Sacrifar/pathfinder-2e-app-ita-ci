import type { ArmorCustomization, EquippedItem, ResilientRune, SpecialMaterial, MaterialGrade } from '../types';
import type { LoadedArmor } from '../data/pf2e-loader';
import { applyCustomMaterialBulk, getCustomMaterialById } from './customMaterials';

/** Values of the armor options form that end up in the saved inventory entry. */
export interface ArmorOptionsForm {
    potencyRune: number;
    resilientRune?: ResilientRune;
    propertyRunes: string[];
    /** Damage type of each Energy-Resistant / Energy-Absorbing rune */
    energyTypes?: Record<string, string>;
    material?: SpecialMaterial;
    materialGrade?: MaterialGrade;
    customName?: string;
    bonusAC?: number;
    checkPenaltyOverride?: number;
    speedPenaltyOverride?: number;
    dexCapOverride?: number;
    bulkOverride?: number;
}

/**
 * Inventory entry saved by the armor options modal.
 * Bulk (read from `item.bulk` by the encumbrance code): a manual override wins; with the override just removed the
 * armor's own bulk comes back; older saves without the field keep the bulk they already have.
 */
export function buildArmorOptionsItem(equippedArmor: EquippedItem, armor: Pick<LoadedArmor, 'bulk'>, form: ArmorOptionsForm): EquippedItem {
    const saved = equippedArmor.customization as ArmorCustomization | undefined;
    // A homebrew material that lightens the armor is applied to the armor's own bulk (never compounded on a saved bulk)
    const lightened = getCustomMaterialById(form.material)?.bulkReduction ? applyCustomMaterialBulk(form.material, armor.bulk) : undefined;
    const bulk = form.bulkOverride ?? lightened ?? (saved?.bulkOverride !== undefined ? armor.bulk : equippedArmor.bulk ?? armor.bulk);
    // Only the types of the runes still etched
    const energyTypes = Object.fromEntries(Object.entries(form.energyTypes ?? {}).filter(([runeId, type]) => type && form.propertyRunes.includes(runeId)));
    return {
        ...equippedArmor,
        bulk,
        runes: {
            potencyRune: form.potencyRune > 0 ? form.potencyRune : undefined,
            resilientRune: form.resilientRune,
            propertyRunes: form.propertyRunes.length > 0 ? form.propertyRunes : undefined,
            ...(Object.keys(energyTypes).length > 0 ? { energyTypes } : {}),
        },
        customization: {
            ...equippedArmor.customization,
            material: form.material,
            materialGrade: form.materialGrade,
            customName: form.customName || undefined,
            bonusAC: form.bonusAC,
            checkPenaltyOverride: form.checkPenaltyOverride,
            speedPenaltyOverride: form.speedPenaltyOverride,
            dexCapOverride: form.dexCapOverride,
            bulkOverride: form.bulkOverride,
        },
    };
}
