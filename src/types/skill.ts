import type { SkillDefinition } from '../data/skills';
import type { Proficiency } from './character';

/** Skill row of the sheet (modifier already calculated by `calculateSkills`). */
export interface SkillDisplay extends SkillDefinition {
    modifier: number;
    proficiency: Proficiency;
    hasPenalty?: boolean;
    assurance?: number;
    breakdown?: { ability: number; proficiency: number; item: number; armor: number; other: number };
}
