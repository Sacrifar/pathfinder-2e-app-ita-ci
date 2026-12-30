// Archetype-slot feats are INACTIVE while Free Archetype is off: the Magus detectors must not see them (feats are kept, builder invariant).
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getMagusFeatCount, getMagusFeatSummary, hasArcaneFists, hasRechargingFlurry } from './magusSimpleFeats';

const feat = (featId: string, slotType: CharacterFeat['slotType'], level = 1): CharacterFeat => ({ featId, level, source: 'class', slotType });

function withFeats(feats: CharacterFeat[], freeArchetype?: boolean): Character {
    return {
        ...createEmptyCharacter(),
        feats,
        ...(freeArchetype === undefined ? {} : { variantRules: { freeArchetype } }),
    } as Character;
}

describe('Magus feat detectors and Free Archetype', () => {
    it('an archetype-slot feat (Magus Dedication pick) is not seen with Free Archetype off', () => {
        const c = withFeats([feat('arcane-fists', 'archetype')]);
        expect(hasArcaneFists(c)).toBe(false);
        expect(hasArcaneFists({ ...c, variantRules: { freeArchetype: false } } as Character)).toBe(false);
        expect(getMagusFeatCount(c)).toBe(0);
        expect(getMagusFeatSummary(c).total).toBe(0);
    });

    it('the same feat is seen with Free Archetype on (by slug and by Foundry _id)', () => {
        expect(hasArcaneFists(withFeats([feat('arcane-fists', 'archetype')], true))).toBe(true);
        expect(hasArcaneFists(withFeats([feat('L5nSP8CkHWSLp2vV', 'archetype')], true))).toBe(true);
        const c = withFeats([feat('arcane-fists', 'archetype')], true);
        expect(getMagusFeatCount(c)).toBe(1);
        expect(getMagusFeatSummary(c).level1).toBe(1);
    });

    it('a class-slot feat is always seen, and an inactive one does not hide it', () => {
        const c = withFeats([feat('arcane-fists', 'class'), feat('recharging-flurry', 'archetype', 4)]);
        expect(hasArcaneFists(c)).toBe(true);
        expect(hasRechargingFlurry(c)).toBe(false);
        expect(getMagusFeatCount(c)).toBe(1);
    });

    it('a character without feats array does not throw', () => {
        expect(hasArcaneFists({ ...createEmptyCharacter(), feats: undefined } as unknown as Character)).toBe(false);
    });
});
