import { Character, CharacterFeat } from '../types';
import { FUSE_ID } from './fuseStance';
import { getFeatSkillGrantByName } from '../data/featSkillGrants';
import { LoadedFeat, getSpells, getFeatById as findFeat } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { keepReadyCantrips } from './spellListData';
import { initializeArchetypeSpellcasting } from './spellcastingInitializer';
import { reconcileCraftingChoices } from './alchemicalCraftingFormulas';
import { completeLegacyGrants, linkGrantsForRemoval, reconcileDedicationTracking } from './archetypeDedication';
import { getFeatChoiceValue, parseFeatChoices, parseGrantedItems } from './featChoiceParsing';
import { isSuspendedFeatGrant, occupiesFeatSlot } from './featSlotUsage';
import { bindCustomSlots, featsForSlots, getFeatSlotRows } from './featSlotRows';
import { isSpecializationGrantTag } from './grantTags';
import { isGrantedFeatEntry } from './backgroundItemFeats';
import { isRepeatableFeat } from './repeatableFeat';
import { canonicalFeatId as canonId } from './backgroundOwnEntry';
import { applyGrantedFeats, featAliases, planGrantedFeatRemoval, type FeatGrant } from './grantOwnership';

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
 * the ones an origin, a specialization or another feat gave). Fills empty legacy copies or adds missing ones at any level.
 * Same object when nothing is missing.
 */
export function addMissingRepeatableGrants(character: Character, includeEarlierGrants = false): Character {
    // feats-grezzo: completa le concessioni salvate, anche sopra il livello (come alla scelta del talento)
    let feats = character.feats || [];
    const parents = feats.filter(f => !f.grantedBy || f.grantedBy === character.heritageId);
    const counted = new Set<CharacterFeat>(); // grants already matched to a parent
    const additions = new Map<CharacterFeat, CharacterFeat>(); // proposed copy → parent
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
                // Old saves could skip a fixed grant because a later manual copy
                // or a suspended grant was already on the sheet.
                return !!target && others.some(o => canonId(o.featId) === target.id
                    && (isRepeatableFeat(target) || (includeEarlierGrants
                        && (isSuspendedFeatGrant(character, o) || (!o.grantedBy && o.level > parent.level)))));
            });
        // A linked copy says whose it is: its level can be another take's (a grant starting at 11th, a rank reached later).
        // Without a link, a copy at the level of another take of this feat is that take's
        const otherTakes = new Set(parents.filter(p => p !== parent && p.level !== parent.level && canonId(p.featId) === def.id).map(p => p.level));
        const isOfParent = (f: CharacterFeat) => f.choiceParentId && parent.planChoiceId ? f.choiceParentId === parent.planChoiceId : !otherTakes.has(f.level);
        const held = feats.filter(f => isGrantOfDef(f) && !counted.has(f) && isOfParent(f));
        const missing = skipped.filter(copy => {
            const i = held.findIndex(f => canonId(f.featId) === canonId(copy.featId));
            if (i < 0) return true;
            counted.add(held.splice(i, 1)[0]);
            return false;
        });
        missing.forEach(f => {
            counted.add(f);
            additions.set(f, parent);
        });
        if (missing.length > 0) feats = [...feats, ...missing];
    }
    return additions.size ? completeLegacyGrants(character, additions) : character;
}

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
    const entry = featsForSlots(character, level, slotType)[slotIndex];
    return entry ? character.feats.indexOf(entry) : undefined;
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
    const sameSlot = featsForSlots(character, entry.level, entry.slotType ?? entry.source);
    return { level: entry.level, slotType: entry.slotType, pickerType, slotIndex: Math.max(0, sameSlot.indexOf(entry)) };
}

/**
 * True when the picker cannot swap the entry: a granted feat follows its source, the heritage's pick is changed from the
 * heritage's own row and an impulse from the impulse browser.
 */
export function isLockedFeatEntry(character: Character, entry: CharacterFeat): boolean {
    return entry.source === 'heritage' || entry.slotType === 'impulse' || isGrantedFeatEntry(character, entry);
}

/** Reconfirming choices rebuilds the entry, but it is still the same copy of the same feat. */
function withInnateIdentity(previous: CharacterFeat, next: CharacterFeat): CharacterFeat {
    if ((!previous.innateOrigin && previous.innateCopy === undefined) || !featAliases(previous.featId).includes(next.featId)) return next;
    return { ...next, innateOrigin: previous.innateOrigin,
        ...(previous.innateCopy !== undefined ? { innateCopy: previous.innateCopy } : {}) };
}

