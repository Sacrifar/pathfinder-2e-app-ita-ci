/**
 * Critici e «Triplo»: si tira il danno normale UNA volta (stessi dadi) e il totale si moltiplica (Player Core, «Doubling and
 * Halving Damage»: «you roll the damage normally… then you double or halve the amount»). Letale, fatale e simili si aggiungono
 * DOPO la moltiplicazione e non si moltiplicano; lo splash non si moltiplica.
 */
import { describe, it, expect } from 'vitest';
import { planMultipliedRoll, multipliedTotal, multipliedBreakdown } from './diceFormula';
import { weaponCriticalDamage } from './weaponCriticalDamage';
import { recomputeRollFrom3DResults, parseDiceFormula } from './rollFrom3DResults';
import type { DiceRoll } from '../types/dice';

/** Un risultato 3D finto: un gruppo per taglia, dadi nell'ordine della formula. */
function fake3D(...groups: Array<[number, number[]]>): unknown {
    return groups.map(([sides, values]) => ({ sides, rolls: values.map(value => ({ value, sides })) }));
}

function roll(formula: string, plan: { factor: 2 | 3; undoubledDice: number; undoubledFlat: number }): DiceRoll {
    return {
        id: 'r', formula, label: 'x', total: 0, rolls: [], modifier: 0, isCritSuccess: false, isCritFailure: false, timestamp: 0,
        doubled: true, undoubledDice: plan.undoubledDice, undoubledFlat: plan.undoubledFlat, ...(plan.factor === 3 ? { damageFactor: 3 as const } : {}),
    };
}

describe('planMultipliedRoll: la formula tirata resta quella normale', () => {
    it('×2: 2d8+4 si tira come 2d8+4, non 4d8+8', () => {
        const p = planMultipliedRoll('2d8+4', 2);
        expect(p.formula).toBe('2d8+4');
        expect(p).toMatchObject({ factor: 2, undoubledDice: 0, undoubledFlat: 0 });
    });
    it('×3: stessa formula, fattore 3', () => {
        const p = planMultipliedRoll('2d8 + 4', 3);
        expect(p.formula).toBe('2d8+4');
        expect(p.factor).toBe(3);
    });
    it('modificatore negativo: 1d8-1 resta 1d8-1', () => {
        expect(planMultipliedRoll('1d8 - 1', 2).formula).toBe('1d8-1');
    });
    it('più termini di dadi e piatti: 2d6+3+1d6 invariata', () => {
        expect(planMultipliedRoll('2d6+3+1d6', 2).formula).toBe('2d6+3+1d6');
    });
    it('gli extra non moltiplicati vanno in coda e si contano (dadi e piatti)', () => {
        const p = planMultipliedRoll('1d8+4', 2, '+1d6+2', '+1d10');
        expect(p.formula).toBe('1d8+4+1d6+2+1d10');
        expect(p.undoubledDice).toBe(2);
        expect(p.undoubledFlat).toBe(2);
    });
    it('extra negativo piatto', () => {
        const p = planMultipliedRoll('1d8', 2, '-1');
        expect(p.formula).toBe('1d8-1');
        expect(p.undoubledFlat).toBe(-1);
    });
});

describe('multipliedTotal', () => {
    it('×2 e ×3 sul totale', () => {
        expect(multipliedTotal(13, 0, 2)).toBe(26);
        expect(multipliedTotal(13, 0, 3)).toBe(39);
    });
    it('la parte non moltiplicata si somma dopo', () => {
        // 2d8+4 = 15, più 1d10 letale = 6: (21-6)*2+6
        expect(multipliedTotal(21, 6, 2)).toBe(36);
        expect(multipliedTotal(21, 6, 3)).toBe(51);
    });
    it('minimo 1 PRIMA di moltiplicare (Player Core): 1d4-6 con un 1 → 1×2 = 2, ×3 = 3', () => {
        expect(multipliedTotal(-5, 0, 2)).toBe(2);
        expect(multipliedTotal(0, 0, 3)).toBe(3);
        // il letale (non moltiplicato) si somma dopo il minimo
        expect(multipliedTotal(-4 + 6, 6, 2)).toBe(8);
    });
});

describe('weaponCriticalDamage: tira la formula base, il title mostra (base)×N', () => {
    it('critico semplice', () => {
        const r = weaponCriticalDamage({ formula: '2d8+4' });
        expect(r.rollFormula).toBe('2d8+4');
        expect(r.title).toBe('(2d8+4)×2');
        expect(r.plan.undoubledDice).toBe(0);
    });
    it('triplo', () => {
        const r = weaponCriticalDamage({ formula: '2d8+4' }, 3);
        expect(r.rollFormula).toBe('2d8+4');
        expect(r.title).toBe('(2d8+4)×3');
        expect(r.plan.factor).toBe(3);
    });
    it('letale: i dadi extra si aggiungono e non si moltiplicano', () => {
        const r = weaponCriticalDamage({ formula: '2d8+4', criticalDice: '+1d10' });
        expect(r.rollFormula).toBe('2d8+4+1d10');
        expect(r.title).toBe('(2d8+4)×2 + 1d10');
        expect(r.plan.undoubledDice).toBe(1);
    });
    it('fatale: il dado cresce, poi si moltiplica, più un dado extra non moltiplicato', () => {
        const r = weaponCriticalDamage({ formula: '1d8+4', fatalDie: 12 });
        expect(r.rollFormula).toBe('1d12+4+1d12');
        expect(r.title).toBe('(1d12+4)×2 + 1d12');
        expect(r.plan.undoubledDice).toBe(1);
    });
    it('fatale e letale insieme: due dadi non moltiplicati', () => {
        const r = weaponCriticalDamage({ formula: '1d8+4', fatalDie: 12, criticalDice: '+1d10' });
        expect(r.rollFormula).toBe('1d12+4+1d10+1d12');
        expect(r.plan.undoubledDice).toBe(2);
    });
    it('splash / danno non moltiplicato piatto come extra', () => {
        const r = weaponCriticalDamage({ formula: '2d6', criticalExtra: '+2' });
        expect(r.rollFormula).toBe('2d6+2');
        expect(r.title).toBe('(2d6)×2 + 2');
        expect(r.plan).toMatchObject({ undoubledDice: 0, undoubledFlat: 2 });
    });
    it('danno di precisione / più tipi nella stessa formula: ogni parte è moltiplicata (sono nel corpo)', () => {
        // attacco furtivo 2d6 di precisione + 1d6 fuoco di un rune: stesso corpo
        const r = weaponCriticalDamage({ formula: '1d8+4+2d6+1d6' });
        expect(r.rollFormula).toBe('1d8+4+2d6+1d6');
        expect(r.plan.undoubledDice).toBe(0);
    });
});

