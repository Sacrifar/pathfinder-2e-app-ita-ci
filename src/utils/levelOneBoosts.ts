import type { Character } from '../types/character';
import { rogueClassKey } from './classKeyAbility';
import { getAncestryFreePicks, getEffectiveAncestryBoosts } from './ancestryBoosts';

interface BoostSource {
    abilityBoosts?: string[];
}

/**
 * Level 1 ability boost progress for the sidebar badge: boosts actually assigned vs boosts the
 * chosen ancestry/background/class/free slots require (ancestries give 2 or 3, not always 2).
 */
export function getLevelOneBoostProgress(
    character: Pick<Character, 'abilityBoosts'> & Partial<Pick<Character, 'alternateAncestryBoosts' | 'classId' | 'classSpecializationId' | 'eldritchTricksterArchetype'>>,
    ancestry?: BoostSource,
    background?: BoostSource
): { current: number; max: number } {
    const boosts = character.abilityBoosts;
    const filled = (list?: string[]) => (list || []).filter(Boolean).length;

    // Alternate Ancestry Boosts: two free boosts instead of the ancestry's own
    const ancestryBoostList = ancestry?.abilityBoosts
        ? getEffectiveAncestryBoosts({ abilityBoosts: ancestry.abilityBoosts }, character.alternateAncestryBoosts).boosts
        : character.alternateAncestryBoosts ? ['free', 'free'] : undefined;
    const ancestryRequired = ancestryBoostList?.length ?? 2;
    // Saved list is free picks only (import) or fixed + free (modal): fixed boosts always count as assigned
    const ancestryAssigned = ancestryBoostList
        ? ancestryBoostList.filter(b => b !== 'free').length + getAncestryFreePicks(boosts?.ancestry, ancestryBoostList).length
        : filled(boosts?.ancestry);

    let backgroundRequired = 2;
    if (background?.abilityBoosts) {
        const fixed = background.abilityBoosts.filter(b => b !== 'free').length;
        const free = background.abilityBoosts.filter(b => b === 'free').length;
        if (fixed === 0 && free >= 2) backgroundRequired = free;
        // A single boost (e.g. one pick among Con/Dex/Str, or a fixed Con) needs one entry, not two
        else if (fixed > 0 && free === 0) backgroundRequired = 1;
    }

    const key = rogueClassKey(character);
    const classAssigned = boosts?.class && (!key || key === boosts.class);
    return {
        current: ancestryAssigned + filled(boosts?.background) + (classAssigned ? 1 : 0) + filled(boosts?.free),
        max: ancestryRequired + backgroundRequired + 1 + 4,
    };
}
