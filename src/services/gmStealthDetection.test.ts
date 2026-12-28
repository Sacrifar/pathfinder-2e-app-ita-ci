import { describe, expect, it } from 'vitest';
import { isStealthInitiative, perceptionDc, stealthOutcomes, summarizeObservers, type StealthCombatant } from './gmStealthDetection';

const c = (id: string, name: string, isMonster: boolean, total: number, extra: Partial<StealthCombatant> = {}): StealthCombatant => ({ id, name, isMonster, total, ...extra });

describe('perceptionDc', () => {
    it('is 10 + the Perception modifier; unknown when there is no modifier', () => {
        expect(perceptionDc(8)).toBe(18);
        expect(perceptionDc(-1)).toBe(9);
        expect(perceptionDc(0)).toBe(10);
        expect(perceptionDc(undefined)).toBeUndefined();
        expect(perceptionDc(null)).toBeUndefined();
        expect(perceptionDc(Number.NaN)).toBeUndefined();
    });
});

describe('stealthOutcomes (GM Core: Initiative with Hidden Enemies)', () => {
    it('only combatants whose initiative is Stealth get an outcome', () => {
        expect(isStealthInitiative('Stealth')).toBe(true);
        expect(isStealthInitiative('perception')).toBe(false);
        expect(stealthOutcomes([c('p', 'Aria', false, 20, { initiativeSkill: 'perception' }), c('m', 'Lupo', true, 15, { perceptionDc: 18 })])).toEqual([]);
    });
    it('a hidden player: total equal to or above the monster DC = undetected, below = detected; the monster initiative plays no part', () => {
        const [outcome] = stealthOutcomes([
            c('p', 'Aria', false, 18, { initiativeSkill: 'stealth', perceptionDc: 15 }),
            c('m1', 'Lupo', true, 30, { perceptionDc: 18 }),
            c('m2', 'Civetta', true, 2, { perceptionDc: 19 }),
            c('m3', 'Orso', true, 12, { perceptionDc: 17 }),
        ]);
        expect(outcome.undetectedBy.map(o => [o.name, o.dc])).toEqual([['Lupo', 18], ['Orso', 17]]);
        expect(outcome.detectedBy.map(o => [o.name, o.dc])).toEqual([['Civetta', 19]]);
        expect(outcome.unknownDc).toEqual([]);
    });
    it('a hidden monster is compared with the players DC only (not with other monsters)', () => {
        const [outcome] = stealthOutcomes([
            c('m', 'Ombra', true, 21, { initiativeSkill: 'Stealth' }),
            c('m2', 'Lupo', true, 5, { perceptionDc: 10 }),
            c('p1', 'Aria', false, 3, { perceptionDc: 21 }),
            c('p2', 'Bor', false, 3, { perceptionDc: 22 }),
        ]);
        expect(outcome.undetectedBy.map(o => o.name)).toEqual(['Aria']);
        expect(outcome.detectedBy.map(o => o.name)).toEqual(['Bor']);
    });
    it('a missing DC (quick combatant, player that did not share Perception) is unknown, never an invented outcome', () => {
        const [outcome] = stealthOutcomes([c('p', 'Aria', false, 25, { initiativeSkill: 'stealth' }), c('q', 'Brigante', true, 0)]);
        expect(outcome.undetectedBy).toEqual([]);
        expect(outcome.detectedBy).toEqual([]);
        expect(outcome.unknownDc).toEqual([{ id: 'q', name: 'Brigante' }]);
    });
    it('every member of a Stealth group gets its own outcome', () => {
        const outcomes = stealthOutcomes([
            c('w0', 'Lupo', true, 14, { initiativeSkill: 'stealth' }), c('w1', 'Lupo', true, 14, { initiativeSkill: 'stealth' }),
            c('p', 'Aria', false, 0, { perceptionDc: 14 }),
        ]);
        expect(outcomes.map(o => [o.id, o.undetectedBy.length])).toEqual([['w0', 1], ['w1', 1]]);
    });
});

describe('summarizeObservers', () => {
    it('merges the same name and DC (a group of wolves is one line)', () => {
        expect(summarizeObservers([{ id: 'a', name: 'Lupo', dc: 17 }, { id: 'b', name: 'Lupo', dc: 17 }, { id: 'c', name: 'Lupo', dc: 19 }, { id: 'd', name: 'Orso', dc: 17 }]))
            .toEqual([{ name: 'Lupo', count: 2, dc: 17 }, { name: 'Lupo', count: 1, dc: 19 }, { name: 'Orso', count: 1, dc: 17 }]);
    });
});
