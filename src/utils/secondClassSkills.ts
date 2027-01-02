/**
 * Dual Class, starting skills (Gamemastery Guide p. 192): «For starting skills, apply the skills automatically granted by each class,
 * and then apply the larger number of additional skills». The second class's automatic skills are computed on its view
 * (`secondaryClassModalView`: the character with the second class as its class, its specialization and its own level-1 skill choice,
 * `secondaryClassSkillChoice`), with the same functions the first class uses.
 */
import type { Character } from '../types/character';
import { classes } from '../data';
import { activeSecondClassView as secondClassView } from './classFeatureOf';
import { getClassSkillChoice, getClassTrainedSkills, isBloodrager } from './classTrainedSkills';
import { getSpecializationTrainedSkills } from './specializationSkills';
import { getBloodlineTrainedSkills } from './bloodlineSkills';
import { getEpithetTrainedSkills } from './exemplarEpithets';
import { isAvenger } from './rogueAvenger';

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
        getClassSkillChoice(classData, view).selected,
        ...getSpecializationTrainedSkills(view),
        ...getBloodlineTrainedSkills(view, { classOnly: true }),
        ...getEpithetTrainedSkills(view),
    ].filter((s): s is string => !!s);
}

/** Additional skills of a class (the Rogue Avenger has 3 instead of the Rogue's 7). */
function additionalSkillsOf(character: Pick<Character, 'classId' | 'classSpecializationId'>): number {
    if (isBloodrager(character)) return 2;
    return isAvenger(character) ? 3 : classes.find(c => c.id === character.classId)?.additionalSkills || 0;
}

/** Additional starting skills (before Intelligence): the larger number of the two classes with Dual Class on, the class's otherwise. */
export function getAdditionalStartingSkills(character: Character): number {
    const own = additionalSkillsOf(character);
    const view = secondClassView(character);
    return view ? Math.max(own, additionalSkillsOf(view)) : own;
}
