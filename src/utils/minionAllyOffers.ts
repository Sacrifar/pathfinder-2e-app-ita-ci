/**
 * Offers of the session allies taken by a minion: the same copy and the same withdrawal as for the character (allyEffects.ts), run on a
 * view of the character holding only the minion's effects. Nothing here touches the character's own effects, HP or conditions.
 */
import type { Character } from '../types/character';
import { acceptAllyOffer, findAllyEffect, reconcileAllyEffects } from './allyEffects';
import type { ReceivedOffer } from './allyOffers';
import { addMinionEffect, getMinionState, mapMinionStates } from './minionStates';

/** Same object when the offer is unknown or the minion has already taken it */
export function acceptMinionAllyOffer(character: Character, minionId: string, offer: ReceivedOffer): Character {
    const view: Character = { ...character, activeEffects: getMinionState(character, minionId).effects ?? [] };
    const accepted = acceptAllyOffer(view, offer);
    if (accepted === view) return character;
    const effect = findAllyEffect(accepted, offer.fromUid, offer.key);
    return effect ? addMinionEffect(character, minionId, effect) : character;
}

/** `reconcileAllyEffects` on every minion: a withdrawn offer leaves, a renewed one keeps its rounds */
export function reconcileMinionAllyEffects(
    character: Character,
    offersByUid: Parameters<typeof reconcileAllyEffects>[1],
    freshUids: Iterable<string>,
): Character {
    const fresh = [...freshUids];
    return mapMinionStates(character, view => reconcileAllyEffects(view, offersByUid, fresh));
}

export const hasMinionAllyEffects = (character: Pick<Character, 'minionStates'>): boolean =>
    Object.values(character.minionStates ?? {}).some(state => state.effects?.some(e => e.fromAlly));