/** A plan map can omit closed steps and arrive in the order the player answered. */
function selectionValues(feat: LoadedFeat, map: Record<string, string>) {
    if (feat.id === FUSE_ID) return undefined;
    const grant = getFeatSkillGrantByName(feat.name);
    if (!grant?.picksByStep) return Object.values(map);
    const own = parseFeatChoices(feat);
    const values = own.map((c, i) => getFeatChoiceValue({ choiceMap: map }, feat, c.flag, i) ?? '');
    const slots = grant.steps.reduce((n, step) => n + (step.pick?.count ?? 1), 0);
    for (let i = 0; i < slots; i++) {
        const value = getFeatChoiceValue({ choiceMap: map }, feat, `grantPick_${i}`, own.length + i);
        if (value === undefined) continue;
        while (values.length < own.length + i) values.push('');
        values.push(value);
    }
    return values;
}

/** Merge pending choices, replace the entry in the open slot or append a new pick. Rebuild grants and tracking,
 * recalculate, then add spells picked as feat choices. A granted entry cannot be replaced. */
export function applyFeatSelection(character: Character, selection: FeatSelection, slotIndex: number): Character | null {
    const { feat, source, slotType, level: targetLevel, choices, grantedItems, grantedBy, customSlot, replaceIndex } = selection;
    character = bindCustomSlots(character, targetLevel, slotType);
    const slots = character.extraFeatSlots?.filter(s => s.level === targetLevel && s.type === slotType);
    const customSlotId = replaceIndex !== undefined ? character.feats[replaceIndex]?.customSlotId
        : customSlot && slots?.length ? slots[getFeatSlotRows(character, targetLevel)
            .filter(r => r.slot.custom && r.slot.type === slotType).findIndex(r => r.slotIndex === slotIndex)]?.slotId : undefined;

    const newFeat: CharacterFeat = {
        featId: feat.rawId || feat.id, // Use Foundry UUID (rawId) for registry lookups
        level: targetLevel,
        source: source,
        slotType: slotType,
        choices: choices && selectionValues(feat, choices),
        choiceMap: choices, // Store the full choice map for resolving dynamic references
        ...(grantedBy ? { grantedBy } : {}),
        ...(customSlot || customSlotId ? { customSlot: true } : {}),
        ...(customSlotId && { customSlotId }),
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
    const existingSameFeatIndex = grantedBy ? -1 : character.feats.findIndex(f =>
        !isSuspendedFeatGrant(character, f) &&
        findFeat(f.featId) === feat && f.level === targetLevel && f.source === source && f.slotType === slotType &&
        !f.grantedBy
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

        // Fuse Stance sends the complete draft. Do not retain answers from a replaced stance.
        const mergedChoiceMap = {
            ...(feat.id === FUSE_ID ? {} : existingFeat.choiceMap),
            ...choices,
        };

        // Convert merged choiceMap back to choices array
        const mergedChoices = selectionValues(feat, mergedChoiceMap);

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
        // A heritage pick has its own row even though its entry carries slotType 'ancestry'.
        const existingIndex = replaceIndex ?? (occupiesFeatSlot(newFeat)
            ? findOpenSlotFeatIndex(character, slotType, targetLevel, slotIndex) : undefined);
        if (existingIndex === undefined) {
            updatedFeats = [...character.feats, newFeat];
        } else {
            const existingFeat = character.feats[existingIndex];
            if (!existingFeat || isGrantedFeatEntry(character, existingFeat)) return null;
            replacedFeatId = existingFeat.featId;
            updatedFeats = [...character.feats];
            const sameFeat = findFeat(existingFeat.featId) === feat;
            updatedFeats[existingIndex] = sameFeat && !choices
                ? { ...existingFeat, ...newFeat, choices: existingFeat.choices, choiceMap: existingFeat.choiceMap }
                : withInnateIdentity(existingFeat, { ...newFeat, ...(existingFeat.planChoiceId ? { planChoiceId: existingFeat.planChoiceId } : {}) });
        }
    }

    // Granted feats: drop the ones of the replaced feat, (re)apply the ones of this feat
    const selectedEntry = replaceIndex !== undefined ? updatedFeats[replaceIndex]
        : occupiesFeatSlot(newFeat) && slotType ? featsForSlots({ ...character, feats: updatedFeats }, targetLevel, slotType)[slotIndex] : undefined;
    let currentChoices = choices || (selectedEntry && featAliases(selectedEntry.featId).includes(feat.id) ? selectedEntry.choiceMap : undefined);
    // On a partial edit the untouched box wins, even when it is B. Simultaneous
    // duplicates are resolved in rule order by migrateFeatPlanChoices, as on load.
    if (choices && existingSameFeatIndex >= 0) {
        const previous = character.feats[existingSameFeatIndex];
        const parsed = parseFeatChoices(feat);
        if (parsed.some(c => c.type === 'feat' && c.optional && c.distinctFromFlags?.length)) {
            const incoming = { choiceMap: choices };
            const answers = parsed.map(({ flag, distinctFromFlags }) => {
                const value = getFeatChoiceValue(incoming, feat, flag);
                if (value === undefined) return getFeatChoiceValue(previous, feat, flag) ?? '';
                const duplicate = value && distinctFromFlags?.some(other => getFeatChoiceValue(incoming, feat, other) === undefined
                    && canonId(getFeatChoiceValue(previous, feat, other) ?? '') === canonId(value));
                return duplicate ? '' : value;
            });
            currentChoices = Object.fromEntries(parsed.map((c, i) => [c.flag, answers[i]]));
            updatedFeats[existingSameFeatIndex] = { ...updatedFeats[existingSameFeatIndex], choices: answers, choiceMap: currentChoices };
        }
    }
    updatedFeats = applyGrantedFeats(character, updatedFeats, feat, grantedItems, currentChoices, targetLevel, slotType, replacedFeatId, selectedEntry?.planChoiceId);

    // Recalculation reconciles the final plan, including replacements and granted Dedications (Multitalented).
    let updatedCharacter = recalculateCharacter({ ...character, feats: updatedFeats });

    // Handle spell choices (like Arcane Tattoos)
    // Spells from feat choices need to be added to knownSpells
    let updatedKnownSpells = [...(updatedCharacter.spellcasting?.knownSpells ?? character.spellcasting?.knownSpells ?? [])];
    let hasSpellChoices = false;

    if (feat.id !== FUSE_ID && choices && Object.keys(choices).length > 0) {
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
    return reconcileCraftingChoices(character, keepReadyCantrips(character, updatedCharacter));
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
        f => f.source === source && f.level === level && f.slotType === slotType && occupiesFeatSlot(f)
    );

    let updatedFeats: CharacterFeat[];
    let replacedFeatId: string | undefined;

    if (matchingFeats.length === 0) {
        updatedFeats = [...character.feats, newFeat];
    } else {
        const existingIndex = character.feats.findIndex(
            f => f.source === source && f.level === level && f.slotType === slotType && occupiesFeatSlot(f)
        );
        const existingFeat = character.feats[existingIndex];

        if (isSpecializationGrantTag(existingFeat?.grantedBy)) {
            console.warn('[handleApplyFeatInnateSpells] Cannot replace feat granted by specialization');
            return null;
        }

        replacedFeatId = existingFeat.featId;
        updatedFeats = [...character.feats];
        updatedFeats[existingIndex] = withInnateIdentity(existingFeat, newFeat);
    }

    updatedFeats = applyGrantedFeats(character, updatedFeats, feat, grantedItems, mergedChoices, level, slotType, replacedFeatId);

    return recalculateCharacter({ ...character, feats: updatedFeats });
}

/**
 * The entries "Clear" takes: the feats in slots of `slotType` that its picker can change. Free grants (Lengthy Diversion, Order
 * Explorer's feat...) occupy no slot (B599); the heritage's entries and an imposed class archetype Dedication are locked.
 */
export function clearableSlotFeats(character: Character, slotType: CharacterFeat['slotType']): CharacterFeat[] {
    return (character.feats || []).filter(f => f.slotType === slotType && occupiesFeatSlot(f) && !isLockedFeatEntry(character, f));
}

/**
 * Removes the `clearableSlotFeats` of `slotType` (all levels) plus the bonus feats they granted: the "Clear" button of a
 * feat picker. The dedication tracking follows the remaining feats, so the picker stops offering the feats of an archetype
 * whose Dedication went with the slot. Returns null when there is nothing to clear.
 */
export function clearFeatSlotType(character: Character, slotType: CharacterFeat['slotType']): Character | null {
    const slotFeats = clearableSlotFeats(character, slotType);
    if (slotFeats.length === 0) return null;
    return reconcileCraftingChoices(character, recalculateCharacter(withoutFeatEntries(character, slotFeats)));
}

/** Remove the selected entries and their descendants, retaining grants shared with surviving parents. */
export function withoutFeatEntries(character: Character, slotFeats: CharacterFeat[]): Character {
    const feats = linkGrantsForRemoval(character, slotFeats);
    const plan = planGrantedFeatRemoval({ ...character, feats }, slotFeats);
    return reconcileDedicationTracking({ ...character, feats: plan.feats });
}
