/**
 * Feat id matching that tolerates both storage forms (Foundry `_id` and name slug).
 * Detection helpers are written with Foundry ids, but feats granted by other feats are stored by slug.
 */

import type { Character, CharacterFeat } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { getEffectiveFeats, getFeatsInPlay, isInactiveArchetypeFeat } from './featSlotUsage';

/** Check other copies before deduplication, at the grant's level even when planning a higher level. */
export function hasFeatAtGrantLevel(character: Character, slug: string, level: number, exclude: (entry: CharacterFeat) => boolean): boolean {
    return getFeatsInPlay({ ...character, level }).some(f => !exclude(f) && featIdMatches(f.featId, slug));
}

/** Slug of the feat an id (slug or Foundry `_id`) denotes; an id that is not in the data stays as it is. `getFeatById` is a cached Map lookup. */
const canonicalFeatId = (id: string): string => getFeatById(id)?.id ?? id;

/**
 * True when `storedId` (as saved on the character) denotes the feat identified by `wantedId`: BOTH are slug or Foundry `_id`, in any
 * combination (stored `_id` + wanted slug, stored slug + wanted `_id`, same form). Both are resolved to the feat's slug; an id that is
 * not a feat of the data (custom feats, unknown ids) is compared literally.
 */
export function featIdMatches(storedId: string, wantedId: string): boolean {
    if (storedId === wantedId) return true;
    return canonicalFeatId(storedId) === canonicalFeatId(wantedId);
}

/**
 * True when ANY of `ids` (slug or Foundry `_id`, in any mix) is among the character's EFFECTIVE feats: active (an archetype-slot entry with
 * Free Archetype off, or a child granted only by it, does not count) and at or below the character's level (`getEffectiveFeats`).
 * The detector helper of the class `*SimpleFeats` files: pass the slug, plus the `_id` only if it is not resolvable (it is resolved from the data).
 */
export function characterHasEffectiveFeatId(character: Parameters<typeof getEffectiveFeats>[0], ...ids: string[]): boolean {
    return getEffectiveFeats(character).some(f => ids.some(id => featIdMatches(f.featId, id)));
}

/**
 * True when the character owns the feat AND the entry is active: an archetype-slot entry with Free Archetype off (or a child granted
 * only by it) does not count. `variantRules` is read from the character itself; a bare `{ feats }` object (no `variantRules`) is
 * matched on every entry.
 */
export function characterHasFeatId(
    character: Pick<Character, 'feats'> & Partial<Pick<Character, 'variantRules' | 'classId' | 'secondaryClassId'>>,
    wantedId: string,
): boolean {
    const feats = character.feats ?? [];
    if (!feats.some(f => !f.customBackgroundGrant?.inactive && featIdMatches(f.featId, wantedId))) return false;
    if (!character.variantRules) return true;
    // the classes too: a skill feat of a level only the second class gives is inactive with Dual Class off (isSecondClassOnlySkillFeat)
    const withRules = { variantRules: character.variantRules, classId: character.classId, secondaryClassId: character.secondaryClassId, feats };
    return feats.some(f => featIdMatches(f.featId, wantedId) && !isInactiveArchetypeFeat(withRules, f));
}
