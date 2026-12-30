import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Buff, Character } from '../types/character';
import { getWeapons } from '../data/pf2e-loader';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { calculateSavingThrow, calculateWeaponAttack, calculateWeaponDamage } from './pf2e-math';
import { calculateSpellAttackModifier, calculateSpellDCValue } from './spellRollModifiers';
import { getImpulseAttackModifier } from './impulseRollModifiers';
import { getMagusSpellstrikeDC } from './magusSpellstrikeStrike';
import { getAC, getPerceptionMod, calculateSkills } from './sheetStats';
import { getArmorPenalties } from './armorPenalties';

/**
 * Penalità di stato di una condizione + penalità di stato di un buff: non si sommano, vale la peggiore (regola PF2e).
 * Penalità di tipo diverso (stato + circostanza) si sommano; un bonus di stato (Eroismo) si somma alla penalità di stato.
 */
const buff = (id: string, selector: Buff['selector'], type: Buff['type'], bonus: number): Buff =>
    ({ id, name: id, selector, type, bonus } as Buff);

const mk = (conditions: { id: string; value?: number }[], buffs: Buff[], over: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    level: 5,
    abilityScores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    conditions,
    buffs,
    ...over,
});

const afraid = (v: number) => [{ id: 'frightened', value: v }];
const longsword = getWeapons().find(w => w.name === 'Longsword')!;
const firstAttack = (c: Character) => calculateWeaponAttack(c, longsword)[0];
const baseAttack = firstAttack(mk([], []));
const baseSpellAtk = (c: Character) => calculateSpellAttackModifier(c, 'int', 0);
const baseSpellDC = (c: Character) => calculateSpellDCValue(c, 'int', 0);

describe('Colpo (calculateWeaponAttack)', () => {
    it('Spaventato 2 + buff -1 di stato all\'attacco: -2 (non -3)', () => {
        expect(firstAttack(mk(afraid(2), [buff('b', 'attack', 'status', -1)])) - baseAttack).toBe(-2);
    });
    it('Spaventato 1 + buff -2 di stato: -2', () => {
        expect(firstAttack(mk(afraid(1), [buff('b', 'attack', 'status', -2)])) - baseAttack).toBe(-2);
    });
    it('Spaventato 1 + buff -1 di circostanza: -2', () => {
        expect(firstAttack(mk(afraid(1), [buff('b', 'attack', 'circumstance', -1)])) - baseAttack).toBe(-2);
    });
    it('Eroismo +1 di stato + Spaventato 1: 0', () => {
        expect(firstAttack(mk(afraid(1), [buff('b', 'attack', 'status', 1)])) - baseAttack).toBe(0);
    });
    it('Indebolito 2 + buff -1 di stato ai danni: la penalità ai danni è -2 (non -3)', () => {
        const dmg = (c: Character) => calculateWeaponDamage(c, longsword);
        const parse = (s: string) => { const m = s.match(/^\d+d\d+(?: ([+-]) (\d+))?$/); return m && m[1] ? (m[1] === '-' ? -1 : 1) * Number(m[2]) : 0; };
        const base = parse(dmg(mk([], [])));
        expect(parse(dmg(mk([{ id: 'enfeebled', value: 2 }], [buff('b', 'damage', 'status', -1)])))).toBe(base - 2);
    });
});

describe('incantesimo (attacco e CD)', () => {
    it('Spaventato 2 + buff -1 di stato: attacco e CD -2', () => {
        const c = mk(afraid(2), [buff('a', 'attack', 'status', -1), buff('d', 'spell-dc', 'status', -1)]);
        expect(baseSpellAtk(c)).toBe(-2);
        expect(baseSpellDC(c)).toBe(-2);
    });
    it('Spaventato 1 + buff -2 di stato: -2; + buff -1 di circostanza: -2', () => {
        expect(baseSpellAtk(mk(afraid(1), [buff('a', 'spell-attack', 'status', -2)]))).toBe(-2);
        expect(baseSpellDC(mk(afraid(1), [buff('d', 'spell-dc', 'circumstance', -1)]))).toBe(-2);
    });
    it('Eroismo +1 di stato + Spaventato 1: 0', () => {
        const c = mk(afraid(1), [buff('a', 'attack', 'status', 1), buff('d', 'spell-dc', 'status', 1)]);
        expect(baseSpellAtk(c)).toBe(0);
        expect(baseSpellDC(c)).toBe(0);
    });
    it('Spellstrike del Magus: stessa regola sulla CD', () => {
        const base = { ...mk([], [], { spellcasting: { keyAbility: 'int', proficiency: 'trained' } as Character['spellcasting'] }) };
        const noBuff = getMagusSpellstrikeDC(base)!;
        const c = { ...base, conditions: afraid(2), buffs: [buff('d', 'spell-dc', 'status', -1)] };
        expect(getMagusSpellstrikeDC(c)! - noBuff).toBe(-2);
    });
});

