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
import { getMaxHpBeforeDrained } from './recalcDefenses';
import { settleHitPoints } from './drainedHitPoints';

/** Only on opening or a library change. For adoption alone use prepareStoredCharacter. */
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

/** Keep the full pool and the smaller pool on screen in step, even across a reload or a gift. */
function editedHitPoints(saved: Character['hitPoints'], before: Character, updated: Character): Character['hitPoints'] {
    const from = before.hitPoints;
    const to = updated.hitPoints;
    if (!saved.max || saved.max === from.max || from.maxOverride !== to.maxOverride) return to;

    const paid = from.drainedValue ?? 0;
    const drained = to.drainedValue ?? 0;
    let full = saved;
    let shown = from.current;
    if (from.max !== to.max || paid !== drained) {
        // Settle the build/condition on both pools first. Only the remaining difference
        // is a play edit (e.g. the healing after Drained decreases during a rest).
        const oldCost = getMaxHpBeforeDrained(before) - from.max;
        const baseMax = getMaxHpBeforeDrained(updated);
        const cost = baseMax - to.max;
        const facts = { drained, level: updated.level, lostAt: (value: number) => value === drained ? cost : oldCost };
        // At the minimum of 1 HP the visible maximum need not move at all on gaining Drained.
        const fullBase = paid !== drained ? saved.max + oldCost : saved.max + to.max - from.max + cost;
        shown = settleHitPoints(from, { ...facts, baseMax }).current;
        full = { ...saved, ...settleHitPoints({ ...saved, drainedValue: paid }, { ...facts, baseMax: fullBase }) };
    }

    const delta = to.current - shown;
    const current = delta && to.current === 0 ? 0 : Math.max(0, Math.min(full.max, full.current + delta));
    // Reopening 35/40 at a maximum of 33 must show the edited 28, not clamp 35 to 33.
    // Rebuild this lower-maximum history after Drained, too, as it affects both pools.
    const remember = current < full.max && to.current < Math.min(current, to.max);
    if (!delta && (full === saved || !remember)) return {
        ...to, current: full.current, max: full.max, dormantCurrent: full.dormantCurrent,
        dormantShown: full.dormantShown, dormantLower: full.dormantLower,
        dormantDrained: full.dormantDrained, dormantFull: full.dormantFull,
    };
    return {
        ...to, current, max: full.max, dormantShown: undefined, dormantFull: undefined,
        dormantCurrent: remember ? current : undefined,
        dormantDrained: remember ? to.drainedValue : undefined,
        dormantLower: remember ? [{ upTo: getMaxHpBeforeDrained(updated), hp: to.current }] : undefined,
    };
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
    if (stored.hitPoints && result.hitPoints !== stored.hitPoints) {
        result.hitPoints = editedHitPoints(stored.hitPoints, before, updated);
    }
    // An adopted legacy inventory may still be unprepared on disk until this first edit.
    if (result.equipment === stored.equipment && Array.isArray(stored.equipment) && stored.equipment.every(Boolean)) {
        result.equipment = withLegacyInstanceIds(stored.equipment);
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
