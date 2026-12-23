// Archetype-slot feats are INACTIVE while Free Archetype is off: the Oracle detectors must not see them (feats are kept, builder invariant).
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import {
    getCurseboundFeats, getDomainAcumenCount, getOracleFeatCountAtLevel, hasDomainAcumen, hasForetellHarm, hasOracleFeat,
} from './oracleSimpleFeats';

const feat = (featId: string, slotType: CharacterFeat['slotType'], level = 1): CharacterFeat => ({ featId, level, source: 'class', slotType });

function withFeats(feats: CharacterFeat[], freeArchetype?: boolean): Character {
    return {
        ...createEmptyCharacter(),
        level: 20, // sopra il livello un talento non ha effetto (getEffectiveFeats): il PG sta sopra il livello di tutte le voci
        feats,
        ...(freeArchetype === undefined ? {} : { variantRules: { freeArchetype } }),
    } as Character;
}

describe('Oracle feat detectors and Free Archetype', () => {
    it('an archetype-slot feat (Oracle Dedication pick) is not seen with Free Archetype off', () => {
        const c = withFeats([feat('foretell-harm', 'archetype'), feat('domain-acumen', 'archetype', 2)]);
        expect(hasForetellHarm(c)).toBe(false);
        expect(hasForetellHarm({ ...c, variantRules: { freeArchetype: false } } as Character)).toBe(false);
        expect(hasDomainAcumen(c)).toBe(false);
        expect(getDomainAcumenCount(c)).toBe(0);
        expect(getCurseboundFeats(c)).toEqual([]);
        expect(hasOracleFeat(c, 'foretell-harm')).toBe(false);
    });

    it('the same feats are seen with Free Archetype on', () => {
        const c = withFeats([feat('foretell-harm', 'archetype'), feat('domain-acumen', 'archetype', 2)], true);
        expect(hasForetellHarm(c)).toBe(true);
        expect(hasDomainAcumen(c)).toBe(true);
        expect(getDomainAcumenCount(c)).toBe(1);
        expect(getCurseboundFeats(c)).toContain('foretell-harm');
        expect(hasOracleFeat(c, 'foretell-harm')).toBe(true);
    });

    it('a class-slot feat is always seen', () => {
        const c = withFeats([feat('foretell-harm', 'class'), feat('glean-lore', 'archetype')]);
        expect(hasForetellHarm(c)).toBe(true);
        expect(getCurseboundFeats(c)).toEqual(['foretell-harm']);
    });

    it('getOracleFeatCountAtLevel counts only active feats: Free Archetype off skips the archetype-slot one, on counts it', () => {
        const feats = [feat('foretell-harm', 'class', 2), feat('glean-lore', 'archetype', 2), feat('domain-acumen', 'archetype', 4)];
        const off = withFeats(feats, false);
        expect(getOracleFeatCountAtLevel(off, 2)).toBe(1);
        expect(getOracleFeatCountAtLevel(off, 4)).toBe(0);
        const on = withFeats(feats, true);
        expect(getOracleFeatCountAtLevel(on, 2)).toBe(2);
        expect(getOracleFeatCountAtLevel(on, 4)).toBe(1);
        expect(off.feats).toHaveLength(3); // builder invariant: nothing deleted
    });
});
