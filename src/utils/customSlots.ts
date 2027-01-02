/**
 * Custom slots (Pathbuilder "Custom" menu): manual ability modifier increases, extra feat slots and extra skill increases.
 * Data lives on the Character (extra*); recalculateCharacter applies only what the current level allows, nothing is ever deleted.
 */
import type { Character } from '../types/character';

export const CUSTOM_ABILITIES = ['str', 'dex', 'con', 'int', 'wis', 'cha'] as const;
export type CustomAbility = typeof CUSTOM_ABILITIES[number];
export type ExtraFeatSlot = NonNullable<Character['extraFeatSlots']>[number];
export const nextCustomSlotId = (slots: ExtraFeatSlot[]) => 1 + Math.max(0, ...slots.map(s => s.slotId ?? 0));

/** Total extra modifier points of an ability from the levels the character has reached. */
export function getExtraAbilityModifier(character: Pick<Character, 'level' | 'extraAbilityIncreases'>, ability: CustomAbility): number {
    let total = 0;
    for (const [lvl, row] of Object.entries(character.extraAbilityIncreases ?? {})) {
        if (Number(lvl) <= character.level) total += row?.[ability] ?? 0;
    }
    return total;
}

/** Adds the manual increases directly to the ability MODIFIER (+1 modifier = +2 score, as in Pathbuilder). Runs after the rule-based boosts. */
export function applyExtraAbilityIncreases(character: Character): Character {
    if (!character.extraAbilityIncreases) return character;
    const scores = { ...character.abilityScores };
    let changed = false;
    for (const ability of CUSTOM_ABILITIES) {
        const extra = getExtraAbilityModifier(character, ability);
        if (extra) { scores[ability] += extra * 2; changed = true; }
    }
    return changed ? { ...character, abilityScores: scores } : character;
}

/** Number of extra skill increases at a level (0 when none). */
export function getExtraSkillIncreaseCount(character: Pick<Character, 'extraSkillIncreases'>, level: number): number {
    return character.extraSkillIncreases?.[level] ?? 0;
}

/** True when the slot (type, level, index among slots of that type/level, standard ones first) is a Custom one. */
export function isCustomSlotIndex(standardCountOfType: number, slotIndex: number): boolean {
    return slotIndex >= standardCountOfType;
}
