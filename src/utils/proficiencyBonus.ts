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

/**
 * Calculate proficiency bonus with Variant Rules support
 * @param level Character level
 * @param rank Proficiency rank
 * @param proficiencyWithoutLevel If true, use Proficiency Without Level variant (0/2/4/6/8)
 */
export function calculateProficiencyBonusWithVariant(
    level: number,
    rank: ProficiencyRank,
    proficiencyWithoutLevel: boolean = false
): number {
    if (rank === ProficiencyRank.Untrained) {
        return 0;
    }

    if (proficiencyWithoutLevel) {
        // Proficiency Without Level: Just the rank value
        return rank;
    }

    // Standard: Level + Rank
    return level + rank;
}

/**
 * The same bonus from the name of the rank, as the character stores it; a missing or unknown rank counts as untrained.
 * Pass `character.variantRules?.proficiencyWithoutLevel`: the callers that leave it out ignore the variant (list in docs/report/formule-uniche.md).
 */
export function getProficiencyBonusForRank(proficiency: string | undefined, level: number, proficiencyWithoutLevel?: boolean): number {
    const rank = PROFICIENCY_RANK_VALUE[proficiency as Proficiency] ?? ProficiencyRank.Untrained;
    return calculateProficiencyBonusWithVariant(level, rank, proficiencyWithoutLevel);
}