describe('Esplosione Elementale (attacco d\'impulso)', () => {
    it('Spaventato 2 + buff -1 di stato: -2 (non -3)', () => {
        expect(getImpulseAttackModifier({ conditions: afraid(2), buffs: [buff('b', 'impulse-attack', 'status', -1)] })).toBe(-2);
    });
    it('Spaventato 1 + buff -2 di stato: -2; Eroismo +1 + Spaventato 1: 0', () => {
        expect(getImpulseAttackModifier({ conditions: afraid(1), buffs: [buff('b', 'attack', 'status', -2)] })).toBe(-2);
        expect(getImpulseAttackModifier({ conditions: afraid(1), buffs: [buff('b', 'attack', 'status', 1)] })).toBe(0);
    });
    it('Spaventato 1 + buff -1 di circostanza: -2', () => {
        expect(getImpulseAttackModifier({ conditions: afraid(1), buffs: [buff('b', 'attack', 'circumstance', -1)] })).toBe(-2);
    });
});

describe('scheda: CA, Percezione, salvezze, abilità', () => {
    const pen = (c: Character) => calculateConditionPenalties(getEffectiveConditions(c));
    it('CA: Spaventato 2 + buff -1 di stato alla CA = -2', () => {
        const c = mk(afraid(2), [buff('b', 'ac', 'status', -1)]);
        expect(getAC(c, pen(c)) - getAC(mk([], []), pen(mk([], [])))).toBe(-2);
    });
    it('CA: Eroismo-like +1 di stato + Spaventato 1 = 0; -1 di circostanza + Spaventato 1 = -2', () => {
        const plus = mk(afraid(1), [buff('b', 'ac', 'status', 1)]);
        const circ = mk(afraid(1), [buff('b', 'ac', 'circumstance', -1)]);
        const base = getAC(mk([], []), pen(mk([], [])));
        expect(getAC(plus, pen(plus))).toBe(base);
        expect(getAC(circ, pen(circ)) - base).toBe(-2);
    });
    it('Percezione: Spaventato 2 + buff -1 di stato = -2', () => {
        const c = mk(afraid(2), [buff('b', 'perception', 'status', -1)]);
        expect(getPerceptionMod(c, pen(c)) - getPerceptionMod(mk([], []), pen(mk([], [])))).toBe(-2);
    });
    it('salvezza: Spaventato 2 + buff -1 di stato a tutte le salvezze = -2', () => {
        const c = mk(afraid(2), [buff('b', 'will', 'status', -1)]);
        expect(calculateSavingThrow(c, 'will') - calculateSavingThrow(mk([], []), 'will')).toBe(-2);
    });
    it('abilità: Spaventato 2 + buff -1 di stato = -2; Maldestro 1 + Spaventato 2 non si sommano', () => {
        const armor = getArmorPenalties(0, null);
        const withSkill = (cond: { id: string; value?: number }[], buffs: Buff[]) => {
            const c = mk(cond, buffs, { skills: [{ name: 'Athletics', ability: 'str', proficiency: 'trained' }] });
            return calculateSkills(c, pen(c), armor).find(s => s.id === 'athletics')!.modifier;
        };
        const base = withSkill([], []);
        expect(withSkill(afraid(2), [buff('b', 'skill-athletics', 'status', -1)]) - base).toBe(-2);
        expect(withSkill([...afraid(2), { id: 'clumsy', value: 1 }], []) - base).toBe(-2);
        expect(withSkill(afraid(1), [buff('b', 'skill-athletics', 'circumstance', -1)]) - base).toBe(-2);
    });
});
