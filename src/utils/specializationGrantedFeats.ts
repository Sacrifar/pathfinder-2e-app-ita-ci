/**
 * Feats granted by a class specialization (Investigator methodology, Bard muse, Swashbuckler style, Inventor innovation).
 * `applyClassSpecializationSelection` adds them when the player picks the specialization; this restores them on every
 * recalculation for sheets saved before that grant existed (an Esoterica Investigator from before 26 Oct has no Quick
 * Identification) or that lost the entry. Idempotent: the same object comes back when nothing is missing.
 * A copy of the feat the character owns (taken from a slot, granted by something else, slug or Foundry id) makes the grant
 * redundant only when it is already active at the grant's level (copy level <= grant level): a copy taken higher holds from
 * its own level, so it does not cover the grant at the levels below (it stays listed: builder-mode, never deleted).
 * Only 1st-level grants are restored: later ones (Dedications at 2nd level, Peerless Inventor at 20th) have their own
 * machinery and slot rules.
 * (Restore-only: unlike the rebuilt grants of ensureGrantedFeat.ts it never removes or realigns an entry, because the
 * selection path in characterSelections.ts also writes grants of every level under the same source tag.)
 */
import type { Character, CharacterFeat } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { getGrantedFeatsForSpecialization } from '../data/classGrantedFeats';
import { getOwnedFeatEntries } from './featSlotUsage';

/** Source tag of the feats a specialization grants (shared with the selection path). */
export const specializationGrantTag = (specializationId: string): string => `specialization:${specializationId}`;

/**
 * True when `feats` already holds the granted feat as the grant itself (same source tag, any level) or as a copy active
 * at the grant's level. Slug and Foundry id are both recognised.
 */
export function hasCoveringGrantedFeat(feats: readonly CharacterFeat[], grantedFeatId: string, grantLevel: number, grantTag: string): boolean {
    const loaded = getFeatById(grantedFeatId);
    const ids = new Set([grantedFeatId, loaded?.id, loaded?.rawId].filter((id): id is string => !!id));
    return feats.some(f => {
        const own = getFeatById(f.featId);
        const same = ids.has(f.featId) || (!!own && (ids.has(own.id) || (!!own.rawId && ids.has(own.rawId))));
        return same && (f.grantedBy === grantTag || (f.level ?? 1) <= grantLevel);
    });
}

export function ensureSpecializationGrantedFeats(character: Character): Character {
    const spec = character.classSpecializationId;
    if (!character.classId || typeof spec !== 'string' || !spec) return character;
    const granted = getGrantedFeatsForSpecialization(character.classId, spec).filter(g => g.grantedAtLevel <= 1);
    if (granted.length === 0) return character;

    const feats = character.feats || [];
    const tag = specializationGrantTag(spec);
    const owned = getOwnedFeatEntries(character);
    const missing = granted.filter(g => !hasCoveringGrantedFeat(owned, g.featId, Math.max(1, g.grantedAtLevel), tag));
    if (missing.length === 0) return character;
    return {
        ...character,
        feats: [...feats, ...missing.map(g => ({
            featId: g.featId, level: g.grantedAtLevel, source: g.source, slotType: g.slotType, grantedBy: tag,
        }))],
    };
}
