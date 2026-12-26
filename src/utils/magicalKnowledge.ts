/**
 * Magical Knowledge (Thaumaturge archetype, level 8): "Increase your proficiency rank in one of Arcana, Nature, Occultism, or Religion from
 * expert to master and in another from trained to expert."
 *
 * The two skills are the feat's own ChoiceSets (flags skillMaster / skillExpert, data/featSupplementRules.ts). The rise asks for a starting
 * rank, so it is applied AFTER the skill increases of the feat's level and before the later ones (the one exception to «feat before increase»);
 * the plan and the increase menu follow the same order.
 * A pick no longer at its starting rank raises nothing; feats above the current level are skipped (the choices stay on the feat).
 */

import type { Character, SkillProficiency } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getEffectiveFeats } from './featSlotUsage';

const RANKS: SkillProficiency['proficiency'][] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const MAGICAL_KNOWLEDGE_ID = 'yOybxBkebeeuHWuy';
const STEPS: Array<{ flag: string; from: number }> = [{ flag: 'skillMaster', from: 2 }, { flag: 'skillExpert', from: 1 }];

export const isMagicalKnowledge = (feat: { id: string; rawId?: string }): boolean =>
    feat.rawId === MAGICAL_KNOWLEDGE_ID || feat.id === 'magical-knowledge';

/** Raises the picked skills one rank, in place; returns the list. With `level`, only for the feats taken at that level. */
export function applyMagicalKnowledgeRanks(character: Character, skillList: SkillProficiency[], level?: number): SkillProficiency[] {
    for (const entry of getEffectiveFeats(character)) {
        if (entry.level > character.level) continue;
        if (level !== undefined && Math.max(1, entry.level ?? 1) !== level) continue;
        const feat = getFeatById(entry.featId);
        if (!feat || !isMagicalKnowledge(feat)) continue;
        for (const { flag, from } of STEPS) {
            const picked = getFeatChoiceValue(entry, feat, flag)?.trim().toLowerCase();
            const skill = picked ? skillList.find(s => s.name.toLowerCase() === picked) : undefined;
            if (skill && RANKS.indexOf(skill.proficiency) === from) skill.proficiency = RANKS[from + 1];
        }
    }
    return skillList;
}
