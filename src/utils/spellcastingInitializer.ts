/**
 * Spellcasting Initialization Utility
 *
 * Automatically initializes spellcasting data for spellcaster classes
 * when the class is selected or the level changes.
 */

import { restoreAllSlotUses } from './dormantSlots';
import { processClassSpellExtras, carryDormantSlotUses } from './classSpellExtras';
import { Character, SpellSlots } from '../types';
import {
    isSpellcasterClass,
    getSpellcasterConfig,
    calculateSpellSlots,
    getSorcererTraditionForBloodline,
    type SpellcasterClassConfig,
} from '../data/spellSlotProgression';
import { applyPsychicMindKeyAbility } from './characterChoices';
import { getClassNameById } from '../data/classSpecializations';
import {
    getClassGrantedFocusSpells,
    getClassGrantedCantrips,
} from '../data/classGrantedSpells';
import {
    getDevotionSpellsForCharacter,
    getArchetypeSpellTradition,
    getArchetypeSpellKeyAbility,
    isDevotionSpellSource,
} from '../data/devotionSpellSources';
import { getDedicationSpellcasting } from './dedicationSpellcasting';
import { resetPreparedSlots } from './preparedSlots';
import { getClassExemplarTradition } from './bloodlineSkills';
import { getSecondaryCasterClassId, restoreSecondarySpellSlots } from './secondaryClassView';

type SpellcastingBlock = NonNullable<Character['spellcasting']>;

/** Character-level spellcasting data that does not belong to the previous class's entry. */
function carriedOver(character: Character): Partial<SpellcastingBlock> {
    const sc = character.spellcasting!;
    // Focus spells come from the old class (class grants, school/bloodline spells...) or from feats the character still has.
    // Recalculation re-adds what the new class and the feats grant, so only feat-sourced ones are worth keeping.
    const featFocus = new Set(getDevotionSpellsForCharacter(character));
    return {
        focusPool: sc.focusPool,
        ...(sc.focusSpentSources ? { focusSpentSources: sc.focusSpentSources } : {}),
        focusSpells: (sc.focusSpells || []).filter(id => featFocus.has(id)),
        rituals: sc.rituals || [],
        innateSpells: sc.innateSpells,
        dormantInnateSpells: sc.dormantInnateSpells,
        itemGrantedSpells: sc.itemGrantedSpells,
    };
}

/** Class-specific spell data of the class the spellcasting block was built for; it means nothing for the new class. */
function clearOldClassData(character: Character): Character {
    const oldId = character.spellcasting?.builtForClassId;
    if (!oldId || oldId === character.classId) return character;
    const oldName = getClassNameById(oldId);
    const c = { ...character } as Character;
    if (oldName === 'Wizard') {
        delete c.wizardSpellbook;
        delete c.wizardArcaneSchool;
        delete c.wizardArcaneThesis;
        delete c.wizardStaffNexus;
        delete c.wizardSpellSubstitution;
        delete c.wizardDailySpellshape;
    } else if (oldName === 'Sorcerer') {
        delete c.sorcererExemplar;
    }
    return c;
}

/** Old block -> base for a different caster class: an archetype entry survives, an archetype-only block becomes an entry. */
function rebaseForNewClass(character: Character): Partial<SpellcastingBlock> {
    const sc = character.spellcasting!;
    const base = carriedOver(character);
    if (sc.archetypeEntry) {
        base.archetypeEntry = sc.archetypeEntry;
    } else if (sc.archetypeCasting) {
        const ded = getDedicationSpellcasting(character, getClassNameById(character.classId) ?? undefined);
        if (ded) {
            const spellSlots: SpellSlots = {};
            for (const [rank, count] of Object.entries(ded.slots)) spellSlots[Number(rank)] = { max: count, used: 0 };
            base.archetypeEntry = {
                archetype: ded.archetype, archetypeSlug: ded.archetypeSlug, tradition: ded.tradition,
                spellcastingType: ded.type, keyAbility: ded.keyAbility, proficiency: ded.proficiency,
                spellSlots, knownSpells: sc.knownSpells || [], cantrips: ded.cantrips,
            };
        }
    }
    return base;
}

