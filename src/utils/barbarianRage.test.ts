import { describe, it, expect } from 'vitest';
import { getRageTempHP, getRageStrikeDamage, getRageDamageBonus, getRageDamageType, hasSpiritRageGhostTouch } from './barbarianRage';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';

const mk = (level: number, con: number, raging: boolean): Character =>
    ({
        level, classId: getClassIdByName('Barbarian'),
        abilityScores: { str: 10, dex: 10, con, int: 10, wis: 10, cha: 10 },
        feats: [],
        conditions: [],
        activeRage: raging ? { damageBonus: 2, tempHP: 0, acPenalty: 0 } : undefined,
    }) as unknown as Character;

describe('barbarian rage (Remaster)', () => {
    it('temp HP = level + Con mod', () => {
        expect(getRageTempHP(mk(1, 16, true))).toBe(4);
        expect(getRageTempHP(mk(10, 18, true))).toBe(14);
    });
    it('damage is a flat +2, halved for agile, melee only', () => {
        expect(getRageDamageBonus(mk(20, 10, true))).toBe(2);
        const melee = { isRanged: false, isThrown: false, isAgile: false };
        expect(getRageStrikeDamage(mk(5, 10, true), melee)).toBe(2);
        expect(getRageStrikeDamage(mk(5, 10, true), { ...melee, isAgile: true })).toBe(1);
        expect(getRageStrikeDamage(mk(5, 10, true), { ...melee, isRanged: true })).toBe(0);
        expect(getRageStrikeDamage(mk(5, 10, false), melee)).toBe(0);
    });
    it('instinct raises rage damage with weapon specialization (Fury 3/7/13, Elemental 4/6/12)', () => {
        const fury = (level: number) => ({ ...mk(level, 10, true), classSpecializationId: 'instinct_fury' }) as Character;
        expect([1, 7, 15].map(l => getRageDamageBonus(fury(l)))).toEqual([3, 7, 13]);
        const elemental = (level: number) => ({ ...mk(level, 10, true), classSpecializationId: 'instinct_elemental' }) as Character;
        expect([1, 7, 15].map(l => getRageDamageBonus(elemental(l)))).toEqual([4, 6, 12]);
        const melee = { isRanged: false, isThrown: false, isAgile: true };
        expect(getRageStrikeDamage(fury(7), melee)).toBe(3);
    });
    it('optional instinct values only while the choice is on for this Rage (Dragon 4/8/16)', () => {
        const dragon = (level: number, on: boolean) => ({
            ...mk(level, 10, true),
            classSpecializationId: 'instinct_dragon',
            activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0, instinctEmpowered: on },
        }) as unknown as Character;
        expect(getRageDamageBonus(dragon(7, false))).toBe(2);
        expect([1, 7, 15].map(l => getRageDamageBonus(dragon(l, true)))).toEqual([4, 8, 16]);
    });
    it('superstition: 3/7/13, 4/8/16 with the manual "target seen casting" toggle', () => {
        const sup = (level: number, on: boolean) => ({
            ...mk(level, 10, true),
            classSpecializationId: 'instinct_superstition',
            activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0, instinctEmpowered: on },
        }) as unknown as Character;
        expect([1, 7, 15].map(l => getRageDamageBonus(sup(l, false)))).toEqual([3, 7, 13]);
        expect([1, 7, 15].map(l => getRageDamageBonus(sup(l, true)))).toEqual([4, 8, 16]);
    });
});

describe('Rage damage type by instinct', () => {
    const mkI = (instinct: string, level: number, empowered: boolean, choice?: Character['barbarianInstinctChoice']) => ({
        ...mk(level, 10, true),
        classSpecializationId: `instinct_${instinct}`,
        activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0, instinctEmpowered: empowered },
        barbarianInstinctChoice: choice,
    }) as unknown as Character;
    const melee = { isRanged: false, isThrown: false, isAgile: false };

    it('spirit rage: spirit damage 3 at level 3, 7 at level 7, ghost touch; off -> weapon type', () => {
        expect(getRageDamageType(mkI('spirit', 3, true), 'slashing')).toBe('spirit');
        expect(getRageStrikeDamage(mkI('spirit', 3, true), melee)).toBe(3);
        expect(getRageStrikeDamage(mkI('spirit', 7, true), melee)).toBe(7);
        expect(hasSpiritRageGhostTouch(mkI('spirit', 3, true))).toBe(true);
        expect(getRageDamageType(mkI('spirit', 3, false), 'slashing')).toBe('slashing');
        expect(hasSpiritRageGhostTouch(mkI('spirit', 3, false))).toBe(false);
    });
    it('draconic rage: type of the chosen dragon breath; missing choice keeps weapon type', () => {
        expect(getRageDamageType(mkI('dragon', 1, true, { dragonType: 'red' }), 'slashing')).toBe('fire');
        expect(getRageDamageType(mkI('dragon', 1, true, { dragonType: 'rime' }), 'slashing')).toBe('cold');
        expect(getRageDamageType(mkI('dragon', 1, true), 'slashing')).toBe('slashing');
        expect(getRageDamageType(mkI('dragon', 1, false, { dragonType: 'red' }), 'slashing')).toBe('slashing');
        expect(getRageStrikeDamage(mkI('dragon', 7, true, { dragonType: 'red' }), melee)).toBe(8);
    });
    it('elemental rage: always on, chosen type; single-type element is implicit; agile halves the bonus', () => {
        expect(getRageDamageType(mkI('elemental', 1, false, { elementalElement: 'air', elementalDamageType: 'electricity' }), 'piercing')).toBe('electricity');
        expect(getRageDamageType(mkI('elemental', 1, false, { elementalElement: 'fire' }), 'piercing')).toBe('fire');
        expect(getRageDamageType(mkI('elemental', 1, false, { elementalElement: 'water' }), 'piercing')).toBe('piercing');
        expect(getRageDamageType(mkI('elemental', 1, false, { elementalElement: 'water', elementalDamageType: 'fire' }), 'piercing')).toBe('piercing');
        expect(getRageStrikeDamage(mkI('elemental', 7, false, { elementalElement: 'fire' }), { ...melee, isAgile: true })).toBe(3);
    });
    it('other instincts keep the weapon type', () => {
        expect(getRageDamageType(mkI('fury', 3, true), 'bludgeoning')).toBe('bludgeoning');
    });
});
