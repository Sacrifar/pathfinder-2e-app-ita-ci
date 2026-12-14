/**
 * Enhanced Weapon Name Generator
 * Generates descriptive weapon names including runes and materials
 */

import { EquippedItem, WeaponRunes, WeaponCustomization } from '../types';
import type { MaterialGrade } from '../types';
import { FUNDAMENTAL_RUNES, PROPERTY_RUNES } from '../data/weaponRunes';
import { getMaterialById } from '../data/weaponMaterials';
import { weaponRunesBeyondBase, withoutBombRunes } from './baseRunes';
import { getWeapons } from '../data/pf2e-loader';
import { resolveOfficialGrade, type MaterialItemKind } from '../data/materialPrices';
import { getCustomMaterialById, resolveCustomMaterialGrade } from './customMaterials';

/**
 * Material grade levels for enhanced naming
 */
export type { MaterialGrade } from '../types';

const MATERIAL_GRADE_SUFFIX: Record<'en' | 'it', Record<MaterialGrade, string>> = {
    en: { low: ' (Low Grade)', standard: '', high: ' (High Grade)' },
    it: { low: ' di grado basso', standard: '', high: ' di grado alto' },
};

/** " (Low Grade)" / " (High Grade)" (Italian: " di grado basso" / " di grado alto", no parenthesis: it goes inside the one of italianItemName); empty for standard grade */
export function materialGradeSuffix(grade: MaterialGrade | undefined, language: string = 'en'): string {
    return MATERIAL_GRADE_SUFFIX[language === 'it' ? 'it' : 'en'][grade ?? 'standard'];
}

/**
 * The grade the item is priced at, for its name: an item saved without one is of the lowest grade of its official material
 * (materialPrices.ts), so its name says so. Materials without a price table keep what is saved.
 */
export function namedMaterialGrade(material: string | undefined, grade: MaterialGrade | undefined, kind: MaterialItemKind): MaterialGrade | undefined {
    const homebrew = getCustomMaterialById(material);
    if (homebrew) return resolveCustomMaterialGrade(homebrew, grade);
    return resolveOfficialGrade(material, grade, kind) ?? grade;
}

/**
 * The one Italian order for weapons, armor and shields: base name, «+N», then runes and material in a single parenthesis
 * («Spada Corta +2 (Colpo Potente, Infuocata, Gelida Superiore)»). A grade loses its own parenthesis inside it.
 */
export function italianItemName(baseName: string, potency: number | undefined, qualifiers: string[]): string {
    const head = potency && potency > 0 ? `${baseName} +${potency}` : baseName;
    const inside = qualifiers.map(q => q.replace(/\s*\(([^()]*)\)/g, ' $1'));
    return inside.length > 0 ? `${head} (${inside.join(', ')})` : head;
}

/**
 * Get the localized striking rune name
 */
function getStrikingRuneName(strikingRune: string | undefined, language: string = 'en'): string {
    if (!strikingRune) return '';

    const strikingData = FUNDAMENTAL_RUNES.striking.find(s => s.value === strikingRune);
    if (!strikingData) return '';

    // Drop the "Rune"/"Runa" noun: item names read "+1 Striking Longsword", not "+1 Striking Rune Longsword".
    // The table already has the grade as the name needs it ("Greater Striking" / "Colpo Potente (Superiore)")
    return (language === 'it' ? strikingData.nameIt : strikingData.name)
        .replace(/\s+Rune$/i, '')
        .replace(/^Runa\s+/i, '');
}

/**
 * Get the localized material name with optional grade
 */
function getMaterialName(
    materialId: string | undefined,
    grade: MaterialGrade = 'standard',
    language: string = 'en'
): string {
    if (!materialId || materialId === 'none') return '';

    const material = getMaterialById(materialId);
    if (!material) return '';

    const baseName = language === 'it' ? (material.nameIt || material.name) : material.name;
    const gradeSuffix = materialGradeSuffix(grade, language);

    return baseName + gradeSuffix;
}

/**
 * Generate an enhanced weapon name with runes and materials
 *
 * Format: +3 Striking (Greater) Corrosive Astral Keen Cold Iron (High Grade) Rapier
 *
 * @param baseName - The base weapon name (e.g., "Rapier")
 * @param runes - Weapon runes configuration
 * @param customization - Weapon customization (material, etc.)
 * @param options - Additional options
 * @returns Enhanced weapon name
 */
