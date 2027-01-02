/**
 * Skills a class trains for free at level 1 for THIS character.
 * `classData.trainedSkills` already includes the skills the class data trains through a fixed rule
 * (Ranger: Nature, an ActiveEffectLike with predicate `not feature:vindicator`); here the skills that a
 * class feature of the character switches off are removed (Vindicator trains Religion instead, see
 * `getSpecializationTrainedSkills`). Pure.
 */

import type { Character } from '../types/character';
import { getWarriorOfLegendSkills, getWarriorOfLegendType } from './fighterWarriorOfLegend';
import { isVindicator } from './rangerHuntersEdge';
import { getClassIdByName } from '../data/classMetadata';
import { getSelectedSpecializationIds } from './specializationKeys';

/** War of Immortals p. 60: the replacement applies from the instinct, before the level-2 Dedication. */
export function isBloodrager(character: Pick<Character, 'classId' | 'classSpecializationId'>): boolean {
    return !!character.classId && character.classId === getClassIdByName('Barbarian')
        && getSelectedSpecializationIds(character).includes('instinct_bloodrager');
}

interface ClassTrainedSkillsData {
    trainedSkills?: string[];
    trainedSkillsUnlessFeature?: Record<string, string>;
}

type ClassSkillChoices = { skillChoices?: { options: string[] } };

/** A choice saved for another class stays on the sheet but grants no training. */
export function getValidClassSkillChoice(classData: ClassSkillChoices | undefined, choice: string | undefined): string | undefined {
    if (!choice || !classData?.skillChoices) return undefined;
    const lower = choice.toLowerCase();
    return classData.skillChoices.options.some(o => o.toLowerCase() === lower) ? choice : undefined;
}

/** Use the view of the class making the choice. Warrior of Legend replaces the choice with two fixed skills. */
export function getClassSkillChoice(classData: ClassSkillChoices | undefined, character: Character) {
    if (getWarriorOfLegendType(character)) return { options: [], selected: undefined };
    return {
        options: classData?.skillChoices?.options ?? [],
        selected: getValidClassSkillChoice(classData, character.classSkillChoice),
    };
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
    character: Character,
    backgroundSkills: string[] | undefined,
): boolean {
    return findBackgroundClassSkillOverlap(backgroundSkills, getClassTrainedSkills(classData, character), undefined) !== null;
}

export function getClassTrainedSkills(
    classData: ClassTrainedSkillsData | null | undefined,
    character: Character,
): string[] {
    const skills = classData?.trainedSkills ?? [];
    if (isBloodrager(character)) return ['Athletics', 'Medicine'];
    const legend = getWarriorOfLegendSkills(character);
    if (legend.length) return [...skills, ...legend];
    const unless = classData?.trainedSkillsUnlessFeature;
    if (!unless) return skills;
    return skills.filter(skill => {
        const feature = unless[skill.toLowerCase()];
        return !feature || !characterHasClassFeature(character, feature);
    });
}
