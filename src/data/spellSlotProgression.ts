/**
 * Spell Slot Progression Data
 *
 * Defines spell slot progression for all spellcasting classes in Pathfinder 2e Remastered.
 * Based on Player Core and Core Rulebook tables.
 *
 * Spell slots are defined per level (1-20), with arrays where index 0 = level 1.
 */

import type { AbilityName, SpellSlots, Proficiency } from '../types';
import { getClassIdByName } from './classMetadata';

export type SpellcastingType = 'spontaneous' | 'prepared';
export type SpellcastingTradition = 'arcane' | 'divine' | 'occult' | 'primal';

/**
 * Sorcerer Bloodline to Tradition Mapping
 *
 * Each sorcerer bloodline grants access to a specific magical tradition.
 * Based on Player Core 2 and Archives of Nethys.
 */
export const SORCERER_BLOODLINE_TRADITIONS: Record<string, SpellcastingTradition> = {
    'bloodline_aberrant': 'occult',
    'bloodline_aesir': 'divine',
    'bloodline_angelic': 'divine',
    'bloodline_demonic': 'divine',
    'bloodline_diabolic': 'divine',
    'bloodline_draconic': 'arcane', // default; the real tradition is the Draconic exemplar (see below)
    'bloodline_elemental': 'primal',
    'bloodline_fey': 'primal',
    'bloodline_genie': 'arcane',
    'bloodline_hag': 'occult',
    'bloodline_harrow': 'occult',
    'bloodline_imperial': 'arcane',
    'bloodline_nymph': 'primal',
    'bloodline_phoenix': 'primal',
    'bloodline_psychopomp': 'divine',
    'bloodline_shadow': 'occult',
    'bloodline_undead': 'divine',
    'bloodline_wyrmblessed': 'divine',
};

/** Canonical 'bloodline_<slug>' from a stored classSpecializationId (prefix variants, bare slug, array) */
export function normalizeBloodlineId(raw: unknown): string | undefined {
    const id = Array.isArray(raw) ? raw[0] : raw;
    if (typeof id !== 'string' || !id) return undefined;
    return `bloodline_${id.toLowerCase().replace(/^bloodline[_-]/, '')}`;
}

/** Tradition for a bloodline id as stored ('bloodline_x', 'bloodline-x', bare slug or array) */
export function getSorcererTraditionForBloodline(rawBloodlineId: unknown, exemplar?: string): SpellcastingTradition | undefined {
    const bloodlineId = normalizeBloodlineId(rawBloodlineId);
    if (!bloodlineId) return undefined;
    if (bloodlineId === 'bloodline_draconic' && exemplar && ['arcane', 'divine', 'occult', 'primal'].includes(exemplar)) {
        return exemplar as SpellcastingTradition;
    }
    return SORCERER_BLOODLINE_TRADITIONS[bloodlineId];
}

/**
 * Configuration for a spellcasting class
 */
export interface SpellcasterClassConfig {
    // Foundry class ID
    classId: string;
    // Class name
    className: string;
    // Spellcasting tradition
    tradition: SpellcastingTradition;
    // Spontaneous or prepared
    type: SpellcastingType;
    // Key ability score
    keyAbility: AbilityName;
    // Starting proficiency (usually trained for casters)
    startingProficiency: Proficiency;
    // Base spell slots per spell level (index = spell level - 1, array index = character level - 1)
    // For spontaneous casters, this is slots per level
    // For prepared casters, this is also slots per level (they prepare spells into these slots)
    // Type: array of 20 elements (character levels 1-20), each containing array of spell slots per spell level
    slots: number[][];
}

/**
 * Bard/Cleric/Druid Spell Slot Progression (2→3 pattern)
 * Index = character level - 1, value = [1st slots, 2nd slots, ...]
 *
 * Pattern: 2 slots when you unlock a new rank, 3 slots at the next level.
 * All lower ranks stay at 3 slots.
 * Based on PF2e Remastered Player Core tables.
 */
