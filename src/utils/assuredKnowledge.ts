/**
 * Assured Knowledge Utility Functions
 * Handles the Assured Knowledge feat which allows guaranteed Recall Knowledge results
 */

import { Character, Proficiency } from '@/types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { getProficiencyBonusForRank } from './proficiencyBonus';

/**
 * Check if a character has the Assured Knowledge feat
 */
export function hasAssuredKnowledge(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'assured-knowledge' || feat.featId === 'c6CS97Zs0DPmInaI'
    ) || false;
}

/**
 * Check if a character can use Assured Knowledge for a Recall Knowledge check
 *
 * @param character - The character to check
 * @param skillName - The skill being used for Recall Knowledge
 * @returns true if Assured Knowledge can be used
 */
export function canUseAssuredKnowledge(character: Character, _skillName: string): boolean {
    return hasAssuredKnowledge(character);
}

/**
 * Get the guaranteed result for Assured Knowledge
 * Returns 10 + proficiency bonus (no other modifiers apply)
 *
 * @param character - The character to check
 * @param skillName - The skill being used
 * @returns The guaranteed result (10 + proficiency bonus), or null if feat not applicable
 */
export function getAssuredKnowledgeResult(character: Character, skillName: string): number | null {
    if (!hasAssuredKnowledge(character)) {
        return null;
    }

    // Get the skill proficiency
    const skill = character.skills?.find(s => s.name.toLowerCase() === skillName.toLowerCase());
    if (!skill) {
        return null;
    }

    // Result is 10 + proficiency bonus (no other modifiers)
    return 10 + getProficiencyBonusForRank(skill.proficiency, character.level, character.variantRules?.proficiencyWithoutLevel);
}

/**
 * Check if a character meets the Automatic Knowledge feat prerequisite
 * using Assured Knowledge (expert in skill = meets prerequisite)
 *
 * @param character - The character to check
 * @param skillName - The skill to check
 * @returns true if the character meets the Automatic Knowledge prerequisite via Assured Knowledge
 */
export function meetsAutomaticKnowledgePrerequisiteViaAssuredKnowledge(
    character: Character,
    skillName: string
): boolean {
    if (!hasAssuredKnowledge(character)) {
        return false;
    }

    const skill = character.skills?.find(s => s.name.toLowerCase() === skillName.toLowerCase());
    if (!skill) {
        return false;
    }

    // Must be expert or higher in the skill
    const proficiencyOrder: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
    const currentIndex = proficiencyOrder.indexOf(skill.proficiency);

    return currentIndex >= 2; // expert or higher
}
