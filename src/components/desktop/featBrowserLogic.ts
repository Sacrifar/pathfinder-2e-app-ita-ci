import type { FeatKind } from '../../utils/featKinds';

/** A tab of the feat picker: one of the feat kinds, or the closing "All" tab that lists every kind together */
export type FeatKindTab = FeatKind | 'all';

/**
 * Level of the slot a feat already chosen occupies (title of the picker opened from that feat). The feat is matched by slug or
 * Foundry _id (`ids`). Used only when the opener does not know which entry was clicked (see `pickerTitleLevel`): if the feat sits
 * in several slots of that type at different levels the level is ambiguous → undefined, so the title carries no level rather than
 * a wrong one. Unknown (feat not owned in that slot type) → undefined as well.
 */
export const ownedFeatSlotLevel = (
    feats: readonly { featId: string; level: number; slotType?: string }[],
    ids: readonly (string | undefined)[],
    slotType: string,
): number | undefined => {
    const levels = new Set(feats.filter(f => f.slotType === slotType && ids.includes(f.featId)).map(f => f.level));
    return levels.size === 1 ? [...levels][0] : undefined;
};

/**
 * Level in the title of the feat picker: the open slot's level; opened from a feat already chosen (no slot level) it is the level of
 * the entry that was clicked (`clickedLevel`, whatever the slot type: a skill feat in a general slot keeps its slot's level); when
 * the opener could not say which entry it was, the owned feat's slot level if unambiguous, else none (null).
 */
export const pickerTitleLevel = (args: {
    selectionLevel: number | null;
    clickedLevel: number | null;
    feats: readonly { featId: string; level: number; slotType?: string }[] | undefined;
    ids: readonly (string | undefined)[];
    slotType: string;
}): number | null => {
    const { selectionLevel, clickedLevel, feats, ids, slotType } = args;
    if (selectionLevel !== null) return selectionLevel;
    if (clickedLevel !== null) return clickedLevel;
    if (!feats || ids.every(id => !id)) return null;
    return ownedFeatSlotLevel(feats, ids, slotType) ?? null;
};

/** The level filter in force: a level that the open slot no longer offers (the slot changed) counts as "all levels" */
export const resolveLevelFilter = (levelFilter: number | null, availableLevels: readonly number[]): number | null =>
    levelFilter !== null && availableLevels.includes(levelFilter) ? levelFilter : null;

/**
 * Levels the level filter offers: only those with at least one feat in the open tab (the slot's feats of the other kinds
 * are not listed there, so a level that only they have would give an empty list). Without tabs (or on "All") every kind counts.
 */
export const offeredLevels = <T extends { level: number }, K>(
    feats: readonly T[],
    activeKind: K | 'all' | null,
    kindOf: (feat: T) => K,
): number[] => {
    const inTab = activeKind === null || activeKind === 'all' ? feats : feats.filter(f => kindOf(f) === activeKind);
    return Array.from(new Set(inTab.map(f => f.level))).sort((a, b) => a - b);
};

/**
 * A search whose open tab has no result jumps to the first tab that has some. It happens once per search text (`jumpedFor`):
 * a tab clicked by hand afterwards stays open, and the "All" tab already contains every result, so it never jumps.
 * Returns the search text to remember and the tab to switch to (if any).
 */
export const nextTabForSearch = (args: {
    searchQuery: string;
    activeKind: FeatKindTab | null;
    jumpedFor: string;
    kindCounts: Partial<Record<FeatKindTab, number>>;
    kindsPresent: readonly FeatKind[];
}): { jumpedFor: string; tab: FeatKind | null } => {
    const { searchQuery, activeKind, jumpedFor, kindCounts, kindsPresent } = args;
    if (!searchQuery) return { jumpedFor: '', tab: null };
    if (!activeKind || jumpedFor === searchQuery) return { jumpedFor, tab: null };
    if (activeKind === 'all' || (kindCounts[activeKind] ?? 0) > 0) return { jumpedFor: searchQuery, tab: null };
    return { jumpedFor: searchQuery, tab: kindsPresent.find(k => (kindCounts[k] ?? 0) > 0) ?? null };
};