const BARD_PROGRESSION: number[][] = [
    [2],                                // Level 1:  2 1st
    [3],                                // Level 2:  3 1st
    [3, 2],                             // Level 3:  3 1st, 2 2nd
    [3, 3],                             // Level 4:  3 1st, 3 2nd
    [3, 3, 2],                          // Level 5:  3 1st, 3 2nd, 2 3rd
    [3, 3, 3],                          // Level 6:  3 1st, 3 2nd, 3 3rd
    [3, 3, 3, 2],                       // Level 7:  + 2 4th
    [3, 3, 3, 3],                       // Level 8:  + 3 4th
    [3, 3, 3, 3, 2],                    // Level 9:  + 2 5th
    [3, 3, 3, 3, 3],                    // Level 10: + 3 5th
    [3, 3, 3, 3, 3, 2],                 // Level 11: + 2 6th
    [3, 3, 3, 3, 3, 3],                 // Level 12: + 3 6th
    [3, 3, 3, 3, 3, 3, 2],              // Level 13: + 2 7th
    [3, 3, 3, 3, 3, 3, 3],              // Level 14: + 3 7th
    [3, 3, 3, 3, 3, 3, 3, 2],           // Level 15: + 2 8th
    [3, 3, 3, 3, 3, 3, 3, 3],           // Level 16: + 3 8th
    [3, 3, 3, 3, 3, 3, 3, 3, 2],        // Level 17: + 2 9th
    [3, 3, 3, 3, 3, 3, 3, 3, 3],        // Level 18: + 3 9th
    [3, 3, 3, 3, 3, 3, 3, 3, 3, 1],     // Level 19: + 1 10th (Magnum Opus)
    [3, 3, 3, 3, 3, 3, 3, 3, 3, 1],     // Level 20: 1 10th (stays 1)
];

/**
 * Sorcerer/Oracle Spell Slot Progression (3→4 pattern)
 * These classes get more slots per rank than Bard.
 * Pattern: 3 slots when you unlock a new rank, 4 slots at the next level.
 */
const SORCERER_PROGRESSION: number[][] = [
    [3],                                // Level 1:  3 1st
    [4],                                // Level 2:  4 1st
    [4, 3],                             // Level 3:  4 1st, 3 2nd
    [4, 4],                             // Level 4:  4 1st, 4 2nd
    [4, 4, 3],                          // Level 5:  + 3 3rd
    [4, 4, 4],                          // Level 6:  + 4 3rd
    [4, 4, 4, 3],                       // Level 7:  + 3 4th
    [4, 4, 4, 4],                       // Level 8:  + 4 4th
    [4, 4, 4, 4, 3],                    // Level 9:  + 3 5th
    [4, 4, 4, 4, 4],                    // Level 10: + 4 5th
    [4, 4, 4, 4, 4, 3],                 // Level 11: + 3 6th
    [4, 4, 4, 4, 4, 4],                 // Level 12: + 4 6th
    [4, 4, 4, 4, 4, 4, 3],              // Level 13: + 3 7th
    [4, 4, 4, 4, 4, 4, 4],              // Level 14: + 4 7th
    [4, 4, 4, 4, 4, 4, 4, 3],           // Level 15: + 3 8th
    [4, 4, 4, 4, 4, 4, 4, 4],           // Level 16: + 4 8th
    [4, 4, 4, 4, 4, 4, 4, 4, 3],        // Level 17: + 3 9th
    [4, 4, 4, 4, 4, 4, 4, 4, 4],        // Level 18: + 4 9th
    [4, 4, 4, 4, 4, 4, 4, 4, 4, 1],     // Level 19: + 1 10th
    [4, 4, 4, 4, 4, 4, 4, 4, 4, 1],     // Level 20: 1 10th (stays 1)
];

/**
 * Wizard/Witch Spell Slot Progression
 * Same 2→3 pattern as Bard/Cleric/Druid.
 * (Originally I thought Wizard had more slots, but PF2e Remastered unified this)
 */
const WIZARD_PROGRESSION = BARD_PROGRESSION;

/**
 * Necromancer Spell Slot Progression (prepared occult caster; Impossible Magic "Necromancer Spells per Day").
 * 1 slot of a rank when it is unlocked (odd levels), 2 slots per rank afterwards.
 * The 10th-rank slot is the single Epitaph slot at 19th level.
 */
