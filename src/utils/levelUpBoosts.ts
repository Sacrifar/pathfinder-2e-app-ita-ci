import type { AbilityName, Character } from '../types';
import { hasAbilityBoostAtLevel } from './levelingSchedule';

/**
 * Level-up boosts that currently count, as [level, boosts] pairs. Boosts above the character's level are not applied yet,
 * and so are the ones saved at levels the active variant has no boost for (a character built with Gradual Ability Boosts
 * keeps its 2/3/4 boosts when the variant is switched off, but they only count again if it is switched back on).
 * The key 1 holds extra level-1 boosts (Pathbuilder import) and always counts.
 */
export function getAppliedLevelUpBoosts(
    character: Pick<Character, 'abilityBoosts' | 'level' | 'variantRules'>,
): Array<[number, AbilityName[]]> {
    const gradual = !!character.variantRules?.gradualAbilityBoosts;
    const result: Array<[number, AbilityName[]]> = [];
    for (const [levelStr, boosts] of Object.entries(character.abilityBoosts?.levelUp ?? {})) {
        const level = parseInt(levelStr);
        if (!Number.isFinite(level) || level > character.level || !Array.isArray(boosts)) continue;
        if (level > 1 && !hasAbilityBoostAtLevel(level, gradual)) continue;
        result.push([level, boosts]);
    }
    return result;
}
