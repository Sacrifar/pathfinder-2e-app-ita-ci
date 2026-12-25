import { describe, expect, it } from 'vitest';
import type { CreatureFilters } from '../../services/creatureSearch';
import { detailIsBelowList, focusLeavesLevelPair, swapReversedLevels } from './gmCreatureBrowserLogic';

describe('focusLeavesLevelPair', () => {
    const min = { id: 'min' };
    const max = { id: 'max' };
    const other = { id: 'search' };

    it('focus moves from one level field to the other → still inside the pair, no swap', () => {
        expect(focusLeavesLevelPair(max, [min, max])).toBe(false);
        expect(focusLeavesLevelPair(min, [min, max])).toBe(false);
    });

    it('focus goes to another control or nowhere (null) → the pair is left', () => {
        expect(focusLeavesLevelPair(other, [min, max])).toBe(true);
        expect(focusLeavesLevelPair(null, [min, max])).toBe(true);
        expect(focusLeavesLevelPair(undefined, [min, max])).toBe(true);
    });

    it('unmounted refs (null entries) never match a real target', () => {
        expect(focusLeavesLevelPair(other, [null, null])).toBe(true);
    });
});

const base: CreatureFilters = { minLevel: null, maxLevel: null, rarity: '', size: '', creatureType: '', source: '' };

describe('swapReversedLevels', () => {
    it('min 5 / max 2 → fields become min 2 / max 5 and the swap is reported', () => {
        const result = swapReversedLevels({ ...base, minLevel: 5, maxLevel: 2 });
        expect(result.swapped).toBe(true);
        expect(result.filters.minLevel).toBe(2);
        expect(result.filters.maxLevel).toBe(5);
    });

    it('already ordered, equal or incomplete pairs are left as they are', () => {
        for (const [minLevel, maxLevel] of [[2, 5], [3, 3], [5, null], [null, 2], [null, null]] as const) {
            const input = { ...base, minLevel, maxLevel };
            const result = swapReversedLevels(input);
            expect(result.swapped).toBe(false);
            expect(result.filters).toEqual(input);
        }
    });

    it('other filters are kept when the levels are swapped', () => {
        const result = swapReversedLevels({ ...base, minLevel: 9, maxLevel: -1, rarity: 'rare', source: 'Bestiary' });
        expect(result.filters).toMatchObject({ minLevel: -1, maxLevel: 9, rarity: 'rare', source: 'Bestiary' });
    });
});

describe('detailIsBelowList', () => {
    it('stacked layout (mobile): detail starts under the list → true', () => {
        expect(detailIsBelowList(700, 716)).toBe(true);
        expect(detailIsBelowList(700, 700)).toBe(true);
    });

    it('side by side (desktop): detail starts at the top of the list, above its bottom → false', () => {
        expect(detailIsBelowList(700, 120)).toBe(false);
    });
});
