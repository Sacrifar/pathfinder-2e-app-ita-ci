import { describe, it, expect } from 'vitest';
import { getFeatById } from '../data/pf2e-loader';
import { isGeneralSlotFeat } from './generalSlotFeat';

describe('isGeneralSlotFeat', () => {
    it('accepts skill feats that carry the General trait', () => {
        for (const id of ['disturbing-knowledge', 'quick-swim', 'battle-cry']) {
            const feat = getFeatById(id);
            expect(feat, id).toBeDefined();
            expect(feat!.category, id).toBe('skill');
            expect(isGeneralSlotFeat(feat!), id).toBe(true);
        }
    });

    it('accepts general feats and rejects feats without the General trait', () => {
        expect(isGeneralSlotFeat({ category: 'general', traits: [] })).toBe(true);
        expect(isGeneralSlotFeat({ category: 'skill', traits: ['skill'] })).toBe(false);
    });
});
