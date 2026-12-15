import { Character, CharacterFeat } from '../types';
import { LoadedFeat, getSpells, getFeatById as findFeat } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { initializeArchetypeSpellcasting } from './spellcastingInitializer';
import { updateDedicationTrackingOnAdd, updateDedicationTrackingOnRemove, reconcileDedicationTracking } from './archetypeDedication';
import { parseGrantedItems } from './featChoiceParsing';
import { occupiesFeatSlot } from './featSlotUsage';
import { isSpecializationGrantTag } from './grantTags';
import { isGrantedFeatEntry } from './backgroundItemFeats';
import { isRepeatableFeat } from './repeatableFeat';
import { canonicalFeatId as canonId } from './backgroundOwnEntry';
import { applyGrantedFeats, featAliases, planGrantedFeatRemoval, withGrantParent, type FeatGrant } from './grantOwnership';

// Shared with Dedication removal, which must not import the selection / recalculation pipeline.
export { applyGrantedFeats, collectGrantedFeats, grantedChoiceFlag, planGrantedFeatRemoval } from './grantOwnership';

export interface FeatSelection {
    feat: LoadedFeat;
    source: CharacterFeat['source'];
    slotType: CharacterFeat['slotType'];
    level: number;
    choices?: Record<string, string>;
    grantedItems?: FeatGrant[];
    /** Marks the entry as picked through a heritage ChoiceSet (Versatile Human, Ancient Elf): the heritage id. */
    grantedBy?: string;
    /** The feat is picked in a Custom Feat Choice slot: stored so the slot's removal removes the feat too. */
    customSlot?: boolean;
    /** Index in `character.feats` of the entry the picker was opened on: the pick replaces that one, whatever slot it sits in */
    replaceIndex?: number;
}

/**
 * Sheets saved before each source gave its own copy of a repeatable feat: adds the copies the grant was skipped for. Only where
 * another copy is on the sheet (the old reason to skip) and for feats the player picked, whose grants were applied then (not
 * the ones an origin, a specialization or another feat gave). Adds only, whatever the level; a second run finds nothing.
 * Same object when nothing is missing.
 */
export function addMissingRepeatableGrants(character: Character): Character {
    // feats-grezzo: completa le concessioni salvate, anche sopra il livello (come alla scelta del talento)
    let feats = character.feats || [];
    const parents = feats.filter(f => !f.grantedBy || f.grantedBy === character.heritageId);
    const counted = new Set<CharacterFeat>(); // grants already matched to a parent
    for (const parent of parents) {
        const def = findFeat(parent.featId);
        const grants = def ? parseGrantedItems(def) : [];
        if (!def || grants.length === 0) continue;
        const isGrantOfDef = (f: CharacterFeat) => f.source === 'bonus' && !!f.grantedBy && (f.grantedBy === def.id || f.grantedBy === def.rawId);
        const others = feats.filter(f => f !== parent && !isGrantOfDef(f));
        const skipped = applyGrantedFeats(character, [parent, ...others], def, grants, parent.choiceMap, parent.level, parent.slotType, undefined, parent.planChoiceId)
            .filter(f => isGrantOfDef(f) && !others.includes(f))
            .filter(f => {
                const target = findFeat(f.featId);
                return !!target && isRepeatableFeat(target) && others.some(o => canonId(o.featId) === target.id);
            });
        // A copy at the level of another take of this feat is that take's
        const otherTakes = new Set(parents.filter(p => p !== parent && p.level !== parent.level && canonId(p.featId) === def.id).map(p => p.level));
        const held = feats.filter(f => isGrantOfDef(f) && !counted.has(f) && !otherTakes.has(f.level));
        const missing = skipped.filter(copy => {
            const i = held.findIndex(f => canonId(f.featId) === canonId(copy.featId));
            if (i < 0) return true;
            counted.add(held.splice(i, 1)[0]);
            return false;
        });
        missing.forEach(f => counted.add(f));
        if (missing.length > 0) feats = [...feats, ...missing];
    }
    return feats === character.feats ? character : { ...character, feats };
}

