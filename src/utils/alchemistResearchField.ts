/**
 * Alchemist Research Field Utility Functions
 * Handles research field selection, benefits, and progression
 */

import { Character } from '@/types/character';
import { getSpecializationById } from '../data/classSpecializations';
import { getClassIdByName } from '../data/classMetadata';
import { getAbilityModifier } from './abilityModifier';

// ============================================
// RESEARCH FIELD TYPES
// ============================================

export type AlchemistResearchField = 'bomber' | 'chirurgeon' | 'mutagenist' | 'toxicologist';

export const RESEARCH_FIELDS: AlchemistResearchField[] = [
    'bomber',
    'chirurgeon',
    'mutagenist',
    'toxicologist',
];

// Research field names in English and Italian
export const RESEARCH_FIELD_NAMES: Record<AlchemistResearchField, { name: string; nameIt: string }> = {
    bomber: { name: 'Bomber', nameIt: 'Lanciabombe' },
    chirurgeon: { name: 'Chirurgeon', nameIt: 'Chirurgo' },
    mutagenist: { name: 'Mutagenist', nameIt: 'Mutagenista' },
    toxicologist: { name: 'Toxicologist', nameIt: 'Tossicologo' },
};

// ============================================
// RESEARCH FIELD IDENTIFICATION
// ============================================

/**
 * Get the research field of an Alchemist character
 * @param character - The character to check
 * @returns The research field ID or null if not an Alchemist or no field selected
 */
export function getAlchemistResearchField(character: Character): AlchemistResearchField | null {
    // Must be an Alchemist
    if (!isAlchemist(character)) {
        return null;
    }

    const classSpec = character.classSpecializationId;
    if (!classSpec) {
        return null;
    }

    // Handle both string and string[] cases
    const specId = Array.isArray(classSpec) ? classSpec[0] : classSpec;

    // Map from Foundry ID to research field type
    const fieldMap: Record<string, AlchemistResearchField> = {
        '7JbiaZ8bxODM5mzS': 'bomber',      // Bomber
        'eNZnx4LISDNftbx2': 'chirurgeon',  // Chirurgeon
        'tvdb1jkjl2bRZjSp': 'mutagenist',  // Mutagenist
        'P9quO9XZi3OWFe1k': 'toxicologist', // Toxicologist
    };

    // Try to get from the specialization data
    const spec = getSpecializationById(specId);
    if (spec) {
        // Check by name
        const nameLower = spec.name.toLowerCase();
        if (nameLower.includes('bomber')) return 'bomber';
        if (nameLower.includes('chirurgeon')) return 'chirurgeon';
        if (nameLower.includes('mutagenist')) return 'mutagenist';
        if (nameLower.includes('toxicologist')) return 'toxicologist';

        // Check by ID mapping
        if (fieldMap[specId]) {
            return fieldMap[specId];
        }
    }

    return null;
}

/**
 * Check if a character is an Alchemist
 */
export function isAlchemist(character: Character): boolean {
    return !!character.classId && character.classId === getClassIdByName('Alchemist');
}

/**
 * Get the localized name of a research field
 */
export function getResearchFieldName(field: AlchemistResearchField, language: 'en' | 'it' = 'en'): string {
    return language === 'it' ? RESEARCH_FIELD_NAMES[field].nameIt : RESEARCH_FIELD_NAMES[field].name;
}

// ============================================
// RESEARCH FIELD BENEFITS
// ============================================

/**
 * Get the field benefit description for a research field
 */
export function getFieldBenefit(field: AlchemistResearchField): string {
    switch (field) {
        case 'bomber':
            return 'When throwing an alchemical bomb with the splash trait, you can choose to deal splash damage to only your primary target instead of the usual splash area.';
        case 'chirurgeon':
            return 'You can use your proficiency rank in Crafting for anything that requires a proficiency rank in Medicine and use your Crafting modifier in place of your Medicine modifier for all Medicine checks.';
        case 'mutagenist':
            return 'When you use a mutagen, you gain temporary Hit Points equal to your Intelligence modifier (minimum 0) plus half your level. These temporary Hit Points last for 1 minute or until the mutagen\'s duration expires, whichever comes first.';
        case 'toxicologist':
            return 'You can apply an injury poison you\'re holding to a weapon or ammunition as a single action. Your infused poisons can affect creatures immune to poison (dealing acid damage instead when applicable).';
    }
}

/**
 * Get the field vials benefit description for a research field
 */
