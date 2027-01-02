/**
 * Free curse feat of the Oracle's mystery (Whispers of Weakness, Oracular Warning, Nudge the Scales, Foretell Harm,
 * Trance of Celerity: `oracleFeat` of the mystery). Stored as a 'bonus' entry tagged grantedBy 'oracle-mystery:<key>'
 * and rebuilt on every recalculation: changing the mystery swaps it, and a copy the player already has (picked by
 * hand, no tag) at level 1 covers the grant.
 */

import type { Character } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { getOracleCurseKey } from './oracleCurseEffects';
import { getMysteryById } from './oracleMystery';
import { hasFeatAtGrantLevel } from './featIdMatch';
import { hasClassFeatureOf } from './classFeatureOf';

export const ORACLE_MYSTERY_GRANT_PREFIX = 'oracle-mystery:';

/** Pure: returns the same object when nothing changes. */
export function ensureOracleMysteryFeat(character: Character): Character {
    // feats-grezzo: ensure… riscrive le voci concesse dal mistero sulla lista completa (la riscrittura non deve perdere le copie inattive); il «gia' posseduto» usa solo i talenti attivi
    const feats = character.feats || [];
    // Oracle Dedication grants the curse but not the class's free cursebound feat.
    const key = hasClassFeatureOf(character, 'Oracle') ? getOracleCurseKey(character) : undefined;
    const slug = key ? getMysteryById(key)?.oracleFeat : undefined;
    const tag = key ? ORACLE_MYSTERY_GRANT_PREFIX + key : undefined;
    const isGrant = (f: { grantedBy?: string }) => !!f.grantedBy?.startsWith(ORACLE_MYSTERY_GRANT_PREFIX);
    const current = feats.filter(isGrant);
    const owned = !!slug && hasFeatAtGrantLevel(character, slug, 1, isGrant);
    const wanted = !!slug && !owned && !!getFeatById(slug);

    if (current.length === (wanted ? 1 : 0) && (!wanted || (current[0].featId === slug && current[0].grantedBy === tag))) {
        return character;
    }
    const rest = feats.filter(f => !isGrant(f));
    return {
        ...character,
        feats: wanted ? [...rest, { featId: slug!, level: 1, source: 'bonus', slotType: 'skill', grantedBy: tag }] : rest,
    };
}
