import type { AbilityName, Character } from '../types';
import { getClassNameById } from '../data/classMetadata';
import { getPsychicKeyAbility } from './characterChoices';
import { isProjection } from './projectionMark';

/** Dark Archive p. 9. Empty means the Psychic still needs a mind. Only other classes use the saved boost. */
export function psychicClassBoost(
    character: Partial<Pick<Character, 'classId' | 'psychicSubconsciousMind'>>,
): AbilityName | '' | undefined {
    if (!character.classId || getClassNameById(character.classId) !== 'Psychic') return undefined;
    return getPsychicKeyAbility(character) ?? '';
}

/** Keep the stored field in sync, including on load. The second class never owns this boost. */
export function withPsychicMindBoost(character: Character, mindId: string | undefined): Character['abilityBoosts'] {
    const key = psychicClassBoost({ classId: character.classId, psychicSubconsciousMind: mindId });
    if (key === undefined || isProjection(character) || character.abilityBoosts?.class === key) return character.abilityBoosts;
    return { ...character.abilityBoosts, class: key as AbilityName };
}
