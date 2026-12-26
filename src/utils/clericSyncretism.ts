/**
 * Cleric feat Syncretism: a second deity.
 * - Cloistered cleric: one domain of the second deity (as Expanded Domain Initiate).
 * - Any other doctrine: the second deity's favored weapon as a second favored weapon.
 * Choices on the feat: [0] = second deity id, [1] = domain id (Cloistered) or 'favored-weapon'.
 */

import type { Character } from '../types/character';
import { getDeityById } from '../data/deities';
import { getEffectiveFeats } from './featSlotUsage';

export const SYNCRETISM_FAVORED_WEAPON = 'favored-weapon';

const isSyncretismId = (id: string) => id === 'syncretism' || id === 'yVC5pVZaWczYWGTa';

function isCloistered(character: Character): boolean {
    const spec = Array.isArray(character.classSpecializationId) ? character.classSpecializationId[0] : character.classSpecializationId;
    return spec !== 'doctrine_warpriest' && spec !== 'doctrine_battle_creed';
}

/** Syncretism picks active at the character's level: second deity and the benefit chosen. */
export function getSyncretismPicks(character: Character): Array<{ deityId: string; benefit?: string }> {
    const lvl = character.level || 1;
    const out: Array<{ deityId: string; benefit?: string }> = [];
    for (const f of getEffectiveFeats(character)) {
        if (f.level > lvl || !isSyncretismId(f.featId)) continue;
        const deityId = f.choices?.[0];
        if (deityId && getDeityById(deityId)) out.push({ deityId, benefit: f.choices?.[1] });
    }
    return out;
}

/** Domain granted by Syncretism (Cloistered): the initial domain spell of the second deity's domain. */
export function getSyncretismDomains(character: Character): string[] {
    if (!isCloistered(character)) return [];
    return getSyncretismPicks(character).map(p => p.benefit).filter((d): d is string => !!d && d !== SYNCRETISM_FAVORED_WEAPON);
}

/** Favored weapon ids (deity weapon refs) added by Syncretism for non-Cloistered doctrines. */
export function getSyncretismFavoredWeaponIds(character: Character): string[] {
    if (isCloistered(character)) return [];
    return getSyncretismPicks(character).flatMap(p => (getDeityById(p.deityId)?.favoredWeapons ?? []).map(w => w.id));
}

/** Domain options for the second choice: the second deity's domains (Cloistered) or the favored weapon. */
export function getSyncretismBenefitOptions(character: Character, secondDeityId: string | undefined, taken: string[]): string[] {
    if (!isCloistered(character)) return [SYNCRETISM_FAVORED_WEAPON];
    const deity = secondDeityId ? getDeityById(secondDeityId) : undefined;
    if (!deity) return [];
    return [...new Set([...deity.domains, ...(deity.alternateDomains || [])])].filter(d => !taken.includes(d));
}
