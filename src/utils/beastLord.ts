import { getFeatById } from '../data/pf2e-loader';
/**
 * Beast Lord Archetype Utilities
 *
 * This module handles the mechanics for the Beast Lord archetype,
 * a mythic archetype that creates a special bond with an animal companion.
 *
 * Key Features:
 * - United companion with increased Intelligence
 * - Mental effect protection (share saving throws)
 * - Pack of the Beast Lord (multiple companions)
 * - Companion abilities and enhancements
 *
 * Note: This is a mythic archetype from Pathfinder War of Immortals
 */

import type { Character, CharacterFeat } from '../types';
import { getEffectiveFeats } from './featSlotUsage';

/**
 * Beast Lord companion data
 */
export interface BeastLordCompanion {
    id?: string;
    name: string;
    type: 'animal' | 'construct';
    intelligenceModifier: number;
    canCommunicate: boolean;
    languagesUnderstood: string[];
}

/**
 * Beast Lord archetype data
 */
export interface BeastLordData {
    unitedCompanion?: BeastLordCompanion;
    companions?: BeastLordCompanion[]; // For Pack of the Beast Lord
    bondStrength?: number; // Could track bond level for abilities
}

/**
 * Check if character has Beast Lord Dedication feat
 */
export function hasBeastLordDedication(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        (feat.featId === 'beast-lord-dedication' || getFeatById(feat.featId)?.id === 'beast-lord-dedication') &&
        feat.level <= character.level
    ) ?? false;
}

/**
 * Get the Beast Lord Dedication feat
 */
export function getBeastLordDedication(character: Character): CharacterFeat | undefined {
    return getEffectiveFeats(character).find(feat =>
        (feat.featId === 'beast-lord-dedication' || getFeatById(feat.featId)?.id === 'beast-lord-dedication') &&
        feat.level <= character.level
    );
}

/**
 * Check if character has Pack of the Beast Lord feat
 * Allows multiple companions
 */
export function hasPackOfTheBeastLord(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        (feat.featId === 'pack-of-the-beast-lord' || getFeatById(feat.featId)?.id === 'pack-of-the-beast-lord') &&
        feat.level <= character.level
    ) ?? false;
}

/**
 * Get the united companion from character choices
 * Choices are stored as strings in the format "key:value"
 */
export function getUnitedCompanion(character: Character): BeastLordCompanion | undefined {
    const dedication = getBeastLordDedication(character);
    const companionChoice = dedication?.choices?.find(c => c.startsWith('unitedCompanion:'));

    // Parse the companion data from the choice value
    const value = dedication?.choiceMap?.unitedCompanion || companionChoice?.slice('unitedCompanion:'.length);
    if (!value) return undefined;

    // In a full implementation, this would parse JSON or structured data
    // For now, return a placeholder with the value as name
    return {
        name: value,
        type: 'animal',
        intelligenceModifier: 0,
        canCommunicate: true,
        languagesUnderstood: [],
    };
}

/**
 * Get all companions for a Beast Lord character
 * Includes the united companion and any additional companions from Pack of the Beast Lord
 */
export function getBeastLordCompanions(character: Character): BeastLordCompanion[] {
    const companions: BeastLordCompanion[] = [];

    const unitedCompanion = getUnitedCompanion(character);
    if (unitedCompanion) {
        companions.push(unitedCompanion);
    }

    // Add additional companions from Pack of the Beast Lord
    if (hasPackOfTheBeastLord(character)) {
        const packFeat = getEffectiveFeats(character).find(feat =>
            (feat.featId === 'pack-of-the-beast-lord' || getFeatById(feat.featId)?.id === 'pack-of-the-beast-lord') &&
            feat.level <= character.level
        );

        // Parse additional companions from choices
        const additionalCompanions = packFeat?.choices?.filter(c => c.startsWith('additionalCompanion:')) ?? [];
        for (const choice of additionalCompanions) {
            const value = choice.split(':')[1];
            if (value) {
                companions.push({
                    name: value,
                    type: 'animal',
                    intelligenceModifier: 0,
                    canCommunicate: true,
                    languagesUnderstood: [],
                });
            }
        }
    }

    return companions;
}

/**
 * Check if character shares mental protection with companion
 * Both use best saving throw result
 */
export function hasSharedMentalProtection(character: Character): boolean {
    return hasBeastLordDedication(character);
}

/**
 * Get Beast Lord archetype summary for display
 */
export function getBeastLordSummary(character: Character): {
    hasDedication: boolean;
    hasPack: boolean;
    companionCount: number;
    unitedCompanion?: BeastLordCompanion;
    companions?: BeastLordCompanion[];
} {
    const companions = getBeastLordCompanions(character);
    const unitedCompanion = getUnitedCompanion(character);

    return {
        hasDedication: hasBeastLordDedication(character),
        hasPack: hasPackOfTheBeastLord(character),
        companionCount: companions.length,
        unitedCompanion,
        companions,
    };
}

/**
 * Beast Lord feat IDs for reference
 */
export const BEAST_LORD_FEAT_IDS = {
    DEDICATION: 'beast-lord-dedication',
    PACK_OF_THE_BEAST_LORD: 'pack-of-the-beast-lord',
} as const;

/**
 * Companion type constants
 */
export const COMPANION_TYPES = {
    ANIMAL: 'animal',
    CONSTRUCT: 'construct',
} as const;

/**
 * Minimum companion requirements for Beast Lord Dedication
 */
export const COMPANION_REQUIREMENTS = {
    ANIMAL: 'mature',
    CONSTRUCT: 'advanced',
} as const;
