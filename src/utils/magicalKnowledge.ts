/**
 * Magical Knowledge (Thaumaturge archetype, level 8): "Increase your proficiency rank in one of Arcana, Nature, Occultism, or Religion from
 * expert to master and in another from trained to expert."
 *
 * The two skills are the feat's own ChoiceSets (flags skillMaster / skillExpert, data/featSupplementRules.ts). The rise is applied AFTER the
 * level skill increases (recalcAbilitiesSkills), because "expert" / "trained" are judged on the ranks the character really has at that point.
 * A pick no longer at its starting rank raises nothing; feats above the current level are skipped (the choices stay on the feat).
 */

import type { Character, SkillProficiency } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getActiveFeats } from './featSlotUsage';

const RANKS: SkillProficiency['proficiency'][] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const MAGICAL_KNOWLEDGE_ID = 'yOybxBkebeeuHWuy';
const STEPS: Array<{ flag: string; from: number }> = [{ flag: 'skillMaster', from: 2 }, { flag: 'skillExpert', from: 1 }];

/** Raises the picked skills one rank, in place; returns the list. */
export function applyMagicalKnowledgeRanks(character: Character, skillList: SkillProficiency[]): SkillProficiency[] {
    for (const entry of getActiveFeats(character)) {
        if (entry.level > character.level) continue;
        const feat = getFeatById(entry.featId);
        if (!feat || (feat.rawId !== MAGICAL_KNOWLEDGE_ID && feat.id !== 'magical-knowledge')) continue;
        for (const { flag, from } of STEPS) {
            const picked = getFeatChoiceValue(entry, feat, flag)?.trim().toLowerCase();
            const skill = picked ? skillList.find(s => s.name.toLowerCase() === picked) : undefined;
            if (skill && RANKS.indexOf(skill.proficiency) === from) skill.proficiency = RANKS[from + 1];
        }
    }
    return skillList;
}