export interface GetEnhancedWeaponNameOptions {
    language?: 'en' | 'it';
    materialGrade?: MaterialGrade;
    customRuneNames?: string[]; // For custom/additional runes not in the standard list
}

export function getEnhancedWeaponName(
    baseName: string,
    runes?: WeaponRunes | null,
    customization?: WeaponCustomization | null,
    options: GetEnhancedWeaponNameOptions = {}
): string {
    const { language = 'en', materialGrade = namedMaterialGrade(customization?.material, customization?.materialGrade, 'weapon'), customRuneNames = [] } = options;

    const parts: string[] = [];
    // A Large weapon says so next to its base name, so that it can be told apart in the lists
    const sizedName = !customization?.isLarge ? baseName : language === 'it' ? `${baseName} Grande` : `Large ${baseName}`;

    // 1. Add Potency Rune (e.g., "+3")
    if (runes?.potencyRune && runes.potencyRune > 0) {
        parts.push(`+${runes.potencyRune}`);
    }

    // 2. Add Striking Rune (e.g., "Striking (Greater)")
    const strikingName = getStrikingRuneName(runes?.strikingRune, language);
    if (strikingName) {
        parts.push(strikingName);
    }

    // 3. Add Property Runes (e.g., "Corrosive", "Keen", "Frost")
    if (runes?.propertyRunes && runes.propertyRunes.length > 0) {
        for (const runeId of runes.propertyRunes) {
            const rune = PROPERTY_RUNES[runeId];
            if (rune) {
                const runeName = (language === 'it' ? (rune.nameIt || rune.name) : rune.name)
                    .replace(/\s+Rune$/i, '')
                    .replace(/^Runa\s+/i, '');
                parts.push(runeName);
            }
        }
    }

    // 4. Add Custom Rune Names (for runes not in the standard list)
    for (const customRune of customRuneNames) {
        parts.push(customRune);
    }

    // 5. Add Material with Grade (e.g., "Cold Iron (High Grade)")
    const materialName = getMaterialName(customization?.material, materialGrade, language);
    if (materialName) {
        parts.push(materialName);
    }

    // 6. Finally, add the base weapon name (Italian puts it first: italianItemName)
    if (language === 'it') {
        const potency = runes?.potencyRune;
        return italianItemName(sizedName, potency, potency && potency > 0 ? parts.slice(1) : parts);
    }
    parts.push(sizedName);

    // Join all parts with spaces
    return parts.join(' ');
}

/**
 * Convenience function to get the enhanced name from an EquippedItem
 */
export function getEquippedWeaponDisplayName(
    equippedItem: EquippedItem,
    baseWeaponName: string,
    options: GetEnhancedWeaponNameOptions = {}
): string {
    // Check for custom name first
    const customization = equippedItem.customization as WeaponCustomization | undefined;
    if (customization?.customName) {
        return customization.customName;
    }

    // The runes built into a specific item are part of its name (Aerekostes, not "+1 Striking Shifting Aerekostes")
    // A bomb has no runes (Player Core / GM Core: «bombs can't have runes etched onto them»): what is saved on the entry is not in its name,
    // as the numbers ignore it too (the runes stay saved and visible in the weapon options)
    const weapon = getWeapons().find(w => w.id === equippedItem.id);
    const runes = withoutBombRunes(weapon ?? {}, weaponRunesBeyondBase(equippedItem.id, equippedItem.runes as WeaponRunes | undefined));
    return getEnhancedWeaponName(baseWeaponName, runes, customization, options);
}

/**
 * Parse an enhanced weapon name back into its components
 * Useful for importing/exporting weapon configurations
 */
export interface ParsedWeaponName {
    potencyRune?: number;
    strikingRune?: string;
    propertyRunes?: string[];
    material?: string;
    materialGrade?: MaterialGrade;
    baseName: string;
}

export function parseEnhancedWeaponName(_enhancedName: string): ParsedWeaponName | null {
    // This is a simplified parser - a full implementation would need more sophisticated logic
    // For now, return null to indicate this feature is not fully implemented
    // TODO: Implement full parsing logic if needed for import/export
    return null;
}
