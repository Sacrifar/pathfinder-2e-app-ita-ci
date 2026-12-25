import type { Buff, Character, Proficiency } from '../types/character';
import { getEclecticSkillProficiencyBonus } from './bardSkills';
import { getProficiencyBonusForRank } from './proficiencyBonus';
import { isEffectProficiencyBuff } from './recalcEffects';

export const isAgentProficiency = (b: Buff) => b.selector === 'skill-*' && b.source === 'feat:Pathfinder Agent Dedication';
export const isImprovisation = (b: Buff) => b.selector === 'skill-*' && b.source === 'feat:Untrained Improvisation';

/** The sheet and optional rolls compare the same alternatives. No replacement can raise a trained skill. */
export function skillProficiency(character: Character, rank: Proficiency, skillId: string, slug: string) {
    const level = character.level || 1;
    const withoutLevel = character.variantRules?.proficiencyWithoutLevel;
    if (rank !== 'untrained') {
        return { rank, bonus: getProficiencyBonusForRank(rank, level, withoutLevel), improvisation: undefined };
    }
    const buffs = character.buffs ?? [];
    const effects = buffs.filter(b => isEffectProficiencyBuff(b) && (b.selector === `skill-${skillId}` || b.selector === `skill-${slug}`));
    const trained = effects.some(b => b.grantsTrained);
    const bonus = Math.max(
        getEclecticSkillProficiencyBonus(character, skillId) ?? 0,
        ...effects.map(b => b.bonus),
        ...buffs.filter(isAgentProficiency).map(b => b.bonus),
    );
    // Preserve the existing breakdown for Improvisation alone: its winning buff is already in "other".
    const improvisation = buffs.find(b => isImprovisation(b) && b.bonus > bonus);
    return { rank: trained ? 'trained' as const : rank, bonus: improvisation ? 0 : bonus, improvisation };
}
