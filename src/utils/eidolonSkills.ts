/**
 * Skill modifiers of the eidolon (Impossible Magic): «They share your skill proficiencies», with the eidolon's own attributes.
 * Dual Studies is the exception: «Unlike other skill proficiencies, these proficiencies are not shared between you and your eidolon».
 * Item bonuses from the summoner's invested items are not applied.
 */
import type { PetSkill } from '../data/pets';
import { skills as skillDefinitions } from '../data/skills';
import { getLoreNameIt } from '../data/translations';
import type { Character, EidolonAttribute, Proficiency } from '../types/character';
import { calculateProficiencyBonusWithVariant, ProficiencyRank } from './pf2e-math';
import { getDualStudiesPicks } from './summonerSpells';

const RANKS: readonly Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const PROFICIENCY_RANK: Record<Proficiency, ProficiencyRank> = {
    untrained: ProficiencyRank.Untrained,
    trained: ProficiencyRank.Trained,
    expert: ProficiencyRank.Expert,
    master: ProficiencyRank.Master,
    legendary: ProficiencyRank.Legendary,
};

export function getEidolonSkills(summoner: Character, attributes: Partial<Record<EidolonAttribute, number>>): PetSkill[] {
    const level = summoner.level || 1;
    const official = skillDefinitions.filter(skill => skill.id !== 'lore');
    // Specific Lore skills live in the summoner's skills
    const lores = (summoner.skills ?? [])
        .filter(s => /\blore$/i.test(s.name) && !skillDefinitions.some(d => d.name.toLowerCase() === s.name.toLowerCase()))
        .map(s => ({ id: s.name.toLowerCase().replace(/\s+/g, '-'), name: s.name, nameIt: getLoreNameIt(s.name) ?? s.name, ability: s.ability }));
    const dual = getDualStudiesPicks(summoner);

    return [...official, ...lores].map(({ id, name, nameIt, ability }) => {
        const own = summoner.skills?.find(s => s.name.toLowerCase() === name.toLowerCase())?.proficiency ?? 'untrained';
        let rank: Proficiency = own;
        // The skill the summoner learned with Dual Studies stays with them, unless they raised it further by other means
        if (dual && dual.summoner === name && RANKS.indexOf(own) <= RANKS.indexOf(dual.rank)) rank = 'untrained';
        // The skill the eidolon learned with Dual Studies is its own
        if (dual && dual.eidolon === name && RANKS.indexOf(dual.rank) > RANKS.indexOf(rank)) rank = dual.rank;
        const proficiency = calculateProficiencyBonusWithVariant(level, PROFICIENCY_RANK[rank], summoner.variantRules?.proficiencyWithoutLevel);
        return { id, name, nameIt, rank, modifier: (attributes[ability] ?? 0) + proficiency };
    });
}

/**
 * QA n248: the eidolon card may say «Trained skills: Nature, Survival» only when the skills it lists below really are
 * trained. The summoner becomes trained in them by choosing the eidolon type (Impossible Magic: «Choose an eidolon type.
 * You become trained in your eidolon's listed skills»), and the eidolon shares those ranks: with the choice still empty,
 * or a different type chosen, the type's skills stay untrained and the card must not claim them.
 */
export function eidolonListedSkillsTrained(listed: readonly string[], skills: readonly PetSkill[] | undefined): boolean {
    if (listed.length === 0 || !skills) return false;
    return listed.every(skill => {
        const key = skill.toLowerCase();
        const found = skills.find(s => s.id === key || s.name.toLowerCase() === key);
        return !!found && found.rank !== 'untrained';
    });
}
