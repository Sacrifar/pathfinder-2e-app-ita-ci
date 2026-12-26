/**
 * The save sequence of the sheet page. Every edit goes through it, on the page and on the certification bench
 * (docs/certificazione/progetto-banco.md, §2.2).
 */
import type { Character } from '../types';
import { reconcileDedicationTracking } from './archetypeDedication';
import { isBlankCharacter } from './blankCharacter';
import { recalculateCharacter } from './characterRecalculator';
import { getCharacter, upsertCharacter } from './characterStorage';
import { updateSpellSlotsForLevel } from './spellcastingInitializer';

/** What an edited sheet becomes before it is stored (no storage access) */
export function prepareCharacterUpdate(updated: Character): Character {
    // ALWAYS recalculate character on any update to ensure saves, perception, and HP are correct
    // This handles level ups, feat additions, and any other changes
    // The dedication tracking is derived from the feats: keep it in line whatever changed them
    const recalculated = recalculateCharacter(reconcileDedicationTracking(updated));
    // Update spell slots when level changes for spellcaster classes
    return updateSpellSlotsForLevel(recalculated);
}

/** Prepares an edited sheet, stores it and returns the character the sheet must show */
export function commitCharacterUpdate(updated: Character): Character {
    const recalculated = prepareCharacterUpdate(updated);

    // Persist (debounced; cache is updated immediately). The stored copy carries the bumped updatedAt:
    // keep the state in line with it, so a later "newer copy in storage" check only fires for outside changes.
    // Don't persist a still-blank new character (nothing chosen yet)
    if (!getCharacter(recalculated.id) && isBlankCharacter(recalculated)) return recalculated;

    const stored = upsertCharacter(recalculated);
    return stored.updatedAt === recalculated.updatedAt ? recalculated : { ...recalculated, updatedAt: stored.updatedAt };
}