/** Caster class -> non-caster: drop the class entry; a caster dedication entry becomes the archetype-only block. */
function stripClassSpellcasting(character: Character): Character {
    const sc = character.spellcasting!;
    const base = carriedOver(character);
    const { spellcasting: _drop, ...rest } = clearOldClassData(character);
    const ded = sc.archetypeEntry ? getDedicationSpellcasting(character) : null;
    const hasKept = (base.focusSpells?.length ?? 0) > 0 || (base.innateSpells?.length ?? 0) > 0 ||
        (base.dormantInnateSpells?.length ?? 0) > 0 || base.focusPool?.dormantCurrent !== undefined ||
        (base.rituals?.length ?? 0) > 0 || (base.itemGrantedSpells?.length ?? 0) > 0;
    if (!ded && !hasKept) return rest as Character;
    const block = {
        tradition: ded?.tradition ?? sc.tradition,
        spellcastingType: ded?.type ?? sc.spellcastingType,
        keyAbility: ded?.keyAbility ?? sc.keyAbility,
        proficiency: ded?.proficiency ?? 'untrained',
        spellSlots: {},
        knownSpells: [],
        ...base,
        focusPool: base.focusPool ?? { current: 0, max: 0 },
        // Marks the block as not built for any caster class, so a later caster class rebuilds it (tradition included)
        builtForClassId: character.classId,
    } as SpellcastingBlock;
    if (ded) {
        for (const [rank, count] of Object.entries(ded.slots)) block.spellSlots[Number(rank)] = { max: count, used: 0 };
        block.archetypeCasting = `${ded.archetype} Archetype`;
        block.knownSpells = sc.archetypeEntry?.knownSpells ?? [];
    }
    return { ...rest, spellcasting: block } as Character;
}

/**
 * Initialize or update spellcasting data for a spellcaster class
 *
 * This function:
 * 1. Checks if the class is a spellcaster
 * 2. Initializes spellcasting structure if not present
 * 3. Updates spell slots based on level
 * 4. For Sorcerers, determines tradition from bloodline
 * 5. Grants class-specific spells (focus spells, cantrips from class features)
 * 6. Preserves existing spells and focus pool
 *
 * @param character - The character to update
 * @returns Updated character with spellcasting data
 */
