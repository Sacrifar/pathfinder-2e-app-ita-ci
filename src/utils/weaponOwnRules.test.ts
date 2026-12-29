import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { collectSituationalEffects } from './situationalEffects';
import { applyWeaponOwnDamageType, getWeaponOwnRuleModifiers, isWeaponOwnDamageRule } from './weaponOwnRules';
import { getWeaponOptionalModifiers } from './weaponOptionalModifiers';
import { optionalModifierRollSuffix } from './optionalModifierLabel';
import { withBaseRunes } from './baseRunes';

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;

it('Colpo Mistico: attacco +1 e tiro separato 1d4 forza persistente, moltiplicabile', () => {
    const w = weapon('Pick of Arcane Accuracy');
    const mods = getWeaponOptionalModifiers(wielding(w.name), w, undefined, undefined, 'pick').filter(m => m.conditions.includes('mystic-strike'));
    expect(mods.filter(m => m.selectors.includes('attack'))).toMatchObject([{ bonus: 1, bonusType: 'status' }]);
    expect(mods.filter(m => m.persistentRoll)).toMatchObject([{ persistentRoll: { base: '1d4', damageType: 'force', multiplies: true } }]);
});

function wielding(name: string, extra: Partial<Character> = {}): Character {
    const w = weapon(name);
    return {
        ...createEmptyCharacter(), level: 5,
        equipment: [withBaseRunes({ id: w.id, name: w.name, bulk: w.bulk, wielded: { hands: 1 } } as never)],
        ...extra,
    } as unknown as Character;
}

describe('situational panel: weapon-own rules (Blood Red Bludgeon, Fungicidal Hatchet, Callooh Callay)', () => {
    it.each(['Blood Red Bludgeon', 'Blood Red Bludgeon (Greater)'])('%s: Tear Teeth raises the NUMBER of bleed dice, it is not a damage type', (name) => {
        const group = collectSituationalEffects(wielding(name)).groups.find(g => g.toggle === 'tear-teeth');
        expect(group).toBeDefined();
        const effect = group!.effects.find(e => e.kind === 'damage-alteration')!;
        expect(effect.alterationProperty).toBe('dice-number');
        expect(effect.value).toBe(2);
        expect(effect.type).toBeUndefined();
    });

    it('Fungicidal Hatchet: no panel row with a confirmation that changes nothing (the tick lives on the weapon card)', () => {
        const effects = collectSituationalEffects(wielding('Fungicidal Hatchet'));
        expect(effects.unresolved).toEqual([]);
        expect(effects.rollModifiers).toEqual([]);
        expect(effects.groups).toEqual([]);
    });

    it('Callooh Callay: nothing in the panel either', () => {
        const effects = collectSituationalEffects(wielding('Callooh Callay'));
        expect([...effects.groups, ...effects.unresolved, ...effects.rollModifiers]).toEqual([]);
    });

    it('recognises the rules the weapon card offers as ticks', () => {
        const rules = weapon('Fungicidal Hatchet').rules as Array<Record<string, unknown>>;
        expect(rules.every(isWeaponOwnDamageRule)).toBe(true);
        expect(isWeaponOwnDamageRule({ key: 'FlatModifier', selector: 'attack-roll', value: 1 })).toBe(false);
    });
});

