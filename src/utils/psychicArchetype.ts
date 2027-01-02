/**
 * Psychic Archetype System
 *
 * Handles Psychic archetype dedication feats for multiclass characters.
 * This system manages:
 * - Conscious Mind selection (6 minds from the Psychic class)
 * - Psi Cantrips (granted from conscious mind)
 * - Focus Pool management for amping psi cantrips
 * - Thoughtform feats (psychic class feats gained via archetype)
 * - Spellcasting progression (Basic/Expert/Master Psychic Spellcasting)
 *
 * Archetype Feats:
 * - Psychic Dedication (Level 2): Conscious Mind, 1 psi cantrip, occult spellcasting (no focus pool since the Remaster)
 * - Spellcasting (Basic 4, Expert 12, Master 18): use the same slots as the sheet.
 * - Basic Thoughtform (Level 4): 1st- or 2nd-level psychic feat
 * - Advanced Thoughtform (Level 6): 4th- or 6th-level psychic feat
 * - Psi Development (Level 6): Additional psi cantrip, ability to amp, focus pool of 1 if you have none
 */

import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { characterHasEffectiveFeatId } from './featIdMatch';

/** The character has the feat (by slug or Foundry `_id`) among its effective feats (named `hasEffectiveFeat` so the audit scanners recognise it). */
const hasEffectiveFeat = characterHasEffectiveFeatId;
import {
    type PsychicConsciousMind,
    getConsciousMindById,
    getGrantedSpell,
} from './psychicConsciousMind';

// ============================================
// PSYCHIC ARCHETYPE STATE TYPE
// ============================================

/**
 * Psychic archetype state for non-psychic characters
 */
export interface PsychicArchetypeState {
    // The selected conscious mind (from Psychic Dedication)
    selectedConsciousMind?: string;

    // Selected psi cantrips (from Psychic Dedication and Psi Development)
    selectedPsiCantrips: string[];

    // Feat access tracking
    feats: {
        hasDedication: boolean;            // Psychic Dedication (Level 2)
        hasBasicSpellcasting: boolean;     // Basic Psychic Spellcasting (Level 4)
        hasExpertSpellcasting: boolean;    // Expert Psychic Spellcasting (Level 12)
        hasMasterSpellcasting: boolean;    // Master Psychic Spellcasting (Level 18)
        hasBasicThoughtform: boolean;      // Basic Thoughtform (Level 4)
        hasAdvancedThoughtform: boolean;   // Advanced Thoughtform (Level 6)
        hasPsiDevelopment: boolean;        // Psi Development (Level 6)
    };

    // Proficiency tracking
    proficiencies: {
        occultism: { trained: boolean; };
        spellcasting: { rank: number; };
    };

    // Focus pool management (for amping psi cantrips)
    focusPool: {
        maxFocusPoints: number;
        currentFocusPoints: number;
    };

    // Date of last update (for tracking changes)
    lastUpdated?: string;
}

// ============================================
// ARCHETYPE FEAT DETECTION FUNCTIONS
// ============================================

/**
 * Check if character has Psychic Dedication feat
 */
export function hasPsychicDedication(character: Character): boolean {
    return hasEffectiveFeat(character, 'psychic-dedication');
}

/**
 * Check if character has Basic Psychic Spellcasting feat
 */
export function hasBasicPsychicSpellcasting(character: Character): boolean {
    return hasEffectiveFeat(character, 'basic-psychic-spellcasting');
}

/**
 * Check if character has Expert Psychic Spellcasting feat
 */
export function hasExpertPsychicSpellcasting(character: Character): boolean {
    return hasEffectiveFeat(character, 'expert-psychic-spellcasting');
}

/**
 * Check if character has Master Psychic Spellcasting feat
 */
export function hasMasterPsychicSpellcasting(character: Character): boolean {
    return hasEffectiveFeat(character, 'master-psychic-spellcasting');
}

/**
 * Check if character has Basic Thoughtform feat
 */
export function hasBasicThoughtform(character: Character): boolean {
    return hasEffectiveFeat(character, 'basic-thoughtform');
}

/**
 * Check if character has Advanced Thoughtform feat
 */
export function hasAdvancedThoughtform(character: Character): boolean {
    return hasEffectiveFeat(character, 'advanced-thoughtform');
}

/**
 * Check if character has Psi Development feat
 */
export function hasPsiDevelopment(character: Character): boolean {
    return hasEffectiveFeat(character, 'psi-development');
}

/**
 * Check if character is a Psychic archetype (has dedication but is not Psychic class)
 */
export function isPsychicArchetype(character: Character): boolean {
    return hasPsychicDedication(character) && !isPsychicClass(character);
}

/**
 * Check if character is a Psychic class (not archetype)
 */
export function isPsychicClass(character: Character): boolean {
    return !!character.classId && character.classId === getClassIdByName('Psychic');
}

// ============================================
// ARCHETYPE STATE MANAGEMENT
// ============================================

/**
 * Get the Psychic archetype state for a character
 */
