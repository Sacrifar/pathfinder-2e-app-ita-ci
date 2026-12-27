import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { ArmorRunes, Character, EquippedItem, StrikingRune, WeaponRunes } from '../types';
import { getArmor, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { FUNDAMENTAL_RUNES, getMaxPropertyRunes } from '../data/weaponRunes';
import { ARMOR_FUNDAMENTAL_RUNES, getMaxArmorPropertyRunes } from '../data/armorRunes';
import { calculateSavingThrow, calculateWeaponAttack, calculateWeaponDamage, getACItemBonus } from './pf2e-math';
import { calculateDamageBreakdown } from './damageBreakdown';
import { getEnhancedWeaponName } from './weaponName';
import { getEnhancedArmorName } from './armorName';
import { getAC } from './sheetStats';
import { calculateConditionPenalties } from './conditionModifiers';
import { recalculateCharacter } from './characterRecalculator';
import { getEnchantingShotDice } from './eldritchArcherFeats';
import { getRunicOptimizationDamage } from './runesmithRunes';
import { getFistWeapon, resolveUnarmedRunes, HANDWRAPS_ID } from './fistStrike';

function character(): Character {
    return recalculateCharacter({ ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Fighter')! } as Character);
}

describe('mythic fundamental runes (War of Immortals equipment JSON)', () => {
    it('prices all four rare level-20 tiers at 70000 gp', () => {
        const tiers = [FUNDAMENTAL_RUNES.potency[3], FUNDAMENTAL_RUNES.striking[3],
            ARMOR_FUNDAMENTAL_RUNES.potency[3], ARMOR_FUNDAMENTAL_RUNES.resilient[3]];
        for (const tier of tiers) expect(tier).toMatchObject({ level: 20, price: 70000, rarity: 'rare' });
    });

    it('adds +4 item attack bonus', () => {
        const c = character();
        const weapon = getWeapons().find(w => w.name === 'Longsword')!;
        const item: EquippedItem = { id: weapon.id, name: weapon.name, bulk: 1, runes: { potencyRune: 4 } };
        expect(calculateWeaponAttack(c, weapon, { runes: item.runes as WeaponRunes })[0]).toBe(calculateWeaponAttack(c, weapon)[0] + 4);
    });

    it.each<[StrikingRune | undefined, number]>([
        [undefined, 1], ['striking', 2], ['greaterStriking', 3], ['majorStriking', 4], ['mythicStriking', 5],
    ])('preserves tier %s with %i weapon dice and matching sheet breakdown', (strikingRune, dice) => {
        const c = character();
        const weapon = getWeapons().find(w => w.name === 'Longsword')!;
        const item: EquippedItem = { id: weapon.id, name: weapon.name, bulk: 1, runes: { strikingRune } };
        expect(calculateWeaponDamage(c, weapon, false, { runes: item.runes as WeaponRunes })).toMatch(new RegExp(`^${dice}d8`));
        const breakdown = calculateDamageBreakdown(c, weapon, false, item, []);
        expect(breakdown.runes.find(r => r.type === 'rune-striking')?.value).toBe(dice > 1 ? `+${dice - 1}d8` : undefined);
    });

    it('applies mythic striking to invested handwraps and weapon-dice-based effects', () => {
        const c = character();
        const wrap: EquippedItem = { id: HANDWRAPS_ID, name: 'Handwraps', bulk: 0, invested: true,
            runes: { strikingRune: 'mythicStriking' } };
        c.equipment = [wrap];
        const fist = getFistWeapon(c);
        expect(calculateWeaponDamage(c, fist, false, { runes: resolveUnarmedRunes(c, fist, undefined) })).toMatch(/^5d4/);
        expect(getEnchantingShotDice('mythicStriking', { character: c, weapon: { damage: '1d6' } })).toBe(5);
    });

    it('retains the explicit Runic Optimization cap in the bundled formula for mythic rank 4', () => {
        expect(getRunicOptimizationDamage(7, 4)).toBe(4);
        expect(getRunicOptimizationDamage(15, 4)).toBe(8);
    });

    it('grants +4 AC and +4 to each save after recalculation', () => {
        const armor = getArmor().find(a => a.name === 'Leather Armor')!;
        const withRunes = (runes: ArmorRunes) => recalculateCharacter({ ...character(), equippedArmor: armor.id,
            equipment: [{ id: armor.id, name: armor.name, bulk: 1, worn: true, runes }],
        });
        const plain = withRunes({});
        const mythic = withRunes({ potencyRune: 4, resilientRune: 4 });
        expect(getACItemBonus(mythic)).toBe(4);
        const penalties = calculateConditionPenalties([]);
        expect(getAC(mythic, penalties)).toBe(getAC(plain, penalties) + 4);
        for (const save of ['fortitude', 'reflex', 'will'] as const) {
            expect(calculateSavingThrow(mythic, save)).toBe(calculateSavingThrow(plain, save) + 4);
        }
    });

    it.each([0, 1, 2, 3, 4])('allows potency %i property slots for weapons and armor', potency => {
        expect(getMaxPropertyRunes(potency)).toBe(potency);
        expect(getMaxArmorPropertyRunes(potency)).toBe(potency);
    });

    it('names mythic weapons and armor in both languages via the tables', () => {
        for (const language of ['en', 'it'] as const) {
            expect(getEnhancedWeaponName('Longsword', { potencyRune: 4, strikingRune: 'mythicStriking' }, undefined, { language }))
                .toContain(language === 'it' ? 'Longsword Poderoso Mitico +4' : '+4 Mythic Striking');
            expect(getEnhancedArmorName('Leather Armor', { potencyRune: 4, resilientRune: 4 }, undefined, { language }))
                .toContain(language === 'it' ? 'Resiliente Mitico +4' : 'Mythic Resilient');
        }
    });
});
