/**
 * Special Lores whose rank only their own feat sets: «you can't increase your proficiency rank in … by any other means» (Player Core,
 * Bardic Lore; same sentence in the other four). No skill increase, normal or extra, and no other pick changes them.
 *
 * The list is closed on purpose: other special Lores (Esoteric, Undead, Warfare...) have no such sentence and rise as usual.
 * `fixedRankLores.test.ts` compares it with the descriptions of the feat data.
 */

import { getFeatById } from '../data/pf2e-loader';
import type { Character, SkillProficiency } from '../types';
import { getEffectiveFeats } from './featSlotUsage';
import { increasedRow, loreKey } from './loreSources';

export interface FixedRankLore {
    name: string;
    /** Slug of the feat that gives the Lore and decides its rank */
    feat: string;
}

const FIXED_RANK_LORES: FixedRankLore[] = [
    { name: 'Bardic Lore', feat: 'bardic-lore' },
    { name: 'Gossip Lore', feat: 'gossip-lore' },
    { name: 'Folktales Lore', feat: 'folktales-lore' },
    { name: 'Loremaster Lore', feat: 'loremaster-dedication' },
    { name: 'Wild Mimic Lore', feat: 'wild-mimic-dedication' },
];

/** A skill as it stands before an increase; `fixedRank`: the increase cannot be spent on it */
export type SkillBeforeIncrease = SkillProficiency & { fixedRank?: true };

/** The one of these Lores the name means, however it is written (case, «Lore: X», Italian, «gossip-lore») */
function fixedRankLoreNamed(name: string): FixedRankLore | undefined {
    const key = loreKey(name);
    return FIXED_RANK_LORES.find(lore => lore.name.toLowerCase() === key);
}

/** One of these Lores: without its feat no increase can train it (increaseCounts) */
export const isFixedRankLoreName = (name: string): boolean => !!fixedRankLoreNamed(name);

/** The fixed-rank Lores the character has from their feats at `level` */
export function getFixedRankLores(character: Character, level = character.level): FixedRankLore[] {
    const owned = new Set(getEffectiveFeats({ ...character, level }).map(f => getFeatById(f.featId)?.id));
    return FIXED_RANK_LORES.filter(lore => owned.has(lore.feat));
}

/** The character has this Lore from the feat that fixes its rank: nothing else can change it */
export function hasFixedRankLore(character: Character, name: string, level = character.level): boolean {
    const lore = fixedRankLoreNamed(name);
    return !!lore && getFixedRankLores(character, level).includes(lore);
}

/**
 * Whether a saved increase counts. Without the feat, a Lore of the same name is an ordinary one if something else trains it (a
 * background's Folktales Lore); if nothing does, the pick is what is left of a feat now gone, and trains nothing.
 * `before`: the skills the increase finds; the row is the one it would raise (increasedRow), so what counts has its effect.
 */
export function increaseCounts(character: Character, name: string, before: () => SkillProficiency[], level = character.level): boolean {
    if (!fixedRankLoreNamed(name)) return true;
    if (hasFixedRankLore(character, name, level)) return false;
    const row = increasedRow(before(), name);
    return !!row && row.proficiency !== 'untrained';
}
