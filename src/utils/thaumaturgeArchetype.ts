/**
 * Thaumaturge Archetype System
 *
 * Handles Thaumaturge archetype dedication feats for multiclass characters.
 * This system manages:
 * - Implement selection (1 of 10 implements: amulet, bell, chalice, lantern, mirror, regalia, shield, tome, wand, weapon)
 * - Esoterica pool for using implement actions
 * - Glimpse Vulnerability action
 * - Implement Initiate benefit
 * - Skill proficiencies (Arcana, Nature, Occultism, Religion)
 * - Will save mastery (Resolute feat)
 *
 * Archetype Feats:
 * - Thaumaturge Dedication (Level 2): Implement selection, Glimpse Vulnerability, esoterica, skill training
 * - Basic Thaumaturgy (Level 4): 1st- or 2nd-level thaumaturge feat
 * - Implement Initiate (Level 6): Implement's initiate benefit
 * - Advanced Thaumaturgy (Level 6): Additional thaumaturge feat (repeatable)
 * - Magical Knowledge (Level 8): Skill proficiencies + skill feat
 * - Resolute (Level 12): Will save mastery
 */

import type { Character } from '../types/character';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { getClassDC } from './sheetStats';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectiveFeats } from './featSlotUsage';
import { characterHasEffectiveFeatId, featIdMatches } from './featIdMatch';

/** The character has the feat (by slug or Foundry `_id`) among its effective feats (named `hasEffectiveFeat` so the audit scanners recognise it). */
const hasEffectiveFeat = characterHasEffectiveFeatId;
import {
    THAUMATURGE_IMPLEMENTS,
    type ThaumaturgeImplement,
    getImplementById,
    getImplementBenefitText,
} from './thaumaturgeImplement';

// ============================================
// THAUMATURGE ARCHETYPE STATE TYPE
// ============================================

/**
 * Thaumaturge archetype state for non-thaumaturge characters
 */
export interface ThaumaturgeArchetypeState {
    // The selected implement (from Thaumaturge Dedication)
    selectedImplement?: string;

    // Esoterica pool (for using implement actions)
    esotericaPool: {
        current: number;
        max: number;
    };

    // Feat access tracking
    feats: {
        hasDedication: boolean;           // Thaumaturge Dedication (Level 2)
        hasBasicThaumaturgy: boolean;     // Basic Thaumaturgy (Level 4)
        hasImplementInitiate: boolean;    // Implement Initiate (Level 6)
        hasAdvancedThaumaturgy: number;   // Advanced Thaumaturgy (Level 6) - repeatable
        hasMagicalKnowledge: boolean;     // Magical Knowledge (Level 8)
        hasResolute: boolean;             // Resolute (Level 12)
    };

    // Proficiency tracking
    proficiencies: {
        thaumaturgeDC: {
            trained: boolean;
        };
        will: {
            master: boolean;  // From Resolute feat
        };
        skills: {
            arcana: 'untrained' | 'trained' | 'expert' | 'master';
            nature: 'untrained' | 'trained' | 'expert' | 'master';
            occultism: 'untrained' | 'trained' | 'expert' | 'master';
            religion: 'untrained' | 'trained' | 'expert' | 'master';
        };
    };

    // Date of last update (for tracking changes)
    lastUpdated?: string;
}

// ============================================
// ARCHETYPE FEAT DETECTION FUNCTIONS
// ============================================

/**
 * Check if character has Thaumaturge Dedication feat
 */
export function hasThaumaturgeDedication(character: Character): boolean {
    return hasEffectiveFeat(character, 'thaumaturge-dedication');
}

/**
 * Check if character has Basic Thaumaturgy feat
 */
export function hasBasicThaumaturgy(character: Character): boolean {
    return hasEffectiveFeat(character, 'basic-thaumaturgy');
}

/**
 * Check if character has Implement Initiate feat
 */
export function hasImplementInitiate(character: Character): boolean {
    return hasEffectiveFeat(character, 'implement-initiate');
}

/**
 * Count Advanced Thaumaturgy feats (repeatable)
 */
export function getAdvancedThaumaturgyCount(character: Character): number {
    return getEffectiveFeats(character).filter(f => featIdMatches(f.featId, 'advanced-thaumaturgy')).length;
}

/**
 * Check if character has Magical Knowledge feat
 */
export function hasMagicalKnowledge(character: Character): boolean {
    return getEffectiveFeats(character).some(f => f.featId === 'magical-knowledge' || f.featId === 'yOybxBkebeeuHWuy');
}

/**
 * Check if character has Resolute feat
 */
export function hasResolute(character: Character): boolean {
    return hasEffectiveFeat(character, 'resolute');
}

/**
 * Check if character is a Thaumaturge archetype (has dedication but is not Thaumaturge class)
 */