export function initializeSpellcastingForClass(character: Character): Character {
    const { classId, level } = character;
    const sc = character.spellcasting;
    const isCaster = isSpellcasterClass(classId);
    const config = isCaster ? getSpellcasterConfig(classId) : undefined;
    if (isCaster && !config) {
        return character;
    }

    // Was the existing block built for another class? Only a marked block can be judged foreign for a caster class:
    // a legacy block without builtForClassId is adopted (marker set below), never rebuilt, so user data is never dropped on load.
    // For a non-caster, a marker-less block is judged by its shape (clearOldClassData is a no-op without a marker).
    const foreignClassBlock = !!sc && (sc.builtForClassId
        ? sc.builtForClassId !== classId
        : !sc.archetypeCasting && (isCaster
            // marker-less block with slots or spells is a legacy save: adopt. A slot-less, spell-less one that does not match
            // the class (recalculation's empty leftover of a non-caster) holds nothing to lose and is rebuilt.
            ? Object.keys(sc.spellSlots || {}).length === 0 && !sc.knownSpells?.length && !sc.preparedSpells &&
                (sc.tradition !== config?.tradition || sc.spellcastingType !== config?.type)
            : Object.keys(sc.spellSlots || {}).length > 0));

    if (!isCaster) {
        if (!sc) return character;
        if (foreignClassBlock) {
            return stripClassSpellcasting(character);
        }
        const keep =
            (sc.innateSpells?.length ?? 0) > 0 ||
            (sc.dormantInnateSpells?.length ?? 0) > 0 ||
            (sc.focusSpells?.length ?? 0) > 0 ||
            (sc.knownSpells?.length ?? 0) > 0 ||
            Object.keys(sc.spellSlots || {}).length > 0 ||
            (sc.rituals?.length ?? 0) > 0 ||
            // An empty main dedication can coexist with another book, preparations or spent slots.
            !!sc.archetypeEntry || (sc.archetypeEntries?.length ?? 0) > 0 ||
            // Dedication spells parked while the Dedication does not apply (Bloodrager instinct switched away): kept for when it returns
            (sc.dormantArchetypeEntries?.length ?? 0) > 0 ||
            // Punti focus spesi ricordati mentre il livello e` sotto il talento che li da (max 0): senza il blocco
            // una ricarica li perderebbe e risalendo la riserva tornerebbe piena
            sc.focusPool?.dormantCurrent !== undefined ||
            sc.focusPool?.dormantMax !== undefined ||
            // Punti spesi oltre il massimo sceso (spentBeyondMax): tornano spesi quando il massimo risale
            (sc.focusPool?.spentBeyondMax ?? 0) > 0 ||
            // Slot spesi parcheggiati (livello sceso sotto il rango, o dedica tolta) e slot ristretti parcheggiati: scartare il blocco li restituirebbe
            Object.keys(sc.dormantSlotsUsed ?? {}).length > 0 ||
            Object.keys(sc.dormantRestrictedUsed ?? {}).length > 0 ||
            // Punto focus speso senza focus spell (Champion senza divinita`): scartare il blocco riempirebbe la riserva alla ricarica
            (!!sc.focusPool && sc.focusPool.current < sc.focusPool.max);
        if (!keep) {
            const { spellcasting: _spellcasting, ...rest } = character;
            return rest as Character;
        }
        return character;
    }
    if (!config) return character;
    if (foreignClassBlock) character = clearOldClassData(character);

    // Class changed: rebuild the class entry from scratch, keeping only what does not belong to the old class
    const sameClass = !foreignClassBlock;
    const existingSpellcasting = (foreignClassBlock ? rebaseForNewClass(character) : sc) as Partial<SpellcastingBlock> | undefined;

    // Calculate spell slots for current level
    // Spent slots are state, not derived data: a reload (prepareStoredCharacter) must not refill them. Only for the same class
    // (a new class starts fresh). The cap is the larger of the base maximum and the stored one: the stored maximum includes class
    // extras (school slot, divine font...) that recalculation adds back right after and caps again.
    const spellSlots = calculateSpellSlots(classId, level);
    if (!foreignClassBlock) {
        for (const [rank, slot] of Object.entries(spellSlots)) {
            const stored = sc?.spellSlots?.[Number(rank)];
            spellSlots[Number(rank)] = { ...slot, used: Math.min(stored?.used ?? 0, Math.max(slot.max, stored?.max ?? 0)) };
        }
    }

    // Get cantrips known

    // Get class-granted spells (focus spells, cantrips from class features)
    const classGrantedFocusSpells = getClassGrantedFocusSpells(classId, level);
    const classGrantedCantrips = getClassGrantedCantrips(classId, level);

    // Start with existing focus spells and cantrips, then add class-granted ones
    const existingFocusSpells = existingSpellcasting?.focusSpells || [];
    const existingKnownSpells = existingSpellcasting?.knownSpells || [];

    // Add class-granted focus spells (avoiding duplicates)
    const updatedFocusSpells = [...existingFocusSpells];
    for (const focusSpellId of classGrantedFocusSpells) {
        if (!updatedFocusSpells.includes(focusSpellId)) {
            updatedFocusSpells.push(focusSpellId);
        }
    }

    // Add class-granted cantrips to known spells (avoiding duplicates)
    const updatedKnownSpells = [...existingKnownSpells];
    for (const cantripId of classGrantedCantrips) {
        if (!updatedKnownSpells.includes(cantripId)) {
            updatedKnownSpells.push(cantripId);
        }
    }

    // Tradition is derived data owned by recalculation (witch patron, ...): keep it for the same class,
    // only the sorcerer bloodline is re-derived here. A new class starts from its config default.
    let tradition = (sameClass && existingSpellcasting?.tradition) || config.tradition;
    const className = getClassNameById(classId);

    // For Sorcerers, check if a bloodline is selected and use its tradition
    if (className === 'Sorcerer' && character.classSpecializationId) {
        const bloodlineId = character.classSpecializationId;
        const bloodlineTradition = getSorcererTraditionForBloodline(bloodlineId, getClassExemplarTradition(character));
        if (bloodlineTradition) {
            tradition = bloodlineTradition;
        }
    }

    // Initialize or update spellcasting
    const updated: Character = {
        ...character,
        spellcasting: {
            // Keep derived bookkeeping (grantedSpells, itemGrantedSpells, restrictedSlots, ...) rebuilt by recalculation,
            // otherwise a reload forgets which known spells a patron / bloodline / item added (they could never be removed)
            ...existingSpellcasting,
            builtForClassId: classId,
            tradition,
            spellcastingType: config.type,
            keyAbility: config.keyAbility,
            proficiency: config.startingProficiency,
            spellSlots,
            // Use updated spells that include class-granted ones
            knownSpells: updatedKnownSpells,
            preparedSpells: existingSpellcasting?.preparedSpells,
            preparedSlots: existingSpellcasting?.preparedSlots,
            focusPool: existingSpellcasting?.focusPool || { current: 1, max: 1 },
            focusSpells: updatedFocusSpells,
            rituals: existingSpellcasting?.rituals || [],
            reanimatorRitual: existingSpellcasting?.reanimatorRitual,
            // Preserve innate spells from heritage/background/feats
            innateSpells: existingSpellcasting?.innateSpells,
            // Preserve heightened spells
            heightenedSpells: existingSpellcasting?.heightenedSpells,
            // Preserve signature spells
            signatureSpells: existingSpellcasting?.signatureSpells,
        },
    };

    return applyPsychicMindKeyAbility(updated);
}

