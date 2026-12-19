import type { DegreeIndex } from './degreeOfSuccess';

/** What the dice window needs of a roll to decide its critical banners */
export interface BannerRoll {
    isCritSuccess: boolean;
    isCritFailure: boolean;
    rolls: Array<{ sides: number; count: number; results: number[] }>;
}

export interface RollBanner {
    /** Show the critical-success banner */
    crit: boolean;
    /** Show the critical-failure banner */
    fail: boolean;
    /** The natural d20 when the roll is a single d20, else undefined */
    d20: number | undefined;
    /** The banner comes from the die alone (no outcome against a DC / AC): a natural 20 / 1 is then shown without the word «critical» */
    byDie: boolean;
}

/** The natural d20 the way the critical flags read it (useDiceRoller / rollFrom3DResults): the first d20 group when it holds exactly one die
 *  (a roll-twice roll keeps one; `1d20+1d4` counts), else undefined */
export function naturalD20(roll: Pick<BannerRoll, 'rolls'>): number | undefined {
    const group = roll.rolls.find(r => r.sides === 20);
    return group && group.results.length === 1 ? group.results[0] : undefined;
}

/**
 * Natural d20 (20, 1, or a widened threshold such as 19) of a single d20 that has NO degree of success: no DC / AC typed (`outcomeDegree` absent). The rules give a degree only against a DC
 * (the natural 1 lowers it by one step), so such a roll is shown as «natural 20 / 1» without «critical success / failure». undefined = not this case.
 */
export function naturalWithoutDegree(roll: BannerRoll & { outcomeDegree?: DegreeIndex | null }): number | undefined {
    if (roll.outcomeDegree !== undefined && roll.outcomeDegree !== null) return undefined;
    const single = naturalD20(roll);
    // Only the die that raised a critical flag: 20, 1, or 19 with Keen Flair / Savage Critical (a widened threshold is no degree either)
    return single !== undefined && (roll.isCritSuccess || roll.isCritFailure) ? single : undefined;
}

export interface CritFlags {
    isCritSuccess: boolean;
    isCritFailure: boolean;
}

/**
 * The critical flags the stored / published roll carries once the outcome against the typed DC / AC is known (`degree`): the ones of
 * the degree; with no outcome (`null`, the field emptied) the flags of the die alone (`base`, as the roll was created). One rule with the banner.
 */
export function flagsForOutcome(roll: BannerRoll, base: CritFlags, degree: DegreeIndex | null): CritFlags {
    const banner = rollBanner({ ...roll, ...base }, degree);
    return { isCritSuccess: banner.crit, isCritFailure: banner.fail };
}

/**
 * Which critical banner the dice window shows. Without a defence typed there is no degree: the banner follows the die alone
 * (`isCritSuccess` / `isCritFailure`: 20, or 19 with Savage Critical / Keen Flair, and 1). With the outcome against the typed DC / AC
 * (`outcomeDegree`, from resolveDegree) the banner follows that degree: a 19 that misses the AC is no critical, a 19 that hits is.
 */
export function rollBanner(roll: BannerRoll, outcomeDegree: DegreeIndex | null | undefined): RollBanner {
    const single = naturalD20(roll);
    if (outcomeDegree === null || outcomeDegree === undefined) return { crit: roll.isCritSuccess, fail: roll.isCritFailure, d20: single, byDie: true };
    return { crit: outcomeDegree === 3, fail: outcomeDegree === 0, d20: single, byDie: false };
}
