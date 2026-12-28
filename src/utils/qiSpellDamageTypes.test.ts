import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { applyQiDamageType, getChosenQiDamageType, getQiSpellDamageTypes, setQiSpellDamageType, getEntwinedEnergyType, qiDamageTypeLabel } from './qiSpellDamageTypes';

const feat = (name: string, extra: Partial<CharacterFeat> = {}): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level: 1, source: 'class', ...extra };
};
const build = (feats: CharacterFeat[]): Character => ({ ...createEmptyCharacter(), level: 12, feats } as Character);

describe('Monk qi spell damage types', () => {
    it('without the feats only Inner Upheaval and Qi Form offer a choice (force, spirit, vitality, void)', () => {
        const c = build([]);
        expect(getQiSpellDamageTypes(c, 'Qi Blast')).toEqual(['force']);
        expect(getQiSpellDamageTypes(c, 'Inner Upheaval')).toEqual(['force', 'spirit', 'vitality', 'void']);
        expect(getQiSpellDamageTypes(c, 'Fireball')).toEqual([]);
    });

    it('Entwined Energy Ki adds the chosen energy type to all three qi spells', () => {
        const c = build([feat('Entwined Energy Ki', { choiceMap: { entwinedEnergyKi: 'fire' } })]);
        expect(getEntwinedEnergyType(c)).toBe('fire');
        expect(getQiSpellDamageTypes(c, 'Qi Blast')).toEqual(['force', 'fire']);
        expect(getQiSpellDamageTypes(c, 'Qi Form')).toContain('fire');
        expect(getQiSpellDamageTypes(build([feat('Entwined Energy Ki')]), 'Qi Blast')).toEqual(['force']);
    });

    it('Elemental Fist adds the elemental types to Inner Upheaval only', () => {
        const c = build([feat('Elemental Fist')]);
        expect(getQiSpellDamageTypes(c, 'Inner Upheaval')).toEqual(['force', 'spirit', 'vitality', 'void', 'electricity', 'bludgeoning', 'fire', 'slashing', 'cold']);
        expect(getQiSpellDamageTypes(c, 'Qi Form')).toEqual(['force', 'spirit', 'vitality', 'void']);
    });

    it('stores the choice, ignores one that is no longer valid, and rewrites the damage type', () => {
        const c = build([feat('Elemental Fist')]);
        expect(getChosenQiDamageType(c, 'Inner Upheaval')).toBe('force');
        const fire = setQiSpellDamageType(c, 'Inner Upheaval', 'fire');
        expect(getChosenQiDamageType(fire, 'Inner Upheaval')).toBe('fire');
        expect(getChosenQiDamageType({ ...fire, feats: [] }, 'Inner Upheaval')).toBe('force');
        expect(applyQiDamageType('2d6 force', 'fire')).toBe('2d6 fire');
        expect(applyQiDamageType('1d6', 'void')).toBe('1d6 void');
    });

    it('SR24: le opzioni del selettore di Sconvolgimento Interiore sono in italiano, senza termini inglesi', () => {
        const c = build([feat('Elemental Fist')]);
        const labelsIt = getQiSpellDamageTypes(c, 'Inner Upheaval').map(ty => qiDamageTypeLabel(ty, 'it'));
        expect(labelsIt.slice(0, 4)).toEqual(['forza', 'spirituale', 'vitalità', 'vuoto']);
        for (const l of labelsIt) expect(l).not.toMatch(/^(force|spirit|vitality|void|fire|cold|electricity|bludgeoning|slashing)$/);
        expect(getQiSpellDamageTypes(c, 'Inner Upheaval').map(ty => qiDamageTypeLabel(ty, 'en')).slice(0, 4)).toEqual(['force', 'spirit', 'vitality', 'void']);
    });
});
