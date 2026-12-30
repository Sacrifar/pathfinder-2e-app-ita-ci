import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { mountFake, createElement, type FakeRoot } from './fakeReactRoot';
import type { DiceRoll } from '../types/dice';

const shared: DiceRoll[] = [];
vi.mock('../services/sessionLazy', () => ({ shareSessionRollLazy: (roll: DiceRoll) => { shared.push(roll); } }));

import { DiceRollerProvider, useDiceRoller } from './useDiceRoller';

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
function Probe() { api = useDiceRoller(); return null; }

/** A d20 attack with a 19 on the die, critOnNatural 19 (Savage Critical): flagged critical by the die alone, final (manual: no 3D dice to wait for) */
const attack = (d20: number, id = 'a1'): DiceRoll => ({
    id, formula: '1d20+10', label: 'Attack', total: d20 + 10, modifier: 10, manual: true, critOnNatural: 19,
    isCritSuccess: d20 >= 19, isCritFailure: d20 === 1, timestamp: 1,
    rolls: [{ count: 1, sides: 20, results: [d20], total: d20 }],
    degreeRoll: { rules: [], dcLabel: 'ac' },
} as unknown as DiceRoll);

describe('i flag critici del tiro seguono l\'esito contro la CA (L-K16-3b-3)', () => {
    let root: FakeRoot;
    beforeEach(() => {
        shared.length = 0;
        vi.stubGlobal('crypto', { randomUUID: () => 'uuid' });
        root = mountFake();
        root.render(createElement(DiceRollerProvider, null, createElement(Probe)));
    });
    afterEach(() => { root.unmount(); vi.unstubAllGlobals(); });
    const last = () => api.rolls[api.rolls.length - 1];

    it('B1844 · Ignition con Mutageno Sereno, due 1 senza dadi 3D', () => {
        const spellData = { requiresAttackRoll: true, damage: '2d4-2 fire' } as NonNullable<DiceRoll['spellData']>;
        vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: vi.fn(), removeItem: vi.fn() });
        const random = vi.spyOn(Math, 'random').mockReturnValue(0);
        try {
            act(() => { api.rollDice('2d4-2 fire', 'Ignition', { spellData }); });
            expect(last().total).toBe(1);
            act(() => { api.rollDice('2d4-2 fire', 'Ignition', { spellData, multiply: {
                factor: 2, undoubledDice: 0, undoubledFlat: 0, undoubledText: '',
            } }); });
            expect(last().total).toBe(2);
            act(() => { api.rollDice('1d20-2', 'Ignition', { spellData }); });
            expect(last().total).toBe(-1);
        } finally { act(() => api.settlePendingRolls()); random.mockRestore(); }
    });

    it('19 con soglia 19 che manca la CA (grado 1): isCritSuccess false nel tiro salvato e in quello ripubblicato', () => {
        act(() => { api.addRoll(attack(19)); });
        expect(last().isCritSuccess).toBe(true);
        expect(shared).toHaveLength(1);
        act(() => { api.setRollOutcomeDegree('a1', 1); });
        expect(last().isCritSuccess).toBe(false);
        expect(shared).toHaveLength(2);
        expect(shared[1]).toMatchObject({ id: 'a1', isCritSuccess: false, isCritFailure: false });
    });

    it('19 che colpisce con la regola (grado 3): resta critico; si ripubblica una sola volta perche\' il grado (outcomeDegree, lotto A1) ora viaggia nel tiro', () => {
        act(() => { api.addRoll(attack(19)); });
        act(() => { api.setRollOutcomeDegree('a1', 3); });
        expect(last().isCritSuccess).toBe(true);
        // Lotto A1: la chat del GM legge outcomeDegree (rollBanner / SessionPanelRolls) per scrivere «critico» o «naturale»: i flag non cambiano, ma il grado si'
        expect(shared).toHaveLength(2);
        expect(shared[1]).toMatchObject({ id: 'a1', isCritSuccess: true, outcomeDegree: 3 });
        // Stesso grado di nuovo: nessuna ripubblicazione inutile
        act(() => { api.setRollOutcomeDegree('a1', 3); });
        expect(shared).toHaveLength(2);
    });

    it('senza CA (grado null) i flag sono quelli del solo d20; svuotare il campo li ripristina', () => {
        act(() => { api.addRoll(attack(19)); });
        act(() => { api.setRollOutcomeDegree('a1', null); });
        expect(last().isCritSuccess).toBe(true);
        expect(shared).toHaveLength(1);
        act(() => { api.setRollOutcomeDegree('a1', 1); });
        expect(last().isCritSuccess).toBe(false);
        act(() => { api.setRollOutcomeDegree('a1', null); });
        expect(last().isCritSuccess).toBe(true);
        expect(shared[shared.length - 1]).toMatchObject({ id: 'a1', isCritSuccess: true });
    });

    it('un successo critico per +10 sulla CA senza 20 naturale e un 1 naturale che resta successo', () => {
        act(() => { api.addRoll(attack(12, 'b1')); });
        act(() => { api.setRollOutcomeDegree('b1', 3); });
        expect(api.rolls.find(r => r.id === 'b1')!.isCritSuccess).toBe(true);
        act(() => { api.addRoll(attack(1, 'c1')); });
        expect(api.rolls.find(r => r.id === 'c1')!.isCritFailure).toBe(true);
        act(() => { api.setRollOutcomeDegree('c1', 2); });
        expect(api.rolls.find(r => r.id === 'c1')!.isCritFailure).toBe(false);
    });

    it('un id sconosciuto non fa nulla', () => {
        act(() => { api.addRoll(attack(19)); });
        act(() => { api.setRollOutcomeDegree('zzz', 0); });
        expect(shared).toHaveLength(1);
    });
});