export function isThaumaturgeArchetype(character: Character): boolean {
    return hasThaumaturgeDedication(character) && !isThaumaturgeClass(character);
}

/**
 * Check if character is a Thaumaturge class (not archetype)
 */
export function isThaumaturgeClass(character: Character): boolean {
    return !!character.classId && character.classId === getClassIdByName('Thaumaturge');
}

// ============================================
// ARCHETYPE STATE MANAGEMENT
// ============================================

/**
 * Get the Thaumaturge archetype state for a character
 */
export function getThaumaturgeArchetype(character: Character): ThaumaturgeArchetypeState {
    // If character has archetype state, return it
    if (character.thaumaturgeArchetype) {
        return character.thaumaturgeArchetype;
    }

    // Otherwise, calculate from feats
    const state: ThaumaturgeArchetypeState = {
        selectedImplement: undefined,
        esotericaPool: {
            current: 0,
            max: calculateMaxEsoterica(character),
        },
        feats: {
            hasDedication: hasThaumaturgeDedication(character),
            hasBasicThaumaturgy: hasBasicThaumaturgy(character),
            hasImplementInitiate: hasImplementInitiate(character),
            hasAdvancedThaumaturgy: getAdvancedThaumaturgyCount(character),
            hasMagicalKnowledge: hasMagicalKnowledge(character),
            hasResolute: hasResolute(character),
        },
        proficiencies: {
            thaumaturgeDC: {
                trained: hasThaumaturgeDedication(character),
            },
            will: {
                master: hasResolute(character),
            },
            skills: {
                arcana: 'untrained',
                nature: 'untrained',
                occultism: 'untrained',
                religion: 'untrained',
            },
        },
        lastUpdated: new Date().toISOString(),
    };

    return state;
}

/**
 * Calculate max esoterica pool based on implements
 * For archetype: 1 esoterica per implement selected
 */
export function calculateMaxEsoterica(character: Character): number {
    // Archetype only gets 1 implement from dedication
    return hasThaumaturgeDedication(character) ? 1 : 0;
}

/**
 * Initialize Thaumaturge archetype state for a character
 * Called when Thaumaturge Dedication is taken
 */
export function initializeThaumaturgeArchetype(
    character: Character,
    implementId: string,
    skillChoice?: string
): Character {
    const state: ThaumaturgeArchetypeState = {
        selectedImplement: implementId,
        esotericaPool: {
            current: 1,  // Start with full pool
            max: 1,
        },
        feats: {
            hasDedication: true,
            hasBasicThaumaturgy: false,
            hasImplementInitiate: false,
            hasAdvancedThaumaturgy: 0,
            hasMagicalKnowledge: false,
            hasResolute: false,
        },
        proficiencies: {
            thaumaturgeDC: { trained: true },
            will: { master: false },
            skills: {
                arcana: skillChoice === 'arcana' ? 'trained' : 'untrained',
                nature: skillChoice === 'nature' ? 'trained' : 'untrained',
                occultism: skillChoice === 'occultism' ? 'trained' : 'untrained',
                religion: skillChoice === 'religion' ? 'trained' : 'untrained',
            },
        },
        lastUpdated: new Date().toISOString(),
    };

    return {
        ...character,
        thaumaturgeArchetype: state,
    };
}

/**
 * Update Thaumaturge archetype state (e.g., when gaining additional feats)
 */
export function updateThaumaturgeArchetypeState(
    character: Character
): Character {
    const currentState = getThaumaturgeArchetype(character);

    const newState: ThaumaturgeArchetypeState = {
        ...currentState,
        feats: {
            hasDedication: hasThaumaturgeDedication(character),
            hasBasicThaumaturgy: hasBasicThaumaturgy(character),
            hasImplementInitiate: hasImplementInitiate(character),
            hasAdvancedThaumaturgy: getAdvancedThaumaturgyCount(character),
            hasMagicalKnowledge: hasMagicalKnowledge(character),
            hasResolute: hasResolute(character),
        },
        proficiencies: {
            thaumaturgeDC: { trained: true },
            will: { master: hasResolute(character) },
            skills: currentState.proficiencies.skills,
        },
        lastUpdated: new Date().toISOString(),
    };

    return {
        ...character,
        thaumaturgeArchetype: newState,
    };
}

/**
 * Remove Thaumaturge archetype state (e.g., when dedication is removed)
 */
export function removeThaumaturgeArchetype(character: Character): Character {
    const newCharacter = { ...character };
    delete newCharacter.thaumaturgeArchetype;
    return newCharacter;
}

// ============================================
// IMPLEMENT SELECTION FUNCTIONS
// ============================================

/**
 * Get the selected implement for an archetype character
 */
