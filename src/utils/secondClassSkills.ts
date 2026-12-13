/**
 * Dual Class, starting skills (Gamemastery Guide p. 192): «For starting skills, apply the skills automatically granted by each class,
 * and then apply the larger number of additional skills». The second class's automatic skills are computed on its view
 * (`secondaryClassModalView`: the character with the second class as its class, its specialization and its own level-1 skill choice,
 * `secondaryClassSkillChoice`), with the same functions the first class uses.
 */
import type { Character } from '../types/character';
import { classes } from '../data';
import { activeSecondClassView as secondClassView } from './classFeatureOf';
import { getClassTrainedSkills } from './classTrainedSkills';
import { getSpecializationTrainedSkills } from './specializationSkills';
import { getBloodlineTrainedSkills } from './bloodlineSkills';
import { getEpithetTrainedSkills } from './exemplarEpithets';
import { getWarriorOfLegendSkills } from './fighterWarriorOfLegend';
import { isAvenger } from './rogueAvenger';

/** The class's level-1 skill choice when it is one of the class's options (a stale value is ignored, not deleted). */
export function validClassSkillChoice(classData: { skillChoices?: { options: string[] } } | undefined, choice: string | undefined): string | undefined {
    if (!choice || !classData?.skillChoices) return undefined;
    const lower = choice.toLowerCase();
    return classData.skillChoices.options.some(o => o.toLowerCase() === lower) ? choice : undefined;
}

/**
 * Skills the active second class trains for free: its fixed skills, its level-1 skill choice, its specialization's (racket, style,
 * methodology...), its bloodline's, its epithet's, Warrior of Legend's. Empty without an active second class.
 */
export function getSecondClassTrainedSkills(character: Partial<Character>): string[] {
    const view = secondClassView(character);
    if (!view) return [];
    const classData = classes.find(c => c.id === view.classId);
    return [
        ...getClassTrainedSkills(classData, view),
        validClassSkillChoice(classData, view.classSkillChoice),
        ...getSpecializationTrainedSkills(view),
        ...getBloodlineTrainedSkills(view, { classOnly: true }),
        ...getEpithetTrainedSkills(view),
        ...getWarriorOfLegendSkills(view),
    ].filter((s): s is string => !!s);
}

/** The fixed Lore the active second class trains (Commander: Warfare Lore, Thaumaturge: Esoteric Lore), if any. */
export function getSecondClassLore(character: Character): string | undefined {
    const view = secondClassView(character);
    return view ? classes.find(c => c.id === view.classId)?.classLore : undefined;
}

/** Additional skills of a class (the Rogue Avenger has 3 instead of the Rogue's 7). */
function additionalSkillsOf(character: Pick<Character, 'classId' | 'classSpecializationId'>): number {
    return isAvenger(character) ? 3 : classes.find(c => c.id === character.classId)?.additionalSkills || 0;
}

/** Additional starting skills (before Intelligence): the larger number of the two classes with Dual Class on, the class's otherwise. */
export function getAdditionalStartingSkills(character: Character): number {
    const own = additionalSkillsOf(character);
    const view = secondClassView(character);
    return view ? Math.max(own, additionalSkillsOf(view)) : own;
}