export function getPsychicArchetype(character: Character): PsychicArchetypeState {
    // Saved choices survive level changes. The feat flags and rank are derived from the active plan.
    const state: PsychicArchetypeState = {
        selectedConsciousMind: character.psychicArchetype?.selectedConsciousMind,
        selectedPsiCantrips: [...(character.psychicArchetype?.selectedPsiCantrips ?? [])],
        feats: {
            hasDedication: hasPsychicDedication(character),
            hasBasicSpellcasting: hasBasicPsychicSpellcasting(character),
            hasExpertSpellcasting: hasExpertPsychicSpellcasting(character),
            hasMasterSpellcasting: hasMasterPsychicSpellcasting(character),
            hasBasicThoughtform: hasBasicThoughtform(character),
            hasAdvancedThoughtform: hasAdvancedThoughtform(character),
            hasPsiDevelopment: hasPsiDevelopment(character),
        },
        proficiencies: {
            occultism: {
                trained: hasPsychicDedication(character),
            },
            spellcasting: {
                rank: calculateSpellcastingRank(character),
            },
        },
        focusPool: {
            maxFocusPoints: calculateMaxFocusPoints(character),
            currentFocusPoints: calculateMaxFocusPoints(character), // Start full
        },
        lastUpdated: character.psychicArchetype?.lastUpdated ?? new Date().toISOString(),
    };

    return state;
}

/**
 * Calculate spellcasting rank based on archetype feats
 */
export function calculateSpellcastingRank(character: Character): number {
    return Math.max(0, ...Object.keys(getArchetypeSpellSlots(character)).map(Number));
}

/**
 * Calculate max focus points from archetype feats
 */
export function calculateMaxFocusPoints(character: Character): number {
    // Remaster: Psychic Dedication grants no Focus Point; Psi Development grants a pool of 1
    // (only if you don't already have one) and the ability to amp psi cantrips.
    return hasPsiDevelopment(character) ? 1 : 0;
}

/**
 * Initialize Psychic archetype state for a character
 * Called when Psychic Dedication is taken
 */
export function initializePsychicArchetype(
    character: Character,
    consciousMind: string,
    psiCantrip: string
): Character {
    const state: PsychicArchetypeState = {
        selectedConsciousMind: consciousMind,
        selectedPsiCantrips: [psiCantrip],
        feats: {
            hasDedication: true,
            hasBasicSpellcasting: false,
            hasExpertSpellcasting: false,
            hasMasterSpellcasting: false,
            hasBasicThoughtform: false,
            hasAdvancedThoughtform: false,
            hasPsiDevelopment: false,
        },
        proficiencies: {
            occultism: { trained: true },
            spellcasting: { rank: 0 },
        },
        focusPool: {
            maxFocusPoints: 1,
            currentFocusPoints: 1,
        },
        lastUpdated: new Date().toISOString(),
    };

    return {
        ...character,
        psychicArchetype: state,
    };
}

/**
 * Update Psychic archetype state (e.g., when gaining additional feats)
 */
export function updatePsychicArchetypeState(
    character: Character
): Character {
    const currentState = getPsychicArchetype(character);

    const newState: PsychicArchetypeState = {
        ...currentState,
        feats: {
            hasDedication: hasPsychicDedication(character),
            hasBasicSpellcasting: hasBasicPsychicSpellcasting(character),
            hasExpertSpellcasting: hasExpertPsychicSpellcasting(character),
            hasMasterSpellcasting: hasMasterPsychicSpellcasting(character),
            hasBasicThoughtform: hasBasicThoughtform(character),
            hasAdvancedThoughtform: hasAdvancedThoughtform(character),
            hasPsiDevelopment: hasPsiDevelopment(character),
        },
        proficiencies: {
            occultism: { trained: true },
            spellcasting: { rank: calculateSpellcastingRank(character) },
        },
        focusPool: {
            maxFocusPoints: calculateMaxFocusPoints(character),
            currentFocusPoints: currentState.focusPool.currentFocusPoints,
        },
        lastUpdated: new Date().toISOString(),
    };

    return {
        ...character,
        psychicArchetype: newState,
    };
}

/**
 * Remove Psychic archetype state (e.g., when dedication is removed)
 */
export function removePsychicArchetype(character: Character): Character {
    const newCharacter = { ...character };
    delete newCharacter.psychicArchetype;
    return newCharacter;
}

// ============================================
// CONSCIOUS MIND SELECTION FUNCTIONS
// ============================================

/**
 * Get the selected Conscious Mind for an archetype character
 */
export function getArchetypeConsciousMind(character: Character): PsychicConsciousMind | null {
    const mind = character.psychicArchetype?.selectedConsciousMind;
    return mind ? getConsciousMindById(mind) : null;
}

/**
 * Set the Conscious Mind for an archetype character
 * Called when selecting the mind in Psychic Dedication
 */
export function setArchetypeConsciousMind(
    character: Character,
    mindId: string
): Character {
    const state = getPsychicArchetype(character);
    state.selectedConsciousMind = mindId;
    state.lastUpdated = new Date().toISOString();

    return {
        ...character,
        psychicArchetype: state,
    };
}

// ============================================
// PSI CANTRIP FUNCTIONS
// ============================================

