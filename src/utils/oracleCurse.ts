/**
 * Oracle Curse System
 *
 * This module handles the Oracle curse mechanics, including:
 * - Cursebound value tracking (1-4)
 * - Maximum cursebound value based on level and feats
 * - Curse effects application
 * - Daily curse management
 * - Cursebound ability usage
 */

import type { Character } from '../types';
import { getMysteryById } from './oracleMystery';
import { classViewOf, viewForClass } from './classFeatureOf';
import { getOracleCurseKey, getOracleCurseText } from './oracleCurseEffects';
import { characterHasEffectiveFeatId } from './featIdMatch';

/**
 * The character has the feat (by slug) among its EFFECTIVE feats (active, at or below the character's level). A saved `featId` is the slug or
 * the Foundry `_id`: `characterHasEffectiveFeatId` resolves both from the data, so no `_id` is written here.
 * (Named `hasEffectiveFeat` on purpose: the audit scanners recognise this helper name.)
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

/**
 * Oracle curse tracking state (matches Character.oracleCurse type)
 */
export type OracleCurseState = NonNullable<Character['oracleCurse']>;

/**
 * Get the maximum cursebound value for a character.
 *
 * Major Curse (class feature, level 11) raises it from 2 to 3 and Extreme Curse (level 17) from 3 to 4:
 * both are class features, so they apply by level (they are not feats in character.feats).
 */
export function getOracleMaxCurseboundValue(character: Character): number {
    if (character.level >= 17) return 4;
    if (character.level >= 11) return 3;
    return 2;
}

/**
 * Get the current cursebound value for a character
 */
export function getOracleCurseboundValue(character: Character): number {
    if (!character.oracleCurse) {
        return 0; // No curse active
    }
    return character.oracleCurse.curseboundValue;
}

/**
 * Check if a character is an Oracle (has Oracle class and mystery selected)
 */
export function isOracle(character: Character): boolean {
    // The Oracle class, first or (Dual Class) second, with its mystery selected. The curse state itself is on the character
    return !!classViewOf(character, 'Oracle')?.classSpecializationId;
}

/**
 * Initialize oracle curse state for a new character
 */
export function initializeOracleCurse(character: Character): Character {
    if (!isOracle(character)) {
        return character;
    }

    // If curse already exists, return as-is
    if (character.oracleCurse) {
        return character;
    }

    return {
        ...character,
        oracleCurse: {
            curseboundValue: 0,
            maxCurseboundValue: getOracleMaxCurseboundValue(character),
            lastReset: new Date().toISOString(),
        },
    };
}

/**
 * Increase cursebound value (when using a cursebound ability)
 */
export function increaseCurseboundValue(character: Character, amount: number = 1): Character {
    if (!isOracle(character) || !character.oracleCurse) {
        return character;
    }

    const maxValue = getOracleMaxCurseboundValue(character);
    const newValue = Math.min(character.oracleCurse.curseboundValue + amount, maxValue);

    return {
        ...character,
        oracleCurse: {
            ...character.oracleCurse,
            curseboundValue: newValue,
        },
    };
}

/**
 * Decrease cursebound value (when Refocusing)
 * Can only reduce by 1 per Refocus
 */
export function decreaseCurseboundValue(character: Character): Character {
    if (!isOracle(character) || !character.oracleCurse) {
        return character;
    }

    const newValue = Math.max(0, character.oracleCurse.curseboundValue - 1);

    return {
        ...character,
        oracleCurse: {
            ...character.oracleCurse,
            curseboundValue: newValue,
            lastReset: new Date().toISOString(),
        },
    };
}

/**
 * Reset cursebound value to 0 (full Refocus)
 */
export function resetCurseboundValue(character: Character): Character {
    if (!isOracle(character) || !character.oracleCurse) {
        return character;
    }

    return {
        ...character,
        oracleCurse: {
            ...character.oracleCurse,
            curseboundValue: 0,
            lastReset: new Date().toISOString(),
        },
    };
}

/**
 * Get the current curse effect description
 */
export function getCurseEffectDescription(character: Character): string {
    if (!isOracle(character)) {
        return 'Not an Oracle';
    }

    const curseboundValue = getOracleCurseboundValue(character);

    if (curseboundValue === 0) {
        return 'Curse not active';
    }

    const key = getOracleCurseKey(character);
    return key ? getOracleCurseText(key, curseboundValue, 'en') : '';
}

