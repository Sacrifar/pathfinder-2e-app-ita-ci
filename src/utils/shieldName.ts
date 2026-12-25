/**
 * Enhanced Shield Name Generator
 * Generates descriptive shield names including runes and materials
 */

import { EquippedItem, ShieldRunes, ShieldCustomization } from '../types';
import { SHIELD_FUNDAMENTAL_RUNES, SHIELD_PROPERTY_RUNES } from '../data/shieldRunes';
import { getMaterialById } from '../data/weaponMaterials';
import { italianItemName, materialGradeSuffix, namedMaterialGrade } from './weaponName';
import { shieldRunesBeyondBase } from './baseRunes';

/**
 * Generate an enhanced shield name with runes and materials
 *
 * Format: Arrow Catching Mithral Steel Shield (Moderate Reinforcing) / "Scudo d'Acciaio (..., Mithral, Rinforzante Moderata)". Shields have no
 * potency rune, so the reinforcing rune is written as its grade, never as "+N" (user decision 2026-11-27)
 *
 * @param baseName - The base shield name (e.g., "Steel Shield")
 * @param runes - Shield runes configuration
 * @param customization - Shield customization (material, etc.)
 * @param options - Additional options
 * @returns Enhanced shield name
 */
export interface GetEnhancedShieldNameOptions {
    language?: 'en' | 'it';
}

export function getEnhancedShieldName(
    baseName: string,
    runes?: ShieldRunes | null,
    customization?: ShieldCustomization | null,
    options: GetEnhancedShieldNameOptions = {}
): string {
    const { language = 'en' } = options;
    const parts: string[] = [];

    // 1. Add Property Runes (e.g., "Arrow Catching", "Fortification")
    for (const runeId of runes?.propertyRunes ?? []) {
        const rune = SHIELD_PROPERTY_RUNES[runeId];
        if (rune) parts.push(language === 'it' ? (rune.nameIt || rune.name) : rune.name);
    }

    // 2. Special material (e.g., "Mithral (High Grade)"), as armor and weapon names do
    const material = customization?.material && customization.material !== 'none' ? getMaterialById(customization.material) : undefined;
    if (material) {
        const materialName = language === 'it' ? (material.nameIt || material.name) : material.name;
        parts.push(`${materialName}${materialGradeSuffix(namedMaterialGrade(customization?.material,customization?.materialGrade, 'shield'), language)}`);
    }

    // 3. The grade of the reinforcing rune
    const reinforcing = SHIELD_FUNDAMENTAL_RUNES.reinforcing.find(r => r.value === runes?.reinforcingRune);

    // Italian: base name first, everything else after it (italianItemName)
    if (language === 'it') {
        if (reinforcing) parts.push(`Rinforzante ${reinforcing.gradeIt}`);
        return italianItemName(baseName, undefined, parts);
    }
    parts.push(baseName);
    if (reinforcing) parts.push(`(${reinforcing.grade} Reinforcing)`);
    return parts.join(' ');
}

/**
 * Convenience function to get the enhanced name from an EquippedItem
 */
export function getEquippedShieldDisplayName(
    equippedItem: EquippedItem,
    baseShieldName: string,
    options: GetEnhancedShieldNameOptions = {}
): string {
    // Check for custom name first
    const customization = equippedItem.customization as ShieldCustomization | undefined;
    if (customization?.customName) {
        return customization.customName;
    }

    // The reinforcing rune built into a specific shield is part of its own name
    const runes = shieldRunesBeyondBase(equippedItem.id, equippedItem.runes as ShieldRunes | undefined);
    return getEnhancedShieldName(baseShieldName, runes, customization, options);
}
