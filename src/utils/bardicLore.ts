/**
 * Bardic Lore Utility Functions
 * Handles the Bardic Lore feat which creates a special Lore skill (its rank: fixedRankLores.ts)
 */

import type { Character } from '@/types/character';
import { getClassNameById } from '../data/classSpecializations';
import { getEffectiveFeats } from './featSlotUsage';
import { museMatches } from './bardMuse';

/**
 * The special skill name for Bardic Lore
 */
export const BARDIC_LORE_SKILL_NAME = 'Bardic Lore';

/**
 * Check if a character has the Bardic Lore feat
 */
export function hasBardicLoreFeat(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'bardic-lore' || feat.featId === 'uVXEZblPRuCyPRua'
    ) || false;
}

/**
 * Check if a character is a Bard with the Enigma muse
 * (prerequisite for Bardic Lore)
 */
export function hasEnigmaMuse(character: Character): boolean {
    const className = getClassNameById(character.classId);
    if (className !== 'Bard') return false;

    // Check if Enigma muse is selected
    // B725: l'id nei dati e' `muse_enigma` (museMatches accetta anche lo slug nudo)
    return museMatches(character.classSpecializationId, 'enigma');
}

/**
 * Check if a given skill is Bardic Lore
 *
 * @param skillName - The name of the skill to check
 * @returns true if this is the Bardic Lore skill
 */
export function isBardicLore(skillName: string): boolean {
    return skillName.toLowerCase() === BARDIC_LORE_SKILL_NAME.toLowerCase();
}

/**
 * Check if Bardic Lore can be used for a particular task
 * Bardic Lore can only be used for Recall Knowledge actions
 *
 * @param skillName - The name of the skill
 * @param action - The action being attempted (e.g., 'recall-knowledge')
 * @returns true if Bardic Lore can be used for this action
 */
export function canUseBardicLoreForAction(skillName: string, action: string): boolean {
    return isBardicLore(skillName) && action.toLowerCase() === 'recall-knowledge';
}

/**
 * Check if Bardic Lore should be displayed as a special Lore skill
 * (for UI purposes - to show that it can only be used for Recall Knowledge)
 *
 * @param skillName - The name of the skill
 * @returns true if this skill should be displayed as special Lore
 */
export function isSpecialLoreSkill(skillName: string): boolean {
    return isBardicLore(skillName);
}
