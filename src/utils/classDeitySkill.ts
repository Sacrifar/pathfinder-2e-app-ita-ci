/**
 * The divine skill a Cleric or Champion class gets from the deity. A deity with two («select Crafting or Performance», Shelyn) gives the one
 * the player picks (character.deitySkillChoice), nothing until then; the Dedications ask it under their own feat (featSkillGrants).
 */
import { getDeityById } from '../data/deities';
import type { Character } from '../types/character';

/** The same choice supplies the proficiency and the level-1 training grant. */
export function getClassDeitySkill(character: Pick<Character, 'deityId' | 'deitySkillChoice'>) {
    const divine = (character.deityId ? getDeityById(character.deityId)?.skills : undefined) ?? [];
    return divine.length === 1 ? divine[0] : divine.find(s => s.id === character.deitySkillChoice);
}

export function getClassDeitySkills(character: Pick<Character, 'deityId' | 'deitySkillChoice' | 'skills'>): Character['skills'] {
    const skills = character.skills || [];
    const name = getClassDeitySkill(character)?.name.toLowerCase();
    if (!name) return skills;
    return skills.map(s => s.name.toLowerCase() === name && s.proficiency === 'untrained'
        ? { ...s, proficiency: 'trained' as const }
        : s);
}
