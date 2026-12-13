import { describe, expect, it } from 'vitest';
import type { Character } from '../types/character';
import { calculateMaxFocusPoints } from './psychicArchetype';
import { getUnleashPsycheDurationRounds } from './psychicUnleashPsyche';
import { THAUMATURGE_IMPLEMENTS } from './thaumaturgeImplement';

const withFeats = (...ids: string[]) => ({ feats: ids.map(featId => ({ featId })) } as unknown as Character);

describe('Psychic remaster', () => {
    it('Psychic Dedication grants no focus point; Psi Development grants a pool of 1', () => {
        expect(calculateMaxFocusPoints(withFeats('psychic-dedication'))).toBe(0);
        expect(calculateMaxFocusPoints(withFeats('psychic-dedication', 'psi-development'))).toBe(1);
    });
    it('Twin Psyche doubles Unleash Psyche duration', () => {
        expect(getUnleashPsycheDurationRounds(withFeats())).toBe(2);
        expect(getUnleashPsycheDurationRounds(withFeats('twin-psyche'))).toBe(4);
    });
    it('Thaumaturge has 11 implements including the censer', () => {
        expect(THAUMATURGE_IMPLEMENTS).toHaveLength(11);
        expect(THAUMATURGE_IMPLEMENTS.some(i => i.id === 'censer')).toBe(true);
    });
});