/**
 * Update spell slots when level changes
 * Preserves used slot counts while updating max slots
 * Also updates tradition for sorcerers if bloodline changes
 * Adds class-granted spells when qualifying level is reached
 *
 * @param character - The character to update
 * @returns Updated character with recalculated spell slots
 */
export function updateSpellSlotsForLevel(character: Character): Character {
    const { classId, level } = character;

    if (!character.spellcasting || !isSpellcasterClass(classId)) {
        return character;
    }

    const newSpellSlots = calculateSpellSlots(classId, level);

    // Preserve used counts from existing slots
    const updatedSpellSlots: SpellSlots = {};
    for (const [spellLevel, slotData] of Object.entries(newSpellSlots)) {
        const levelNum = parseInt(spellLevel, 10);
        const existingUsed = character.spellcasting?.spellSlots[levelNum]?.used || 0;

        updatedSpellSlots[levelNum] = {
            max: slotData.max,
            used: Math.min(existingUsed, slotData.max), // Ensure used doesn't exceed new max
        };
    }

    // Update tradition for sorcerers if bloodline is selected
    let tradition = character.spellcasting.tradition;
    const className = getClassNameById(classId);

    if (className === 'Sorcerer' && character.classSpecializationId) {
        const bloodlineId = character.classSpecializationId;
        const bloodlineTradition = getSorcererTraditionForBloodline(bloodlineId, getClassExemplarTradition(character));
        if (bloodlineTradition) {
            tradition = bloodlineTradition;
        }
    }

    // Get class-granted spells for the new level
    const classGrantedFocusSpells = getClassGrantedFocusSpells(classId, level);
    const classGrantedCantrips = getClassGrantedCantrips(classId, level);

    // Start with existing focus spells and cantrips, then add class-granted ones
    const existingFocusSpells = character.spellcasting?.focusSpells || [];
    const existingKnownSpells = character.spellcasting?.knownSpells || [];

    // Add class-granted focus spells (avoiding duplicates)
    const updatedFocusSpells = [...existingFocusSpells];
    for (const focusSpellId of classGrantedFocusSpells) {
        if (!updatedFocusSpells.includes(focusSpellId)) {
            updatedFocusSpells.push(focusSpellId);
        }
    }

    // Add class-granted cantrips to known spells (avoiding duplicates)
    const updatedKnownSpells = [...existingKnownSpells];
    for (const cantripId of classGrantedCantrips) {
        if (!updatedKnownSpells.includes(cantripId)) {
            updatedKnownSpells.push(cantripId);
        }
    }

    const result: Character = {
        ...character,
        spellcasting: {
            ...character.spellcasting,
            tradition,
            spellSlots: updatedSpellSlots,
            focusSpells: updatedFocusSpells,
            knownSpells: updatedKnownSpells,
        },
    };
    // Re-derive class extras (wizard school slot, divine font, ...) in the same place as recalculation, never patch state
    return carryDormantSlotUses(character.spellcasting, processClassSpellExtras(result));
}

/**
 * Reset all spell slot usage to 0
 * Called after a rest
 *
 * @param character - The character to update
 * @returns Updated character with reset spell slots
 */
export function resetSpellSlotUsage(input: Character): Character {
    // Dual Class: the second class's slots and preparations come back too (kept separate, secondaryClassView.ts)
    const character = restoreSecondarySpellSlots(input);
    if (!character.spellcasting) {
        return character;
    }

    return resetPreparedSlots({
        ...character,
        // A rest gives every slot back: main block, restricted slots, dedication entries (active or parked) and the
        // spent ones parked while a rank is missing at a lower level
        spellcasting: restoreAllSlotUses(character.spellcasting),
    });
}

/**
 * Get spellcasting config for a class (utility function)
 */
export function getClassSpellcastingConfig(classId: string): SpellcasterClassConfig | undefined {
    return getSpellcasterConfig(classId);
}

