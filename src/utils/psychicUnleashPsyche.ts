/**
 * Psychic Unleash Psyche System
 * Handles the Unleash Psyche state mechanics
 */

import { Character } from '@/types/character';
import { hasTwinPsyche } from './psychicSimpleFeats';

// ============================================
// UNLEASH PSYCHE STATE
// ============================================

export interface UnleashPsycheState {
    isActive: boolean;
    roundsRemaining: number;
    roundsUntilRecover: number;
}

// Default Unleash Psyche state
export const DEFAULT_UNLEASH_PSYCHE_STATE: UnleashPsycheState = {
    isActive: false,
    roundsRemaining: 0,
    roundsUntilRecover: 0,
};

// ============================================
// UNLEASH PSYCHE HELPER FUNCTIONS
// ============================================

/**
 * Get the character's Unleash Psyche state
 */
export function getUnleashPsycheState(character: Character): UnleashPsycheState {
    return character.psychicUnleashPsyche || DEFAULT_UNLEASH_PSYCHE_STATE;
}

/**
 * Check if the character's Psyche is currently Unleashed
 */
export function isPsycheUnleashed(character: Character): boolean {
    const state = getUnleashPsycheState(character);
    return state.isActive && state.roundsRemaining > 0;
}

/**
 * Check if the character can use Unleash Psyche
 * Requirements: In encounter, cast spell on previous turn, not stupefied
 */
export function canUnleashPsyche(character: Character): boolean {
    const state = getUnleashPsycheState(character);

    // Must not be recovering (roundsUntilRecover = 0)
    if (state.roundsUntilRecover > 0) {
        return false;
    }

    // Must not already be unleashed
    if (state.isActive) {
        return false;
    }

    // Must not be stupefied
    const stupefiedCondition = character.conditions?.find(c => c.id === 'stupefied');
    const stupefiedValue = stupefiedCondition?.value || 0;
    if (stupefiedValue > 0) {
        return false;
    }

    return true;
}

/** Base duration of an Unleashed Psyche, in rounds (Twin Psyche doubles it). */
export function getUnleashPsycheDurationRounds(character: Character): number {
    return hasTwinPsyche(character) ? 4 : 2;
}

/**
 * Activate Unleash Psyche
 */
export function unleashPsyche(character: Character): Character {
    return {
        ...character,
        psychicUnleashPsyche: {
            isActive: true,
            roundsRemaining: getUnleashPsycheDurationRounds(character), // 2 rounds (4 with Twin Psyche)
            roundsUntilRecover: 0,
        },
    };
}

/**
 * Decrement Unleash Psyche rounds (call at start of turn)
 */
export function decrementUnleashPsyche(character: Character): Character {
    const state = getUnleashPsycheState(character);

    if (!state.isActive) {
        // If not active but recovering, decrement recovery
        if (state.roundsUntilRecover > 0) {
            return {
                ...character,
                psychicUnleashPsyche: {
                    ...state,
                    roundsUntilRecover: state.roundsUntilRecover - 1,
                },
            };
        }
        return character;
    }

    // Decrement active rounds
    const newRoundsRemaining = state.roundsRemaining - 1;

    if (newRoundsRemaining <= 0) {
        // Psyche subsides - enter recovery state
        return {
            ...character,
            psychicUnleashPsyche: {
                isActive: false,
                roundsRemaining: 0,
                roundsUntilRecover: 2, // Can't use again for 2 rounds
            },
        };
    }

    return {
        ...character,
        psychicUnleashPsyche: {
            ...state,
            roundsRemaining: newRoundsRemaining,
        },
    };
}

/** A finished combat: the rounds of the Unleashed Psyche and of its recovery are over. Same object when already at rest. */
export function restUnleashPsyche(character: Character): Character {
    const state = character.psychicUnleashPsyche;
    if (!state || (!state.isActive && state.roundsRemaining === 0 && state.roundsUntilRecover === 0)) return character;
    return { ...character, psychicUnleashPsyche: { ...DEFAULT_UNLEASH_PSYCHE_STATE } };
}

/**
 * Get Unleash Psyche duration description
 */
export function getUnleashPsycheDuration(character: Character): string {
    const state = getUnleashPsycheState(character);

    if (state.isActive) {
        return `${state.roundsRemaining} round${state.roundsRemaining !== 1 ? 's' : ''} remaining`;
    }

    if (state.roundsUntilRecover > 0) {
        return `Recovering: ${state.roundsUntilRecover} round${state.roundsUntilRecover !== 1 ? 's' : ''}`;
    }

    return 'Ready';
}

/**
 * Check if character can use actions with the psyche trait
 */
export function canUsePsycheActions(character: Character): boolean {
    return isPsycheUnleashed(character);
}

/**
 * Get the stun value from Unleash Psyche ending
 * Stupefied 1 for 2 rounds after psyche subsides
 */
export function getUnleashPsycheStupefied(character: Character): number {
    const state = getUnleashPsycheState(character);

    // If recovering from Unleash Psyche, apply Stupefied 1
    if (state.roundsUntilRecover > 0) {
        return 1;
    }

    return 0;
}

/**
 * Manually end Unleash Psyche (e.g., for special effects)
 */
export function endUnleashPsyche(character: Character): Character {
    return {
        ...character,
        psychicUnleashPsyche: {
            isActive: false,
            roundsRemaining: 0,
            roundsUntilRecover: 2,
        },
    };
}