describe('totale dopo che i dadi 3D sono atterrati', () => {
    it('2d8+4 ×2: (5+6+4)×2 = 30, con soli due dadi sul tavolo', () => {
        const p = planMultipliedRoll('2d8+4', 2);
        const r = recomputeRollFrom3DResults(roll(p.formula, p), fake3D([8, [5, 6]]), parseDiceFormula(p.formula));
        expect(r?.total).toBe(30);
        expect(r?.rolls[0].results).toEqual([5, 6]);
    });
    it('×3: (5+6+4)×3 = 45', () => {
        const p = planMultipliedRoll('2d8+4', 3);
        expect(recomputeRollFrom3DResults(roll(p.formula, p), fake3D([8, [5, 6]]), parseDiceFormula(p.formula))?.total).toBe(45);
    });
    it('letale: (5+6+4)×2 + 7 = 37, il d10 non è raddoppiato', () => {
        const p = planMultipliedRoll('2d8+4', 2, '+1d10');
        const r = recomputeRollFrom3DResults(roll(p.formula, p), fake3D([8, [5, 6]], [10, [7]]), parseDiceFormula(p.formula));
        expect(r?.total).toBe(37);
    });
    it('fatale con stessa taglia: 1d12+4 ×2 + 1d12, i due d12 in ordine', () => {
        const p = planMultipliedRoll('1d12+4', 2, '+1d12');
        const r = recomputeRollFrom3DResults(roll(p.formula, p), fake3D([12, [9, 3]]), parseDiceFormula(p.formula));
        // (9+4)×2 + 3
        expect(r?.total).toBe(29);
    });
    it('extra piatto non moltiplicato (splash): (3+3)×2 + 2 = 14', () => {
        const p = planMultipliedRoll('2d6', 2, '+2');
        const r = recomputeRollFrom3DResults(roll(p.formula, p), fake3D([6, [3, 3]]), parseDiceFormula(p.formula));
        expect(r?.total).toBe(14);
    });
    it('minimo 1 prima di moltiplicare: 1d4-6 con un 1 → 2 (×3: 3)', () => {
        const p = planMultipliedRoll('1d4-6', 2);
        expect(recomputeRollFrom3DResults(roll(p.formula, p), fake3D([4, [1]]), parseDiceFormula(p.formula))?.total).toBe(2);
        const p3 = planMultipliedRoll('1d4-6', 3);
        expect(recomputeRollFrom3DResults(roll(p3.formula, p3), fake3D([4, [1]]), parseDiceFormula(p3.formula))?.total).toBe(3);
    });
    it('persistente: 1d6 tirato una volta e ×2', () => {
        const p = planMultipliedRoll('1d6', 2);
        expect(recomputeRollFrom3DResults(roll(p.formula, p), fake3D([6, [4]]), parseDiceFormula(p.formula))?.total).toBe(8);
    });
});

describe('multipliedBreakdown: il dettaglio del tiro', () => {
    it('«(2d8+4) ×2 = 30»', () => {
        const p = planMultipliedRoll('2d8+4', 2);
        const done = recomputeRollFrom3DResults(roll(p.formula, p), fake3D([8, [5, 6]]), parseDiceFormula(p.formula))!;
        expect(multipliedBreakdown({ ...done, undoubledText: p.undoubledText })).toBe('(2d8+4) ×2 = 30');
    });
    it('con letale: «(2d8+4) ×2 + 1d10 = 37»', () => {
        const p = planMultipliedRoll('2d8+4', 2, '+1d10');
        const done = recomputeRollFrom3DResults(roll(p.formula, p), fake3D([8, [5, 6]], [10, [7]]), parseDiceFormula(p.formula))!;
        expect(multipliedBreakdown({ ...done, undoubledText: p.undoubledText })).toBe('(2d8+4) ×2 + 1d10 = 37');
    });
    it('nessun dettaglio se il tiro non è moltiplicato', () => {
        const plain: DiceRoll = { id: 'p', formula: '1d6', label: '', total: 3, rolls: [], modifier: 0, isCritSuccess: false, isCritFailure: false, timestamp: 0 };
        expect(multipliedBreakdown(plain)).toBe('');
    });
});
