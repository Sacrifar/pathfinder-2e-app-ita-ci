import { describe, expect, it } from 'vitest';
import { buildImpulseAttackDegree, impulseAttackMapPenalty } from './impulseAttackRoll';
import { checkRollOutcome } from './checkRollDegree';
import type { OptionalRollModifier } from './situationalEffects';

// SF-L8 punto 2: il tiro d'attacco di Esplosione Elementale (impulso) nella finestra dadi mostra il campo CA e l'esito, come le armi.

describe('impulseAttackMapPenalty', () => {
    it('primo attacco 0; non agile -5/-10; agile -4/-8', () => {
        expect(impulseAttackMapPenalty(false, 1)).toBe(0);
        expect(impulseAttackMapPenalty(false, 2)).toBe(5);
        expect(impulseAttackMapPenalty(false, 3)).toBe(10);
        expect(impulseAttackMapPenalty(true, 1)).toBe(0);
        expect(impulseAttackMapPenalty(true, 2)).toBe(4);
        expect(impulseAttackMapPenalty(true, 3)).toBe(8);
    });
});

describe('buildImpulseAttackDegree: esito contro la CA digitata', () => {
    const degree = buildImpulseAttackDegree([]);

    it('il campo e\' quello della CA (non della CD) e non ha regole proprie', () => {
        expect(degree.dcLabel).toBe('ac');
        expect(degree.rules).toEqual([]);
    });

    it('esplosione +18: d20 13 = 31 contro CA 30 -> successo (grado 2); contro CA 20 -> critico (grado 3); contro CA 32 -> fallimento (grado 1)', () => {
        expect(checkRollOutcome({ total: 31, d20: 13 }, degree, 30)?.degree).toBe(2);
        expect(checkRollOutcome({ total: 31, d20: 13 }, degree, 20)?.degree).toBe(3);
        expect(checkRollOutcome({ total: 31, d20: 13 }, degree, 32)?.degree).toBe(1);
    });

    it('naturale 20 alza di un grado, naturale 1 lo abbassa; senza CA nessun esito', () => {
        expect(checkRollOutcome({ total: 28, d20: 20 }, degree, 30)?.degree).toBe(2);
        expect(checkRollOutcome({ total: 40, d20: 1 }, degree, 30)?.degree).toBe(2);
        expect(checkRollOutcome({ total: 31, d20: 13 }, degree, null)).toBeNull();
    });

    it('le regole di grado delle spunte armate sul tiro entrano nel calcolo', () => {
        const tick = { name: 'Regola di prova', degreeRule: { failure: 'success' } } as unknown as OptionalRollModifier;
        const withTick = buildImpulseAttackDegree([tick]);
        expect(withTick.rules).toHaveLength(1);
        expect(withTick.rules[0].label).toBe('Regola di prova');
    });
});
