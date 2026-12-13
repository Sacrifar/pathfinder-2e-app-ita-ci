import type { AbilityName } from '../types';
import { getClassNameById } from '../data/classMetadata';

const ABILITY_KEYS: AbilityName[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

/**
 * Attributes a class lets the player pick for its level-1 key attribute boost.
 * Normally the class data's own list; Psychic has none in the Foundry data (its key attribute follows the
 * subconscious mind: Intelligence or Charisma), so it falls back to those two.
 */
export function getClassKeyAbilityOptions(classId: string | undefined, rawKeyAbility: unknown): AbilityName[] {
    const raw = (Array.isArray(rawKeyAbility) ? rawKeyAbility : rawKeyAbility ? [rawKeyAbility] : [])
        .filter((a): a is AbilityName => ABILITY_KEYS.includes(a as AbilityName));
    if (raw.length > 0) return raw;
    if (classId && getClassNameById(classId) === 'Psychic') return ['int', 'cha'];
    return [];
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
