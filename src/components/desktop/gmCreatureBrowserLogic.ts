import { normalizeFilters, type CreatureFilters } from '../../services/creatureSearch';

/**
 * Min/max level written the wrong way round (min 5, max 2): when the user leaves the field the two values are swapped IN the fields too
 * (the search already used the swapped pair). Done on blur, not on every key, so typing «25» in the max field is never disturbed.
 */
export function swapReversedLevels(filters: CreatureFilters): { filters: CreatureFilters; swapped: boolean } {
    const normalized = normalizeFilters(filters);
    return { filters: normalized.filters, swapped: normalized.swapped };
}

/**
 * Blur of a level field: the swap happens only when the focus leaves BOTH level fields. Moving from min to max (or back) means the user
 * is still writing the pair, so a half-written pair must not be swapped under their hands.
 */
export function focusLeavesLevelPair(relatedTarget: unknown, pair: readonly unknown[]): boolean {
    return relatedTarget === null || relatedTarget === undefined || !pair.includes(relatedTarget);
}

/**
 * The detail is brought into view only when it sits BELOW the list (narrow layout: the two blocks are stacked);
 * side by side (desktop) both are already visible and the page must not jump.
 */
export function detailIsBelowList(listBottom: number, detailTop: number): boolean {
    return detailTop >= listBottom - 1;
}
