/**
 * Fury Instinct (Barbarian): "You gain a bonus 1st-level barbarian feat" (Foundry: ChoiceSet + GrantItem on a
 * level-1 class feat with the barbarian trait, excluding Draconic Arrogance). The chosen feat (slug) is stored in
 * `barbarianInstinctChoice.furyFeat` and mirrored as a 'bonus' class entry tagged grantedBy 'instinct:fury',
 * rebuilt on every recalculation: changing instinct or choice swaps/removes it. A copy picked by hand (no tag)
 * is never duplicated. Nothing depends on the level (builder-mode invariant).
 */

import type { Character } from '../types/character';
import { getFeats, getFeatById, type LoadedFeat } from '../data/pf2e-loader';
import { getRageInstinct } from './barbarianRage';
import { getEffectiveFeats } from './featSlotUsage';

export const FURY_INSTINCT_GRANT = 'instinct:fury';

export function isFuryInstinct(character: Character): boolean {
    return getRageInstinct(character) === 'fury';
}

/** Level-1 barbarian class feats selectable for the bonus slot (Draconic Arrogance excluded, as in the Foundry filter). */
export function getFuryBonusFeatOptions(): LoadedFeat[] {
    return getFeats()
        .filter(f => f.category === 'class' && f.level === 1 && f.traits.includes('barbarian') && f.id !== 'draconic-arrogance')
        .sort((a, b) => a.name.localeCompare(b.name));
}

/** Pure: returns the same object when nothing changes. */
export function ensureFuryBonusFeat(character: Character): Character {
    const feats = character.feats || []; // feats-grezzo: riscrive la lista (concessione e resto), serve la lista completa; il possesso passa da getEffectiveFeats
    const slug = isFuryInstinct(character) ? character.barbarianInstinctChoice?.furyFeat : undefined;
    const valid = !!slug && getFuryBonusFeatOptions().some(f => f.id === slug);
    const isGrant = (f: { grantedBy?: string }) => f.grantedBy === FURY_INSTINCT_GRANT;
    const current = feats.filter(isGrant);
    // Una copia scelta a mano conta solo se attiva (slot d'archetipo con Archetipo Gratuito spento: la concessione serve) e
    // gia' raggiunta (copia presa a un livello sopra quello corrente: la concessione dell'istinto serve finche' non si sale)
    const level = character.level || 1;
    const owned = valid && getEffectiveFeats(character).some(f => !isGrant(f) && (f.level ?? 1) <= level && (f.featId === slug || getFeatById(f.featId)?.id === slug));
    const wanted = valid && !owned;
    if (current.length === (wanted ? 1 : 0) && (!wanted || current[0].featId === slug)) return character;
    const rest = feats.filter(f => !isGrant(f));
    return {
        ...character,
        feats: wanted ? [...rest, { featId: slug!, level: 1, source: 'bonus', slotType: 'class', grantedBy: FURY_INSTINCT_GRANT }] : rest,
    };
}
