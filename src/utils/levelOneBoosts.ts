import type { Character } from '../types/character';
import { rogueClassKey } from './classKeyAbility';
import { psychicClassBoost } from './psychicKeyBoost';
import { getAncestryFreePicks, getEffectiveAncestryBoosts } from './ancestryBoosts';
import { getBoostBackground, specialBackgroundBoosts } from './backgroundBoosts';

interface BoostSource {
    id?: string;
    abilityBoosts?: string[];
}

/**
 * Level 1 ability boost progress for the sidebar badge: boosts actually assigned vs boosts the
 * chosen ancestry/background/class/free slots require (ancestries give 2 or 3, not always 2).
 */
export function getLevelOneBoostProgress(
    character: Pick<Character, 'abilityBoosts' | 'backgroundChoice' | 'backgroundChoices' | 'deityId'> & Partial<Pick<Character, 'backgroundId' | 'alternateAncestryBoosts' | 'classId' | 'classSpecializationId' | 'eldritchTricksterArchetype' | 'psychicSubconsciousMind'>>,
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

    const special = specialBackgroundBoosts(background ?? getBoostBackground(character.backgroundId), character);
    let backgroundRequired = special?.required ?? 2;
    if (!special && background?.abilityBoosts) {
        const fixed = background.abilityBoosts.filter(b => b !== 'free').length;
        const free = background.abilityBoosts.filter(b => b === 'free').length;
        if (fixed === 0 && free >= 2) backgroundRequired = free;
        // A single boost (e.g. one pick among Con/Dex/Str, or a fixed Con) needs one entry, not two
        else if (fixed > 0 && free === 0) backgroundRequired = 1;
    }

    const key = rogueClassKey(character);
    const classAssigned = psychicClassBoost(character) ?? (boosts?.class && (!key || key === boosts.class));
    return {
        current: ancestryAssigned + filled(special?.selected ?? boosts?.background) + (classAssigned ? 1 : 0) + filled(boosts?.free),
        max: ancestryRequired + backgroundRequired + 1 + 4,
    };
}