export const NECROMANCER_PROGRESSION: number[][] = Array.from({ length: 20 }, (_, i) => {
    const level = i + 1;
    const highest = Math.min(9, Math.ceil(level / 2));
    const row = Array.from({ length: highest }, (_, r) => (r + 1 === highest && level % 2 === 1 && level <= 17 ? 1 : 2));
    if (level >= 19) row.push(1);
    return row;
});

/**
 * Magus Spell Slot Progression (Impossible Magic, Remaster)
 *
 * Keeps ALL ranks (no 10th): 1 slot when a rank is unlocked (odd levels), 2 afterwards.
 * (The pre-Remaster Secrets of Magic table was bounded: only the 2 highest ranks.)
 */
const MAGUS_PROGRESSION: number[][] = [
    [1],  // Level 1
    [2],  // Level 2
    [2, 1],  // Level 3
    [2, 2],  // Level 4
    [2, 2, 1],  // Level 5
    [2, 2, 2],  // Level 6
    [2, 2, 2, 1],  // Level 7
    [2, 2, 2, 2],  // Level 8
    [2, 2, 2, 2, 1],  // Level 9
    [2, 2, 2, 2, 2],  // Level 10
    [2, 2, 2, 2, 2, 1],  // Level 11
    [2, 2, 2, 2, 2, 2],  // Level 12
    [2, 2, 2, 2, 2, 2, 1],  // Level 13
    [2, 2, 2, 2, 2, 2, 2],  // Level 14
    [2, 2, 2, 2, 2, 2, 2, 1],  // Level 15
    [2, 2, 2, 2, 2, 2, 2, 2],  // Level 16
    [2, 2, 2, 2, 2, 2, 2, 2, 1],  // Level 17
    [2, 2, 2, 2, 2, 2, 2, 2, 2],  // Level 18
    [2, 2, 2, 2, 2, 2, 2, 2, 2],  // Level 19
    [2, 2, 2, 2, 2, 2, 2, 2, 2],  // Level 20
];

/**
 * Psychic Spell Slot Progression (Wave Caster)
 * 
 * Psychic has limited spell slots but keeps all ranks.
 * Pattern: 1 slot when you unlock a new rank, 2 at next level.
 * All ranks stay at 2 slots (doesn't lose lower ranks like Magus).
 * Based on Dark Archive Psychic table.
 * Note: Psychic only gets 3 cantrips (+ 3 from conscious mind with amps).
 */
const PSYCHIC_PROGRESSION: number[][] = [
    [1],                                // Level 1:  1 1st
    [2],                                // Level 2:  2 1st
    [2, 1],                             // Level 3:  2 1st, 1 2nd
    [2, 2],                             // Level 4:  2 1st, 2 2nd
    [2, 2, 1],                          // Level 5:  2 1st, 2 2nd, 1 3rd
    [2, 2, 2],                          // Level 6:  2 1st, 2 2nd, 2 3rd
    [2, 2, 2, 1],                       // Level 7:  + 1 4th
    [2, 2, 2, 2],                       // Level 8:  + 2 4th
    [2, 2, 2, 2, 1],                    // Level 9:  + 1 5th
    [2, 2, 2, 2, 2],                    // Level 10: + 2 5th
    [2, 2, 2, 2, 2, 1],                 // Level 11: + 1 6th
    [2, 2, 2, 2, 2, 2],                 // Level 12: + 2 6th
    [2, 2, 2, 2, 2, 2, 1],              // Level 13: + 1 7th
    [2, 2, 2, 2, 2, 2, 2],              // Level 14: + 2 7th
    [2, 2, 2, 2, 2, 2, 2, 1],           // Level 15: + 1 8th
    [2, 2, 2, 2, 2, 2, 2, 2],           // Level 16: + 2 8th
    [2, 2, 2, 2, 2, 2, 2, 2, 1],        // Level 17: + 1 9th
    [2, 2, 2, 2, 2, 2, 2, 2, 2],        // Level 18: + 2 9th
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 1],     // Level 19: + 1 10th (Infinite Mind)
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 1],     // Level 20: 1 10th (stays 1)
];