export function getFieldVialsBenefit(field: AlchemistResearchField): string {
    switch (field) {
        case 'bomber':
            return 'When you Strike with a versatile vial, you can choose to have it deal cold, electricity, or fire damage instead of acid damage.';
        case 'chirurgeon':
            return 'Your versatile vials can be used to heal a living creature a number of HP equal to the vial\'s initial damage. Can be drunk or thrown at a willing creature within 20 feet.';
        case 'mutagenist':
            return 'You can drink the contents of one your versatile vials to suppress the drawback you take from one mutagen currently affecting you until the beginning of your next turn.';
        case 'toxicologist':
            return 'Your versatile vials have the poison trait and deal poison damage instead of acid. You can apply the contents to a weapon as an injury poison.';
    }
}

// ============================================
// FIELD DISCOVERY (Level 5)
// ============================================

/**
 * Check if character has Field Discovery (level 5 class feature)
 */
export function hasFieldDiscovery(character: Character): boolean {
    return character.level >= 5;
}

/**
 * Get the field discovery benefit for a research field
 */
export function getFieldDiscoveryBenefit(field: AlchemistResearchField): string {
    switch (field) {
        case 'bomber':
            return 'When you throw an alchemical bomb with the splash trait, you can cause the bomb to deal splash damage equal to your Intelligence modifier (minimum 1) instead of the normal amount.';
        case 'chirurgeon':
            return 'When a creature drinks an infused elixir with the healing trait that you have created, that creature gains temporary HP equal to your Intelligence modifier (minimum 0); these temporary HP last for 1 minute.';
        case 'mutagenist':
            return 'When you roll a Fortitude save while affected by a mutagen and dislike the result, you can end the effect of the mutagen to reroll the save. This is a fortune effect.';
        case 'toxicologist':
            return 'You gain poison resistance equal to half your level.';
    }
}

// ============================================
// ADVANCED VIALS (Level 11)
// ============================================

/**
 * Check if character has Advanced Vials (level 11 class feature)
 */
export function hasAdvancedVials(character: Character): boolean {
    return character.level >= 11;
}

/**
 * Get the advanced vials benefit for a research field
 */
export function getAdvancedVialsBenefit(field: AlchemistResearchField): string {
    switch (field) {
        case 'bomber':
            return 'When you create a versatile vial, you can choose to have it treated as one special material of your choice: adamantine, cold iron, or dawnsilver.';
        case 'chirurgeon':
            return 'When you use a field vial to heal a creature that has half its maximum HP or fewer, the coagulant trait doesn\'t apply to that healing.';
        case 'mutagenist':
            return 'When you drink one of your field vials, you also gain resistance to physical damage for the same duration. The resistance is equal to half your level.';
        case 'toxicologist':
            return 'When you damage a creature with a versatile vial used as an injury poison, that creature takes persistent poison damage equal to the vial\'s splash damage.';
    }
}

// ============================================
// GREATER FIELD DISCOVERY (Level 13)
// ============================================

/**
 * Check if character has Greater Field Discovery (level 13 class feature)
 */
export function hasGreaterFieldDiscovery(character: Character): boolean {
    return character.level >= 13;
}

/**
 * Get the greater field discovery benefit for a research field
 */
export function getGreaterFieldDiscoveryBenefit(field: AlchemistResearchField): string {
    switch (field) {
        case 'bomber':
            return 'You can increase the splash on your bombs to damage creatures within 10 feet, or 15 feet if you have Expanded Splash.';
        case 'chirurgeon':
            return 'When you use Quick Alchemy to create any type of elixir of life, the creature healed by the item regains the maximum HP possible, instead of rolling.';
        case 'mutagenist':
            return 'If you imbibe another mutagen while under the effects of a mutagen, you can gain the benefits and drawbacks of both mutagens at once.';
        case 'toxicologist':
            return 'When a creature fails its initial saving throw against an infused injury poison you created, the poison sprays onto another adjacent creature.';
    }
}

// ============================================
// FORMULAS GRANTED AT LEVEL 1
// ============================================

/**
 * Get the formulas granted at level 1 by a research field
 */
export function getFieldFormulas(field: AlchemistResearchField): string[] {
    switch (field) {
        case 'bomber':
            return ['alchemical-bomb', 'alchemical-bomb']; // Two common 1st-level alchemical bombs
        case 'chirurgeon':
            return ['elixir-of-life-minor', 'antidote-lesser']; // Two common 1st-level alchemical elixirs with healing trait
        case 'mutagenist':
            return ['mutagen', 'mutagen']; // Two common 1st-level alchemical mutagens
        case 'toxicologist':
            return ['poison', 'poison']; // Two common 1st-level alchemical poisons
    }
}