/**
 * Adds a selected feat to the character: merges new choices into a feat already owned, otherwise replaces
 * the feat in the same slot (source + level + slotType, Nth slot = slotIndex) or appends it. Adds granted bonus
 * feats, drops the ones granted by the replaced feat, updates dedication tracking, recalculates, and adds
 * spells picked as feat choices to knownSpells.
 * Returns null when the slot holds a feat granted by a class specialization (it cannot be replaced).
 */
/** A feat a class specialization grants (Empiricism's That's Odd, a Bard muse feat...) or a free bonus grant (Lengthy Diversion, Order Explorer's feat) is extra: it never occupies a feat slot. */
const usesSlot = occupiesFeatSlot;

/**
 * Picker type of the sheet (CharacterSheetPage `selectionType`) → slot type it fills. ONE map for picking, removing and clearing
 * a slot ('secondClassFeat': a class feat slot of the Dual Class second class).
 */
export const FEAT_PICKER_SLOT: Readonly<Record<string, NonNullable<CharacterFeat['slotType']>>> = {
    archetypeFeat: 'archetype', ancestryFeat: 'ancestry', classFeat: 'class', secondClassFeat: 'secondClass', skillFeat: 'skill', generalFeat: 'general',
};

/**
 * Index in `character.feats` of the feat that occupies the open slot (Nth feat of that slot type and level, N = slotIndex),
 * the same one `applyFeatSelection` replaces; undefined when the slot is empty. Lets the picker leave it out of the
 * prerequisite view (picking another feat replaces it, so it cannot satisfy a prerequisite of the new feat).
 */
export function findOpenSlotFeatIndex(
    character: Character,
    slotType: CharacterFeat['slotType'] | undefined,
    level: number,
    slotIndex: number,
): number | undefined {
    if (!slotType) return undefined;
    const idxs = character.feats
        .map((f, i) => (f.level === level && f.slotType === slotType && usesSlot(f) ? i : -1))
        .filter(i => i >= 0);
    return idxs[slotIndex];
}

/** Where the picker opened on an entry of the sheet writes: that entry's level and slot type, never the current level's slot */
export interface OpenedFeatTarget {
    level: number;
    slotType: CharacterFeat['slotType'] | undefined;
    /** Picker type for the slot type; undefined when no picker fills it (the caller goes by the feat's category) */
    pickerType: string | undefined;
    /** Position among the feats of the same slot type and level (0 when the entry takes no slot) */
    slotIndex: number;
}

export function openedFeatTarget(character: Character, entryIndex: number): OpenedFeatTarget | undefined {
    const entry = character.feats[entryIndex];
    if (!entry) return undefined;
    const pickerType = Object.keys(FEAT_PICKER_SLOT).find(key => FEAT_PICKER_SLOT[key] === (entry.slotType ?? entry.source));
    const sameSlot = character.feats.filter(f => f.level === entry.level && f.slotType === entry.slotType && usesSlot(f));
    return { level: entry.level, slotType: entry.slotType, pickerType, slotIndex: Math.max(0, sameSlot.indexOf(entry)) };
}

/**
 * True when the picker cannot swap the entry: a granted feat follows its source, the heritage's pick is changed from the
 * heritage's own row and an impulse from the impulse browser.
 */
export function isLockedFeatEntry(character: Character, entry: CharacterFeat): boolean {
    return entry.source === 'heritage' || entry.slotType === 'impulse' || isGrantedFeatEntry(character, entry);
}

