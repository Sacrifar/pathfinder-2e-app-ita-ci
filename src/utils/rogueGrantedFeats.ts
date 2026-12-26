/**
 * Rogue feats that grant other feats. Predictive Purchase (Rogue, level 8) gives Prescient Planner and Prescient
 * Consumable. The granted feats are 'bonus' entries tagged with their source, rebuilt on every recalculation (removing
 * Predictive Purchase removes them); a copy the player took from a normal slot is left alone, and it makes the grant
 * redundant only when it is already active at the grant's level (copy level <= grant level).
 */
import type { Character } from '../types/character';
import { ensureGrantedFeats } from './ensureGrantedFeat';

export const PREDICTIVE_PURCHASE_GRANT = 'rogue:predictive-purchase';
const PREDICTIVE_PURCHASE_IDS = ['predictive-purchase-rogue', 'Yw0qVCDu94Y5TgxQ'];
const GRANTED: { slug: string; rawId: string; level: number }[] = [
    { slug: 'prescient-planner', rawId: 'bh2jHyyYrkLMsIdX', level: 3 },
    { slug: 'prescient-consumable', rawId: 'lHFz4MmebvPqTb0A', level: 7 },
];

/**
 * Pure: same object when nothing changes. The two feats arrive with the Predictive Purchase entry (rule text: "You gain
 * the Prescient Planner and Prescient Consumable feats"), so they are granted only while that entry is active
 * (its level <= character level) and carry max(its level, the granted feat's own level). Builder invariant: the source
 * entry is never touched; the derived entries are rebuilt, so moving the source to another level re-aligns them and
 * going back up restores them.
 */
export function ensureRogueGrantedFeats(character: Character): Character {
    const feats = character.feats || [];
    const purchase = feats.find(f => f.grantedBy !== PREDICTIVE_PURCHASE_GRANT && PREDICTIVE_PURCHASE_IDS.includes(f.featId));
    const active = !!purchase && (purchase.level ?? 1) <= (character.level || 1);
    // Slug/_id matching, redundancy of own copies (level <= grant level) and rebuild of the granted entries: ensureGrantedFeats.
    const wanted = active ? GRANTED.map(g => ({ slug: g.slug, rawIds: [g.rawId], level: Math.max(purchase!.level ?? 1, g.level), slotType: 'general' as const })) : [];
    const next = ensureGrantedFeats(feats, PREDICTIVE_PURCHASE_GRANT, wanted, character);
    return next === feats ? character : { ...character, feats: next };
}
