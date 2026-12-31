import type { Character, CharacterFeat } from '../types/character';
import type { LoadedFeat } from '../data/pf2e-loader';
import { skills } from '../data/skills';
import { classViewOf, hasClassFeatureOf } from './classFeatureOf';
import { getMethodologySkill } from './investigatorMethodology';
import { getCharacterFeatSlots } from './levelingSchedule';
import { getStylishTricksSkills, STYLISH_TRICKS_LEVELS } from './swashbucklerStylishTricks';

/** PC2 105: Skillful Lessons uses the odd slots of the existing schedule, including Lore. */
function skillfulLessonsSkills(character: Character) {
    const method = getMethodologySkill(character)?.toLowerCase();
    const allowed = skills.filter(s => ['int', 'wis', 'cha'].includes(s.ability) || s.id === method).map(s => s.name);
    for (const s of character.skills ?? []) {
        if (/\blore$/i.test(s.name) && !allowed.includes(s.name)) allowed.push(s.name);
    }
    return allowed;
}

/** One extra skill slot frees the whole level, regardless of which row is filled first. */
export function restrictedSlotSkills(character: Character | undefined, slot: string | undefined, level: number) {
    if (!character || slot !== 'skill' || level < 3 || level % 2 === 0) return;
    const investigator = classViewOf(character, 'Investigator');
    const stylish = STYLISH_TRICKS_LEVELS.some(l => l === level) && hasClassFeatureOf(character, 'Swashbuckler');
    if (!investigator && !stylish) return;
    if (character.extraFeatSlots?.length) {
        const count = (withExtras: boolean) => getCharacterFeatSlots(character, withExtras)
            .filter(s => s.type === 'skill' && s.level === level).length;
        if (count(true) > count(false)) return;
    }
    const allowed = investigator ? skillfulLessonsSkills(investigator) : [];
    return stylish ? [...new Set([...allowed, ...getStylishTricksSkills(character)])] : allowed;
}

// A prerequisite may name another feat, a dedication, or a family of actions instead
// of a skill. Only reject an explicit list of skills that are all outside the slot.
const skillNames = new RegExp(`\\b(?:${skills.map(s => s.name).join('|')})\\b`, 'gi');

export function matchesSlotSkill(feat: LoadedFeat, allowed: string[]) {
    // The chosen Lore can be new, so it need not appear among the character's skills.
    if (feat.id === 'additional-lore') return allowed.includes('Lore');
    const named = feat.prerequisites.join(' ').match(skillNames);
    return !named || named.some(name => allowed.some(s => s.toLowerCase() === name.toLowerCase()));
}

// Skill feats whose ChoiceSet asks for the skill after selection instead of naming it in prerequisites.
export const picksSlotSkill = (slug: string) => slug === 'assurance' || slug === 'skill-training';

export function restrictedChoiceSkills(character: Character, entry: CharacterFeat, slug: string) {
    if (picksSlotSkill(slug) && !entry.grantedBy) {
        return restrictedSlotSkills(character, entry.slotType ?? entry.source, entry.level);
    }
}
