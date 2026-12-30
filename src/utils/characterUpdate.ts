/**
 * The save sequence of the sheet page. Every edit goes through it, on the page and on the certification bench
 * (docs/certificazione/progetto-banco.md, §2.2).
 */
import { migrateStoredInventory, type Character } from '../types/character';
import { reconcileDedicationTracking } from './archetypeDedication';
import { isBlankCharacter } from './blankCharacter';
import { recalculateCharacter } from './characterRecalculator';
import { getCharacter, getLatestCharacter, mergeSheetChanges, sameCharacterContent, upsertCharacter } from './characterStorage';
import { updateSpellSlotsForLevel } from './spellcastingInitializer';
import { canSavePreparedCharacter } from './customPack';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getMaxHpBeforeDrained } from './recalcDefenses';
import { settleHitPoints } from './drainedHitPoints';
import { migrateInventoryChoices } from './featChoiceMigration';
import { canonical } from './syncBases';

/** Keep the full sheet's numbers and grants. Only normalize the original inventory and its references. */
function inventorySnapshot(stored: Character): Character {
    if (!Array.isArray(stored.equipment) || !stored.equipment.every(item => typeof item?.id === 'string')) return stored;
    const snapshot = { ...stored };
    migrateStoredInventory(snapshot);
    return migrateInventoryChoices(snapshot);
}

