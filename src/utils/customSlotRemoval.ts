/**
 * Explicit removal of a Custom Feat Choice slot (CustomSlotsModal "Remove"): the slot goes away AND so does the feat
 * that sits in it (user decision N1). It is never applied because of the level: the builder invariant
 * (nothing is deleted when the level goes down) is untouched, only this explicit action removes the feat.
 */
import type { Character, CharacterFeat } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { getCharacterFeatSlots } from './levelingSchedule';
import { isClassArchetypeDedicationGrant } from './classArchetypeDedication';
import { occupiesFeatSlot } from './featSlotUsage';
import { grantsLeavingWith } from './grantOwnership';
import { reconcileCraftingChoices } from './alchemicalCraftingFormulas';
import {
    isArchetypeDedication, isArchetypeEntryFeat, removeDedicationAndArchetypeFeats,
    reconcileDedicationTracking, removeSingleDedicationEntry, updateDedicationTrackingOnRemove,
} from './archetypeDedication';

/**
 * Index (in `character.feats`) of the feat that occupies the extra slot `extraIndex` of `character.extraFeatSlots`,
 * or -1 when the slot is empty. Mirrors how the level plan assigns feats to slots (levelSections): the feats of the
 * slot type at that level, in stored order; the custom slots come after the standard ones of the same type/level.
 */
export function findFeatInExtraSlot(character: Character, extraIndex: number): number {
    const extras = character.extraFeatSlots ?? [];
    const slot = extras[extraIndex];
    if (!slot) return -1;
    const standardCount = getCharacterFeatSlots(character, false)
        .filter(s => s.type === slot.type && s.level === slot.level).length;
    const earlierExtras = extras.slice(0, extraIndex).filter(s => s.type === slot.type && s.level === slot.level).length;
    const slotIndex = standardCount + earlierExtras;

    const candidates = character.feats
        .map((f, i) => ({ f, i }))
        .filter(({ f }) => {
            if (f.level !== slot.level) return false;
            if (f.source === 'heritage') return false;
            if (!occupiesFeatSlot(f)) return false;
            if (f.slotType === slot.type) return true;
            return !f.slotType && f.source === slot.type;
        })
        .sort((a, b) => Number(isClassArchetypeDedicationGrant(b.f.grantedBy)) - Number(isClassArchetypeDedicationGrant(a.f.grantedBy)));
    // A feat picked through a Custom slot is marked (`customSlot`): it belongs to the slot even when a standard slot of the same
    // type/level is free and the level plan displays it there (user decision: removing the slot always removes its feat)
    const marked = candidates.filter(({ f }) => f.customSlot);
    if (marked[earlierExtras]) return marked[earlierExtras].i;
    // Feats stored before the marker existed: positional, as the level plan assigns them
    const positional = candidates[slotIndex];
    // A marked feat that was not matched above belongs to another custom slot
    return positional && !positional.f.customSlot ? positional.i : -1;
}

/** Character without the extra slot `extraIndex` and without the feat inside it (and the bonus feats that feat granted). Not recalculated. */
export function removeExtraFeatSlot(character: Character, extraIndex: number): Character {
    const next = withoutExtraSlot(character, extraIndex);
    return next.feats === character.feats ? next : reconcileCraftingChoices(character, next);
}

function withoutExtraSlot(character: Character, extraIndex: number): Character {
    const extras = character.extraFeatSlots ?? [];
    if (!extras[extraIndex]) return character;
    const nextExtras = extras.filter((_, j) => j !== extraIndex);
    const featIdx = findFeatInExtraSlot(character, extraIndex);
    const base: Character = { ...character };
    if (nextExtras.length) base.extraFeatSlots = nextExtras; else delete base.extraFeatSlots;
    if (featIdx < 0) return base;

    const entry: CharacterFeat = character.feats[featIdx];
    const def = getFeatById(entry.featId);

    // A Dedication (or item-archetype entry feat) takes the whole archetype with it, as removing it from the Feats list does
    if (def && (isArchetypeDedication(def) || isArchetypeEntryFeat(def))) {
        // A Dedication that is also granted (Eldritch Trickster) and stored twice: only this copy goes
        const single = removeSingleDedicationEntry(base, entry.featId, featIdx);
        if (single) return single;
        const kept = { ...base, feats: base.feats.filter((_, i) => i !== featIdx) };
        const result = removeDedicationAndArchetypeFeats(kept, def.id);
        return reconcileDedicationTracking(updateDedicationTrackingOnRemove(result.character, def.id));
    }

    const leaving = new Set([entry, ...grantsLeavingWith(base.feats, [entry])]);
    const feats = base.feats.filter(f => !leaving.has(f));
    return reconcileDedicationTracking(updateDedicationTrackingOnRemove({ ...base, feats }, entry.featId));
}
