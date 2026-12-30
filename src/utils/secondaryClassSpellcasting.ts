/**
 * Dual Class: recalculation step of the second class's spellcasting (rule and model in secondaryClassView.ts).
 *
 * Runs the class-casting steps of the recalculation on the projection (the character seen with the second class as its class),
 * then splits the result back: class-owned keys -> `secondarySpellcasting`, shared keys -> `spellcasting`. Builder invariant: the
 * block is never dropped (Dual Class switched off, level down): it stays stored and simply takes no part in the sheet; the
 * focus spells it added to the shared list are tracked (`classFocusSpells`) and taken out again when it stops applying.
 */

import type { Character } from '../types';
import { getSpellcasterConfig } from '../data/spellSlotProgression';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { carryDormantSlotUses, processClassSpellExtras } from './classSpellExtras';
import { recalculateSpellcastingProficiency } from './recalcDefenses';
import { migratePreparedSlotsStep } from './recalcSpells';
import { applySorcererEvolutionSpells } from './sorcererEvolutions';
import { applyPsychicMindKeyAbility } from './characterChoices';
import { getSecondaryCasterClassId, pickSpellcastingKeys, secondaryClassView, type SpellcastingBlock } from './secondaryClassView';

/** Without the tracking lists (an empty one is not stored). */
function withoutClassFocus(block: SpellcastingBlock): SpellcastingBlock {
    const { classFocusSpells: _drop, classRituals: _dropRituals, ...rest } = block;
    return rest as SpellcastingBlock;
}

export function processSecondaryClassSpellcasting(character: Character): Character {
    const previous = character.secondarySpellcasting;
    const previousFocus = new Set(previous?.classFocusSpells ?? []);
    const previousRituals = new Set(previous?.classRituals ?? []);
    // 1. The focus spells and rituals the second class added at the last pass leave the shared lists: rebuilt below if it still applies
    let base = character;
    const main = character.spellcasting;
    if (main && previousFocus.size > 0 && (main.focusSpells ?? []).some(id => previousFocus.has(id))) {
        base = { ...base, spellcasting: { ...base.spellcasting!, focusSpells: (main.focusSpells ?? []).filter(id => !previousFocus.has(id)) } };
    }
    if (main && previousRituals.size > 0 && (main.rituals ?? []).some(id => previousRituals.has(id))) {
        base = { ...base, spellcasting: { ...base.spellcasting!, rituals: (main.rituals ?? []).filter(id => !previousRituals.has(id)) } };
    }

    const classId = getSecondaryCasterClassId(base);
    const config = classId ? getSpellcasterConfig(classId) : undefined;
    if (!classId || !config) {
        // Dual Class off, no second class or a non-caster one: the stored block stays (its spells come back with the variant)
        return previous?.classFocusSpells || previous?.classRituals ? { ...base, secondarySpellcasting: withoutClassFocus(previous) } : base;
    }

    // 2. The block of THIS class (a block marked for another class is the old second class's: the new one starts fresh, as the
    //    first class does in initializeSpellcastingForClass). A block without a marker (hand-edited file) is adopted.
    const ownBlock = previous && (previous.builtForClassId ?? classId) === classId ? withoutClassFocus(previous) : undefined;
    const classPart: SpellcastingBlock = ownBlock
        ? { ...ownBlock, builtForClassId: classId }
        : {
            builtForClassId: classId, tradition: config.tradition, spellcastingType: config.type,
            keyAbility: config.keyAbility, proficiency: config.startingProficiency, spellSlots: {}, knownSpells: [],
        };
    const projected = secondaryClassView({ ...base, secondarySpellcasting: classPart })!;
    // The rituals a class step adds are tracked here (classRituals), not by the class's own flag (Necromancer undeadCreatorRitual):
    // the flag would stay on the projection, so the step sees it cleared and only adds
    const view: Character = projected.necromancerData?.undeadCreatorRitual
        ? { ...projected, necromancerData: { ...projected.necromancerData, undeadCreatorRitual: undefined } }
        : projected;
    const focusBefore = view.spellcasting?.focusSpells ?? [];
    const ritualsBefore = view.spellcasting?.rituals ?? [];

    // 3. The class-casting steps of the recalculation, in the same order, on the projection
    let v = carryDormantSlotUses(view.spellcasting, initializeSpellcastingForClass(view)); // slots of the level; ranks lost by a level down are parked
    v = processClassSpellExtras(v); // school slot, Divine Font, domain / bloodline / link spells, Animist apparitions...
    v = migratePreparedSlotsStep(v);
    v = applySorcererEvolutionSpells(v);
    v = recalculateSpellcastingProficiency(v); // the second class's own progression (doctrine read from its own specialization)
    v = applyPsychicMindKeyAbility(v);
    const result = v.spellcasting;
    if (!result) return base;

    // 4. Split back. The second class only ADDS focus spells to the shared list (never removes the first class's)
    const added = (result.focusSpells ?? []).filter(id => !focusBefore.includes(id));
    const addedRituals = (result.rituals ?? []).filter(id => !ritualsBefore.includes(id));
    const picked = withoutClassFocus(pickSpellcastingKeys(result, 'class') as SpellcastingBlock);
    // The lists migrateCharacter fills in on load are always present: a saved character must load unchanged (whatever class steps ran)
    const secondary: SpellcastingBlock = {
        ...picked,
        knownSpells: picked.knownSpells ?? [],
        signatureSpells: picked.signatureSpells ?? [],
        heightenedSpells: picked.heightenedSpells ?? [],
    };
    return {
        ...base,
        ...(config.className === 'Wizard' && v.wizardSpellbook ? { wizardSpellbook: v.wizardSpellbook } : {}),
        spellcasting: {
            ...pickSpellcastingKeys(base.spellcasting, 'class'),
            ...pickSpellcastingKeys(result, 'shared'),
            focusSpells: [...focusBefore, ...added],
            // only ADDS rituals too (a step that removed one of the first class's would be undone here)
            ...(view.spellcasting?.rituals !== undefined || addedRituals.length > 0 ? { rituals: [...ritualsBefore, ...addedRituals] } : {}),
        } as SpellcastingBlock,
        secondarySpellcasting: {
            ...secondary,
            ...(added.length > 0 ? { classFocusSpells: added } : {}),
            ...(addedRituals.length > 0 ? { classRituals: addedRituals } : {}),
        },
    };
}