/**
 * Summoner Spell Slot Progression (Impossible Magic, "Summoner Spells per Day")
 *
 * One slot of a new rank at odd levels, two from the next level; two slots in every rank up to 9th
 * (rank 9: 1 slot at level 17, 2 from level 18). No 10th rank (only Legendary Summoner's summoning slots).
 * The repertoire has one spell per slot of the same rank (see getSpellsKnown).
 */
const SUMMONER_PROGRESSION: number[][] = Array.from({ length: 20 }, (_, i) => {
    const level = i + 1;
    const top = Math.min(9, Math.ceil(level / 2));
    return Array.from({ length: top }, (_, r) => (r + 1 < top || level % 2 === 0 || level > 17 ? 2 : 1));
});

/**
 * Animist prepared slots (divine, War of Immortals): 1 slot of a rank when it is
 * unlocked (odd levels), 2 afterwards; max 9th rank. The 10th-rank prepared slot comes only
 * from True Channel Spell (added in animistApparitionCasting.ts). Apparition spontaneous slots
 * (including the 10th-rank one of Supreme Incarnation) are separate, see getApparitionSlotCounts.
 */
export const ANIMIST_PROGRESSION: number[][] = Array.from({ length: 20 }, (_, i) => {
    const level = i + 1;
    const highest = Math.min(9, Math.ceil(level / 2));
    return Array.from({ length: highest }, (_, r) => (r + 1 === highest && level % 2 === 1 && level <= 17 ? 1 : 2));
});

/** Necromancer: the class id is resolved by name on first read (the game data are not loaded at module evaluation) */
const NECROMANCER_CONFIG: SpellcasterClassConfig = {
    get classId() { return getClassIdByName('Necromancer') ?? 'necromancer'; },
    className: 'Necromancer',
    tradition: 'occult',
    type: 'prepared',
    keyAbility: 'int',
    startingProficiency: 'trained',
    slots: NECROMANCER_PROGRESSION,
};

/**
 * All spellcaster class configurations
 */
export const SPELLCASTER_CLASSES: SpellcasterClassConfig[] = [
    // ===== BARD =====
    {
        classId: '3gweRQ5gn7szIWAv',
        className: 'Bard',
        tradition: 'occult',
        type: 'spontaneous',
        keyAbility: 'cha',
        startingProficiency: 'trained',
        slots: BARD_PROGRESSION,
    },

    // ===== SORCERER =====
    // Tradition varies by bloodline (arcane, divine, occult, primal)
    // Using arcane as default, should be overridden by bloodline choice
    {
        classId: '15Yc1r6s9CEhSTMe',
        className: 'Sorcerer',
        tradition: 'arcane', // Default, varies by bloodline
        type: 'spontaneous',
        keyAbility: 'cha',
        startingProficiency: 'trained',
        slots: SORCERER_PROGRESSION,
    },

    // ===== WIZARD =====
    {
        classId: 'RwjIZzIxzPpUglnK',
        className: 'Wizard',
        tradition: 'arcane',
        type: 'prepared',
        keyAbility: 'int',
        startingProficiency: 'trained',
        slots: WIZARD_PROGRESSION,
    },

    // ===== CLERIC =====
    {
        classId: 'EizrWvUPMS67Pahd',
        className: 'Cleric',
        tradition: 'divine',
        type: 'prepared',
        keyAbility: 'wis',
        startingProficiency: 'trained',
        slots: BARD_PROGRESSION,  // Same 2→3 pattern as Bard
    },

    // ===== DRUID =====
    {
        classId: '7s57JDCaiYYCAdFx',
        className: 'Druid',
        tradition: 'primal',
        type: 'prepared',  // Druid is prepared in Remastered
        keyAbility: 'wis',
        startingProficiency: 'trained',
        slots: BARD_PROGRESSION,  // Same 2→3 pattern as Bard
    },

    // ===== MAGUS =====
    // Remaster (Impossible Magic): keeps all ranks, 1 new rank slot then 2 each
    {
        classId: 'HQBA9Yx2s8ycvz3C',
        className: 'Magus',
        tradition: 'arcane',
        type: 'prepared',
        keyAbility: 'int',
        startingProficiency: 'trained',
        slots: MAGUS_PROGRESSION,
    },

    // ===== WITCH =====
    {
        classId: 'bYDXk9HUMKOuym9h',
        className: 'Witch',
        tradition: 'occult',
        type: 'prepared',
        keyAbility: 'int',
        startingProficiency: 'trained',
        slots: WIZARD_PROGRESSION,
    },

    // ===== ORACLE =====
    {
        classId: 'pWHx4SXcft9O2udP',
        className: 'Oracle',
        tradition: 'divine',
        type: 'spontaneous',
        keyAbility: 'cha',
        startingProficiency: 'trained',
        slots: SORCERER_PROGRESSION,  // Oracle uses 3→4 pattern like Sorcerer
    },

    // ===== SUMMONER =====
    // Two slots per rank up to 9th (Impossible Magic)
    {
        classId: 'YtOm245r8GFSFYeD',
        className: 'Summoner',
        tradition: 'arcane',
        type: 'spontaneous',
        keyAbility: 'cha',
        startingProficiency: 'trained',
        slots: SUMMONER_PROGRESSION,
    },

    // ===== PSYCHIC =====
    // Wave caster: 2 slots per rank, keeps all ranks (only 3 base cantrips)
    {
        classId: 'Inq4gH3P5PYjSQbD',
        className: 'Psychic',
        tradition: 'occult',
        type: 'spontaneous',
        keyAbility: 'int',
        startingProficiency: 'trained',
        slots: PSYCHIC_PROGRESSION,
    },

    // ===== ANIMIST =====
    {
        classId: '9KiqZVG9r5g8mC4V',
        className: 'Animist',
        tradition: 'divine',
        type: 'prepared',
        keyAbility: 'wis',
        startingProficiency: 'trained',
        slots: ANIMIST_PROGRESSION,
    },

    // ===== NECROMANCER (class id resolved by name, never hard-coded) =====
    NECROMANCER_CONFIG,
];

