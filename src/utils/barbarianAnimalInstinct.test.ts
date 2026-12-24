import { describe, it, expect } from 'vitest';
import { classes } from '../data';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { getAnimalInstinctStrikes } from './barbarianAnimalInstinct';
import { getGrantedUnarmedStrikes, isStrikeStanceActive } from './grantedUnarmedStrikes';
import { getRageStrikeDamage } from './barbarianRage';
import { calculateDamageBreakdown } from './damageBreakdown';

const classId = classes.find(c => c.name === 'Barbarian')!.id;
const build = (level: number, raging: boolean, animal: string | undefined): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId, level, classSpecializationId: 'instinct_animal',
        ...(raging ? { activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 } } : {}),
        barbarianInstinctChoice: animal ? { animal } : undefined,
    } as Character);

describe('Animal Instinct (Bestial Rage)', () => {
    it('no attacks out of rage or without a chosen animal', () => {
        expect(getAnimalInstinctStrikes(build(3, false, 'bear'))).toEqual([]);
        expect(getAnimalInstinctStrikes(build(3, true, undefined))).toEqual([]);
        expect(isStrikeStanceActive(build(3, true, undefined))).toBe(false);
    });
    it('bear: jaws d10 piercing and agile claw d6; they replace the other Strikes', () => {
        const c = build(3, true, 'bear');
        const s = getGrantedUnarmedStrikes(c);
        expect(s.map(w => [w.name, w.damage, w.damageType])).toEqual([['Jaws', '1d10', 'piercing'], ['Claw', '1d6', 'slashing']]);
        expect(s[1].traits).toContain('agile');
        expect(s.every(w => w.group === 'brawling')).toBe(true);
        expect(isStrikeStanceActive(c)).toBe(true);
    });
    it('7th level steps the die up; Rage damage 5 (12 at 15th) only on the animal attacks', () => {
        const c = build(7, true, 'bear');
        expect(getAnimalInstinctStrikes(c).map(w => w.damage)).toEqual(['1d12', '1d8']);
        const melee = { isRanged: false, isThrown: false, isAgile: false };
        expect(getRageStrikeDamage(c, { ...melee, isAnimalAttack: true })).toBe(5);
        expect(getRageStrikeDamage(c, { ...melee, isAnimalAttack: true, isAgile: true })).toBe(2);
        expect(getRageStrikeDamage(c, melee)).toBe(2);
        expect(getRageStrikeDamage(build(15, true, 'bear'), { ...melee, isAnimalAttack: true })).toBe(12);
        const jaws = getAnimalInstinctStrikes(c)[0];
        expect(calculateDamageBreakdown(c, jaws, false, undefined, []).buffs.some(b => b.label === 'Rage' && b.value === '+5')).toBe(true);
    });
});
