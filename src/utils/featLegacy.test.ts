import { describe, it, expect } from 'vitest';
import { getFeats } from '../data/pf2e-loader';
import { filterLegacyFeats, isLegacyFeat } from './featLegacy';

describe('featLegacy', () => {
    const feats = getFeats();
    const byName = (n: string) => feats.find(f => f.name === n)!;

    it('il loader espone remaster e source', () => {
        expect(byName('Gorilla Stance').remaster).toBe(false);
        expect(byName('Crane Stance').remaster).toBe(true);
        expect(typeof byName('Crane Stance').source).toBe('string');
    });

    it('isLegacyFeat: solo remaster === false', () => {
        expect(isLegacyFeat(byName('Gorilla Stance'))).toBe(true);
        expect(isLegacyFeat(byName('Crane Stance'))).toBe(false);
        expect(isLegacyFeat(undefined)).toBe(false);
        expect(isLegacyFeat({} as any)).toBe(false);
    });

    it('filterLegacyFeats nasconde i legacy ma mai quelli scelti', () => {
        const g = byName('Gorilla Stance');
        const c = byName('Crane Stance');
        expect(filterLegacyFeats([g, c], false)).toHaveLength(2);
        expect(filterLegacyFeats([g, c], true)).toEqual([c]);
        expect(filterLegacyFeats([g, c], true, new Set([g.id]))).toHaveLength(2);
        expect(filterLegacyFeats([g, c], true, new Set([g.rawId!]))).toHaveLength(2);
    });
});