/** Only on opening or a library change. For adoption alone use prepareStoredCharacter. */
export function openStoredSheet(stored: Character): Character {
    const prepared = prepareStoredCharacter(stored);
    const snapshot = canSavePreparedCharacter(stored)
        ? { ...prepared, updatedAt: stored.updatedAt } : inventorySnapshot(stored);
    if (!sameCharacterContent(stored, snapshot)) upsertCharacter(snapshot, { silent: true, immediate: true });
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

/** Keep two independent level histories. The local maximum can also be higher (a missing penalty). */
function editedHitPoints(saved: Character['hitPoints'], before: Character, updated: Character): Character['hitPoints'] {
    const from = before.hitPoints;
    const to = updated.hitPoints;
    if (!saved.max) return to;
    // A manual maximum masks the difference between the two calculated bases.
    // Carry that difference through edits until the player returns to automatic HP.
    const missing = from.calculatedMax === undefined ? saved.max - from.max
        : (saved.calculatedMax ?? from.calculatedMax) - from.calculatedMax;
    if (!missing && saved.max === from.max) return to;

    const paid = from.drainedValue ?? 0;
    // Older versions used a level entry for the missing definition. Don't carry it
    // across a level change on the full pool (e.g. 28/40 locally but 35/47 saved).
    if (!saved.dormantView && saved.dormantCurrent === saved.current && saved.dormantLower?.length === 1
        && saved.dormantLower[0].upTo === getMaxHpBeforeDrained(before) && saved.dormantLower[0].hp === from.current) {
        saved = { ...saved, dormantCurrent: undefined, dormantLower: undefined, dormantDrained: undefined };
    }
    const drained = to.drainedValue ?? 0;
    let full = saved;
    let shown = from.current;
    const baseMax = getMaxHpBeforeDrained(updated);
    const cost = baseMax - to.max;
    if (from.max !== to.max || paid !== drained || before.level !== updated.level || from.maxOverride !== to.maxOverride) {
        // Settle the build/condition on both pools first. Only the remaining difference
        // is a play edit (e.g. the healing after Drained decreases during a rest).
        const oldCost = getMaxHpBeforeDrained(before) - from.max;
        const facts = { drained, level: updated.level, lostAt: (value: number) => value === drained ? cost : oldCost };
        // At the minimum of 1 HP the visible maximum need not move at all on gaining Drained.
        const fullBase = to.maxOverride ?? (paid !== drained ? saved.max + oldCost : baseMax + missing);
        shown = settleHitPoints(from, { ...facts, baseMax }).current;
        full = { ...saved, ...settleHitPoints({ ...saved, drainedValue: paid }, { ...facts, baseMax: fullBase }) };
    }

    const delta = to.current - shown;
    const current = delta && to.current === 0 ? 0 : Math.max(0, Math.min(full.max, full.current + delta));
    // A play edit invalidates parked level HP in the full pool too. Temporary HP
    // and their sources are common to both pools and stay on the outer object.
    const history = delta ? undefined : full;
    return {
        ...to, current, max: full.max, dormantShown: history?.dormantShown, dormantFull: history?.dormantFull,
        dormantCurrent: history?.dormantCurrent, dormantDrained: history?.dormantDrained, dormantLower: history?.dormantLower,
        ...(to.calculatedMax !== undefined && { calculatedMax: to.calculatedMax + missing }),
        // Even with the same manual maximum, the two pools can hide different HP.
        dormantView: {
            ...settleHitPoints(to, { baseMax, level: updated.level, drained, lostAt: () => cost }),
            fullCurrent: current, fullMax: full.max,
        },
    };
}

/** A missing definition can change the local view even before the player edits it.
 * In that case carry only the actual edits back to the full snapshot. Keep arrays
 * atomic (including removals) and distinguish current HP from the derived maximum. */
export function editedSnapshot(updated: Character): Character {
    const stored = getCharacter(updated.id);
    if (!stored || canSavePreparedCharacter(stored) || canSavePreparedCharacter(updated)) return updated;
    // Adoption alone does not write. The first gesture, gift or sale can still encounter an unsplit stack here.
    const baseline = inventorySnapshot(stored);
    // Redelivery of an acknowledged gift passes the stored object itself, with no edits.
    // Return the normalized copy so saveSessionCharacter still prepares the local view.
    if (updated === stored) return baseline;
    const before = prepareStoredCharacter(stored);
    const result = { ...updated };
    for (const key of Object.keys(before) as (keyof Character)[]) {
        // Unequipping a missing armor also clears the saved bonus, even when the view already showed zero.
        if (key === 'armorClass' && before.equippedArmor !== updated.equippedArmor) continue;
        if (JSON.stringify(before[key]) !== JSON.stringify(updated[key])) continue;
        if (key in baseline) Object.assign(result, { [key]: baseline[key] });
        else delete result[key];
    }
    if (stored.hitPoints && result.hitPoints !== stored.hitPoints) {
        result.hitPoints = editedHitPoints(stored.hitPoints, before, updated);
    }
    return result;
}

// Called only after combining two snapshots, outside the ordinary save path.
// As on opening, never persist the reduced view of a missing custom pack.
export function recalculateMergedSnapshot(merged: Character): Character {
    return canSavePreparedCharacter(merged) ? updateSpellSlotsForLevel(prepareStoredCharacter(merged)) : merged;
}

/** Compare the same inventory identities on the base and the two devices.
 * Replay a build change from the original HP pool. Only discard an HP
 * difference if recalculation alone reproduces it (including injuries). */
export function deviceInputs(base: Character, older: Character, newer: Character) {
    const original = base.equipment?.some(item => !item.instanceId) ? inventorySnapshot(structuredClone(base)) : base;
    const inputs = (next: Character) => {
        const row = next.equipment?.some(item => !item.instanceId) ? inventorySnapshot(structuredClone(next)) : next;
        if (!base.hitPoints || !row.hitPoints || base.hitPoints.max === row.hitPoints.max ||
            base.hitPoints.maxOverride !== row.hitPoints.maxOverride || !canSavePreparedCharacter(row)) return row;
        const fromBase = { ...row, hitPoints: base.hitPoints };
        const expected = recalculateCharacter(fromBase).hitPoints;
        return canonical(expected) === canonical(row.hitPoints) ? fromBase : row;
    };
    return { original, edit: inputs(older), latest: inputs(newer) };
}

/** Prepares an edited sheet, stores it and returns the character the sheet must show */
export function commitCharacterUpdate(updated: Character): Character;
export function commitCharacterUpdate(updated: Character, base: Character | undefined, source?: 'automatic'): Character | undefined;
export function commitCharacterUpdate(updated: Character, base?: Character, source?: 'automatic'): Character | undefined {
    const automatic = source === 'automatic';
    if (base) {
        const latest = getLatestCharacter(updated.id);
        if (latest !== base && (!latest || !sameCharacterContent(base, latest))) {
            // Compare like with like: the player saw the prepared sheet, even
            // when missing definitions hid part of the stored character.
            const view = latest && prepareStoredCharacter(latest);
            const merged = mergeSheetChanges(prepareStoredCharacter(base), updated, view, automatic);
            if (!merged || merged === view) return view;
            updated = merged;
        }
    }
    const recalculated = prepareCharacterUpdate(updated);

    // Persist (debounced; cache is updated immediately). The stored copy carries the bumped updatedAt:
    // keep the state in line with it, so a later "newer copy in storage" check only fires for outside changes.
    // Don't persist a still-blank new character (nothing chosen yet)
    if (!getCharacter(recalculated.id) && isBlankCharacter(recalculated)) return recalculated;

    const snapshot = editedSnapshot(recalculated);
    const stored = upsertCharacter(snapshot, { sheetEdit: base && { automatic, recalculate: recalculateMergedSnapshot } });
    if (snapshot !== recalculated) return prepareStoredCharacter(stored);
    return stored.updatedAt === recalculated.updatedAt ? recalculated : { ...recalculated, updatedAt: stored.updatedAt };
}
