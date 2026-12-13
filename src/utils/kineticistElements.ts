import type { Character } from '../types';
import { getKineticistElementFromGateId } from '../data/classSpecializations';
import { KINETICIST_GATES_THRESHOLD_LEVELS } from '../data/classSpecializationRules';

/** Elements available at a build level, without removing saved future thresholds. */
export function getKineticistElements(character: Character, level = character.level): string[] {
    const initial = Array.isArray(character.classSpecializationId) ? character.classSpecializationId : [character.classSpecializationId || ''];
    const forks = KINETICIST_GATES_THRESHOLD_LEVELS.filter(l => l <= level).flatMap(l => {
        const threshold = character.kineticistJunctions?.[l];
        return threshold?.choice === 'fork_the_path' ? [threshold.newElementGateId || ''] : [];
    });
    return [...new Set([...initial, ...forks].map(getKineticistElementFromGateId).filter((e): e is string => !!e))];
}
