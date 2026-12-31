/**
 * Investigator Pursue a Lead System
 * Handles the Pursue a Lead exploration activity and investigation bonuses
 */

import { Character } from '@/types/character';
import { characterHasEffectiveFeatId } from './featIdMatch';

/**
 * The character has the feat (by slug) among its effective feats (active and at or below the character's level). A saved `featId` is the
 * slug or the Foundry `_id` (AGENTS.md "Feat / item identifiers"): `characterHasEffectiveFeatId` resolves both from the data, so no `_id`
 * is written here. Named `hasEffectiveFeat` so that the slug audits (featSlugUnknown) recognise the call sites.
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// PURSUE A LEAD STATE
// ============================================

export interface PursueALeadState {
    activeInvestigation?: string;  // The current question/lead being investigated
    investigationTargets: string[]; // Creatures or subjects being investigated
    roundStarted?: number;          // When the investigation started
    cluesFound: number;             // Number of clues found
}

// ============================================
// PURSUE A LEAD HELPER FUNCTIONS
// ============================================

/**
 * Get the character's Pursue a Lead state
 */
export function getPursueALeadState(character: Character): PursueALeadState {
    return character.investigatorPursueALead || {
        investigationTargets: [],
        cluesFound: 0,
    };
}

/**
 * Get the Pursue a Lead bonus
 * Base: +1, increases to +2 at level 9 with Investigator Expertise
 */
export function getPursueALeadBonus(character: Character): number {
    const level = character.level || 1;
    // Investigator Expertise is a 9th-level CLASS FEATURE, not a feat (Player Core 2: "Your circumstance bonus from Pursue a Lead increases to +2"):
    // the level is the whole rule, there is no feat to look for.
    return level >= 9 ? 2 : 1;
}

/**
 * Check if character is investigating a specific target
 */
export function isInvestigatingTarget(character: Character, targetId: string): boolean {
    const state = getPursueALeadState(character);
    return state.investigationTargets.includes(targetId);
}

/**
 * Add a target to the investigation
 */
export function addInvestigationTarget(
    character: Character,
    targetId: string
): Character {
    const state = getPursueALeadState(character);
    targetId = targetId.trim();
    if (!targetId || state.investigationTargets.length >= 2 ||
        state.investigationTargets.some(q => q.trim().toLowerCase() === targetId.toLowerCase())) return character;

    return {
        ...character,
        investigatorPursueALead: {
            ...state,
            activeInvestigation: state.activeInvestigation ?? targetId,
            investigationTargets: [...state.investigationTargets, targetId],
            roundStarted: state.roundStarted || new Date().getTime(),
        },
    };
}

/**
 * Remove a target from the investigation
 */
export function removeInvestigationTarget(
    character: Character,
    targetId: string
): Character {
    const state = getPursueALeadState(character);
    return {
        ...character,
        investigatorPursueALead: {
            ...state,
            activeInvestigation: state.activeInvestigation === targetId
                ? state.investigationTargets.find(t => t !== targetId) : state.activeInvestigation,
            investigationTargets: state.investigationTargets.filter(t => t !== targetId),
        },
    };
}

/**
 * Clear all investigation targets (end of investigation)
 */
export function clearInvestigationTargets(character: Character): Character {
    return {
        ...character,
        investigatorPursueALead: {
            investigationTargets: [],
            cluesFound: 0,
        },
    };
}

/**
 * Increment clues found counter
 */
export function incrementCluesFound(character: Character): Character {
    const state = getPursueALeadState(character);
    return {
        ...character,
        investigatorPursueALead: {
            ...state,
            cluesFound: state.cluesFound + 1,
        },
    };
}

/**
 * Check if Pursue a Lead bonus applies to a check
 * (only against investigated targets)
 */
export function pursueALeadBonusApplies(
    character: Character,
    targetId: string
): boolean {
    return isInvestigatingTarget(character, targetId);
}

/**
 * Get the investigation bonus with Detective's Readiness
 * (applies to saves as well as Perception and skill checks)
 */
export function getInvestigationBonusWithReadiness(
    character: Character,
    checkType: 'perception' | 'skill' | 'save'
): number {
    const baseBonus = getPursueALeadBonus(character);
    const hasDetectivesReadiness = hasEffectiveFeat(character, 'detective\'s-readiness');

    // Detective's Readiness allows bonus on saving throws
    if (checkType === 'save' && !hasDetectivesReadiness) {
        return 0;
    }

    return baseBonus;
}

/**
 * Check if character can use Clue In reaction
 */
export function canUseClueIn(_character: Character): boolean {
    // Clue In can be used once per round when an ally fails a check
    // This would need round tracking
    return true;
}

/**
 * Check if character can use Ongoing Investigation
 * (can Investigate while moving at full Speed)
 */
export function hasOngoingInvestigation(character: Character): boolean {
    return hasEffectiveFeat(character, 'ongoing-investigation');
}

/**
 * Check if character has Thorough Research feat
 * (successful Recall Knowledge gives additional information; no numeric bonus)
 */
export function hasThoroughResearch(character: Character): boolean {
    return hasEffectiveFeat(character, 'thorough-research');
}

/**
 * Check if character has Connect the Dots feat
 */
export function hasConnectTheDots(character: Character): boolean {
    return hasEffectiveFeat(character, 'connect-the-dots');
}

/**
 * Check if character can use Clue Them All In feat
 * (can use Clue In on all allies with one reaction)
 */
export function hasClueThemAllIn(character: Character): boolean {
    return hasEffectiveFeat(character, 'clue-them-all-in');
}

/**
 * Get all investigation targets for display
 */
export function getInvestigationTargets(character: Character): string[] {
    const state = getPursueALeadState(character);
    return state.investigationTargets;
}

/**
 * Get the number of active investigations
 */
export function getActiveInvestigationCount(character: Character): number {
    const state = getPursueALeadState(character);
    return state.investigationTargets.length;
}

/**
 * Check if character has Just One More Thing feat
 * (can use Clue In one additional time per round)
 */
export function hasJustOneMoreThing(character: Character): boolean {
    return hasEffectiveFeat(character, 'just-one-more-thing');
}

/**
 * Check if character has Suspect of Opportunity feat
 * (can Pursue a Lead as a free action when a creature acts)
 */
export function hasSuspectOfOpportunity(character: Character): boolean {
    return hasEffectiveFeat(character, 'suspect-of-opportunity');
}

/**
 * Check if character has Ongoing Strategy feat
 * (Pursue a Lead lasts until the end of your next turn)
 */
export function hasOngoingStrategy(character: Character): boolean {
    return hasEffectiveFeat(character, 'ongoing-strategy');
}

/**
 * Check if character has Strategic Repose feat
 * (can rest without ending Pursue a Lead)
 */
export function hasStrategicRepose(character: Character): boolean {
    return hasEffectiveFeat(character, 'strategic-repose');
}