export function getArchetypeImplement(character: Character): ThaumaturgeImplement | null {
    const state = getThaumaturgeArchetype(character);
    if (!state.selectedImplement) return null;
    return getImplementById(state.selectedImplement);
}

/**
 * Set the implement for an archetype character
 * Called when selecting the implement in Thaumaturge Dedication
 */
export function setArchetypeImplement(
    character: Character,
    implementId: string
): Character {
    const state = getThaumaturgeArchetype(character);
    state.selectedImplement = implementId;
    state.lastUpdated = new Date().toISOString();

    return {
        ...character,
        thaumaturgeArchetype: state,
    };
}

// ============================================
// ESOTERICA POOL FUNCTIONS
// ============================================

/**
 * Spend esoterica to use an implement action
 */
export function spendEsoterica(character: Character): Character {
    const state = getThaumaturgeArchetype(character);
    if (state.esotericaPool.current > 0) {
        state.esotericaPool.current--;
    }

    return {
        ...character,
        thaumaturgeArchetype: state,
    };
}

/**
 * Refocus to restore esoterica pool
 */
export function refocusEsoterica(character: Character): Character {
    const state = getThaumaturgeArchetype(character);
    state.esotericaPool.current = state.esotericaPool.max;

    return {
        ...character,
        thaumaturgeArchetype: state,
    };
}

/**
 * Get current esoterica for display
 */
export function getEsoterica(character: Character): {
    current: number;
    max: number;
} {
    const state = getThaumaturgeArchetype(character);
    return {
        current: state.esotericaPool.current,
        max: state.esotericaPool.max,
    };
}

// ============================================
// GLIMPSE VULNERABILITY FUNCTIONS
// ============================================

/**
 * Check if archetype character can use Glimpse Vulnerability
 * Requires Thaumaturge Dedication
 */
export function canUseGlimpseVulnerability(character: Character): boolean {
    return hasThaumaturgeDedication(character);
}

/**
 * Get Thaumaturge DC for Glimpse Vulnerability
 */
export function getThaumaturgeDC(character: Character): number {
    // Same source as the sheet's class DC box: the trained thaumaturge class DC the dedication grants, with condition penalties
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    return getClassDC(character, undefined, penalties).find(dc => dc.classType === 'Thaumaturge')?.value ?? 0;
}

// ============================================
// IMPLEMENT BENEFIT FUNCTIONS
// ============================================

/**
 * Check if archetype character has implement's initiate benefit
 * Requires Implement Initiate feat
 */
export function hasInitiateBenefit(character: Character): boolean {
    return hasImplementInitiate(character);
}

/**
 * Get the initiate benefit description for archetype character
 */
export function getArchetypeInitiateBenefit(character: Character, language: 'en' | 'it' = 'en'): string {
    if (!hasInitiateBenefit(character)) return '';
    const implement = getArchetypeImplement(character);
    return implement ? getImplementBenefitText(implement.id, 'initiate', language) : '';
}

// ============================================
// DISPLAY FUNCTIONS
// ============================================

/**
 * Get Thaumaturge archetype summary for display
 */
export function getArchetypeSummary(character: Character): {
    hasDedication: boolean;
    implement?: ThaumaturgeImplement;
    feats: string[];
    esoterica: {
        current: number;
        max: number;
    };
    proficiencies: {
        thaumaturgeDC: string;
        will: string;
    };
    glimpseVulnerabilityDC: number;
} {
    const implement = getArchetypeImplement(character);
    const state = getThaumaturgeArchetype(character);

    const featList: string[] = [];
    if (state.feats.hasDedication) featList.push('Thaumaturge Dedication');
    if (state.feats.hasBasicThaumaturgy) featList.push('Basic Thaumaturgy');
    if (state.feats.hasImplementInitiate) featList.push('Implement Initiate');
    for (let i = 0; i < state.feats.hasAdvancedThaumaturgy; i++) {
        featList.push('Advanced Thaumaturgy');
    }
    if (state.feats.hasMagicalKnowledge) featList.push('Magical Knowledge');
    if (state.feats.hasResolute) featList.push('Resolute');

    return {
        hasDedication: hasThaumaturgeDedication(character),
        implement: implement || undefined,
        feats: featList,
        esoterica: getEsoterica(character),
        proficiencies: {
            thaumaturgeDC: state.proficiencies.thaumaturgeDC.trained ? 'trained' : 'untrained',
            will: state.proficiencies.will.master ? 'master' : 'untrained',
        },
        glimpseVulnerabilityDC: getThaumaturgeDC(character),
    };
}

/**
 * Get available implements for archetype character selection
 */
export function getAvailableImplements(): ThaumaturgeImplement[] {
    return THAUMATURGE_IMPLEMENTS;
}
