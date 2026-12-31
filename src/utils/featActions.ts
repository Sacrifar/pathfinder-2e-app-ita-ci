/**
 * The feat and heritage edits of the sheet page, as functions of the sheet: the page and the certification bench
 * (docs/certificazione/progetto-banco.md, §2.2) call the same ones. None of them saves (commitCharacterUpdate does).
 */
import type { HeritageFeatPick } from '../components/desktop/HeritageFeatModal';
import { getFeatById, type LoadedFeat } from '../data/pf2e-loader';
import type { Character, CharacterFeat } from '../types';
import {
    isArchetypeDedication, isArchetypeEntryFeat, reconcileDedicationTracking, removeDedicationAndArchetypeFeats,
    removeSingleDedicationEntry, updateDedicationTrackingOnRemove,
} from './archetypeDedication';
import { hasOnlyGrantedCopies, isGrantedFeatEntry, withoutRemovedFeat } from './backgroundItemFeats';
import { recalculateCharacter } from './characterRecalculator';
import { applyFeatSelection, FEAT_PICKER_SLOT, findOpenSlotFeatIndex, withoutFeatEntries } from './featSelection';
import { getHeritagePickFeat, isHeritagePickFeat } from './heritageFeatChoices';
import { getCharacterFeatSlots } from './levelingSchedule';
import { bindCustomSlots } from './featSlotRows';
import { reconcileCraftingChoices } from './alchemicalCraftingFormulas';

/** Where the feat browser is open */
export interface FeatPickerPlace {
    /** The open picker ('classFeat', 'skillFeat'…); null when none */
    selectionType: string | null;
    /** Level of the slot; null means the character's level */
    selectionLevel: number | null;
    /** Which slot of that type and level */
    selectionSlotIndex: number;
    /** Index in `character.feats` of the row that opened the browser; null when opened from an empty slot */
    entryIndex: number | null;
}

/** What the feat browser hands back */
export interface FeatPick {
    feat: LoadedFeat;
    source: CharacterFeat['source'];
    choices?: Record<string, string>;
    grantedItems?: Array<{ uuid: string; type: string }>;
}

/**
 * Writes a picked feat into the slot the browser is open on. Null: that entry cannot be replaced (it was granted).
 * A locked entry (isLockedFeatEntry) must not reach here: the page closes the browser first.
 */
export function pickFeat(character: Character, place: FeatPickerPlace, pick: FeatPick): Character | null {
    const { feat, source, choices, grantedItems } = pick;
    const { selectionType, selectionSlotIndex, entryIndex } = place;
    const openedEntry = entryIndex !== null ? character.feats[entryIndex] : undefined; // feats-grezzo: la voce della riga aperta, anche se inattiva

    // Use selectionLevel if set, otherwise fall back to character.level
    const targetLevel = place.selectionLevel ?? character.level;

    // Opened on an entry: its own slot type. Otherwise the one of the open picker
    const slotType: CharacterFeat['slotType'] = openedEntry?.slotType ?? (selectionType ? FEAT_PICKER_SLOT[selectionType] : undefined);

    // Custom Feat Choice slot (the Nth slot of the type, after the standard ones): remember it so removing the slot removes the feat
    const customSlot = openedEntry ? !!openedEntry.customSlot : !!slotType && !!character.extraFeatSlots?.length
        && selectionSlotIndex >= getCharacterFeatSlots(character, false)
            .filter(s => s.type === slotType && s.level === targetLevel).length;

    return applyFeatSelection(
        character,
        {
            feat, source, slotType, level: targetLevel, choices, grantedItems, ...(customSlot ? { customSlot } : {}),
            ...(openedEntry ? { replaceIndex: entryIndex! } : {}),
        },
        selectionSlotIndex
    );
}

