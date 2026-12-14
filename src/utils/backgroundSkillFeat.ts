/**
 * Backgrounds whose granted skill feat depends on the chosen skill
 * (Martial Disciple: Acrobatics -> Cat Fall, Athletics -> Quick Jump; many adventure-path backgrounds).
 * The feat is stored as a 'bonus' entry tagged grantedBy 'background-skill:<backgroundId>' and is
 * rebuilt on every recalculation, so changing the skill choice or background swaps it automatically.
 */

import type { Character, CharacterFeat } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { playerCopiesAtLevelOne } from './originGrants';
import { BACKGROUND_GRANT_PREFIX, BACKGROUND_SKILL_GRANT_PREFIX, HERITAGE_GRANT_PREFIX } from './redundantFeatCopies';

export { BACKGROUND_SKILL_GRANT_PREFIX };

export interface BackgroundSkillGrantSource {
    id: string;
    /** skill id (lowercase) -> feat slug */
    skillFeatGrants?: Record<string, string>;
    featIds?: string[];
}

/** Feat slug granted by a background for the chosen skill (undefined when none). */
export function getBackgroundSkillFeatSlug(
    background: BackgroundSkillGrantSource | undefined,
    skillChoice: string | undefined
): string | undefined {
    if (!background?.skillFeatGrants || !skillChoice) return undefined;
    return background.skillFeatGrants[skillChoice.toLowerCase()];
}

/** Pure: returns the same object when nothing changes. */
export function ensureBackgroundSkillFeat(
    character: Character,
    backgrounds: BackgroundSkillGrantSource[]
): Character {
    const feats = character.feats || [];
    const bg = character.backgroundId ? backgrounds.find(b => b.id === character.backgroundId) : undefined;
    const slug = getBackgroundSkillFeatSlug(bg, character.backgroundSkillChoice);
    const tag = bg ? BACKGROUND_SKILL_GRANT_PREFIX + bg.id : undefined;
    const current = feats.filter(f => f.grantedBy?.startsWith(BACKGROUND_SKILL_GRANT_PREFIX));
    // Covered by the player's copy already in play at level 1, or by the rules of the heritage or background (rebuilt just before).
    // A copy taken higher up does not cover it: at level 1 it is not there yet (a repeatable feat is never covered)
    const isThisFeat = (f: CharacterFeat) => !!slug && (getFeatById(f.featId)?.id ?? f.featId) === (getFeatById(slug)?.id ?? slug);
    const wanted = !!slug && playerCopiesAtLevelOne(character, feats, slug) === 0
        && !feats.some(f => isThisFeat(f) && [HERITAGE_GRANT_PREFIX, BACKGROUND_GRANT_PREFIX].some(p => f.grantedBy?.startsWith(p)));

    if (current.length === (wanted ? 1 : 0) && (!wanted || (current[0].featId === slug && current[0].grantedBy === tag))) {
        return character;
    }
    const rest = feats.filter(f => !f.grantedBy?.startsWith(BACKGROUND_SKILL_GRANT_PREFIX));
    return {
        ...character,
        feats: wanted ? [...rest, { featId: slug!, level: 1, source: 'bonus', slotType: 'skill', grantedBy: tag }] : rest,
    };
}