// isCurseboundFeat: unica implementazione in oracleSimpleFeats.ts (tratto `cursebound` dai dati, slug o _id); qui c'era un doppione
// con una lista di 5 slug, senza chiamanti.

/**
 * Check if character can use a cursebound ability
 * (returns true if cursebound value is below maximum)
 */
export function canUseCurseboundAbility(character: Character): boolean {
    if (!isOracle(character) || !character.oracleCurse) {
        return false;
    }

    const currentValue = character.oracleCurse.curseboundValue;
    const maxValue = getOracleMaxCurseboundValue(character);

    return currentValue < maxValue;
}

/**
 * Check if character has Forestall Curse feat available today
 */
export function canUseForestallCurse(character: Character): boolean {
    const hasForestallCurse = hasEffectiveFeat(character, 'forestall-curse');
    if (!hasForestallCurse) {
        return false;
    }

    // Check daily uses via custom resources
    const forestallResource = character.customResources.find(r => r.id === 'forestall-curse');
    if (!forestallResource) {
        return false;
    }

    return forestallResource.current > 0;
}

/**
 * Use Forestall Curse (prevents cursebound increase for next cursebound ability)
 */
export function useForestallCurse(character: Character): Character {
    // Find and decrement the Forestall Curse resource
    const resources = character.customResources.map(resource => {
        if (resource.id === 'forestall-curse' && resource.current > 0) {
            return {
                ...resource,
                current: resource.current - 1,
            };
        }
        return resource;
    });

    return {
        ...character,
        customResources: resources,
    };
}

/**
 * Initialize Forestall Curse daily resource (if feat is known)
 */
export function initializeForestallCurseResource(character: Character): Character {
    const hasForestallCurse = hasEffectiveFeat(character, 'forestall-curse');
    if (!hasForestallCurse) {
        return character;
    }

    // Check if resource already exists
    const hasResource = character.customResources.some(r => r.id === 'forestall-curse');
    if (hasResource) {
        return character;
    }

    return {
        ...character,
        customResources: [
            ...character.customResources,
            {
                id: 'forestall-curse',
                name: 'Forestall Curse',
                max: 1,
                current: 1,
                frequency: 'daily',
                description: 'Once per day, prevent cursebound value from increasing for your next cursebound ability.',
            },
        ],
    };
}

/**
 * Recalculate oracle curse state (call when level changes or feats added/removed)
 */
export function recalculateOracleCurse(character: Character): Character {
    if (!isOracle(character)) {
        return character;
    }

    // Initialize curse if not present
    if (!character.oracleCurse) {
        return initializeOracleCurse(character);
    }

    // Update max cursebound value based on current level and feats
    const newMaxValue = getOracleMaxCurseboundValue(character);
    const currentMaxValue = character.oracleCurse.maxCurseboundValue;

    // If max value decreased (e.g., removed Major Curse feat), clamp current value
    const newCurseboundValue = currentMaxValue > newMaxValue
        ? Math.min(character.oracleCurse.curseboundValue, newMaxValue)
        : character.oracleCurse.curseboundValue;

    // Initialize Forestall Curse resource if feat is known
    const updatedCharacter: Character = {
        ...character,
        oracleCurse: {
            ...character.oracleCurse!,
            maxCurseboundValue: newMaxValue,
            curseboundValue: newCurseboundValue,
        },
    };

    return initializeForestallCurseResource(updatedCharacter);
}

/**
 * Get oracle curse summary for UI display
 */
export function getOracleCurseSummary(character: Character): {
    isOracle: boolean;
    curseboundValue: number;
    maxValue: number;
    curseEffect: string;
    canUseCursebound: boolean;
    mysteryName?: string;
} | null {
    if (!isOracle(character)) {
        return null;
    }

    const mysteryId = viewForClass(character, 'Oracle').classSpecializationId as string;
    const mystery = getMysteryById(mysteryId);

    return {
        isOracle: true,
        curseboundValue: getOracleCurseboundValue(character),
        maxValue: getOracleMaxCurseboundValue(character),
        curseEffect: getCurseEffectDescription(character),
        canUseCursebound: canUseCurseboundAbility(character),
        mysteryName: mystery?.nameIt || mystery?.name,
    };
}