describe('weapon card ticks of the weapon-own rules', () => {
    it('Fungicidal Hatchet: +1 poison only against targets that are NOT fungi, +1d6 poison against fungi', () => {
        const mods = getWeaponOwnRuleModifiers(weapon('Fungicidal Hatchet'));
        const flat = mods.find(m => m.bonus === 1)!;
        expect(flat.damageType).toBe('poison');
        expect(flat.conditions).toEqual(['not:target:trait:fungus']);
        const dice = mods.find(m => m.dice === '1d6')!;
        expect(dice.diceType).toBe('poison');
        expect(dice.conditions).toEqual(['target:trait:fungus']);
    });

    it('Callooh Callay: +2d6 bleed against linnorms and the Tane', () => {
        const mods = getWeaponOwnRuleModifiers(weapon('Callooh Callay'));
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ persistent: true, persistentDice: '2d6', damageType: 'bleed' });
        expect(mods[0].conditions).toEqual(expect.arrayContaining(['target:trait:linnorm', 'target:trait:tane']));
    });

    it.each([['Blood Red Bludgeon', '1d4', '2d4'], ['Blood Red Bludgeon (Greater)', '1d8', '2d8']])('%s: one bleed tick, two dice only with Tear Teeth on', (name, one, two) => {
        const w = weapon(name);
        const off = getWeaponOwnRuleModifiers(w);
        expect(off).toHaveLength(1);
        expect(off[0]).toMatchObject({ persistent: true, persistentDice: one, damageType: 'bleed', critical: true });
        const on = getWeaponOwnRuleModifiers(w, new Set(['tear-teeth']));
        expect(on).toHaveLength(1);
        expect(on[0]).toMatchObject({ persistent: true, persistentDice: two, damageType: 'bleed', critical: true });
    });

    it('the Strike ticks follow the Tear Teeth toggle of the sheet', () => {
        const w = weapon('Blood Red Bludgeon');
        const character = wielding('Blood Red Bludgeon');
        const bleed = (c: Character) => getWeaponOptionalModifiers(c, w, undefined, undefined, 'k').filter(m => m.persistentRoll?.damageType === 'bleed');
        expect(bleed(character).map(m => m.persistentRoll?.base)).toEqual(['1d4']);
        expect(bleed({ ...character, activeToggles: ['tear-teeth'] }).map(m => m.persistentRoll?.base)).toEqual(['2d4']);
    });
});

describe('Courageous Anthem ticks', () => {
    it('a single tick keeps its text', () => {
        const mod = { id: 'a', name: 'x', bonus: 1, bonusType: 'status', selectors: ['attack'], conditions: [], source: 'x' };
        expect(optionalModifierRollSuffix(mod, [mod], k => k)).toBe('');
    });

    it('two ticks of one source (attack + damage) are told apart', () => {
        const a = { id: 'a', name: 'x', bonus: 1, bonusType: 'status', selectors: ['attack'], conditions: [], source: 'Courageous Anthem' };
        const d = { ...a, id: 'd', selectors: ['damage'] };
        const t = (k: string) => k;
        expect(optionalModifierRollSuffix(a, [a, d], t)).toBe(' – situational.tickOnAttack');
        expect(optionalModifierRollSuffix(d, [a, d], t)).toBe(' – situational.tickOnDamage');
    });
});

describe('Chimera Flail: the dragon and lion heads deal piercing instead of bludgeoning (DamageDice override)', () => {
    const flail = () => weapon('Chimera Flail');
    const HEAD = 'chimeraFlail:head';
    it('dragon head: base damage type piercing', () => {
        expect(flail().damageType).toBe('bludgeoning');
        expect(applyWeaponOwnDamageType(flail(), { [HEAD]: 'dragon' }).damageType).toBe('piercing');
    });
    it('lion head: base damage type piercing', () => {
        expect(applyWeaponOwnDamageType(flail(), { [HEAD]: 'lion' }).damageType).toBe('piercing');
    });
    it('goat head: stays bludgeoning', () => {
        expect(applyWeaponOwnDamageType(flail(), { [HEAD]: 'goat' }).damageType).toBe('bludgeoning');
    });
    it('no head picked or no picks at all: untouched (same object)', () => {
        const w = flail();
        expect(applyWeaponOwnDamageType(w, undefined)).toBe(w);
        expect(applyWeaponOwnDamageType(w, {})).toBe(w);
    });
    it('a weapon without such a rule is returned as it is', () => {
        const w = weapon('Longsword');
        expect(applyWeaponOwnDamageType(w, { [HEAD]: 'dragon' })).toBe(w);
    });
});