export function applyFeatSelection(character: Character, selection: FeatSelection, slotIndex: number): Character | null {
    const { feat, source, slotType, level: targetLevel, choices, grantedItems, grantedBy, customSlot, replaceIndex } = selection;

    const newFeat: CharacterFeat = {
        featId: feat.rawId || feat.id, // Use Foundry UUID (rawId) for registry lookups
        level: targetLevel,
        source: source,
        slotType: slotType,
        choices: choices ? Object.values(choices) : undefined,
        choiceMap: choices, // Store the full choice map for resolving dynamic references
        ...(grantedBy ? { grantedBy } : {}),
        ...(customSlot ? { customSlot: true } : {}),
    };

    console.log('[handleSelectFeat] Creating new feat:', {
        name: feat.name,
        id: feat.id,
        rawId: feat.rawId,
        featId: newFeat.featId,
        level: targetLevel,
        source: source,
        slotType: slotType,
        choices: choices,
        choiceKeys: choices ? Object.keys(choices) : [],
        choiceValues: newFeat.choices,
    });

    // Check if we're updating an existing feat with the same featId (for pending choices scenario)
    // This happens when user makes additional choices for a feat they already own
    const repeatable = isRepeatableFeat(feat);
    const existingSameFeatIndex = grantedBy ? -1 : character.feats.findIndex(f =>
        (f.featId === newFeat.featId || f.featId === feat.id || f.featId === feat.rawId) &&
        (!repeatable || (f.level === targetLevel && f.source === source && f.slotType === slotType))
    );

    let updatedFeats: CharacterFeat[];
    let replacedFeatId: string | undefined;

    if (replaceIndex === undefined && existingSameFeatIndex >= 0 && choices) {
        // We're updating an existing feat with new choices - merge the choices
        const existingFeat = character.feats[existingSameFeatIndex];
        console.log('[handleSelectFeat] Updating existing feat with new choices:', {
            featName: feat.name,
            existingChoices: existingFeat.choiceMap,
            newChoices: choices,
        });

        // Merge the choiceMaps (new choices overwrite/add to existing ones)
        const mergedChoiceMap = {
            ...(existingFeat.choiceMap || {}),
            ...choices,
        };

        // Convert merged choiceMap back to choices array
        const mergedChoices = Object.values(mergedChoiceMap);

        updatedFeats = [...character.feats];
        updatedFeats[existingSameFeatIndex] = {
            ...existingFeat,
            choices: mergedChoices,
            choiceMap: mergedChoiceMap,
        };

        console.log('[handleSelectFeat] Merged choices:', {
            mergedChoiceMap,
            mergedChoices,
        });
    } else {
        // Normal behavior: replace existing feat of same source, level, and slotType, or add new
        // Note: Kineticist level 1 impulses are handled by the dedicated KineticistImpulseBrowser
        const matchingFeats = character.feats.filter(
            f => f.source === source && f.level === targetLevel && f.slotType === slotType && usesSlot(f)
        );

        // Normal behavior: replace existing feat of same source, level, and slotType
        if (matchingFeats.length === 0 && replaceIndex === undefined) {
            // No matching feats - add new
            updatedFeats = [...character.feats, newFeat];
        } else {
            // Check if the existing feat was granted by a specialization (e.g., Bard Muse feat)
            // Replace the Nth matching feat (N = slot index within the level), append if fewer exist
            const matchingIdxs = character.feats
                .map((f, i) => (f.source === source && f.level === targetLevel && f.slotType === slotType && usesSlot(f) ? i : -1))
                .filter(i => i >= 0);
            const existingIndex = replaceIndex ?? matchingIdxs[slotIndex] ?? -1;
            const existingFeat = existingIndex >= 0 ? character.feats[existingIndex] : undefined;

            // If the feat was granted by a specialization, it cannot be replaced
            if (isSpecializationGrantTag(existingFeat?.grantedBy)) {
                console.warn('[handleSelectFeat] Cannot replace feat granted by specialization:', existingFeat);
                return null; // Prevent the feat replacement
            }

            if (!existingFeat) {
                updatedFeats = [...character.feats, newFeat];
            } else {
                replacedFeatId = existingFeat.featId;
                updatedFeats = [...character.feats];
                const sameFeat = featAliases(existingFeat.featId).includes(feat.id);
                updatedFeats[existingIndex] = sameFeat && !choices
                    ? { ...existingFeat, ...newFeat, choices: existingFeat.choices, choiceMap: existingFeat.choiceMap }
                    : { ...newFeat, ...(existingFeat.planChoiceId ? { planChoiceId: existingFeat.planChoiceId } : {}) };
            }
        }
    }

    // Granted feats: drop the ones of the replaced feat, (re)apply the ones of this feat
    const selectedEntry = replaceIndex !== undefined ? updatedFeats[replaceIndex]
        : updatedFeats.filter(f => f.level === targetLevel && f.source === source && f.slotType === slotType && usesSlot(f))[slotIndex];
    const currentChoices = choices || (selectedEntry && featAliases(selectedEntry.featId).includes(feat.id) ? selectedEntry.choiceMap : undefined);
    updatedFeats = applyGrantedFeats(character, updatedFeats, feat, grantedItems, currentChoices, targetLevel, slotType, replacedFeatId, selectedEntry?.planChoiceId);

    // Update archetype dedication tracking
    let updatedCharacter: Character = {
        ...character,
        feats: updatedFeats,
    };

    // Handle removal of replaced feat
    if (replacedFeatId) {
        updatedCharacter = updateDedicationTrackingOnRemove(updatedCharacter, replacedFeatId);
    }

    // Handle addition of new feat
    updatedCharacter = updateDedicationTrackingOnAdd(updatedCharacter, feat, targetLevel);
    // Dedications that the feat grants (Multitalented) are tracked too
    updatedCharacter = reconcileDedicationTracking(updatedCharacter);

    // Recalculate ALL character data to ensure clean state
    // This properly handles feat replacement by only applying effects from active feats
    updatedCharacter = recalculateCharacter(updatedCharacter);

    // Handle spell choices (like Arcane Tattoos)
    // Spells from feat choices need to be added to knownSpells
    let updatedKnownSpells = [...(updatedCharacter.spellcasting?.knownSpells ?? character.spellcasting?.knownSpells ?? [])];
    let hasSpellChoices = false;

    if (choices && Object.keys(choices).length > 0) {
        // Validate spell IDs against the actual spell database
        const allSpells = getSpells();
        const validSpellIds = new Set(allSpells.map(s => s.id.toLowerCase()));

        // Check if any of the choices are actual spells (validate against spell database)
        const spellChoices = Object.values(choices).filter(v => {
            const normalizedId = v.toLowerCase().replace(/\s+/g, '-');
            return v.includes('-') && validSpellIds.has(normalizedId);
        });

        if (spellChoices.length > 0) {
            hasSpellChoices = true;
            // Add spell slugs to knownSpells if not already present
            const added = [...new Set(spellChoices.map(v => v.toLowerCase().replace(/\s+/g, '-')))]
                .filter(slug => !updatedKnownSpells.includes(slug));
            updatedKnownSpells = [...updatedKnownSpells, ...added];
        }
    }

    // Initialize spellcasting if needed (for innate spells from feats like Arcane Tattoos)
    if (hasSpellChoices && !updatedCharacter.spellcasting) {
        updatedCharacter.spellcasting = {
            tradition: 'arcane', // Default for Arcane Tattoos
            spellcastingType: 'spontaneous',
            keyAbility: 'int',
            proficiency: 'untrained',
            spellSlots: {},
            knownSpells: updatedKnownSpells,
        };
    } else if (updatedCharacter.spellcasting) {
        updatedCharacter = { ...updatedCharacter, spellcasting: { ...updatedCharacter.spellcasting, knownSpells: updatedKnownSpells } };
    }

    // Handle archetype spellcasting (for devotion spells from archetype dedications)
    // This must be after recalculateCharacter and after innate spell handling
    updatedCharacter = initializeArchetypeSpellcasting(updatedCharacter);
    return updatedCharacter;
}

