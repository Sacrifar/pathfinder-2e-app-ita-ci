/**
 * Enhanced Armor Name Generator
 * Generates descriptive armor names including runes and materials
 */

import { EquippedItem, ArmorRunes, ArmorCustomization } from '../types';
import { ARMOR_FUNDAMENTAL_RUNES, ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { getMaterialById } from '../data/weaponMaterials';
import { armorRunesBeyondBase } from './baseRunes';
import { italianItemName, materialGradeSuffix, namedMaterialGrade } from './weaponName';

/**
 * Get the localized resilient rune name
 */
function getResilientRuneName(resilientRune: number | undefined, language: string = 'en'): string {
    if (!resilientRune) return '';

    const resilientData = ARMOR_FUNDAMENTAL_RUNES.resilient.find(r => r.value === resilientRune);
    if (!resilientData) return '';

    return language === 'it' ? resilientData.nameIt : resilientData.name;
}

/**
 * Generate an enhanced armor name with runes and materials
 *
 * Format: +3 Potency Resilient Acid Resistant Chain Mail
 *
 * @param baseName - The base armor name (e.g., "Chain Mail")
 * @param runes - Armor runes configuration
 * @param customization - Armor customization (material, etc.)
 * @param options - Additional options
 * @returns Enhanced armor name
 */
export interface GetEnhancedArmorNameOptions {
    language?: 'en' | 'it';
}

export function getEnhancedArmorName(
    baseName: string,
    runes?: ArmorRunes | null,
    customization?: ArmorCustomization | null,
    options: GetEnhancedArmorNameOptions = {}
): string {
    const { language = 'en' } = options;
    const parts: string[] = [];

    // 1. Add Potency Rune (e.g., "+1 Armor Potency Rune" -> "+1")
    if (runes?.potencyRune && runes.potencyRune > 0) {
        parts.push(`+${runes.potencyRune}`);
    }

    // 2. Add Resilient Rune (e.g., "Resilient", "Greater Resilient", "Major Resilient")
    const resilientName = getResilientRuneName(runes?.resilientRune, language);
    if (resilientName) {
        // Drop the "Rune"/"Runa" noun, as weapon names do: "Greater Resilient Chain Mail" / "Resiliente (Superiore) ..."
        parts.push(resilientName.replace(/\s+Rune\b/i, '').replace(/^Runa\s+/i, ''));
    }

    // 3. Add Property Runes (e.g., "Acid Resistant", "Fortification", "Shadow")
    if (runes?.propertyRunes && runes.propertyRunes.length > 0) {
        for (const runeId of runes.propertyRunes) {
            const rune = ARMOR_PROPERTY_RUNES[runeId];
            if (rune) {
                const runeName = language === 'it' ? (rune.nameIt || rune.name) : rune.name;
                parts.push(runeName);
            }
        }
    }

    // 4. Special material (e.g., "Mithral"); the grade suffix mirrors the weapon names
    const material = customization?.material && customization.material !== 'none' ? getMaterialById(customization.material) : undefined;
    if (material) {
        const materialName = language === 'it' ? (material.nameIt || material.name) : material.name;
        parts.push(`${materialName}${materialGradeSuffix(namedMaterialGrade(customization?.material,customization?.materialGrade, 'armor'), language)}`);
    }

    // 5. Finally, add the base armor name (Italian puts it first: italianItemName)
    if (language === 'it') {
        const potency = runes?.potencyRune;
        return italianItemName(baseName, potency, potency && potency > 0 ? parts.slice(1) : parts);
    }
    parts.push(baseName);

    // Join all parts with spaces
    return parts.join(' ');
}

/**
 * Convenience function to get the enhanced name from an EquippedItem
 */
export function getEquippedArmorDisplayName(
    equippedItem: EquippedItem,
    baseArmorName: string,
    options: GetEnhancedArmorNameOptions = {}
): string {
    // Check for custom name first
    const customization = equippedItem.customization as ArmorCustomization | undefined;
    if (customization?.customName) {
        return customization.customName;
    }

    // The runes built into a specific item are part of its name (Percher's Jacket, not "+1 Percher's Jacket")
    const runes = armorRunesBeyondBase(equippedItem.id, equippedItem.runes as ArmorRunes | undefined);
    return getEnhancedArmorName(baseArmorName, runes, customization, options);
}
