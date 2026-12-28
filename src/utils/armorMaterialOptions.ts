import { getAllMaterials } from '../data/weaponMaterials';
import { selectableEquipmentEntries } from './equipmentSelection';
import { isArmorMaterialOffered } from './armorPenalties';

type MaterialEntry = ReturnType<typeof getAllMaterials>[number];

/**
 * Legacy ids that alias a Remaster material at a fraction of its price (darkwood 40 gp vs duskwood, mithral 45 gp vs dawnsilver):
 * never newly offered, only kept when saved.
 */
const HIDDEN_LEGACY_MATERIALS: readonly string[] = ['darkwood', 'mithral'];

/** The entries of the table without 'none': every select has its own «None» option with that value (two would be the same choice) */
const realMaterials = (): MaterialEntry[] => getAllMaterials().filter(mat => mat.id !== 'none');

/**
 * Materials for the weapon / shield option selects: every material except the hidden legacy duplicates;
 * a legacy material already saved on the item stays in the list (builder invariant) and keeps working.
 */
export function getWeaponShieldMaterialOptions(savedMaterial?: string): MaterialEntry[] {
    const selected = savedMaterial ? [savedMaterial] : [];
    return selectableEquipmentEntries(realMaterials(), selected)
        .filter(mat => mat.id === savedMaterial || !HIDDEN_LEGACY_MATERIALS.includes(mat.id));
}

/**
 * Materials offered in the armor options select. Duskwood (and legacy darkwood) only for wooden armor (group "wood");
 * a material already saved on the item stays in the list even when it is no longer offered (builder invariant).
 */
export function getArmorMaterialOptions(armorGroup: string | null | undefined, savedMaterial?: string): MaterialEntry[] {
    const selected = savedMaterial ? [savedMaterial] : [];
    return selectableEquipmentEntries(realMaterials(), selected)
        .filter(mat => mat.id === savedMaterial || (!HIDDEN_LEGACY_MATERIALS.includes(mat.id) && isArmorMaterialOffered(mat.id, armorGroup)));
}

/** The saved material is kept although the armor is not wooden: the select marks it as "wooden armor only". */
export function isMaterialRestrictedForArmor(materialId: string | undefined, armorGroup: string | null | undefined): boolean {
    return !!materialId && !isArmorMaterialOffered(materialId, armorGroup);
}
