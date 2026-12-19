/**
 * Feats granted by Runesmith class features (Foundry GrantItem):
 *  - Shield Block (level 1 class feature): the Shield Block general feat.
 *  - Runic Crafter (level 2): the Magical Crafting skill feat, even without meeting the prerequisites.
 * Mirrored as 'bonus' entries tagged with their source, rebuilt on every recalculation (builder-mode invariant: the
 * level is stored in the entry, nothing is deleted because of level). A copy picked by hand (no tag) is never
 * duplicated when it is already active at the grant's level; a copy taken higher does not block the grant.
 * Pure: returns the same object when nothing changes.
 */
import type { Character, CharacterFeat } from '../types/character';
import { ensureGrantedFeats } from './ensureGrantedFeat';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { isRunesmith } from './runesmithRunes';

export const RUNESMITH_SHIELD_BLOCK_GRANT = 'class-feature:runesmith:shield-block';
export const RUNESMITH_MAGICAL_CRAFTING_GRANT = 'class-feature:runesmith:runic-crafter';

const GRANTS: Array<{ grant: string; featId: string; level: number; slotType: CharacterFeat['slotType'] }> = [
    { grant: RUNESMITH_SHIELD_BLOCK_GRANT, featId: 'shield-block', level: 1, slotType: 'general' },
    { grant: RUNESMITH_MAGICAL_CRAFTING_GRANT, featId: 'magical-crafting', level: 2, slotType: 'skill' },
];

export function ensureRunesmithGrantedFeats(character: Character): Character {
    const feats = character.feats || [];
    const runesmith = isRunesmith(character, getClassIdByName('Runesmith'));
    let next = feats;
    for (const g of GRANTS) {
        // slug/_id, own copy redundant only when already active at the grant's level (a copy taken higher does not
        // cover it) and rebuild of the granted entry: ensureGrantedFeats
        const rawId = getFeatById(g.featId)?.rawId;
        const wanted = runesmith ? [{ slug: g.featId, rawIds: rawId ? [rawId] : [], level: g.level, slotType: g.slotType }] : [];
        next = ensureGrantedFeats(next, g.grant, wanted, { variantRules: character.variantRules, feats: next });
    }
    return next === feats ? character : { ...character, feats: next };
}
