import type { AbilityName, Character } from '../types';
import { getClassNameById } from '../data/classMetadata';
import { getRacketById } from './rogueRacket';
import { isProjection } from './projectionMark';
import { ELDRITCH_TRICKSTER_ARCHETYPES } from './rogueEldritchTrickster';
import { DEDICATION_SPELLCASTING } from './dedicationSpellcasting';

const ABILITY_KEYS: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

type KeyChoices = Pick<Character, 'classSpecializationId' | 'eldritchTricksterArchetype'>;

function racketKeys({ classSpecializationId, eldritchTricksterArchetype: id }: KeyChoices): AbilityName[] {
    const spec = Array.isArray(classSpecializationId) ? classSpecializationId[0] : classSpecializationId;
    const racket = spec ? getRacketById(spec) : null;
    if (racket?.id !== 'racket_eldritch_trickster') {
        return ABILITY_KEYS.filter(key => key === racket?.keyAbilityOption);
    }
    // The granted dedication can have no slots yet (Summoner), or two qualifying attributes (Psychic).
    if (!id || !ELDRITCH_TRICKSTER_ARCHETYPES.some(a => a.id === id)) return [];
    const casting = DEDICATION_SPELLCASTING[id];
    return casting.keyAbility === 'choice' ? casting.keyChoices ?? ['int', 'cha'] : [casting.keyAbility];
}

/**
 * Attributes a class lets the player pick for its level-1 key attribute boost.
 * The Rogue adds the racket's alternative or the Eldritch Trickster dedication's spellcasting attribute.
 * Normally the class data's own list; Psychic has none in the Foundry data (its key attribute follows the
 * subconscious mind: Intelligence or Charisma), so it falls back to those two.
 */
export function getClassKeyAbilityOptions(classId: string | undefined, rawKeyAbility: unknown, choices?: KeyChoices): AbilityName[] {
    const raw = (Array.isArray(rawKeyAbility) ? rawKeyAbility : rawKeyAbility ? [rawKeyAbility] : [])
        .filter((a): a is AbilityName => ABILITY_KEYS.includes(a as AbilityName));
    if (classId && choices && getClassNameById(classId) === 'Rogue') return [...new Set([...raw, ...racketKeys(choices)])];
    if (raw.length > 0) return raw;
    if (classId && getClassNameById(classId) === 'Psychic') return ['int', 'cha'];
    return [];
}

/** Replacing a racket can invalidate a saved boost. Keep the pick, but use the Rogue default in scores and DC. */
export function rogueClassKey(character: KeyChoices & Pick<Character, 'abilityBoosts'> & { classId?: string }): AbilityName | undefined {
    if (!character.classId || getClassNameById(character.classId) !== 'Rogue') return undefined;
    if (isProjection(character)) return 'dex';
    const saved = character.abilityBoosts?.class;
    return saved && getClassKeyAbilityOptions(character.classId, 'dex', character).includes(saved) ? saved : 'dex';
}

/**
 * The saved class boost after the class changed: the single key attribute when there is only one, the saved one
 * while it is still an option, otherwise cleared ('' = not chosen yet). No known options: left as it is.
 */
export function sanitizeClassBoost(saved: AbilityName | '' | undefined, options: AbilityName[]): AbilityName {
    if (options.length === 0) return (saved ?? '') as AbilityName;
    if (options.length === 1) return options[0];
    return (saved && options.includes(saved) ? saved : '') as AbilityName;
}
