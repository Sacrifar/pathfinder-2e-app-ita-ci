/**
 * Alchemist Alchemical Familiar System Utility Functions
 * Handles the Alchemical Familiar feat (Level 4) and related mechanics
 */

import { Character } from '@/types/character';
import { Pet, FamiliarData } from '@/types/character';
import { generateId } from './uuid';
import { getEffectiveFeats } from './featSlotUsage';
import { getAbilityModifier } from './abilityModifier';

// ============================================
// FAMILIAR ABILITIES
// ============================================

export interface AlchemicalFamiliarAbility {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    level?: number; // Minimum level to gain this ability
}

/**
 * Standard abilities available to alchemical familiars
 * These are beyond the normal familiar abilities
 */
export const FAMILIAR_ABILITIES: AlchemicalFamiliarAbility[] = [
    {
        id: 'construct',
        name: 'Construct',
        nameIt: 'Costrutto',
        description: 'Permanent familiar ability: it does not need Tough and does not count against your familiar ability limit.',
        descriptionIt: 'Abilità del famiglio permanente: non richiede Robusto e non conta nel limite di abilità del famiglio.',
        level: 1,
    },
];

// ============================================
// FEAT DETECTION
// ============================================

/**
 * Check if character has Alchemical Familiar feat
 */
export function hasAlchemicalFamiliar(character: Character): boolean {
    const level = character.level || 1;
    // Attivo (Archetipo Gratuito) e preso a un livello gia' raggiunto: un talento sopra il livello corrente non da' effetto
    return getEffectiveFeats(character).some(feat =>
        (feat.featId === 'alchemical-familiar' || feat.featId === 'loC0wIyIrsG43Zrd') && (feat.level ?? 1) <= level
    );
}

/**
 * Get familiar abilities based on character level and feats
 */
export function getAlchemicalFamiliarAbilities(character: Character): AlchemicalFamiliarAbility[] {
    if (!hasAlchemicalFamiliar(character)) {
        return [];
    }

    const abilities: AlchemicalFamiliarAbility[] = [];

    for (const ability of FAMILIAR_ABILITIES) {
        if (ability.level && character.level >= ability.level) {
            abilities.push(ability);
        }
    }

    return abilities;
}

// ============================================
// FAMILIAR STATS
// ============================================

/**
 * The familiar uses the master's Intelligence modifier for Perception, Acrobatics and Stealth.
 */
export function getFamiliarIntelligenceBonus(character: Character): number {
    if (!hasAlchemicalFamiliar(character)) return 0;
    return getAbilityModifier(character.abilityScores?.int ?? 10);
}

// ============================================
// PET INTEGRATION
// ============================================

/**
 * Create a default alchemical familiar pet entry
 * This can be used when creating a new familiar
 */
export function createDefaultAlchemicalFamiliar(): Pet {
    return {
        id: generateId(),
        type: 'familiar',
        name: 'Alchemical Familiar',
        data: {
            type: 'familiar',
            abilities: [
                {
                    id: 'construct',
                    name: 'Construct',
                    nameIt: 'Costrutto',
                    description: 'Permanent familiar ability (does not count against your limit)',
                    descriptionIt: 'Abilità del famiglio permanente (non conta nel limite)',
                    type: 'passive',
                },
            ],
            selectedAbilities: ['construct'],
            masterAbilitiesCount: 2,
            familiarAbilitiesCount: 0,
        },
        notes: "Uses its master's Intelligence modifier for Perception, Acrobatics and Stealth",
    };
}

/**
 * Check if character's familiar is an alchemical familiar
 */
export function isFamiliarAlchemical(character: Character): boolean {
    if (!character.pets || character.pets.length === 0) {
        return false;
    }

    return character.pets.some(pet => {
        if (pet.type !== 'familiar') return false;
        const familiarData = pet.data as FamiliarData | undefined;
        return familiarData?.abilities?.some((ability) => ability.id === 'construct');
    });
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

/**
 * Get alchemical familiar information for UI display
 */
export function getAlchemicalFamiliarInfo(character: Character) {
    return {
        hasFamiliar: hasAlchemicalFamiliar(character),
        intelligenceBonus: getFamiliarIntelligenceBonus(character),
        abilities: getAlchemicalFamiliarAbilities(character),
        isFamiliarAlchemical: isFamiliarAlchemical(character),
    };
}

/**
 * Format familiar ability description
 */
export function formatFamiliarAbility(ability: AlchemicalFamiliarAbility, language: 'en' | 'it' = 'en'): string {
    const name = language === 'it' ? ability.nameIt : ability.name;
    const description = language === 'it' ? ability.descriptionIt : ability.description;
    return `${name}: ${description}`;
}
