import { describe, it, expect } from 'vitest';
import { calculateWeaponSpecializationBonus as calc } from './weaponSpecialization';

const martial = { spec: 7, greater: 15 };
const caster = { spec: 13, greater: null };

describe('weapon specialization', () => {
    it('is zero before the class level or below expert', () => {
        expect(calc(6, 4, martial)).toBe(0);
        expect(calc(10, 2, martial)).toBe(0);
        expect(calc(12, 4, caster)).toBe(0);
    });
    it('scales with proficiency', () => {
        expect(calc(7, 4, martial)).toBe(2);
        expect(calc(7, 6, martial)).toBe(3);
        expect(calc(7, 8, martial)).toBe(4);
    });
    it('doubles with greater specialization', () => {
        expect(calc(15, 4, martial)).toBe(4);
        expect(calc(15, 6, martial)).toBe(6);
        expect(calc(15, 8, martial)).toBe(8);
    });
    it('casters never get greater', () => {
        expect(calc(13, 4, caster)).toBe(2);
        expect(calc(20, 6, caster)).toBe(3);
    });
});