/**
 * Map class ID to spellcaster config.
 * The Necromancer is NOT in here from the start: its class id comes from the game data (`getClassIdByName`), which are loaded
 * after the app starts (phase 8). It is added by `ensureLazySpellcasters()` (called by the accessors below).
 */
export const SPELLCASTER_CONFIG_BY_CLASS_ID: Record<string, SpellcasterClassConfig> =
    Object.fromEntries(
        SPELLCASTER_CLASSES.filter(config => config !== NECROMANCER_CONFIG).map(config => [config.classId, config])
    );

let lazySpellcastersInstalled = false;
/** Adds the spellcasters whose class id needs the game data. Throws GameDataNotReadyError if called before the data is loaded. */
function ensureLazySpellcasters(): void {
    if (lazySpellcastersInstalled) return;
    SPELLCASTER_CONFIG_BY_CLASS_ID[NECROMANCER_CONFIG.classId] = NECROMANCER_CONFIG;
    lazySpellcastersInstalled = true;
}

/**
 * Get spellcaster config for a class ID
 */
export function getSpellcasterConfig(classId: string): SpellcasterClassConfig | undefined {
    ensureLazySpellcasters();
    return SPELLCASTER_CONFIG_BY_CLASS_ID[classId];
}

/**
 * Check if a class is a spellcaster
 */
export function isSpellcasterClass(classId: string): boolean {
    ensureLazySpellcasters();
    return classId in SPELLCASTER_CONFIG_BY_CLASS_ID;
}

/**
 * Calculate spell slots for a given class and level
 * Returns a SpellSlots object with max/used for each spell level
 */
export function calculateSpellSlots(classId: string, level: number): SpellSlots {
    const config = getSpellcasterConfig(classId);
    if (!config || level < 1 || level > 20) {
        return {};
    }

    const levelIndex = level - 1;
    const levelSlots = config.slots[levelIndex];

    if (!levelSlots || levelSlots.length === 0) {
        return {};
    }

    // Convert array format to SpellSlots format
    // levelSlots[0] = slots for spell level 1, etc.
    const spellSlots: SpellSlots = {};
    for (let spellLevel = 1; spellLevel <= levelSlots.length; spellLevel++) {
        const maxSlots = levelSlots[spellLevel - 1];
        if (maxSlots > 0) {
            spellSlots[spellLevel] = {
                max: maxSlots,
                used: 0,
            };
        }
    }

    return spellSlots;
}

