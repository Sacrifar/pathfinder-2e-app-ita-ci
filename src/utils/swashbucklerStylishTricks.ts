/**
 * Swashbuckler "Stylish Tricks" (Player Core 2): at 3rd, 7th and 15th level you gain an additional skill increase that can be
 * applied only to Acrobatics or to the skill of your swashbuckler's style, plus an additional skill feat (Acrobatics or style skill).
 * This module models the extra skill increase; the picks live in `character.swashbucklerStylishTricks` ([0] = 3rd, [1] = 7th, [2] = 15th level).
 * Builder mode: picks above the current level are kept but ignored.
 */
import type { Character, CharacterFeat } from '@/types/character';
import { hasClassFeatureOf } from './classFeatureOf';
import { getCharacterFeatSlots } from './levelingSchedule';
import { getSwashbucklerStyle } from './swashbucklerPanache';

/** Levels of the Stylish Tricks skill increases */
export const STYLISH_TRICKS_LEVELS = [3, 7, 15] as const;

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Dual Class: the Swashbuckler may be the second class (read once on the whole character by the skills recalculation: never doubled)
const isSwashbuckler = (character: Character): boolean => hasClassFeatureOf(character, 'Swashbuckler');

/** The plan compacts occupied rows. One extra skill slot frees the whole level, even while empty. */
export function stylishTricksSlotSkills(character: Character | undefined, slot: string | undefined, level: number) {
    if (!character || slot !== 'skill' || !STYLISH_TRICKS_LEVELS.some(l => l === level) || !isSwashbuckler(character)) return;
    if (character.extraFeatSlots?.length) {
        const count = (withExtras: boolean) => getCharacterFeatSlots(character, withExtras)
            .filter(s => s.type === 'skill' && s.level === level).length;
        if (count(true) > count(false)) return;
    }
    return getStylishTricksSkills(character);
}

// Skill feats whose ChoiceSet asks for the skill after selection instead of naming it in prerequisites.
export const picksStylishSkill = (slug: string) => slug === 'assurance' || slug === 'skill-training';

export function stylishTricksChoiceSkills(character: Character, entry: CharacterFeat, slug: string) {
    if (picksStylishSkill(slug) && !entry.grantedBy) {
        return stylishTricksSlotSkills(character, entry.slotType ?? entry.source, entry.level);
    }
}

/** Skills the extra increases can go to: Acrobatics and the skill of the chosen style (Braggart -> Intimidation, ...) */
export function getStylishTricksSkills(character: Character): string[] {
    const styleSkill = getSwashbucklerStyle(character)?.skill;
    return ['Acrobatics', ...(styleSkill ? [capitalize(styleSkill)] : [])];
}

/** Extra skill increases reached at the character's level, restricted to the allowed skills */
export function getStylishTricksIncreases(character: Character): Array<{ skill: string; level: number }> {
    if (!isSwashbuckler(character)) return [];
    const allowed = getStylishTricksSkills(character);
    const chosen = character.swashbucklerStylishTricks || [];
    const out: Array<{ skill: string; level: number }> = [];
    STYLISH_TRICKS_LEVELS.forEach((level, i) => {
        const skill = allowed.find(n => n.toLowerCase() === (chosen[i] || '').toLowerCase());
        if (skill && (character.level || 0) >= level) out.push({ skill, level });
    });
    return out;
}

/** Choose the extra skill increase of a slot (0 = 3rd, 1 = 7th, 2 = 15th level); empty clears it */
export function setStylishTricksIncrease(character: Character, slot: 0 | 1 | 2, skill: string | undefined): Character {
    const chosen = [...(character.swashbucklerStylishTricks || [])];
    while (chosen.length < STYLISH_TRICKS_LEVELS.length) chosen.push('');
    chosen[slot] = skill || '';
    return { ...character, swashbucklerStylishTricks: chosen };
}

/** The picks without the slots at `level` or above (used to show proficiencies before a regular skill increase of that level) */
export function getStylishTricksPicksBefore(character: Character, level: number): string[] | undefined {
    const chosen = character.swashbucklerStylishTricks;
    return chosen?.map((s, i) => (STYLISH_TRICKS_LEVELS[i] !== undefined && STYLISH_TRICKS_LEVELS[i] < level ? s : ''));
}
