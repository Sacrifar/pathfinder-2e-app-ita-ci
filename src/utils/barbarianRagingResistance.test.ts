import { describe, it, expect } from 'vitest';
import { getRagingResistanceEntries, getRagingResistanceValue } from './barbarianRagingResistance';
import { getRageInstinct, getRageDamageType } from './barbarianRage';
import { recalculateResistances } from './recalcDefenses';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';

const mk = (spec: string, level = 9, extra: Partial<Character> = {}): Character =>
    ({
        level, classId: getClassIdByName('Barbarian'),
        abilityScores: { str: 10, dex: 10, con: 16, int: 10, wis: 10, cha: 10 },
        feats: [], conditions: [], resistances: [], immunities: [], equipment: [],
        classSpecializationId: spec,
        ...extra,
    }) as unknown as Character;

const types = (c: Character) => getRagingResistanceEntries(c).resistances.map(r => r.type);

describe('Raging Resistance', () => {
    it('is 3 + Con from level 9 only', () => {
        expect(getRagingResistanceValue(mk('instinct_animal', 8))).toBe(0);
        expect(getRagingResistanceValue(mk('instinct_animal', 9))).toBe(6);
        expect(getRagingResistanceEntries(mk('instinct_animal', 8)).resistances).toEqual([]);
    });
    it('resists the damage types of each instinct', () => {
        expect(types(mk('instinct_animal'))).toEqual(['piercing', 'slashing']);
        expect(types(mk('instinct_spirit'))).toEqual(['void', 'all damage from undead creatures']);
        expect(types(mk('instinct_fury'))).toEqual(['physical']);
        expect(types(mk('instinct_decay'))).toContain('poison');
        expect(types(mk('instinct_bloodrager'))).toContain('bleed');
    });
    it('uses the instinct choices (dragon type, giant energy, element, traditions)', () => {
        expect(types(mk('instinct_dragon', 9, { barbarianInstinctChoice: { dragonType: 'cinder' } }))).toEqual(['piercing', 'fire']);
        expect(types(mk('instinct_giant', 9, { barbarianInstinctChoice: { giantEnergy: 'cold' } }))).toEqual(['bludgeoning', 'cold']);
        expect(types(mk('instinct_elemental', 9, { barbarianInstinctChoice: { elementalElement: 'water' } })))
            .toEqual(['all damage from water creatures and abilities with the water trait']);
        expect(types(mk('instinct_superstition', 9, { barbarianInstinctChoice: { superstitionTraditions: 'divine-occult' } })))
            .toEqual(['all damage from divine and occult spells']);
    });
    it('ligneous gets a fire weakness', () => {
        const e = getRagingResistanceEntries(mk('instinct_ligneous'));
        expect(e.resistances.map(r => r.type)).toEqual(['piercing', 'slashing']);
        expect(e.weaknesses.map(w => [w.type, w.value])).toEqual([['fire', 6]]);
    });
    it('is written to the sheet as situational (rage) entries by recalculateResistances', () => {
        const r = recalculateResistances(mk('instinct_animal'));
        const piercing = r.resistances.find(x => x.type === 'piercing');
        expect(piercing).toMatchObject({ value: 6, conditional: true, origin: 'derived' });
    });
});

describe('new instincts', () => {
    it('resolves Superstition, Decay, Ligneous and Bloodrager', () => {
        expect(getRageInstinct(mk('instinct_superstition'))).toBe('superstition');
        expect(getRageInstinct(mk('instinct_decay'))).toBe('decay');
        expect(getRageInstinct(mk('instinct_ligneous'))).toBe('ligneous');
        expect(getRageInstinct(mk('instinct_bloodrager'))).toBe('bloodrager');
    });
    it('rotting rage turns Rage damage to poison only when chosen', () => {
        const on = { ...mk('instinct_decay'), activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0, instinctEmpowered: true } } as unknown as Character;
        expect(getRageDamageType(on, 'slashing')).toBe('poison');
        expect(getRageDamageType(mk('instinct_decay'), 'slashing')).toBe('slashing');
    });
});