/**
 * Adds a feat whose innate spells were just chosen (e.g. Evolved Spellhorn), replacing the feat in the same slot.
 * Returns null when that slot holds a feat granted by a class specialization.
 */
export function applyFeatInnateSpellSelection(
    character: Character,
    pending: FeatSelection,
    spellChoiceMap: Record<string, string>
): Character | null {
    const { feat, source, slotType, level, choices, grantedItems } = pending;
    // Merge the spell choice map with existing choices
    const mergedChoices = { ...(choices || {}), ...spellChoiceMap };

    const newFeat: CharacterFeat = {
        featId: feat.rawId || feat.id, // Use Foundry UUID (rawId) for registry lookups
        level,
        source,
        slotType,
        choices: Object.values(mergedChoices),
        choiceMap: mergedChoices,
    };

    console.log('[handleApplyFeatInnateSpells] Creating feat with spell choices:', {
        name: feat.name,
        id: feat.id,
        level,
        source,
        slotType,
        choiceMap: mergedChoices,
    });

    // Replace existing feat or add new
    const matchingFeats = character.feats.filter(
        f => f.source === source && f.level === level && f.slotType === slotType && usesSlot(f)
    );

    let updatedFeats: CharacterFeat[];
    let replacedFeatId: string | undefined;

    if (matchingFeats.length === 0) {
        updatedFeats = [...character.feats, newFeat];
    } else {
        const existingIndex = character.feats.findIndex(
            f => f.source === source && f.level === level && f.slotType === slotType && usesSlot(f)
        );
        const existingFeat = character.feats[existingIndex];

        if (isSpecializationGrantTag(existingFeat?.grantedBy)) {
            console.warn('[handleApplyFeatInnateSpells] Cannot replace feat granted by specialization');
            return null;
        }

        replacedFeatId = existingFeat.featId;
        updatedFeats = [...character.feats];
        updatedFeats[existingIndex] = newFeat;
    }

    updatedFeats = applyGrantedFeats(character, updatedFeats, feat, grantedItems, mergedChoices, level, slotType, replacedFeatId);

    let updatedCharacter: Character = {
        ...character,
        feats: updatedFeats,
    };

    if (replacedFeatId) {
        updatedCharacter = updateDedicationTrackingOnRemove(updatedCharacter, replacedFeatId);
    }

    updatedCharacter = updateDedicationTrackingOnAdd(updatedCharacter, feat, level);
    updatedCharacter = reconcileDedicationTracking(updatedCharacter);
    updatedCharacter = recalculateCharacter(updatedCharacter);
    return updatedCharacter;
}

