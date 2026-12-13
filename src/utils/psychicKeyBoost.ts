import type { AbilityName, Character } from '../types';
import { getClassNameById } from '../data/classMetadata';
import { getPsychicKeyAbility } from './characterChoices';

const isPsychic = (character: Pick<Character, 'classId'>) => !!character.classId && getClassNameById(character.classId) === 'Psychic';

/** Psychic: the key attribute (Int or Cha) the chosen subconscious mind dictates; undefined for other classes or no mind yet. */
export function getPsychicSuggestedClassBoost(
    character: Pick<Character, 'classId' | 'psychicSubconsciousMind'>,
): AbilityName | undefined {
    if (!isPsychic(character)) return undefined;
    return getPsychicKeyAbility(character) as AbilityName | undefined;
}

/**
 * Class boost to store when a Psychic picks a subconscious mind: the mind's key attribute (still editable in the
 * Ability Boosts modal afterwards). Other classes, or an unknown mind, keep the boosts as they are.
 */
export function withPsychicMindBoost(character: Character, mindId: string | undefined): Character['abilityBoosts'] {
    const key = getPsychicSuggestedClassBoost({ classId: character.classId, psychicSubconsciousMind: mindId });
    return key ? { ...character.abilityBoosts, class: key } : character.abilityBoosts;
}
