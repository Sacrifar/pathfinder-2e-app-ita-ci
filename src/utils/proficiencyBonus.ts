/**
 * Proficiency bonus (Player Core): 0 untrained, otherwise level + 2 / 4 / 6 / 8; with the Proficiency Without Level variant (GM Core) the level is left out.
 * The only place of the formula. No runtime imports on purpose, like abilityModifier.ts: modules that `pf2e-math.ts` pulls in read it from here
 * without an import cycle; `pf2e-math.ts` re-exports the rank enum and `calculateProficiencyBonusWithVariant`.
 */
import type { Proficiency } from '../types/character';

export enum ProficiencyRank {
    Untrained = 0,
    Trained = 2,
    Expert = 4,
    Master = 6,
    Legendary = 8,
}

export const PROFICIENCY_RANK_VALUE: Record<Proficiency, ProficiencyRank> = {
    untrained: ProficiencyRank.Untrained,
    trained: ProficiencyRank.Trained,
    expert: ProficiencyRank.Expert,
    master: ProficiencyRank.Master,
    legendary: ProficiencyRank.Legendary,
};

/** Level component only, also used by bonuses with no standard rank (Trick Magic Item, mythic). */
export function proficiencyLevel(level: number, proficiencyWithoutLevel: boolean | undefined): number {
    return proficiencyWithoutLevel ? 0 : level;
}

/**
 * Calculate proficiency bonus with Variant Rules support
 * @param level Character level
 * @param rank Proficiency rank
 * @param proficiencyWithoutLevel If true, use Proficiency Without Level variant (0/2/4/6/8)
 */
export function calculateProficiencyBonusWithVariant(
    level: number,
    rank: ProficiencyRank,
    proficiencyWithoutLevel: boolean | undefined
): number {
    if (rank === ProficiencyRank.Untrained) {
        return 0;
    }

    return proficiencyLevel(level, proficiencyWithoutLevel) + rank;
}

/**
 * The same bonus from the name of the rank, as the character stores it; a missing or unknown rank counts as untrained.
 * Pass `character.variantRules?.proficiencyWithoutLevel` (guard: proficiencyBonus.scan.test.ts).
 */
export function getProficiencyBonusForRank(proficiency: string | undefined, level: number, proficiencyWithoutLevel: boolean | undefined): number {
    const rank = PROFICIENCY_RANK_VALUE[proficiency as Proficiency] ?? ProficiencyRank.Untrained;
    return calculateProficiencyBonusWithVariant(level, rank, proficiencyWithoutLevel);
}
