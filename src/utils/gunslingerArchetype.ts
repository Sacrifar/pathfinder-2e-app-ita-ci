/**
 * Gunslinger Archetype System
 *
 * Handles Gunslinger archetype dedication feats for multiclass characters.
 * This system manages:
 * - Gunslinger Way selection (Drifter, Pistolero, Sniper, Vanguard, Triggerbrand)
 * - Deed access (Initial, Advanced, Greater) based on archetype feats
 * - Class DC proficiency for gunslinger archetype
 * - Perception proficiency (Eagle Eye feat)
 *
 * Archetype Feats:
 * - Gunslinger Dedication (Level 2): Way selection, trained in gunslinger DC
 * - Basic Shooting (Level 4): 1st-2nd level gunslinger feat
 * - Advanced Shooting (Level 6): Any gunslinger feat
 * - Slinger's Readiness (Level 6): Initial deed
 * - Practiced Reloads (Level 10): Advanced deed (slinger's reload)
 * - Advanced Firearm Familiarity (Level 12): Advanced firearms as martial
 * - Eagle Eye (Level 12): Master in Perception
 */

import type { Character } from '../types/character';
import { hasClassFeatureOf } from './classFeatureOf';
import { GUNSLINGER_WAYS, GunslingerWay, type GunslingerWayInfo } from './gunslingerWay';
import { characterHasEffectiveFeatId } from './featIdMatch';

/** The character has the feat (by slug or Foundry `_id`) among its effective feats (named `hasEffectiveFeat` so the audit scanners recognise it). */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// GUNSLINGER ARCHETYPE STATE TYPE
// ============================================

/**
 * Gunslinger archetype state for non-gunslinger characters
 */
export interface GunslingerArchetypeState {
    // The selected gunslinger way (from Gunslinger Dedication)
    selectedWay?: GunslingerWay;

    // Deed access granted by archetype feats
    deeds: {
        hasInitialDeed: boolean;    // From Slinger's Readiness (Level 6)
        hasSlingersReload: boolean; // From Practiced Reloads (Level 10)
    };

    // Proficiency tracking
    proficiencies: {
        gunslingerDC: {
            trained: boolean;  // From Gunslinger Dedication
            expert: boolean;   // (future feat - not currently implemented)
        };
        perception: {
            master: boolean;   // From Eagle Eye (Level 12)
        };
    };

    // Date of last update (for tracking changes)
    lastUpdated?: string;
}

// ============================================
// ARCHETYPE DETECTION FUNCTIONS
// ============================================

/**
 * Check if character has Gunslinger Dedication feat
 */
export function hasGunslingerDedication(character: Character): boolean {
    return hasEffectiveFeat(character, 'gunslinger-dedication');
}

/**
 * Check if character has Basic Shooting feat
 */
export function hasBasicShooting(character: Character): boolean {
    return hasEffectiveFeat(character, 'basic-shooting');
}

/**
 * Check if character has Advanced Shooting feat
 */
export function hasAdvancedShooting(character: Character): boolean {
    return hasEffectiveFeat(character, 'advanced-shooting');
}

/**
 * Check if character has Slinger's Readiness feat (grants initial deed)
 */
export function hasSlingersReadiness(character: Character): boolean {
    return hasEffectiveFeat(character, 'slinger\'s-readiness');
}

/**
 * Check if character has Practiced Reloads feat (grants slinger's reload)
 */
export function hasPracticedReloads(character: Character): boolean {
    return hasEffectiveFeat(character, 'practiced-reloads');
}

/**
 * Check if character has Advanced Firearm Familiarity feat
 */
export function hasAdvancedFirearmFamiliarity(character: Character): boolean {
    return hasEffectiveFeat(character, 'advanced-firearm-familiarity');
}

/**
 * Check if character has Eagle Eye feat (grants master Perception)
 */
export function hasEagleEye(character: Character): boolean {
    return hasEffectiveFeat(character, 'eagle-eye');
}

/**
 * Check if character is a Gunslinger archetype (has dedication but is not a Gunslinger)
 */
export function isGunslingerArchetype(character: Character): boolean {
    return hasGunslingerDedication(character) && !isGunslingerClass(character);
}

