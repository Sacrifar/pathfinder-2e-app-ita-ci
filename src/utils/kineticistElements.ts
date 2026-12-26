import type { Character } from '../types';
import { getKineticistElementFromGateId } from '../data/classSpecializations';
import { KINETICIST_GATES_THRESHOLD_LEVELS } from '../data/classSpecializationRules';

export const KINETIC_ELEMENTS = ['air', 'earth', 'fire', 'metal', 'water', 'wood'];

/** An impulse needs ALL its elements (a composite one has two); one without any (Command Elemental) and a feat that is no impulse need none. */
export function hasImpulseElements(traits: readonly string[], elements: readonly string[]): boolean {
    const own = traits.map(t => t.toLowerCase());
    return !own.includes('impulse') || own.every(t => !KINETIC_ELEMENTS.includes(t) || elements.includes(t));
}

/** Elements available at a build level, without removing saved future thresholds. */
export function getKineticistElements(character: Character, level = character.level): string[] {
    const initial = Array.isArray(character.classSpecializationId) ? character.classSpecializationId : [character.classSpecializationId || ''];
    const forks = KINETICIST_GATES_THRESHOLD_LEVELS.filter(l => l <= level).flatMap(l => {
        const threshold = character.kineticistJunctions?.[l];
        return threshold?.choice === 'fork_the_path' ? [threshold.newElementGateId || ''] : [];
    });
    return [...new Set([...initial, ...forks].map(getKineticistElementFromGateId).filter((e): e is string => !!e))];
}
