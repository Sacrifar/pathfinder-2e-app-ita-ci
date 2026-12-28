import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getAppliedDamageDice, listOptionalRollModifiers, hasCriticalCondition, type OptionalRollModifier } from './situationalEffects';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { weaponCriticalDamage } from './weaponCriticalDamage';

const fighter = classes.find(c => c.name === 'Fighter')!;
const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 14, ancestryId: ancestries.find(a => a.name === 'Human')!.id, ...extra } as Character);

const mod = (over: Partial<OptionalRollModifier>): OptionalRollModifier => ({
    id: 'm', name: 'Test', bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Test', ...over,
});

afterEach(() => clearArmedModifiers());

describe('hasCriticalCondition', () => {
    it('reads the Foundry critical flag on damage rules only', () => {
        expect(hasCriticalCondition({ key: 'DamageDice', critical: true })).toBe(true);
        expect(hasCriticalCondition({ key: 'DamageDice', critical: false })).toBe(true);
        expect(hasCriticalCondition({ key: 'DamageDice' })).toBe(false);
        expect(hasCriticalCondition({ key: 'FlatModifier', selector: 'damage', critical: false })).toBe(true);
        // Crown of the Kobold King: critical:false on a skill check is ignored
        expect(hasCriticalCondition({ key: 'FlatModifier', selector: 'intimidation', critical: false })).toBe(false);
    });
});

describe("critical-only DamageDice (real feat: Scalpel's Point, +1d6 bleed, critical: true)", () => {
    // Bleed is persistent damage (Player Core glossary): not dice of the damage roll. The Strike's persistent button is checked in sanguinamentoPersistente.test.ts
    it('is not part of the always-on damage dice nor of the dice of the damage roll', () => {
        const ch = build({ feats: [feat("Scalpel's Point", 4)] });
        expect(getAppliedDamageDice(ch)).toEqual([]);
        expect(listOptionalRollModifiers(ch).filter(m => m.source === "Scalpel's Point" && m.dice)).toEqual([]);
    });
});

describe('applyArmedToFormula with the critical flag', () => {
    it('critical:true is skipped (and stays armed) on a normal hit, added undoubled on a critical hit', () => {
        setArmedModifier(mod({ id: 'c1', dice: '1d4', critical: true }), true);
        const normal = applyArmedToFormula('damage', '2d8+4');
        expect(normal.formula).toBe('2d8+4');
        expect(normal.criticalExtra).toBe('');
        const crit = applyArmedToFormula('damage', '2d8+4', [], undefined, true);
        expect(crit.formula).toBe('2d8+4');
        expect(crit.criticalExtra).toBe('+1d4');
        const roll = weaponCriticalDamage({ formula: crit.formula, criticalExtra: crit.criticalExtra });
        // 2d8+4 tirato una volta (×2 sul totale), il d4 in coda non moltiplicato
        expect(roll.rollFormula).toBe('2d8+4+1d4');
        expect(roll.plan).toMatchObject({ undoubledDice: 1, undoubledFlat: 0 });
        expect(crit.labelSuffix).toContain('1d4');
        // consumed by the critical roll
        expect(applyArmedToFormula('damage', '2d8+4', [], undefined, true).criticalExtra).toBe('');
    });

    it('critical:false is applied on a normal hit, skipped on a critical hit', () => {
        setArmedModifier(mod({ id: 'n1', bonus: 2, critical: false }), true);
        const crit = applyArmedToFormula('damage', '1d8+3', [], undefined, true);
        expect(crit.formula).toBe('1d8+3');
        expect(crit.labelSuffix).toBe('');
        const normal = applyArmedToFormula('damage', '1d8+3');
        expect(normal.formula).toBe('1d8+3+2');
    });

    it('a flat critical:true bonus is not doubled', () => {
        setArmedModifier(mod({ id: 'c2', bonus: 3, critical: true }), true);
        const crit = applyArmedToFormula('damage', '1d8+3', [], undefined, true);
        expect(crit.criticalExtra).toBe('+3');
        const roll = weaponCriticalDamage({ formula: crit.formula, criticalExtra: crit.criticalExtra });
        expect(roll.rollFormula).toBe('1d8+3+3');
        expect(roll.plan).toMatchObject({ undoubledDice: 0, undoubledFlat: 3 });
    });

    it('modifiers without the flag behave as before', () => {
        setArmedModifier(mod({ id: 'p1', bonus: 1 }), true);
        expect(applyArmedToFormula('damage', '1d8+3', [], undefined, true).formula).toBe('1d8+3+1');
    });
});
