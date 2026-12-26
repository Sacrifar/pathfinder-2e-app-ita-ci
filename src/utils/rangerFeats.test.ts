import { describe, expect, it } from 'vitest';
import { getFeats } from '../data/pf2e-loader';
import { isFeatAvailableForCharacter, isFeatTaken, isRepeatableFeat } from './featAvailability';
import { hasAnimalCompanionRanger } from './rangerSimpleFeats';
import { edgeIdToType } from './rangerHuntersEdge';
import type { Character } from '../types/character';

const RANGER_ANIMAL_COMPANION = '1JnERVwnPtX620f2';
const withFeat = (featId: string) => ({ feats: [{ featId, level: 1, source: 'class' }] } as unknown as Character);

describe('Ranger duplicate feat check', () => {
    const feat = getFeats().find(f => f.rawId === RANGER_ANIMAL_COMPANION)!;

    it('finds the Ranger Animal Companion feat and treats it as non-repeatable', () => {
        expect(feat).toBeTruthy();
        expect(isRepeatableFeat(feat)).toBe(false);
    });

    it.each([['Foundry _id', RANGER_ANIMAL_COMPANION], ['slug', feat?.id]])('blocks a second pick when stored by %s', (_label, stored) => {
        const c = withFeat(stored as string);
        expect(isFeatTaken(c, feat)).toBe(true);
        expect(isFeatAvailableForCharacter(c, feat, 2)).toEqual({ available: false, reason: 'taken' });
    });

    it('detection helpers accept either stored form', () => {
        expect(hasAnimalCompanionRanger(withFeat(RANGER_ANIMAL_COMPANION))).toBe(true);
        expect(hasAnimalCompanionRanger(withFeat(feat.id))).toBe(true);
        expect(hasAnimalCompanionRanger(withFeat('other'))).toBe(false);
    });

    it('maps builder edge ids (edge_*) and legacy ids (ranger_*)', () => {
        expect(edgeIdToType('edge_flurry')).toBe('flurry');
        expect(edgeIdToType('ranger_precision')).toBe('precision');
        expect(edgeIdToType('x')).toBeNull();
    });
});