/**
 * The entries "Clear" takes: the feats in slots of `slotType` that its picker can change. Free grants (Lengthy Diversion, Order
 * Explorer's feat...) occupy no slot (B599); the heritage's entries and an imposed class archetype Dedication are locked.
 */
export function clearableSlotFeats(character: Character, slotType: CharacterFeat['slotType']): CharacterFeat[] {
    return (character.feats || []).filter(f => f.slotType === slotType && usesSlot(f) && !isLockedFeatEntry(character, f));
}

/**
 * Removes the `clearableSlotFeats` of `slotType` (all levels) plus the bonus feats they granted: the "Clear" button of a
 * feat picker. The dedication tracking follows the remaining feats, so the picker stops offering the feats of an archetype
 * whose Dedication went with the slot. Returns null when there is nothing to clear.
 */
export function clearFeatSlotType(character: Character, slotType: CharacterFeat['slotType']): Character | null {
    const slotFeats = clearableSlotFeats(character, slotType);
    if (slotFeats.length === 0) return null;
    return recalculateCharacter(withoutFeatEntries(character, slotFeats));
}

/** Remove the selected entries and their descendants, retaining grants shared with surviving parents. */
export function withoutFeatEntries(character: Character, slotFeats: CharacterFeat[]): Character {
    const { removed, reparent } = planGrantedFeatRemoval(character, slotFeats);
    return reconcileDedicationTracking({
        ...character,
        // A feat also granted by a parent that stays is kept and handed over to that parent: same grantedBy, level, slot and
        // choice link a new grant of that parent would get (B611), so it follows the parent's level and plan choices
        feats: character.feats
            .filter(f => !slotFeats.includes(f) && !removed.includes(f))
            .map(f => {
                const to = reparent.get(f);
                return to ? withGrantParent(f, to) : f;
            }),
    });
}
