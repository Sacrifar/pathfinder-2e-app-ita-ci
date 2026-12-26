import { describe, expect, it } from 'vitest';
import { getCombatFlexibilityFeatCount, getCombatFlexibilityMaxLevels } from './fighterCombatFlexibility';
import { getClassIdByName } from '../data/classMetadata';
import type { Character } from '../types/character';

const fighter = (level: number, feats: string[] = []) => ({
    classId: getClassIdByName('Fighter'), level,
    feats: feats.map(featId => ({ featId, level: 20, source: 'class' })),
} as unknown as Character);

describe('Fighter Combat Flexibility slots', () => {
    it('none before level 9, one feat from 9 to 14', () => {
        expect(getCombatFlexibilityFeatCount(fighter(8))).toBe(0);
        expect(getCombatFlexibilityFeatCount(fighter(9))).toBe(1);
        expect(getCombatFlexibilityFeatCount(fighter(10))).toBe(1);
        expect(getCombatFlexibilityMaxLevels(fighter(10))).toEqual([8]);
    });
    it('Improved Flexibility (level 15) adds the second slot up to 14th level', () => {
        expect(getCombatFlexibilityFeatCount(fighter(14))).toBe(1);
        expect(getCombatFlexibilityMaxLevels(fighter(15))).toEqual([8, 14]);
    });
    it('Ultimate Flexibility gives three slots (8, 14, 18)', () => {
        expect(getCombatFlexibilityMaxLevels(fighter(20, ['ultimate-flexibility']))).toEqual([8, 14, 18]);
    });
});

import { getFeats } from '../data';
import { setTemporaryFeat, getEligibleFlexibilityFeats, clearTemporaryFeats, COMBAT_FLEXIBILITY_SOURCE } from './fighterCombatFlexibility';

describe('Fighter Combat Flexibility selection', () => {
    const base = (level: number): Character => ({
        ...(fighter(level) as unknown as Character),
        abilities: { strength: 18, dexterity: 14, constitution: 14, intelligence: 10, wisdom: 10, charisma: 10 },
        skills: [], proficiencies: {},
    } as unknown as Character);

    it('offers only fighter class feats up to the slot max level', () => {
        const opts = getEligibleFlexibilityFeats(base(9), 0);
        expect(opts.length).toBeGreaterThan(0);
        expect(opts.every(f => f.level <= 8 && f.traits.includes('fighter'))).toBe(true);
    });

    it('mirrors the chosen feat into character.feats and clears it', () => {
        const c = base(9);
        const pick = getEligibleFlexibilityFeats(c, 0).find(f => f.id === 'exacting-strike')!;
        expect(pick).toBeDefined();
        const set = setTemporaryFeat(c, 0, pick.id);
        const mirrored = set.feats.filter(f => f.grantedBy === COMBAT_FLEXIBILITY_SOURCE);
        expect(mirrored.map(f => f.featId)).toEqual([pick.rawId || pick.id]);
        expect(getFeats().find(f => f.id === 'exacting-strike')).toBeDefined();
        const cleared = clearTemporaryFeats(set);
        expect(cleared.feats.some(f => f.grantedBy === COMBAT_FLEXIBILITY_SOURCE)).toBe(false);
    });

    it('rejects feats above the slot max level and slots beyond the allowed count', () => {
        const c = base(9);
        const high = getFeats().find(f => f.category === 'class' && f.traits.includes('fighter') && f.level === 10)!;
        expect(setTemporaryFeat(c, 0, high.id)).toBe(c);
        expect(setTemporaryFeat(c, 1, 'exacting-strike')).toBe(c);
    });
});
