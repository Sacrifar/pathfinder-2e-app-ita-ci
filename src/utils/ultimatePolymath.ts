/**
 * Ultimate Polymath Utility Functions
 * Handles the Ultimate Polymath feat which makes all repertoire spells signature spells
 */

import { Character } from '@/types/character';
import { getClassNameById } from '../data/classSpecializations';
import { getEffectiveFeats } from './featSlotUsage';
import { museMatches } from './bardMuse';
import { getActiveSecondaryClassId } from './secondaryClassView';

/**
 * Check if a character has the Ultimate Polymath feat
 */
export function hasUltimatePolymath(character: Character): boolean {
    const other = getActiveSecondaryClassId(character);
    if (other && getClassNameById(other) === 'Bard') return false;
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'ultimate-polymath' || feat.featId === 'QSBuAkJ5GMLcuZg9'
    ) || false;
}

/**
 * Check if a character is a Bard with the Polymath muse
 * (prerequisite for Ultimate Polymath)
 */
export function hasPolymathMuseForUltimate(character: Character): boolean {
    const className = getClassNameById(character.classId);
    if (className !== 'Bard') return false;

    // Check if Polymath muse is selected
    // B725: l'id nei dati e' `muse_polymath` (museMatches accetta anche lo slug nudo)
    return museMatches(character.classSpecializationId, 'polymath');
}
