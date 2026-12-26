import { describe, expect, it } from 'vitest';
import { getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { calculateDamageBreakdown, formatDamageInline } from './damageBreakdown';
import { calculateWeaponDamage } from './pf2e-math';
import { getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { applyWeaponCustomOptions, LARGE_WEAPON_NO_CLUMSY_TOGGLE, hasLargeWeaponClumsy } from './weaponCustomOptions';
import type { Character, EquippedItem, WeaponCustomization } from '../types';

const fighter = getClassIdByName('Fighter')!;
const longsword = getWeapons().find(w => w.name === 'Longsword')!;

const makeCharacter = (extra: Partial<Character> = {}): Character => ({
    classId: fighter,
    level: 5,
    abilityScores: { str: 16, dex: 12, con: 10, int: 10, wis: 10, cha: 10 },
    feats: [], conditions: [], buffs: [], equipment: [],
    weaponProficiencies: [{ category: 'martial', proficiency: 'trained' }, { category: 'simple', proficiency: 'trained' }],
    ...extra,
} as unknown as Character);

const item = (customization?: WeaponCustomization): EquippedItem => ({
    id: longsword.id, name: 'Longsword', bulk: longsword.bulk, wielded: { hands: 1 }, customization,
});

const breakdownFor = (c: Character, customization?: WeaponCustomization) => {
    const it = item(customization);
    const weapon = applyWeaponCustomOptions(longsword, customization);
    return calculateDamageBreakdown(c, weapon, false, it, []);
};

describe('retrocompatibilità (schede senza opzioni custom)', () => {
    it('stessi numeri con customization assente, vuota o con soli campi vecchi', () => {
        const c = makeCharacter();
        const reference = formatDamageInline(breakdownFor(c, undefined));
        expect(formatDamageInline(breakdownFor(c, {}))).toBe(reference);
        expect(formatDamageInline(breakdownFor(c, { bonusAttack: 1, isLarge: true, bulkOverride: 3 }))).toBe(reference);
        expect(applyWeaponCustomOptions(longsword, {})).toBe(longsword);
        expect(calculateWeaponDamage(c, longsword, false, { customization: {} })).toBe(calculateWeaponDamage(c, longsword, false));
    });
});

describe('breakdown danno con opzioni custom', () => {
    it('Increase Dice alza il dado base di un passo', () => {
        const c = makeCharacter();
        expect(formatDamageInline(breakdownFor(c, { increaseDiceSteps: 1 }))).toContain('1d10');
    });
    it('Bonus Damage (il vecchio Damage Override di Pathbuilder) si somma al danno base, Bonus Attack non lo tocca', () => {
        const c = makeCharacter();
        const flatOf = (total: string) => Number(total.match(/\+ (\d+)$/)?.[1] ?? 0);
        expect(flatOf(breakdownFor(c, { bonusDamage: 7 }).total)).toBe(flatOf(breakdownFor(c).total) + 7);
        expect(flatOf(breakdownFor(c, { bonusAttack: 2 }).total)).toBe(flatOf(breakdownFor(c).total));
    });
    it('danno extra a dadi e flat tipizzati compaiono sempre nel testo', () => {
        const c = makeCharacter();
        const text = formatDamageInline(breakdownFor(c, {
            extraDamage: [{ id: 'a', amount: '1d6', damageType: 'fire' }, { id: 'b', amount: '2', damageType: 'cold' }],
        }));
        expect(text).toContain('+1d6 fire');
        expect(text).toContain('+2 cold');
        const flatOf = (total: string) => Number(total.match(/\+ (\d+)$/)?.[1] ?? 0);
        // Lotto H1 (old expectation: `+ 2`, the cold flat was summed into the total): flat damage of another type than the Strike's (cold on a slashing longsword) is NOT in the total,
        // the roll reports it apart with its type (weaponStrikeView `extraTypedDamage`); one of the Strike's own type (or `physical` on a physical Strike) is
        expect(flatOf(breakdownFor(c, { extraDamage: [{ id: 'b', amount: '2', damageType: 'cold' }] }).total)).toBe(flatOf(breakdownFor(c).total));
        expect(flatOf(breakdownFor(c, { extraDamage: [{ id: 'b', amount: '2', damageType: 'slashing' }] }).total)).toBe(flatOf(breakdownFor(c).total) + 2);
    });
    it('danno extra piatto precision e physical: gruppi separati, il totale piatto include tutto', () => {
        const c = makeCharacter();
        const text = formatDamageInline(breakdownFor(c, {
            extraDamage: [{ id: 'a', amount: '3', damageType: 'precision' }, { id: 'b', amount: '2', damageType: 'physical' }, { id: 'c', amount: '1d6', damageType: 'nonlethal' }],
        }));
        expect(text).toContain('+3 precision');
        expect(text).toContain('+2 physical');
        expect(text).toContain('+1d6 nonlethal');
    });
    it('Proficiency Override cambia il rango usato per l\'arma', () => {
        const c = makeCharacter();
        const effective = applyWeaponCustomOptions(longsword, { proficiencyOverride: 'master' });
        expect(getWeaponProficiencyRankForWeapon(c, effective)).toBe(6);
        expect(getWeaponProficiencyRankForWeapon(c, longsword)).toBe(2);
    });
    it('i tratti aggiuntivi arrivano all\'arma effettiva', () => {
        const effective = applyWeaponCustomOptions(longsword, { extraTraits: ['(Enchanting Shot) ◇◇', 'Agile'] });
        expect(effective.traits).toContain('agile');
        expect(effective.customTraitLabels).toEqual(['(Enchanting Shot) ◇◇', 'Agile']);
    });
});

describe('arma Large e maldestro 1', () => {
    const large = item({ isLarge: true });

    it('un\'arma Large impugnata da un PG Piccolo/Medio da maldestro 1', () => {
        const c = makeCharacter({ equipment: [large] });
        expect(hasLargeWeaponClumsy(c)).toBe(true);
        expect(getEffectiveConditions(c).some(cond => cond.id === 'clumsy' && cond.value === 1)).toBe(true);
        expect(calculateConditionPenalties(getEffectiveConditions(c)).dexBased).toBe(-1);
    });
    it('non vale se l\'arma e\' riposta o se il toggle e\' spento', () => {
        const stowed = makeCharacter({ equipment: [{ ...large, wielded: undefined }] });
        expect(getEffectiveConditions(stowed).some(cond => cond.id === 'clumsy')).toBe(false);
        const off = makeCharacter({ equipment: [large], activeToggles: [LARGE_WEAPON_NO_CLUMSY_TOGGLE] });
        expect(getEffectiveConditions(off).some(cond => cond.id === 'clumsy')).toBe(false);
    });
    it('non abbassa un maldestro piu\' alto gia\' presente e senza Large nulla cambia', () => {
        const c = makeCharacter({ equipment: [large], conditions: [{ id: 'clumsy', value: 2 }] });
        expect(calculateConditionPenalties(getEffectiveConditions(c)).dexBased).toBe(-2);
        expect(getEffectiveConditions(makeCharacter({ equipment: [item()] }))).toEqual([]);
    });
    it('il Large non cambia i dadi di danno', () => {
        const c = makeCharacter();
        expect(formatDamageInline(breakdownFor(c, { isLarge: true }))).toBe(formatDamageInline(breakdownFor(c)));
    });
});