// ============================================
// VERSATILE VIAL DAMAGE TYPE
// ============================================

/**
 * Get the available damage types for versatile vials based on research field
 * @param field - The research field
 * @returns Array of damage type options
 */
export function getVersatileVialDamageTypes(field: AlchemistResearchField): string[] {
    switch (field) {
        case 'bomber':
            return ['acid', 'cold', 'electricity', 'fire'];
        case 'chirurgeon':
            return ['healing'];
        case 'mutagenist':
            return ['elixir'];
        case 'toxicologist':
            return ['poison'];
    }
}

/**
 * Get the default damage type for versatile vials based on research field
 */
export function getDefaultVersatileVialDamage(field: AlchemistResearchField): string {
    switch (field) {
        case 'bomber':
            return 'acid';
        case 'chirurgeon':
            return 'healing';
        case 'mutagenist':
            return 'elixir';
        case 'toxicologist':
            return 'poison';
    }
}

// ============================================
// MUTAGENIST SPECIFIC FUNCTIONS
// ============================================

/**
 * Calculate temporary HP from mutagenist field benefit
 * @param character - The character
 * @returns Temporary HP granted
 */
export function getMutagenistTemporaryHP(character: Character): number {
    if (!isAlchemist(character)) return 0;
    const field = getAlchemistResearchField(character);
    if (field !== 'mutagenist') return 0;

    const intMod = getAbilityModifier(character.abilityScores.int);
    const halfLevel = Math.floor(character.level / 2);
    // «Intelligence modifier (minimum 0) plus half your level»: the minimum is the modifier's, not the sum's
    return Math.max(0, intMod) + halfLevel;
}

// ============================================
// CHIRURGEON SPECIFIC FUNCTIONS
// ============================================

/**
 * Check if chirurgeon can use Crafting instead of Medicine
 */
export function chirurgeonUseCraftingForMedicine(character: Character): boolean {
    if (!isAlchemist(character)) return false;
    const field = getAlchemistResearchField(character);
    return field === 'chirurgeon';
}

// ============================================
// TOXICOLOGIST SPECIFIC FUNCTIONS
// ============================================

/**
 * Get toxicologist's poison resistance
 */
export function getToxicologistPoisonResistance(character: Character): number {
    if (!isAlchemist(character)) return 0;
    const field = getAlchemistResearchField(character);
    if (field !== 'toxicologist') return 0;

    return Math.floor(character.level / 2);
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

/**
 * Get all research field info for UI display
 */
export function getResearchFieldsForUI(): Array<{
    id: AlchemistResearchField;
    name: string;
    nameIt: string;
    benefit: string;
    vialsBenefit: string;
}> {
    return RESEARCH_FIELDS.map(field => ({
        id: field,
        name: RESEARCH_FIELD_NAMES[field].name,
        nameIt: RESEARCH_FIELD_NAMES[field].nameIt,
        benefit: getFieldBenefit(field),
        vialsBenefit: getFieldVialsBenefit(field),
    }));
}

/**
 * Get research field progression info for a character
 */
export function getResearchFieldProgression(character: Character): {
    field: AlchemistResearchField | null;
    hasFieldDiscovery: boolean;
    hasAdvancedVials: boolean;
    hasGreaterFieldDiscovery: boolean;
    fieldDiscoveryBenefit: string;
    advancedVialsBenefit: string;
    greaterFieldDiscoveryBenefit: string;
} {
    const field = getAlchemistResearchField(character);

    if (!field) {
        return {
            field: null,
            hasFieldDiscovery: false,
            hasAdvancedVials: false,
            hasGreaterFieldDiscovery: false,
            fieldDiscoveryBenefit: '',
            advancedVialsBenefit: '',
            greaterFieldDiscoveryBenefit: '',
        };
    }

    return {
        field,
        hasFieldDiscovery: hasFieldDiscovery(character),
        hasAdvancedVials: hasAdvancedVials(character),
        hasGreaterFieldDiscovery: hasGreaterFieldDiscovery(character),
        fieldDiscoveryBenefit: getFieldDiscoveryBenefit(field),
        advancedVialsBenefit: getAdvancedVialsBenefit(field),
        greaterFieldDiscoveryBenefit: getGreaterFieldDiscoveryBenefit(field),
    };
}