/**
 * Get cantrips known for a given level
 * Most spellcasters get 5 cantrips in PF2e Remastered.
 * Exceptions: Psychic gets only 3 base cantrips (+ 3 from conscious mind with amps); Animist prepares 2 cantrips
 * (War of Immortals, Animist Spellcasting: "prepare one 1st-rank spell and 2 cantrips"; the apparition cantrips are a separate entry).
 */
export function getCantripsKnown(classId: string, _level: number): number {
    // Psychic only gets 3 base cantrips (+ 3 from conscious mind with amps are separate)
    const config = getSpellcasterConfig(classId);
    if (config?.className === 'Psychic') {
        return 3;
    }
    if (config?.className === 'Animist') {
        return 2;
    }
    // All other spellcasters get 5 cantrips
    return 5;
}

/**
 * Get spells known for a spontaneous caster at a given level
 * Returns the maximum number of spells the caster can know per spell level
 *
 * Spontaneous casters (Bard, Sorcerer, etc.) know a fixed repertoire of spells.
 * Regola (Player Core 2, Spell Repertoire): un incantesimo per ogni slot dello stesso rango. Bardo/Stregone/Oracolo hanno
 * slot 3 (2 al rango appena sbloccato) con il tetto ricavato qui sotto; Evocatore e Psichico usano direttamente gli slot.
 *
 * This is based on PF2e Remastered rules (Player Core, Player Core 2, Dark Archive)
 */