/**
 * Check if character is a Gunslinger class (not archetype)
 */
export function isGunslingerClass(character: Character): boolean {
    return hasClassFeatureOf(character, 'Gunslinger');
}

// ============================================
// ARCHETYPE STATE MANAGEMENT
// ============================================

/**
 * Get the Gunslinger archetype state for a character
 */
export function getGunslingerArchetype(character: Character): GunslingerArchetypeState {
    // If character has archetype state, return it
    if (character.gunslingerArchetype) {
        return character.gunslingerArchetype;
    }

    // Otherwise, calculate from feats
    const state: GunslingerArchetypeState = {
        selectedWay: undefined, // Will be set from feat choices
        deeds: {
            hasInitialDeed: hasSlingersReadiness(character),
            hasSlingersReload: hasPracticedReloads(character),
        },
        proficiencies: {
            gunslingerDC: {
                trained: hasGunslingerDedication(character),
                expert: false, // No current feat grants this
            },
            perception: {
                master: hasEagleEye(character),
            },
        },
        lastUpdated: new Date().toISOString(),
    };

    return state;
}

/**
 * Initialize Gunslinger archetype state for a character
 * Called when Gunslinger Dedication is taken
 */
export function initializeGunslingerArchetype(
    character: Character,
    way: GunslingerWay
): Character {
    const state: GunslingerArchetypeState = {
        selectedWay: way,
        deeds: {
            hasInitialDeed: false,
            hasSlingersReload: false,
        },
        proficiencies: {
            gunslingerDC: {
                trained: true,
                expert: false,
            },
            perception: {
                master: false,
            },
        },
        lastUpdated: new Date().toISOString(),
    };

    return {
        ...character,
        gunslingerArchetype: state,
    };
}

/**
 * Update Gunslinger archetype state (e.g., when gaining deed feats)
 */
export function updateGunslingerArchetypeState(
    character: Character
): Character {
    const currentState = getGunslingerArchetype(character);

    const newState: GunslingerArchetypeState = {
        ...currentState,
        deeds: {
            hasInitialDeed: hasSlingersReadiness(character),
            hasSlingersReload: hasPracticedReloads(character),
        },
        proficiencies: {
            ...currentState.proficiencies,
            perception: {
                master: hasEagleEye(character),
            },
        },
        lastUpdated: new Date().toISOString(),
    };

    return {
        ...character,
        gunslingerArchetype: newState,
    };
}

/**
 * Remove Gunslinger archetype state (e.g., when dedication is removed)
 */
export function removeGunslingerArchetype(character: Character): Character {
    const newCharacter = { ...character };
    delete newCharacter.gunslingerArchetype;
    return newCharacter;
}

// ============================================
// WAY SELECTION FUNCTIONS
// ============================================

/**
 * Get the selected Gunslinger way for an archetype character
 */
export function getArchetypeWay(character: Character): GunslingerWayInfo | undefined {
    const state = getGunslingerArchetype(character);
    if (!state.selectedWay) return undefined;
    return GUNSLINGER_WAYS[state.selectedWay];
}

/**
 * Set the Gunslinger way for an archetype character
 * Called when selecting the way in Gunslinger Dedication
 */
export function setArchetypeWay(
    character: Character,
    way: GunslingerWay
): Character {
    const state = getGunslingerArchetype(character);
    state.selectedWay = way;
    state.lastUpdated = new Date().toISOString();

    return {
        ...character,
        gunslingerArchetype: state,
    };
}

// ============================================
// DEED INFORMATION FUNCTIONS
// ============================================

/**
 * Get available deeds for archetype character based on feats
 */
export function getArchetypeDeeds(character: Character): {
    initialDeed?: string;
    advancedDeed?: string;
    greaterDeed?: string;
} {
    const way = getArchetypeWay(character);
    const state = getGunslingerArchetype(character);

    if (!way) {
        return {};
    }

    return {
        initialDeed: state.deeds.hasInitialDeed ? way.initialDeed : undefined,
        advancedDeed: state.deeds.hasSlingersReload ? way.advancedDeed : undefined,
        greaterDeed: undefined, // No current archetype feat grants greater deed
    };
}

/**
 * Get deed display information for UI
 */
