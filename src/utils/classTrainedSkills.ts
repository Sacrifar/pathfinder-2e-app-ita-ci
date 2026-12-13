/**
 * Skills a class trains for free at level 1 for THIS character.
 * `classData.trainedSkills` already includes the skills the class data trains through a fixed rule
 * (Ranger: Nature, an ActiveEffectLike with predicate `not feature:vindicator`); here the skills that a
 * class feature of the character switches off are removed (Vindicator trains Religion instead, see
 * `getSpecializationTrainedSkills`). Pure.
 */

import type { Character } from '../types/character';
import { isVindicator } from './rangerHuntersEdge';

interface ClassTrainedSkillsData {
    trainedSkills?: string[];
    trainedSkillsUnlessFeature?: Record<string, string>;
}

/** Class features that can switch a class skill off. Only the ones the class data names are listed. */
function characterHasClassFeature(character: Partial<Character>, featureSlug: string): boolean {
    if (featureSlug === 'vindicator') return isVindicator(character as Character);
    return false;
}

/**
 * First background skill that the class also trains (the player then picks a replacement bonus skill),
 * and whether the current bonus skill (skillIncreases[0]) is already that skill.
 * `classSkills` must be the character's EFFECTIVE class skills (`getClassTrainedSkills`), not the raw class list.
 */
export function findBackgroundClassSkillOverlap(
    backgroundSkills: string[] | undefined,
    classSkills: string[] | undefined,
    currentBonusSkill: string | undefined
): { skill: string; bonusMatches: boolean } | null {
    if (!classSkills || classSkills.length === 0 || !backgroundSkills) return null;
    for (const bgSkill of backgroundSkills) {
        const bgSkillLower = bgSkill.toLowerCase();
        if (classSkills.some(classSkill => classSkill.toLowerCase() === bgSkillLower)) {
            return { skill: bgSkill, bonusMatches: !!currentBonusSkill && currentBonusSkill.toLowerCase() === bgSkillLower };
        }
    }
    return null;
}

/**
 * True when the overlap bonus skill (skillIncreases[0]) is still justified for this character: the background
 * trains a skill the class (for this character) also trains. A stored pick without a real overlap is dormant data
 * (kept so that switching back, e.g. Vindicator -> another Hunter's Edge, restores it) and must not train anything.
 */
export function hasBackgroundClassOverlap(
    classData: ClassTrainedSkillsData | null | undefined,
    character: Partial<Character>,
    backgroundSkills: string[] | undefined,
): boolean {
    return findBackgroundClassSkillOverlap(backgroundSkills, getClassTrainedSkills(classData, character), undefined) !== null;
}

export function getClassTrainedSkills(
    classData: ClassTrainedSkillsData | null | undefined,
    character: Partial<Character>,
): string[] {
    const skills = classData?.trainedSkills ?? [];
    const unless = classData?.trainedSkillsUnlessFeature;
    if (!unless) return skills;
    return skills.filter(skill => {
        const feature = unless[skill.toLowerCase()];
        return !feature || !characterHasClassFeature(character, feature);
    });
}
