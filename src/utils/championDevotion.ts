/**
 * Champion devotion spell (Player Core "Devotion Spells"): a Champion with a deity gets Lay on Hands if the
 * deity allows heal, Touch of the Void if it allows harm (Shields of the Spirit is the alternative choice, and
 * the only one that works without a deity).
 * Pure; spell ids are resolved from the spell data by name.
 */

import type { Character } from '../types/character';
import { classViewOf } from './classFeatureOf';
import { getDeityById } from '../data/deities';
import { getSpellIdByName } from './magusSpellcasting';

/** Every spell this module can grant (used to rebuild the focus list from scratch). */
export const CHAMPION_DEVOTION_SPELL_NAMES = ['Lay on Hands', 'Touch of the Void', 'Shields of the Spirit'];

export const DESECRATION_CAUSE_ID = '8YIA0jh64Ecz0TG6'; // Foundry _id of the Desecration cause
export const INIQUITY_CAUSE_ID = 'EQ6DVIQHAUXUhY6Y'; // Foundry _id of the Iniquity cause
const UNHOLY_CAUSE_IDS = [DESECRATION_CAUSE_ID, INIQUITY_CAUSE_ID];

/**
 * Player Core: choose Shields of the Spirit or the spell of your deity's font (heal -> Lay on Hands,
 * harm -> Touch of the Void). If the deity allows both, `championDevotionChoice` decides; without a
 * choice the Desecration cause defaults to harm and every other cause to heal.
 */
export function getChampionDevotionSpellNames(character: Character): string[] {
    // Dual Class: the Champion may be the second class (its view carries its cause as classSpecializationId)
    const champion = classViewOf(character, 'Champion');
    if (!champion) return [];
    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    const choice = character.championDevotionChoice;
    // Player Core: Shields of the Spirit or the spell of the deity's divine font. Only the font spells need a deity: the Shields,
    // when picked, are granted with or without one. Without a deity and without that pick there is nothing to grant yet.
    if (choice === 'shields') return ['Shields of the Spirit'];
    if (!deity) return [];
    const font = deity.font;
    const spec = Array.isArray(champion.classSpecializationId) ? champion.classSpecializationId[0] : champion.classSpecializationId;
    const defaultHarm = !!spec && UNHOLY_CAUSE_IDS.includes(spec);
    if (font === 'both') {
        const harm = choice ? choice === 'harm' : defaultHarm;
        return [harm ? 'Touch of the Void' : 'Lay on Hands'];
    }
    if (font === 'harm') return ['Touch of the Void'];
    if (font === 'heal') return ['Lay on Hands'];
    return ['Shields of the Spirit'];
}

export function getChampionDevotionSpellIds(character: Character): string[] {
    return getChampionDevotionSpellNames(character)
        .map(getSpellIdByName)
        .filter((id): id is string => !!id);
}

/** All possible Champion devotion spell ids (managed set). */
export function getAllChampionDevotionSpellIds(): string[] {
    return CHAMPION_DEVOTION_SPELL_NAMES.map(getSpellIdByName).filter((id): id is string => !!id);
}
