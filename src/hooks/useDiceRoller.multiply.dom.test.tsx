// @vitest-environment happy-dom
/**
 * Critico (×2) e «Triplo» (×3) sul percorso reale del hook dei dadi: `rollDice(formula, label, { multiply })` tira la formula normale
 * (dadi del danno una volta sola), moltiplica il totale e somma DOPO la parte non moltiplicata (dado letale in coda); quando i dadi 3D
 * atterrano il totale si ricalcola allo stesso modo.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from './useDiceRoller';
import { planMultipliedRoll } from '../utils/diceFormula';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

beforeEach(async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<DiceRollerProvider><Probe /></DiceRollerProvider>); });
});
afterEach(async () => {
    vi.restoreAllMocks();
    await act(async () => { root.unmount(); });
    container.remove();
});

/** Math.random in sequenza: d8 con 0.5 → 5, d10 con 0.7 → 8, d8 con 0.25 → 3, d8 con 0.375 → 4. */
const stubRandom = (...values: number[]) => {
    const queue = [...values];
    vi.spyOn(Math, 'random').mockImplementation(() => queue.shift() ?? 0);
};
const roll = async (formula: string, plan: ReturnType<typeof planMultipliedRoll>) => {
    let r!: ReturnType<Api['rollDice']>;
    await act(async () => { r = api.rollDice(formula, 'Danno', { multiply: plan }); });
    return r;
};

describe('rollDice con multiply', () => {
    it('critico ×2 con dado letale in coda: (5+5+4)×2 + 8 = 36, due d8 e un d10 sul tavolo', async () => {
        stubRandom(0.5, 0.5, 0.7);
        const p = planMultipliedRoll('2d8+4', 2, '+1d10');
        const r = await roll(p.formula, p);
        expect(r.formula).toBe('2d8+4+1d10');
        expect(r.rolls.map(d => [d.count, d.sides])).toEqual([[2, 8], [1, 10]]);
        expect(r.total).toBe(36);
        expect(r).toMatchObject({ doubled: true, undoubledDice: 1, undoubledText: '+1d10' });
        expect(r.damageFactor).toBeUndefined();
    });

    it('«Triplo» ×3: (5+5+4)×3 + 8 = 50 e il tiro lo dichiara', async () => {
        stubRandom(0.5, 0.5, 0.7);
        const p = planMultipliedRoll('2d8+4', 3, '+1d10');
        const r = await roll(p.formula, p);
        expect(r.total).toBe(50);
        expect(r.damageFactor).toBe(3);
    });

    it('extra piatto non moltiplicato (splash): (3+3)×2 + 2 = 14', async () => {
        stubRandom(0.4, 0.4);
        const p = planMultipliedRoll('2d6', 2, '+2');
        const r = await roll(p.formula, p);
        expect(r.total).toBe(14);
        expect(r.undoubledFlat).toBe(2);
    });

    it('minimo 1 prima di moltiplicare: 1d4-6 con un 1 → 2', async () => {
        stubRandom(0);
        const p = planMultipliedRoll('1d4-6', 2);
        expect((await roll(p.formula, p)).total).toBe(2);
    });

    it('quando i dadi 3D atterrano il totale si ricalcola con lo stesso schema: (3+4+4)×2 + 9 = 31', async () => {
        stubRandom(0.5, 0.5, 0.7);
        const p = planMultipliedRoll('2d8+4', 2, '+1d10');
        const r = await roll(p.formula, p);
        await act(async () => {
            api.updateLastRollWith3DResults([
                { sides: 8, rolls: [{ value: 3, sides: 8 }, { value: 4, sides: 8 }] },
                { sides: 10, rolls: [{ value: 9, sides: 10 }] },
            ], r.id);
        });
        const landed = api.rolls[api.rolls.length - 1];
        expect(landed.total).toBe(31);
        expect(landed.doubled).toBe(true);
    });
});
