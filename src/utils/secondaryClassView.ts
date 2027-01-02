/**
 * Dual Class (Gamemastery Guide pp. 192-193): the second class's spellcasting, kept entirely separate from the first's.
 *
 * Rule: "Dual-class spellcasters get full access to all the spells of any spellcasting classes they have. [...] They keep these
 * spells entirely separate and get the full benefits of both spellcasting class features, even if both classes use the same
 * tradition. Classes with focus pools get all the Focus Points granted by all of them. These share one focus pool as normal,
 * with the standard cap of 3 maximum Focus Points." And "use the highest proficiency granted for a given statistic".
 *
 * Model: `character.secondarySpellcasting` stores ONLY the class-owned keys of a spellcasting block (slots, repertoire /
 * preparation, tradition, attribute, rank...). The shared keys (focus pool, focus spells, innate spells, rituals) live in
 * `character.spellcasting` alone. The second class is computed and shown through a PROJECTION: the character seen as if the
 * second class were its class (`secondaryClassView`), so every class-casting function written for `classId` works unchanged.
 *
 * Leaf module (types + slot table only): focusCalculator and spellSources read it, the recalculation step lives in
 * secondaryClassSpellcasting.ts.
 */

import type { Character } from '../types';
import { isSpellcasterClass } from '../data/spellSlotProgression';
import { getClassNameById } from '../data/classMetadata';
import { restoreAllSlotUses } from './dormantSlots';
import { resetPreparedSlots } from './preparedSlots';
import { markProjection, dropProjectionMark } from './projectionMark';

export type SpellcastingBlock = NonNullable<Character['spellcasting']>;

/**
 * Owner of every key of a spellcasting block: `class` = belongs to one class (each class block has its own), `shared` = one
 * per character, kept in `character.spellcasting`. A Record over every key, so a new field cannot land in the wrong block
 * silently: TypeScript asks for its owner. Dedication entries and the dedication-owned main block are the first block's
 * (`class`): the projection of the second class must not show them a second time.
 */
const KEY_OWNER: Record<keyof SpellcastingBlock, 'class' | 'shared'> = {
    builtForClassId: 'class',
    tradition: 'class',
    spellcastingType: 'class',
    keyAbility: 'class',
    proficiency: 'class',
    spellSlots: 'class',
    dormantSlotsUsed: 'class',
    dormantSlotsFor: 'class',
    dormantRestrictedUsed: 'class',
    knownSpells: 'class',
    spellRanks: 'class',
    preparedSpells: 'class',
    preparedSlots: 'class',
    withdrawnCurriculum: 'class',
    blendedCantrips: 'class',
    lastPreparedSlots: 'class',
    focusPool: 'shared',
    focusSpentSources: 'shared',
    focusSpells: 'shared',
    archetypeFocusSpells: 'shared',
    devotionFocusSpells: 'shared',
    grantedSpells: 'class',
    itemGrantedSpells: 'class',
    rituals: 'shared',
    reanimatorRitual: 'shared', // segno del rituale di Virtuoso Macabro: sta con `rituals`
    innateSpells: 'shared',
    dormantInnateSpells: 'shared',
    customFocusSpells: 'shared',
    heightenedSpells: 'class',
    signatureSpells: 'class',
    archetypeCasting: 'class',
    archetypeBaseline: 'class',
    restrictedSlots: 'class',
    archetypeEntry: 'class',
    archetypeEntries: 'class',
    dormantArchetypeEntries: 'class',
    apparitionEntry: 'class',
    classFocusSpells: 'class',
    classRituals: 'class',
};

/** The keys of `block` owned by `owner` (absent keys stay absent). */
export function pickSpellcastingKeys(block: Partial<SpellcastingBlock> | undefined, owner: 'class' | 'shared'): Partial<SpellcastingBlock> {
    const out: Record<string, unknown> = {};
    if (!block) return out as Partial<SpellcastingBlock>;
    for (const [key, value] of Object.entries(block)) {
        if (value !== undefined && KEY_OWNER[key as keyof SpellcastingBlock] === owner) out[key] = value;
    }
    return out as Partial<SpellcastingBlock>;
}

/**
 * The class DC the view of the second class must have: the second class's own (its `dedicated` entry of `classDCs`, stored by the
 * recalculation under the class's name), so every class DC reader run on the view (its class modal, its systems through classFeatureOf)
 * uses its key attribute and rank instead of the first class's. Without a matching entry (not recalculated yet, or a second class just
 * changed: the old class's entry is still there) both are left unset and the class DC is worked out from the class progression.
 */
function secondClassDCFields(character: Character, classId: string): Pick<Character, 'classKeyAbility' | 'classDCProficiency'> {
    const name = getClassNameById(classId);
    const entry = name ? character.classDCs?.find(d => d.dedicated && d.classType === name) : undefined;
    return { classKeyAbility: entry?.ability, classDCProficiency: entry?.proficiency };
}

/** The second class, when Dual Class is on and it differs from the first (one gate for every reader). */
export function getActiveSecondaryClassId(character: Character): string | undefined {
    const id = character.secondaryClassId;
    if (!character.variantRules?.dualClass || !id || id === character.classId) return undefined;
    return id;
}

/** The second class when it is a spellcasting class (slots of its own). */
export function getSecondaryCasterClassId(character: Character): string | undefined {
    const id = getActiveSecondaryClassId(character);
    return id && isSpellcasterClass(id) ? id : undefined;
}

