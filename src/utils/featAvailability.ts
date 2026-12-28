/**
 * Feat availability rules for feat pickers (multiclass archetypes, already-taken feats).
 * Pure functions: no UI dependencies.
 */
import type { Character } from '../types';
import type { LoadedFeat } from '../data/pf2e-loader';
import { getClassById, getFeatById } from '../data/pf2e-loader';
import { isClassArchetypeDedicationGrant } from './classArchetypeDedication';
import { isCustomId } from './customPack';
import { getOwnedFeatEntries, isSuspendedFeatGrant } from './featSlotUsage';
import { isRepeatableFeat } from './repeatableFeat';
import { isMonkFormLock } from './dedicationRequirements';
import {
    isArchetypeDedication,
    getArchetypeNameFromDedication,
    isArchetypeEntryFeat,
    isFeatOfArchetype,
    canSelectFeatWithDedicationConstraint,
} from './archetypeDedication';

export { isRepeatableFeat };

/** True when the character already has this feat (matches both slug id and Foundry rawId). */
export function isFeatTaken(character: Pick<Character, 'feats' | 'variantRules'> | undefined, feat: Pick<LoadedFeat, 'id' | 'rawId'>): boolean {
    if (!character?.feats) return false;
    // feats-grezzo: «gia' preso» vale per il builder anche per un talento inattivo (Archetipo Gratuito spento): resta nello slot e non si riprende
    return character.feats.some(f => (f.featId === feat.id || (!!feat.rawId && f.featId === feat.rawId))
        && !isSuspendedFeatGrant(character, f));
}

/** Automatic class dedications unlock offers, independently of the two-feat tracking. */
export function* automaticOfferSources(character: Partial<Character>, level = character.level) {
    // feats-grezzo: il livello che conta è quello del posto aperto nel piano.
    for (const entry of character.feats ?? []) {
        if (!isClassArchetypeDedicationGrant(entry.grantedBy) || (level !== undefined && entry.level > level)
            || (entry.slotType === 'secondClass' && !character.variantRules?.dualClass)) continue;
        const feat = getFeatById(entry.featId);
        if (feat && isArchetypeDedication(feat)) yield getArchetypeNameFromDedication(feat.name);
    }
}

/** Non-dedication archetype feats require the matching dedication. */
export function hasDedicationFor(character: Partial<Character>, feat: LoadedFeat, level?: number): boolean {
    const dedications = character.archetypeDedications || {};
    return [...Object.keys(dedications), ...automaticOfferSources(character, level)]
        .some(arch => isFeatOfArchetype(feat, arch, { character, level }));
}

export function isArchetypeFeat(feat: LoadedFeat): boolean {
    // Mythic destiny archetypes (Archfiend, Warshard Warrior...) tag their feats `mythic`, class category, no `archetype`;
    // only those filed in an archetype folder (the general mythic feats are not archetype feats)
    return feat.traits.some(t => t.toLowerCase() === 'archetype')
        || isArchetypeDedication(feat)
        || (!!feat.archetypeFolder && feat.traits.some(t => t.toLowerCase() === 'mythic'));
}

/** English wording of the unmet prerequisite shown (and localized in spellText) when a multiclass Dedication targets the character's own class. */
export const OWN_CLASS_DEDICATION_PREREQ = 'Not already a member of this class';

/**
 * Player Core 2 (Multiclass Dedications): "You can't select a multiclass archetype's dedication feat if you are
 * already a member of that class." True for a multiclass Dedication (trait `multiclass`) of the character's own class.
 */
export function isOwnClassDedication(
    character: (Pick<Character, 'classId'> & Partial<Pick<Character, 'secondaryClassId' | 'variantRules'>>) | undefined,
    feat: { name?: string; traits?: string[] }
): boolean {
    if (!character?.classId || !feat.name || !feat.traits) return false;
    const traits = feat.traits.map(t => t.toLowerCase());
    const name = feat.name.toLowerCase();
    if (!traits.includes('multiclass') || !traits.includes('dedication') || !name.endsWith(' dedication')) return false;
    // Dual Class: the second class is the character's own class too
    const ownClassIds = [character.classId, character.variantRules?.dualClass ? character.secondaryClassId : undefined];
    const dedicationClass = name.replace(/ dedication$/, '').trim();
    return ownClassIds.some(id => !!id && getClassById(id)?.name?.toLowerCase() === dedicationClass);
}

/**
 * Whether a feat may be offered in a picker for the character.
 * - already taken and not repeatable: no
 * - multiclass Dedication of the character's own class: no (`own-class`)
 * - archetype dedication: always available; `warning: 'dedication-constraint'` when a previous archetype still needs
 *   feats (the two-feat rule is a visible warning, not a block)
 * - other archetype feats: need the matching dedication
 */
export function isFeatAvailableForCharacter(
    character: Character,
    feat: LoadedFeat,
    featLevel: number,
    slotClassId?: string | null,
): { available: boolean; reason?: 'taken' | 'missing-dedication' | 'own-class'; warning?: 'dedication-constraint' } {
    if (isFeatTaken(character, feat) && !isRepeatableFeat(feat)) {
        return { available: false, reason: 'taken' };
    }
    if (isOwnClassDedication(character, feat)) {
        return { available: false, reason: 'own-class' };
    }
    // Custom Pack feat: "times selectable" is a hard cap
    if (isCustomId(feat.id) && typeof feat.maxTakable === 'number'
        && getOwnedFeatEntries(character).filter(f => f.featId === feat.id).length >= feat.maxTakable) {
        return { available: false, reason: 'taken' };
    }
    if (isArchetypeFeat(feat)) {
        if (isArchetypeEntryFeat(feat)) {
            // Item archetype (Gelid Shard...): the entry feat needs no Dedication
            return { available: true };
        } else if (isArchetypeDedication(feat)) {
            const res = canSelectFeatWithDedicationConstraint(character, feat, featLevel);
            if (res.irregular) return { available: true, warning: 'dedication-constraint' };
        } else if (!isMonkFormLock(feat.id, character, slotClassId) && !hasDedicationFor(character, feat, featLevel)) {
            return { available: false, reason: 'missing-dedication' };
        }
    }
    return { available: true };
}
