/**
 * Dual Class: what the second class's class modal changed on its view, written back to the character (ClassModalHost).
 * The generic write-back (`applySecondaryClassModalUpdate`) keeps both specializations as the character's own; but a modal that lets
 * the player choose the specialization itself (the Rogue's Racket, offered when none is chosen yet) changes the view's
 * `classSpecializationId`, which on the view is the second class's: it goes to `secondaryClassSpecializationId`.
 */
import type { Character } from '../types';
import { applySecondaryClassModalUpdate, secondaryClassModalView } from './secondaryClassView';
import { applySecondaryClassSpecializationSelection } from './characterSelections';

export function applySecondaryClassModalChange(character: Character, updatedView: Character): Character {
    const before = secondaryClassModalView(character);
    const next = applySecondaryClassModalUpdate(character, updatedView);
    const picked = updatedView.classSpecializationId;
    if (!before || picked === before.classSpecializationId || typeof picked !== 'string') return next;
    return applySecondaryClassSpecializationSelection(next, picked);
}
