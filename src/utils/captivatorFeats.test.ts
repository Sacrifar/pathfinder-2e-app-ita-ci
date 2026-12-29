import { describe, it, expect } from 'vitest';
import { hasCaptivatingIntensity } from './captivatorFeats';
import { getFeatById } from '../data/pf2e-loader';
import type { Character } from '../types/character';

const withFeat = (featId: string) => ({ feats: [{ featId }] } as unknown as Character);

describe('hasCaptivatingIntensity', () => {
    it('accepts slug and Foundry _id', () => {
        const f = getFeatById('captivating-intensity')!;
        expect(f.rawId).toBe('K9SpdinLWc7YRVHP');
        expect(hasCaptivatingIntensity(withFeat('captivating-intensity'))).toBe(true);
        expect(hasCaptivatingIntensity(withFeat(f.rawId!))).toBe(true);
        expect(hasCaptivatingIntensity(withFeat('other'))).toBe(false);
    });
});
