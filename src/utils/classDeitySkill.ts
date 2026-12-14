/**
 * The divine skill a Cleric or Champion class gets from the deity. A deity with two («select Crafting or Performance», Shelyn) gives the one
 * the player picks (character.deitySkillChoice), nothing until then; the Dedications ask it under their own feat (featSkillGrants).
 */
import { getDeityById } from '../data/deities';
import type { Character } from '../types/character';

export function getClassDeitySkills(character: Pick<Character, 'deityId' | 'deitySkillChoice' | 'skills'>): Character['skills'] {
    const skills = character.skills || [];
    const divine = (character.deityId ? getDeityById(character.deityId)?.skills : undefined) ?? [];
    const taken = divine.length > 1 ? divine.filter(s => s.id === character.deitySkillChoice) : divine;
    const names = new Set(taken.map(s => s.name.toLowerCase()));
    if (names.size === 0) return skills;
    return skills.map(s => names.has(s.name.toLowerCase()) && s.proficiency === 'untrained'
        ? { ...s, proficiency: 'trained' as const }
        : s);
}
