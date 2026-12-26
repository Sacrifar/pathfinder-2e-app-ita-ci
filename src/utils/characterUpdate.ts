/**
 * The save sequence of the sheet page. Every edit goes through it, on the page and on the certification bench
 * (docs/certificazione/progetto-banco.md, §2.2).
 */
import type { Character } from '../types';
import { reconcileDedicationTracking } from './archetypeDedication';
import { isBlankCharacter } from './blankCharacter';
import { recalculateCharacter } from './characterRecalculator';
import { getCharacter, sameCharacterContent, upsertCharacter } from './characterStorage';
import { withLegacyInstanceIds } from './equipmentInstance';
import { updateSpellSlotsForLevel } from './spellcastingInitializer';
import { canSavePreparedCharacter } from './customPack';
import { prepareStoredCharacter } from './prepareStoredCharacter';

/** Call after refreshing all three libraries. A silent save cannot publish the local view. */
export function openStoredSheet(stored: Character): Character {
    const prepared = prepareStoredCharacter(stored);
    if (sameCharacterContent(stored, prepared)) return prepared;
    let snapshot = { ...prepared, updatedAt: stored.updatedAt };
    if (!canSavePreparedCharacter(stored)) {
        // Even an incomplete view can safely pin the old inventory keys.
        if (!Array.isArray(stored.equipment) || !stored.equipment.every(Boolean)) return prepared;
        const equipment = withLegacyInstanceIds(stored.equipment);
        if (equipment === stored.equipment) return prepared;
        snapshot = { ...stored, equipment };
    }
    upsertCharacter(snapshot, { silent: true, immediate: true });
    return prepared;
}

/** What an edited sheet becomes before it is stored (no storage access) */
export function prepareCharacterUpdate(updated: Character): Character {
    // ALWAYS recalculate character on any update to ensure saves, perception, and HP are correct
    // This handles level ups, feat additions, and any other changes
    // The dedication tracking is derived from the feats: keep it in line whatever changed them
    const recalculated = recalculateCharacter(reconcileDedicationTracking(updated));
    // Update spell slots when level changes for spellcaster classes
    return updateSpellSlotsForLevel(recalculated);
}

/** A missing definition can change the local view even before the player edits it.
 * In that case carry only the actual edits back to the full snapshot. Keep arrays
 * atomic (including removals) and distinguish current HP from the derived maximum. */
export function editedSnapshot(updated: Character): Character {
    const stored = getCharacter(updated.id);
    if (!stored || canSavePreparedCharacter(stored) || canSavePreparedCharacter(updated)) return updated;
    const before = prepareStoredCharacter(stored);
    const result = { ...updated };
    for (const key of Object.keys(before) as (keyof Character)[]) {
        // Unequipping a missing armor also clears the saved bonus, even when the view already showed zero.
        if (key === 'armorClass' && before.equippedArmor !== updated.equippedArmor) continue;
        if (JSON.stringify(before[key]) !== JSON.stringify(updated[key])) continue;
        if (key in stored) Object.assign(result, { [key]: stored[key] });
        else delete result[key];
    }
    if (stored.hitPoints && before.hitPoints.max === updated.hitPoints.max) {
        result.hitPoints = { ...result.hitPoints, max: stored.hitPoints.max };
    }
    return result;
}

/** Prepares an edited sheet, stores it and returns the character the sheet must show */
export function commitCharacterUpdate(updated: Character): Character {
    const recalculated = prepareCharacterUpdate(updated);

    // Persist (debounced; cache is updated immediately). The stored copy carries the bumped updatedAt:
    // keep the state in line with it, so a later "newer copy in storage" check only fires for outside changes.
    // Don't persist a still-blank new character (nothing chosen yet)
    if (!getCharacter(recalculated.id) && isBlankCharacter(recalculated)) return recalculated;

    const stored = upsertCharacter(editedSnapshot(recalculated));
    return stored.updatedAt === recalculated.updatedAt ? recalculated : { ...recalculated, updatedAt: stored.updatedAt };
}