/**
 * Get selected psi cantrips for archetype character
 */
export function getArchetypePsiCantrips(character: Character): string[] {
    const mind = getArchetypeConsciousMind(character);
    const [first, second] = character.psychicArchetype?.selectedPsiCantrips ?? [];
    if (!mind || !hasPsychicDedication(character) || !mind.standardCantrips.includes(first)) return [];
    return second && second !== first && hasPsiDevelopment(character) && getAvailablePsiCantrips(character).includes(second)
        ? [first, second] : [first];
}

/**
 * Replace only Psi Development's choice. Lowering the level never rewrites the saved pair.
 */
export function addPsiCantrip(
    character: Character,
    cantripName: string
): Character {
    const [first] = getArchetypePsiCantrips(character);
    if (!first || !hasPsiDevelopment(character) || cantripName === first
        || (cantripName && !getAvailablePsiCantrips(character).includes(cantripName))) return character;
    return {
        ...character,
        psychicArchetype: {
            ...getPsychicArchetype(character),
            selectedPsiCantrips: cantripName ? [first, cantripName] : [first],
            lastUpdated: new Date().toISOString(),
        },
    };
}

/** Validate a saved plan even when Psi Development is above the current level. */
export function getPsiDevelopmentOptions(mind: PsychicConsciousMind): string[] {
    return [...mind.standardCantrips, mind.uniqueCantrips.surface];
}

/**
 * Get available psi cantrips based on selected conscious mind
 */
export function getAvailablePsiCantrips(character: Character): string[] {
    const mind = getArchetypeConsciousMind(character);
    if (!mind) return [];

    return hasPsiDevelopment(character) ? getPsiDevelopmentOptions(mind) : [...mind.standardCantrips];
}

// ============================================
// FOCUS POOL FUNCTIONS
// ============================================

/**
 * The Focus Points for display: the sheet's ONE pool (`spellcasting.focusPool`, the one the amps, the spell panel and the Rest dialog spend and refill:
 * lotto G0, B8). `psychicArchetype.focusPool` is a stale copy kept in the saved state and never read. Spending and refocusing happen where the rules live
 * (the amps, `RestModal`): no second path here.
 */
export function getFocusPoints(character: Character): {
    current: number;
    max: number;
} {
    const pool = character.spellcasting?.focusPool;
    return { current: pool?.current ?? 0, max: pool?.max ?? 0 };
}

// ============================================
// SPELLCASTING FUNCTIONS
// ============================================

/**
 * Get spell slot count based on archetype feats
 */
export function getArchetypeSpellSlots(character: Character): Record<number, number> {
    return getDedicationSpellcastingList(character).find(entry => entry.archetypeSlug === 'psychic')?.slots ?? {};
}

/**
 * Check if character can cast spells of a given rank
 */
export function canCastSpellOfRank(character: Character, rank: number): boolean {
    const spellcastingRank = calculateSpellcastingRank(character);
    return spellcastingRank >= rank;
}

// ============================================
// DISPLAY FUNCTIONS
// ============================================

/**
 * Get Psychic archetype summary for display
 */
export function getArchetypeSummary(character: Character): {
    hasDedication: boolean;
    consciousMind?: PsychicConsciousMind;
    psiCantrips: string[];
    feats: string[];
    spellcasting: {
        rank: number;
        slots: Record<number, number>;
    };
    focusPool: {
        current: number;
        max: number;
    };
    grantedSpells: string[];
} {
    const mind = getArchetypeConsciousMind(character);
    const state = getPsychicArchetype(character);

    const featList: string[] = [];
    if (state.feats.hasDedication) featList.push('Psychic Dedication');
    if (state.feats.hasBasicSpellcasting) featList.push('Basic Psychic Spellcasting');
    if (state.feats.hasExpertSpellcasting) featList.push('Expert Psychic Spellcasting');
    if (state.feats.hasMasterSpellcasting) featList.push('Master Psychic Spellcasting');
    if (state.feats.hasBasicThoughtform) featList.push('Basic Thoughtform');
    if (state.feats.hasAdvancedThoughtform) featList.push('Advanced Thoughtform');
    if (state.feats.hasPsiDevelopment) featList.push('Psi Development');

    const grantedSpells: string[] = [];
    if (mind) {
        for (let level = 1; level <= 9; level++) {
            const spell = getGrantedSpell(character, level as Parameters<typeof getGrantedSpell>[1]);
            if (spell) grantedSpells.push(spell);
        }
    }

    return {
        hasDedication: hasPsychicDedication(character),
        consciousMind: mind || undefined,
        psiCantrips: getArchetypePsiCantrips(character),
        feats: featList,
        spellcasting: {
            rank: calculateSpellcastingRank(character),
            slots: getArchetypeSpellSlots(character),
        },
        focusPool: getFocusPoints(character),
        grantedSpells,
    };
}

/**
 * Get available spells for archetype character (conscious mind granted spells)
 */
export function getArchetypeAvailableSpells(character: Character): string[] {
    const mind = getArchetypeConsciousMind(character);
    if (!mind) return [];

    return Object.values(mind.grantedSpells);
}
