/**
 * Lingering Composition Utility Functions
 * Handles the Lingering Composition feat which grants the Lingering Composition focus spell
 */

import { Character } from '@/types/character';
import { getClassNameById } from '../data/classSpecializations';
import { getEffectiveFeats } from './featSlotUsage';
import { museMatches } from './bardMuse';

/**
 * Check if a character has the Lingering Composition feat
 */
export function hasLingeringComposition(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'lingering-composition' || feat.featId === 'sVjATEo8eqkAosNp'
    ) || false;
}

/**
 * Check if a character has the Maestro muse (prerequisite for Lingering Composition)
 *
 * @param character - The character to check
 * @returns true if the character has the Maestro muse
 */
export function hasMaestroMuse(character: Character): boolean {
    const className = getClassNameById(character.classId);
    if (className !== 'Bard') return false;

    // Check if Maestro muse is selected
    // B725: l'id nei dati e' `muse_maestro` (museMatches accetta anche lo slug nudo)
    return museMatches(character.classSpecializationId, 'maestro');
}