/**
 * Initialize spellcasting for archetype dedication feats that grant focus spells
 *
 * This function handles the case where a non-spellcaster character takes an archetype
 * dedication that grants focus spells (like Blessed One Dedication, Psychic Dedication, etc.).
 *
 * It creates a minimal spellcasting structure with:
 * - Focus pool (1 point by default)
 * - Devotion spells from archetype feats
 * - Tradition and key ability from the archetype
 *
 * @param character - The character to update
 * @returns Updated character with spellcasting data if archetype dedication grants spells
 */
export function initializeArchetypeSpellcasting(character: Character): Character {
    // Check if character already has spellcasting (class-based)
    if (character.spellcasting && character.spellcasting.spellcastingType) {
        // Already has class spellcasting - just add devotion spells
        return addDevotionSpellsToCharacter(character);
    }

    // Check if character has any archetype dedication that grants devotion spells
    const devotionSpells = getDevotionSpellsForCharacter(character);
    if (devotionSpells.length === 0) {
        // No devotion spells - no spellcasting needed
        return character;
    }

    // Get tradition and key ability from archetype
    const tradition = getArchetypeSpellTradition(character);
    const keyAbility = getArchetypeSpellKeyAbility(character);

    if (!tradition || !keyAbility) {
        // Should not happen if devotion spells exist, but safety check
        return character;
    }

    // Create minimal spellcasting structure for archetype spellcasting
    const updated: Character = {
        ...character,
        spellcasting: {
            tradition,
            spellcastingType: 'spontaneous', // Most archetype spells work like spontaneous
            keyAbility,
            proficiency: 'untrained', // Archetypes don't grant spellcasting proficiency by default
            spellSlots: {}, // No spell slots from archetype (focus spells only)
            knownSpells: [], // No known spells (focus spells go in focusSpells)
            preparedSpells: [],
            focusPool: character.spellcasting?.focusPool ?? { current: 1, max: 1 },
            focusSpells: devotionSpells, // Devotion spells from archetype
            rituals: [],
            innateSpells: character.spellcasting?.innateSpells || [],
            dormantInnateSpells: character.spellcasting?.dormantInnateSpells,
            heightenedSpells: character.spellcasting?.heightenedSpells || [],
            signatureSpells: character.spellcasting?.signatureSpells || [],
        },
    };

    return updated;
}

/**
 * Add devotion spells from archetype feats to existing spellcasting
 *
 * This function adds devotion spells from archetype dedication feats to a character
 * who already has spellcasting (either from class or another archetype).
 *
 * @param character - The character to update
 * @returns Updated character with devotion spells added
 */
export function addDevotionSpellsToCharacter(character: Character): Character {
    if (!character.spellcasting) {
        // No spellcasting yet - initialize it
        return initializeArchetypeSpellcasting(character);
    }

    // Get devotion spells from archetype feats
    const devotionSpells = getDevotionSpellsForCharacter(character);
    if (devotionSpells.length === 0) {
        return character;
    }

    // Merge existing focus spells with devotion spells (avoid duplicates)
    const existingFocusSpells = character.spellcasting.focusSpells || [];
    const updatedFocusSpells = [...existingFocusSpells];
    for (const spellId of devotionSpells) {
        if (!updatedFocusSpells.includes(spellId)) {
            updatedFocusSpells.push(spellId);
        }
    }

    return {
        ...character,
        spellcasting: {
            ...character.spellcasting,
            focusSpells: updatedFocusSpells,
        },
    };
}

/**
 * Check if a feat is an archetype dedication that grants spellcasting
 *
 * @param featId - The feat ID to check
 * @returns True if the feat is a devotion spell source
 */
export function isArchetypeDedicationWithSpells(featId: string): boolean {
    return isDevotionSpellSource(featId);
}


/**
 * True when the character has any spellcasting content worth showing in the Spells tab:
 * a spellcasting class, archetype slots, or any innate / focus / known spell or ritual.
 */
export function characterHasAnySpells(character: Character): boolean {
    if (character.classId && isSpellcasterClass(character.classId)) return true;
    if (getSecondaryCasterClassId(character)) return true; // Dual Class: a spellcasting second class
    const sc = character.spellcasting;
    if (!sc) return false;
    return !!sc.archetypeCasting || !!sc.archetypeEntry ||
        (sc.innateSpells?.length ?? 0) > 0 ||
        (sc.focusSpells?.length ?? 0) > 0 ||
        (sc.knownSpells?.length ?? 0) > 0 ||
        (sc.rituals?.length ?? 0) > 0 ||
        Object.keys(sc.spellSlots || {}).length > 0;
}