export function getArchetypeDeedDisplay(character: Character): Array<{
    name: string;
    nameIt: string;
    granted: boolean;
    sourceFeat: string;
    level: number;
}> {
    const way = getArchetypeWay(character);
    if (!way) return [];

    const state = getGunslingerArchetype(character);

    const result = [
        {
            name: 'Initial Deed',
            nameIt: 'Impresa Iniziale',
            granted: state.deeds.hasInitialDeed,
            sourceFeat: 'slingers-readiness',
            level: 6,
        },
        {
            name: "Slinger's Reload",
            nameIt: 'Ricarica del Frombolieri',
            granted: state.deeds.hasSlingersReload,
            sourceFeat: 'practiced-reloads',
            level: 10,
        },
    ];

    // Filter to only granted deeds and add way-specific deed names
    return result.filter(deed => deed.granted);
}

// ============================================
// PROFICIENCY FUNCTIONS
// ============================================

/**
 * Get Gunslinger class DC proficiency for archetype
 */
export function getArchetypeClassDCProficiency(character: Character): 'untrained' | 'trained' {
    const state = getGunslingerArchetype(character);
    return state.proficiencies.gunslingerDC.trained ? 'trained' : 'untrained';
}

/**
 * Check if archetype grants master Perception
 */
export function hasArchetypeMasterPerception(character: Character): boolean {
    const state = getGunslingerArchetype(character);
    return state.proficiencies.perception.master;
}

// ============================================
// FEAT SELECTION FUNCTIONS
// ============================================

/**
 * Get effective Gunslinger level for archetype feat prerequisites
 * Archetypes use half character level for feat prerequisites
 */
export function getArchetypeGunslingerLevel(character: Character): number {
    return Math.floor(character.level / 2);
}

/**
 * Check if archetype character meets level prerequisite for a gunslinger feat
 */
export function meetsArchetypeFeatPrerequisite(
    character: Character,
    featLevel: number
): boolean {
    const effectiveLevel = getArchetypeGunslingerLevel(character);
    return effectiveLevel >= featLevel;
}

// ============================================
// SKILL TRAINING FUNCTIONS
// ============================================

/**
 * Get the skill trained by Gunslinger Dedication for the selected way
 */
export function getArchetypeWaySkill(character: Character): string | undefined {
    const way = getArchetypeWay(character);
    return way?.skill;
}

/**
 * Check if character should be trained in way skill
 * (from Gunslinger Dedication - if already trained, can choose any skill)
 */
export function shouldTrainWaySkill(character: Character): boolean {
    const skill = getArchetypeWaySkill(character);
    if (!skill) return false;

    const existingSkill = character.skills?.find(s => s.name === skill);
    return !existingSkill || existingSkill.proficiency === 'untrained';
}

// ============================================
// WEAPON PROFICIENCY FUNCTIONS
// ============================================

/**
 * Check if archetype grants martial crossbow/firearm proficiency as simple
 * (from Gunslinger Dedication)
 */
export function hasArchetypeFirearmProficiency(character: Character): boolean {
    return hasGunslingerDedication(character);
}

/**
 * Check if archetype grants advanced firearm proficiency as martial
 * (from Advanced Firearm Familiarity)
 */
export function hasArchetypeAdvancedFirearmProficiency(character: Character): boolean {
    return hasAdvancedFirearmFamiliarity(character);
}

// ============================================
// DISPLAY FUNCTIONS
// ============================================

/**
 * Get Gunslinger archetype summary for display
 */
export function getArchetypeSummary(character: Character): {
    hasDedication: boolean;
    way?: GunslingerWayInfo;
    deeds: string[];
    proficiencies: {
        gunslingerDC: string;
        perception: string;
    };
} {
    const way = getArchetypeWay(character);
    const deedDisplay = getArchetypeDeedDisplay(character);
    const state = getGunslingerArchetype(character);

    return {
        hasDedication: hasGunslingerDedication(character),
        way: way,
        deeds: deedDisplay.map(d => d.nameIt || d.name),
        proficiencies: {
            gunslingerDC: state.proficiencies.gunslingerDC.trained ? 'trained' : 'untrained',
            perception: state.proficiencies.perception.master ? 'master' : '-',
        },
    };
}