/**
 * The character seen as if the second class were its class: class, specialization and the class-owned spellcasting keys are the
 * second class's; everything else (feats, level, attributes, shared spell lists) is the character's own. Without a stored block of
 * the second class the class-owned keys are absent (the recalculation step builds them). `undefined` without a second caster class.
 * Marked as a projection (projectionMark.ts): recalculateCharacter hands it back unchanged, the host recalculates after the write-back.
 */
export function secondaryClassView(character: Character): Character | undefined {
    const classId = getSecondaryCasterClassId(character);
    if (!classId) return undefined;
    return markProjection({
        ...character,
        classId,
        secondaryClassId: character.classId,
        classSpecializationId: character.secondaryClassSpecializationId,
        secondaryClassSpecializationId: character.classSpecializationId,
        classSkillChoice: character.secondaryClassSkillChoice,
        secondaryClassSkillChoice: character.classSkillChoice,
        ...secondClassDCFields(character, classId),
        spellcasting: {
            ...pickSpellcastingKeys(character.spellcasting, 'shared'),
            ...pickSpellcastingKeys(character.secondarySpellcasting, 'class'),
        } as SpellcastingBlock,
    });
}

/**
 * What a write-back takes from the changed projection: every field, without the projection mark, with the projection's identity
 * (classes and specializations) back to the character's own and the class key attribute boost kept: it is the first class's, and
 * nothing changed in the second class's modal may replace it.
 */
function fromProjection(character: Character, updatedView: Character): Character {
    const view = dropProjectionMark(updatedView);
    return {
        ...view,
        classId: character.classId,
        secondaryClassId: character.secondaryClassId,
        classSpecializationId: character.classSpecializationId,
        secondaryClassSpecializationId: character.secondaryClassSpecializationId,
        // the class skill choice seen by the view is the second class's
        classSkillChoice: character.classSkillChoice,
        secondaryClassSkillChoice: view.classSkillChoice,
        // so is its class DC (secondClassDCFields): the character's own stays the first class's
        classKeyAbility: character.classKeyAbility,
        classDCProficiency: character.classDCProficiency,
        abilityBoosts: view.abilityBoosts && character.abilityBoosts ? { ...view.abilityBoosts, class: character.abilityBoosts.class } : view.abilityBoosts,
    };
}

/**
 * Writes a changed projection back: the class-owned keys go to `secondarySpellcasting`, the shared ones to `spellcasting` (whose
 * class-owned keys are left as they were). Only spellcasting comes back: class, specialization and every other field stay the
 * character's own.
 */
export function mergeSecondaryClassView(character: Character, view: Character): Character {
    const viewBlock = view.spellcasting;
    if (!viewBlock) return character;
    return {
        ...character,
        spellcasting: {
            ...pickSpellcastingKeys(character.spellcasting, 'class'),
            ...pickSpellcastingKeys(viewBlock, 'shared'),
        } as SpellcastingBlock,
        secondarySpellcasting: pickSpellcastingKeys(viewBlock, 'class') as SpellcastingBlock,
    };
}

/**
 * A change made on the projection from the sheet (Spells panel of the second class: slot spent, spell learned or prepared, daily
 * spellshape...): every field the panel changed comes back, except the identity of the projection (classes and specializations stay
 * the character's own) and the spellcasting, which is split between the two blocks as in `mergeSecondaryClassView`.
 */
export function applySecondaryClassViewUpdate(character: Character, updatedView: Character): Character {
    const merged = mergeSecondaryClassView(character, updatedView);
    return {
        ...fromProjection(character, updatedView),
        spellcasting: merged.spellcasting,
        secondarySpellcasting: merged.secondarySpellcasting,
    };
}

/**
 * The character as the second class's own class modal must see it (ClassModalHost): the second class as its class, with its own
 * specialization, for any second class (secondaryClassView only exists for casters). A non-caster second class keeps the
 * character's spellcasting as it is (shared lists only matter to it). `undefined` without an active second class.
 */
export function secondaryClassModalView(character: Character): Character | undefined {
    const classId = getActiveSecondaryClassId(character);
    if (!classId) return undefined;
    return secondaryClassView(character) ?? markProjection({
        ...character,
        classId,
        secondaryClassId: character.classId,
        classSpecializationId: character.secondaryClassSpecializationId,
        secondaryClassSpecializationId: character.classSpecializationId,
        classSkillChoice: character.secondaryClassSkillChoice,
        secondaryClassSkillChoice: character.classSkillChoice,
        ...secondClassDCFields(character, classId),
    });
}

/** Writes back what the second class's modal changed on `secondaryClassModalView` (class and specializations stay the character's). */
export function applySecondaryClassModalUpdate(character: Character, updatedView: Character): Character {
    if (secondaryClassView(character)) return applySecondaryClassViewUpdate(character, updatedView);
    return fromProjection(character, updatedView);
}

/**
 * Long rest / «restore slots» (desktop RestModal, mobile via resetSpellSlotUsage): every slot of the second class comes back,
 * parked uses are dropped and its expended preparations are cleared, with the same helpers as the first class's block.
 */
export function restoreSecondarySpellSlots(character: Character): Character {
    const block = character.secondarySpellcasting;
    if (!block) return character;
    const restored = restoreAllSlotUses(block);
    const prepared = resetPreparedSlots({ ...character, classId: character.secondaryClassId ?? character.classId, spellcasting: restored }).spellcasting ?? restored;
    return { ...character, secondarySpellcasting: prepared };
}