/** «Remove» in the feat browser. Null: nothing to remove (unknown feat, or only granted copies, which follow their source) */
export function removeFeat(character: Character, place: FeatPickerPlace, featId: string): Character | null {
    const { selectionType, selectionLevel, selectionSlotIndex, entryIndex } = place;

    const featToRemove = getFeatById(featId);

    if (!featToRemove) return null;

    let updatedCharacter: Character;

    // The page passes an entry index for a clicked row and slot coordinates for the plan.
    // Neither a stale row nor a different feat in the open slot authorizes a slotless removal.
    const openSlotType = selectionType ? FEAT_PICKER_SLOT[selectionType] : undefined;
    const index = entryIndex ?? findOpenSlotFeatIndex(character, openSlotType, selectionLevel ?? character.level, selectionSlotIndex);
    if (index === undefined) return null;
    const entry = character.feats[index]; // feats-grezzo: la voce della riga o del posto aperto
    if (!entry || (entry.featId !== featToRemove.id && entry.featId !== featToRemove.rawId)) return null;
    // «Remove» on a granted row applies to the player's copies, never the granting origin's choice.
    const granted = isGrantedFeatEntry(character, entry);
    if (granted && (entryIndex === null || hasOnlyGrantedCopies(character, featToRemove))) return null;
    character = bindCustomSlots(character, entry.level, entry.slotType ?? entry.source);
    const target = granted ? 'no-slot' : index;

    if (isArchetypeDedication(featToRemove) || isArchetypeEntryFeat(featToRemove)) {
        // A Dedication stored twice (hand-picked copy + the one granted by Eldritch Trickster): only that copy goes
        const single = removeSingleDedicationEntry(character, featId, target === 'no-slot' ? undefined : target);
        if (single) {
            updatedCharacter = recalculateCharacter(single);
        } else {
            // Remove dedication (or the entry feat of an item archetype) and ALL archetype feats
            const result = removeDedicationAndArchetypeFeats(character, featId);
            updatedCharacter = result.character;

            // Recalculate after removing archetype feats
            updatedCharacter = recalculateCharacter(updatedCharacter);
        }
    } else {
        // Regular feat removal - remove this feat and any bonus feats it granted
        updatedCharacter = { ...character, feats: withoutRemovedFeat(character, featId, featToRemove, target) };

        // Update dedication tracking
        // (a Dedication granted by the removed feat, Multitalented, goes with it: reconcile)
        updatedCharacter = reconcileDedicationTracking(updateDedicationTrackingOnRemove(updatedCharacter, featId));

        // Recalculate after removing feat
        updatedCharacter = recalculateCharacter(updatedCharacter);
    }

    return reconcileCraftingChoices(character, updatedCharacter);
}

function withoutHeritagePicks(character: Character): Character {
    const picks = character.feats.filter(isHeritagePickFeat); // feats-grezzo: sostituisce le scelte salvate con i loro bonus
    return picks.length ? withoutFeatEntries(character, picks) : character;
}

/** Picking a heritage: what was chosen for the previous one stays only if it is the same heritage */
export function selectHeritage(character: Character, heritageId: string): Character {
    const same = heritageId === character.heritageId;
    return recalculateCharacter({
        ...(same ? character : withoutHeritagePicks(character)), heritageId,
        heritageChoice: same ? character.heritageChoice : undefined,
        heritageSkillChoice: same ? character.heritageSkillChoice : undefined,
        heritageGrantPicks: same ? character.heritageGrantPicks : undefined,
        heritageChoices: same ? character.heritageChoices : undefined,
    });
}

/** The feat taken through the heritage (Versatile Human and the like). Null: nothing to change (no heritage, no pick, or the same feat again) */
export function pickHeritageFeat(character: Character, featId: string, pick?: HeritageFeatPick): Character | null {
    const heritageId = character.heritageId;
    if (!heritageId || !pick) return null;

    const current = getHeritagePickFeat(character);
    if (current && (current.featId === pick.feat.id || current.featId === pick.feat.rawId)) return null;

    // The pick goes through the regular feat selection (ChoiceSets, granted feats, dedication tracking)
    // and is tagged grantedBy = heritage so a heritage swap drops it
    const base: Character = {
        ...withoutHeritagePicks(character),
        heritageId,
        heritageChoice: featId,
    };
    return applyFeatSelection(base, {
        feat: pick.feat,
        source: 'heritage',
        slotType: 'ancestry',
        level: 1,
        choices: pick.choices,
        grantedItems: pick.grantedItems,
        grantedBy: heritageId,
    }, 0);
}
