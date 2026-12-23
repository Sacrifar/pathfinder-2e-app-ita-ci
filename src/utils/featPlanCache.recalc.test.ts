import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Character } from '../types';
import * as recalculator from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatPlanChoices } from './featPlanChoices';
import { planCharacterAtLevel, recalculateForPlan, resetPlanRecalcMemo } from './planRecalc';
import type { PlanChoice, PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = { language: 'en', t: key => key, getName: entity => entity.name };
const fixtureDir = new URL('../../scripts/qa/fixtures/', import.meta.url);

const loadFixture = (file: string): Character => {
    const json = JSON.parse(readFileSync(new URL(file, fixtureDir), 'utf8'));
    return prepareStoredCharacter(Array.isArray(json) ? json[0] : json);
};

/** Slots without their `select` closures: the comparable part of a plan */
const shape = (plan: PlanChoice[]) => JSON.stringify(plan.map(({ select: _select, ...slot }) => slot));

const withoutLaterFeats = (c: Character, level: number): Character =>
    ({ ...c, level, feats: c.feats.filter(f => typeof f.level !== 'number' || f.level <= level) });

beforeEach(() => resetPlanRecalcMemo());
afterEach(() => {
    vi.restoreAllMocks();
    resetPlanRecalcMemo();
});

describe('feat plan: recalculations per level change', () => {
    // Level 10 build with feats at several levels (the L12 fixture, level lowered: the feats above stay stored)
    const buildAt = (level: number) => {
        const base = loadFixture('G-cineta-scudi-frantumati-L12.json');
        return recalculator.recalculateCharacter({ ...base, level });
    };

    it('a level change recalculates the character at most twice and gives the plan of an empty memo', () => {
        const at10 = buildAt(10);
        getFeatPlanChoices(at10, labels); // the plan the sheet already showed
        const at11 = recalculator.recalculateCharacter({ ...at10, level: 11 });

        const spy = vi.spyOn(recalculator, 'recalculateCharacter');
        const t0 = performance.now();
        const incremental = getFeatPlanChoices(at11, labels);
        const elapsed = performance.now() - t0;
        const calls = spy.mock.calls.length;
        spy.mockClear();

        resetPlanRecalcMemo();
        const t1 = performance.now();
        const fromScratch = getFeatPlanChoices(at11, labels);
        const scratchElapsed = performance.now() - t1;
        console.log(`[bench] level change 10 -> 11: ${calls} recalculations, ${elapsed.toFixed(1)} ms; empty memo: ${spy.mock.calls.length} recalculations, ${scratchElapsed.toFixed(1)} ms`);
        expect(calls).toBeLessThanOrEqual(2);
        expect(spy.mock.calls.length).toBeGreaterThan(calls);
        expect(incremental.length).toBeGreaterThan(0);
        expect(shape(incremental)).toBe(shape(fromScratch));
    });

    it('lowering the level and raising it again gives the same plans as the first time', () => {
        const at10 = buildAt(10);
        const first = shape(getFeatPlanChoices(at10, labels));
        const at9 = recalculator.recalculateCharacter({ ...at10, level: 9 });
        getFeatPlanChoices(at9, labels);
        const back = recalculator.recalculateCharacter({ ...at9, level: 10 });
        expect(shape(getFeatPlanChoices(back, labels))).toBe(first);
    });
});

describe('planRecalc memo', () => {
    it('gives the result of a real recalculation on every fixture, whichever level the input was derived at', () => {
        for (const file of readdirSync(fixtureDir).filter(f => f.endsWith('.json') && !f.startsWith('C-pack'))) {
            const json = JSON.parse(readFileSync(new URL(file, fixtureDir), 'utf8'));
            const raw = Array.isArray(json) ? json[0] : json;
            if (!raw || typeof raw.level !== 'number') continue;
            const base = prepareStoredCharacter(raw);
            const level = Math.max(2, base.level);
            const lower = recalculator.recalculateCharacter({ ...base, level: level - 1 });
            const upper = recalculator.recalculateCharacter({ ...lower, level });
            resetPlanRecalcMemo();
            for (const asked of [level - 1, level + 3]) {
                recalculateForPlan(withoutLaterFeats(lower, asked)); // memoized from the lower level...
                const memoized = recalculateForPlan(withoutLaterFeats(upper, asked)); // ...asked again from the upper one
                const real = recalculator.recalculateCharacter(withoutLaterFeats(upper, asked));
                expect(JSON.stringify(memoized), `${file} @${asked}`).toBe(JSON.stringify(real));
            }
        }
    }, 120_000); // un solo test che scorre tutta la cartella delle fixture (~96 file con le Q*): i 20 s di default non bastano piu'

    it('never returns the result of another build: any source edit misses', () => {
        const base = loadFixture('G-cineta-scudi-frantumati-L12.json');
        const input = withoutLaterFeats(base, 8);
        const first = recalculateForPlan(input);
        expect(recalculateForPlan({ ...input })).toBe(first);
        const spy = vi.spyOn(recalculator, 'recalculateCharacter');
        recalculateForPlan({ ...input, level: 9 });
        recalculateForPlan({ ...input, feats: input.feats.slice(0, -1) });
        recalculateForPlan({ ...input, equipment: [...(input.equipment ?? []), { id: 'x', itemId: 'x', name: 'Extra', quantity: 1 } as never] });
        recalculateForPlan({ ...input, abilityBaseScores: { str: 18 } });
        expect(spy).toHaveBeenCalledTimes(4);
    });

    it('hit point inputs (maxOverride, temporary) are part of the key: changing one misses and shows in the result', () => {
        const base = loadFixture('G-cineta-scudi-frantumati-L12.json');
        const input = withoutLaterFeats(base, 8);
        const first = recalculateForPlan(input);
        const spy = vi.spyOn(recalculator, 'recalculateCharacter');
        const overridden = recalculateForPlan({ ...input, hitPoints: { ...input.hitPoints, maxOverride: first.hitPoints.max + 10 } });
        expect(spy).toHaveBeenCalledTimes(1);
        expect(overridden.hitPoints.max).toBe(first.hitPoints.max + 10);
        const temp = recalculateForPlan({ ...input, hitPoints: { ...input.hitPoints, temporary: 7 } });
        expect(spy).toHaveBeenCalledTimes(2);
        expect(temp.hitPoints.temporary).toBe(7);
    });

    it('planCharacterAtLevel keeps the character itself when nothing is later', () => {
        const base = loadFixture('G-cineta-scudi-frantumati-L12.json');
        const flat = { ...base, feats: base.feats.filter(f => typeof f.level !== 'number' || f.level <= base.level) };
        expect(planCharacterAtLevel(flat, flat.level)).toBe(flat);
    });
});