export function getSpellsKnown(classId: string, level: number): { [spellLevel: number]: number } {
    const config = getSpellcasterConfig(classId);
    if (!config || config.type !== 'spontaneous' || level < 1 || level > 20) {
        return {};
    }

    const levelIndex = level - 1;
    const levelSlots = config.slots[levelIndex];

    if (!levelSlots || levelSlots.length === 0) {
        return {};
    }

    // Summoner (Impossible Magic) e Psichico (Dark Archive Remastered, Spell Repertoire: «Each time you get a spell slot, you add
    // a spell to your repertoire of the same rank»): un incantesimo di repertorio per slot dello stesso rango. Gli incantesimi
    // della mente cosciente (psi cantrip e incantesimo di 1° rango extra) restano in aggiunta e non entrano in questo limite (B383).
    if (config.className === 'Summoner' || config.className === 'Psychic') {
        const known: { [spellLevel: number]: number } = {};
        levelSlots.forEach((count, idx) => { if (count > 0) known[idx + 1] = count; });
        // Infinite Mind (Psichico, 19°): «Add two common 10th-rank occult spells to your repertoire; you gain a single 10th-rank spell slot»:
        // due incantesimi di 10° rango per un solo slot (B388).
        if (config.className === 'Psychic' && known[10]) known[10] = 2;
        return known;
    }

    // Calculate spells known for each spell level
    // Standard Spontaneous Progression (Bard, Sorcerer, etc.):
    // - Highest Spell Rank available:
    //   - If Level is ODD (new rank unlocked): 2 spells known
    //   - If Level is EVEN (rank improved): 3 spells known
    // - All Lower Ranks: 3 spells known
    // - Rank 10 (Level 19+): Usually 1 or 2 depending on class feature, but standard pattern holds 
    //   (Level 19: Rank 10 is new -> 2 ??? Actually typically Rank 10 is via feat or specific feature, 
    //    but looking at table: Lvl 19 gives 1 slot of 10th. Spells known is usually 1 for 10th rank slots or follows signature rules)
    // 
    // Let's stick to the core pattern which works for 1-9 usually:
    // "You know two spells of that rank" when you gain a new rank of spells.
    // "At every even level... you learn one spell... of any spell rank you can cast" (usually fills up the top one to 3, or adds to lower).
    // Standard repertoires stabilize at 3 spells known per rank.

    // However, looking at the Slots array:
    // Level 1: [2] -> Rank 1. (Odd). Known: 2.
    // Level 2: [2] -> Rank 1. (Even). Known: 3.
    // Level 3: [3, 1] -> Rank 1: 3, Rank 2: (Odd). Known: 2. (Slots is 1?? No, Slots is [3,1] means 3 of 1st, 1 of 2nd? Wait let's check slots def)

    // Let's re-read the slots definition in this file:
    // Level 3 (index 2): [3, 1] => 3 level-1 slots, 1 level-2 slot.
    // In PF2e Remaster (and Legacy), at level 3 you have 2 spell slots of 2nd rank. 
    // Wait, the slots array says `[3, 1]`. That seems low for Level 3?
    // Player Core, Bard Table:
    // Level 1: 2 (1st)
    // Level 2: 3 (1st)
    // Level 3: 3 (1st), 2 (2nd) -- Wait, the file says `[3, 1]` for Level 3?

    // Let's checking the SPONTANEOUS_PROGRESSION constant in the file again.
    // Level 3: [3, 1]
    // Level 4: [3, 2]
    // This seems to be the Slots Per Day.
    // PF2e Remaster Bard:
    // Lvl 3: 1st: 3 slots, 2nd: 2 slots.
    // The file has `[3, 1]` for level 3. This might be another bug or I am misremembering specific table or it's using old rules?
    // Ah, wait. "Spontaneous Spellcasting" table usually:
    // Lvl 1: 2 slots
    // Lvl 2: 3 slots
    // Lvl 3: 3 slots 1st, 2 slots 2nd.

    // If the slots definition is ALSO wrong, that's a separate issue. But let's look at Repetoire (Spells Known).
    // Lvl 1: 2 spells (1st)
    // Lvl 2: 3 spells (1st)
    // Lvl 3: 3 spells (1st), 2 spells (2nd)

    // The current task is fixing the level 1 progression.
    // The previous code was `slots + 3`.
    // Lvl 1 slots = 2. Known = 5. WRONG.

    // Algorithm:
    // Max Rank = ceil(Level / 2).
    // For rank < Max Rank: Known = 3 (usually, effectively signature logic aside).
    // For rank == Max Rank:
    //   If Level is Odd: Known = 2.
    //   If Level is Even: Known = 3.
    //
    // EXCEPT for Rank 10 (Level 19/20).
    // Lvl 19: Rank 10 derived from feat or class feature usually? 
    // Actually the base table for Bard gives 1 slot of 10th at 19, 2 slots at 20 (with Archmage/etc). 
    // Basic Repertoire for 10th rank is usually 1 (Lvl 19) then 2 (Lvl 20)? Or just 2?
    // Let's assume standard 1-9 pattern first which covers 99% of usage including the reported LVL 1 issue.

    const spellsKnown: { [spellLevel: number]: number } = {};
    const maxSpellLevel = Math.ceil(level / 2);

    for (let spellLevel = 1; spellLevel <= levelSlots.length && spellLevel <= maxSpellLevel; spellLevel++) {
        // Standard cap is 3 spells known per level for 1st-9th.
        // Rule: 2 known at the level you gain the rank (Odd levels for new ranks)
        //       3 known at the level after (Even levels)

        let count = 0;

        if (spellLevel < maxSpellLevel) {
            // Lower ranks have 3 known
            count = 3;
        } else { // spellLevel === maxSpellLevel
            // Highest rank
            // Odd levels (1, 3, 5...): Just unlocked this rank -> 2 known
            // Even levels (2, 4, 6...): Improved this rank -> 3 known
            if (level % 2 !== 0) {
                count = 2;
            } else {
                count = 3;
            }
        }

        // Handle Level 20 exception or 10th rank if needed?
        // 10th rank spells are limited.
        // 10° rango: Magnum Opus (Bardo), Bloodline Paragon (Stregone) e Oracular Clarity (Oracolo) concedono 2 incantesimi di 10° rango
        // in totale (livello 19 e 20), non il 3 della formula dei ranghi bassi (B380).
        if (spellLevel === 10 && ['Bard', 'Sorcerer', 'Oracle'].includes(config.className)) {
            count = 2;
        }

        if (count > 0) {
            spellsKnown[spellLevel] = count;
        }
    }

    return spellsKnown;
}
