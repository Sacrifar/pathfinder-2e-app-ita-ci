import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getWeaponRange, getRangePenaltyReminders, getBaseRangeIncrement, hasRangeIncrement } from './weaponRange';
import { getMonsterHunterModifiers, isRangerPreyCritSpecOn, RANGER_CRIT_SPEC_TOGGLE } from './rangerWeaponEffects';

const ranger = classes.find(c => c.name === 'Ranger')!;
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const base = (level: number, feats: string[] = []): Character => ({
    ...createEmptyCharacter(), classId: ranger.id, level,
    feats: feats.map(featId => ({ featId, level: 1, source: 'class' })) as unknown as Character['feats'],
} as Character);
const withMaster = (c: Character): Character => ({
    ...c, weaponProficiencies: ['simple', 'martial', 'unarmed'].map(category => ({ category, proficiency: 'master' })),
} as Character);

describe('weapon range', () => {
    it('uses the loaded range, then thrown-N', () => {
        expect(getBaseRangeIncrement(weapon('Shortbow')).source).toBe('data');
        expect(getBaseRangeIncrement(weapon('Dagger'))).toEqual({ value: 10, source: 'thrown' });
        expect(getBaseRangeIncrement(weapon('Longsword')).value).toBeNull();
        expect(hasRangeIncrement(weapon('Longsword'))).toBe(false);
    });
    it('Far Shot and the Impossible rune double the increment (x4 together); max is 6 increments', () => {
        const bow = weapon('Shortbow');
        const c = base(4);
        const r = getWeaponRange(c, bow);
        expect(r.max).toBe(r.increment! * 6);
        expect(getWeaponRange(base(4, ['far-shot']), bow).increment).toBe(bow.range! * 2);
        expect(getWeaponRange(base(4, ['r6dvGxru3FWNLVE2']), bow).increment).toBe(bow.range! * 2);
        expect(getWeaponRange(c, bow, { propertyRunes: ['impossible'] }).increment).toBe(bow.range! * 2);
        expect(getWeaponRange(base(4, ['far-shot']), bow, { propertyRunes: ['impossible'] }).increment).toBe(bow.range! * 4);
    });
    it('Strong Arm adds 10 ft to thrown weapons only', () => {
        const dagger = weapon('Dagger');
        expect(getWeaponRange(base(2, ['strong-arm']), dagger).increment).toBe(20);
        expect(getWeaponRange(base(2, ['OiY0L3WvjwlQQ4iG']), dagger).increment).toBe(20);
        expect(getWeaponRange(base(2), dagger).increment).toBe(10);
        const bow = weapon('Shortbow');
        expect(getWeaponRange(base(2, ['strong-arm']), bow).increment).toBe(bow.range);
    });
    it('every weapon with thrown-N or a range has a known increment', () => {
        const missing = getWeapons().filter(w => hasRangeIncrement(w) && getBaseRangeIncrement(w).value === null).map(w => w.name);
        expect(missing).toEqual([]);
        expect(getBaseRangeIncrement(weapon('Hardened Harrow Deck'))).toEqual({ value: 20, source: 'fallback' });
    });
});

describe('range penalty reminders', () => {
    const bow = weapon('Shortbow');
    const hunting = (c: Character) => recalculateCharacter(setSituationToggle(recalculateCharacter(c), 'self:effect:hunt-prey', true));
    it('Hunt Prey: 2nd increment; Masterful Hunter (17, master): up to 3rd', () => {
        expect(getRangePenaltyReminders(base(5), bow)).toEqual([]);
        expect(getRangePenaltyReminders(hunting(base(5)), bow).map(r => r.id)).toEqual(['hunt-prey']);
        expect(getRangePenaltyReminders(hunting(withMaster(base(17))), bow).map(r => [r.id, r.upToIncrement])).toEqual([['hunt-prey', 2], ['masterful-hunter', 3]]);
    });
    it('Legendary Shot needs master proficiency: up to 5th', () => {
        const c = base(20, ['legendary-shot']);
        expect(getRangePenaltyReminders(c, bow)).toEqual([]);
        expect(getRangePenaltyReminders(withMaster(c), bow).map(r => r.upToIncrement)).toEqual([5]);
    });
});

describe('Ranger toggles', () => {
    it('Monster Hunter is +1 circumstance, +2 with Legendary Monster Hunter', () => {
        expect(getMonsterHunterModifiers(base(1))).toEqual([]);
        expect(getMonsterHunterModifiers(base(1, ['monster-hunter']))[0]).toMatchObject({ bonus: 1, bonusType: 'circumstance' });
        expect(getMonsterHunterModifiers(base(16, ['monster-hunter', 'legendary-monster-hunter']))[0].bonus).toBe(2);
    });
    it('prey critical specialization is a manual toggle from level 5', () => {
        expect(isRangerPreyCritSpecOn(setSituationToggle(base(4), RANGER_CRIT_SPEC_TOGGLE, true))).toBe(false);
        expect(isRangerPreyCritSpecOn(base(5))).toBe(false);
        expect(isRangerPreyCritSpecOn(setSituationToggle(base(5), RANGER_CRIT_SPEC_TOGGLE, true))).toBe(true);
    });
});
