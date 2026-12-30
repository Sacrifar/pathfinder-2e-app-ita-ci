import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { getSpiritStrikingBonus, getHumbleStrikesDieSteps, stepDamageDie, isExemplarCharacter } from './exemplarStrikes';
import { recalculateCharacter } from './characterRecalculator';
import { getClassFeatureStrikeFlat, getStrikeOtherTypeFlat } from './classFeatureStrikes';

function exemplar(level: number) {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Exemplar')!;
    c.level = level;
    return recalculateCharacter(c);
}
const sword = { name: 'Longsword', category: 'martial', traits: [], range: null };
const club = { name: 'Club', category: 'simple', traits: [], range: null };

describe('exemplar strikes', () => {
    it('detects the class by Foundry id', () => {
        expect(isExemplarCharacter(exemplar(1))).toBe(true);
        const other = createEmptyCharacter();
        other.classId = getClassIdByName('Fighter')!;
        expect(isExemplarCharacter(other)).toBe(false);
    });
    it('steps the damage die up to d12', () => {
        expect(stepDamageDie(4, 1)).toBe(6);
        expect(stepDamageDie(8, 1)).toBe(10);
        expect(stepDamageDie(12, 1)).toBe(12);
        expect(stepDamageDie(8, 0)).toBe(8);
    });
    it('Humble Strikes only applies to simple weapons', () => {
        expect(getHumbleStrikesDieSteps(exemplar(1), club)).toBe(1);
        expect(getHumbleStrikesDieSteps(exemplar(1), sword)).toBe(0);
        const other = createEmptyCharacter();
        other.classId = getClassIdByName('Fighter')!;
        expect(getHumbleStrikesDieSteps(other, club)).toBe(0);
    });
    it('Spirit Striking: none before 7, +2 expert, +3 master (13), doubled from 15', () => {
        expect(getSpiritStrikingBonus(exemplar(6), club)).toBeUndefined();
        expect(getSpiritStrikingBonus(exemplar(7), club)).toEqual({ name: 'Spirit Striking', value: 2 });
        expect(getSpiritStrikingBonus(exemplar(13), club)?.value).toBe(3);
        const l15 = getSpiritStrikingBonus(exemplar(15), club);
        expect(l15?.name).toBe('Greater Spirit Striking');
        expect(l15?.value).toBe(6);
    });
    it('is reported as spirit damage of the Strike (apart from the weapon damage type)', () => {
        const c = exemplar(7);
        expect(getClassFeatureStrikeFlat(c, club)).toBe(2);
        expect(getStrikeOtherTypeFlat(c, club, 'bludgeoning')).toEqual([{ damageType: 'spirit', value: 2 }]);
    });
});
