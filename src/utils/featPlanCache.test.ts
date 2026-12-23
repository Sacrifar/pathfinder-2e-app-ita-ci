import { afterEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { parseFeatChoices } from './featChoiceParsing';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeatPlanChoicesCached, hasSamePlanInputs, isFeatPlanChoicesCached, isSameFeatEntry, warmFeatPlanChoices } from './featPlanCache';
import type { PlanChoice, PlanChoiceLabels } from './planChoiceTypes';

const makeLabels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => key,
    getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
});

const character = (): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 4,
    feats: [{ featId: 'double-slice', level: 2, source: 'class' as const }],
});

/** Feats that ask something (skill, lore...) at several levels: a plan worth slicing */
const choosyCharacter = (): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 6,
    feats: [
        { featId: 'assurance', level: 2, source: 'skill' as const, choices: ['Athletics'] },
        { featId: 'natural-skill', level: 1, source: 'ancestry' as const },
        { featId: 'double-slice', level: 2, source: 'class' as const },
        { featId: 'additional-lore', level: 3, source: 'skill' as const },
        { featId: 'assurance', level: 4, source: 'skill' as const },
    ],
});

/** Slots without their `select` closures: the comparable part of a plan */
const shape = (plan: PlanChoice[]) => plan.map(({ select: _select, ...slot }) => slot);

afterEach(() => {
    vi.useRealTimers();
});

describe('getFeatPlanChoicesCached', () => {
    it('returns the very same plan for the same character and labels, and matches the uncached result', () => {
        const c = character();
        const labels = makeLabels('en');
        const first = getFeatPlanChoicesCached(c, labels);
        // another component builds its own getName instance: still a hit
        expect(getFeatPlanChoicesCached(c, { ...labels, getName: e => e.name })).toBe(first);
        expect(first.map(s => s.id)).toEqual(getFeatPlanChoices(c, labels).map(s => s.id));
    });

    it('recomputes for a character with other plan inputs or another language', () => {
        const c = character();
        const en = getFeatPlanChoicesCached(c, makeLabels('en'));
        expect(getFeatPlanChoicesCached({ ...c, level: 5 }, makeLabels('en'))).not.toBe(en);
        expect(getFeatPlanChoicesCached({ ...c, feats: [...c.feats, { featId: 'assurance', level: 4, source: 'skill' as const }] }, makeLabels('en'))).not.toBe(en);
        const labels = makeLabels('it');
        expect(getFeatPlanChoicesCached(c, labels)).not.toBe(en);
    });

    it('reuses the plan when only toggles, HP or hero points change, even through a structural clone', () => {
        const c = choosyCharacter();
        const labels = makeLabels('en');
        const plan = getFeatPlanChoicesCached(c, labels);
        const toggled = { ...c, activeToggles: ['enchanting-shot'], hitPoints: { ...c.hitPoints, current: 1 }, heroPoints: 2 };
        expect(isFeatPlanChoicesCached(toggled, labels)).toBe(true);
        expect(getFeatPlanChoicesCached(toggled, labels)).toBe(plan);
        // recalculateCharacter rebuilds equal arrays: the same content must not look like a new build
        const rebuilt = JSON.parse(JSON.stringify(toggled)) as Character;
        expect(getFeatPlanChoicesCached(rebuilt, labels)).toBe(plan);
        // ...and it is what an uncached computation returns for the toggled character
        expect(shape(plan)).toEqual(shape(getFeatPlanChoices(rebuilt, labels)));
    });

    it('does not reuse the plan when a build field changes', () => {
        const c = choosyCharacter();
        const labels = makeLabels('en');
        getFeatPlanChoicesCached(c, labels);
        const changedPick = { ...c, feats: c.feats.map((f, i) => i === 0 ? { ...f, choices: ['Acrobatics'] } : f) };
        expect(isFeatPlanChoicesCached(changedPick, labels)).toBe(false);
        expect(isFeatPlanChoicesCached({ ...c, abilityScores: { ...c.abilityScores, int: 20 } }, labels)).toBe(false);
        expect(isFeatPlanChoicesCached({ ...c, skills: [...c.skills, { name: 'Athletics', ability: 'str' as const, proficiency: 'expert' as const }] }, labels)).toBe(false);
    });
});

describe('hasSamePlanInputs', () => {
    it('ignores only the volatile fields', () => {
        const c = character();
        expect(hasSamePlanInputs(c, { ...c, activeToggles: ['x'] })).toBe(true);
        expect(hasSamePlanInputs(c, { ...c, name: 'Other' })).toBe(false);
        expect(hasSamePlanInputs(c, { ...c, level: 5 })).toBe(false);
        expect(hasSamePlanInputs(c, { ...c, conditions: [{ id: 'frightened', value: 1 }] })).toBe(false);
    });
});

describe('isSameFeatEntry', () => {
    it('matches the same feat with the same choices only', () => {
        const feat = { featId: 'assurance', level: 2, source: 'skill' as const, choices: ['Athletics'] };
        expect(isSameFeatEntry({ ...feat }, feat)).toBe(true);
        expect(isSameFeatEntry({ ...feat, choices: ['Acrobatics'] }, feat)).toBe(false);
        expect(isSameFeatEntry({ ...feat, choices: undefined }, feat)).toBe(false);
        expect(isSameFeatEntry({ ...feat, featId: 'natural-skill' }, feat)).toBe(false);
        expect(isSameFeatEntry(undefined, feat)).toBe(false);
        expect(isSameFeatEntry({ ...feat, choices: [] }, { ...feat, choices: undefined })).toBe(true);
    });

    // Some picks are saved only in `choiceMap` (the Dedications' Lore and exemplar): a changed one is another entry
    it('tells apart a pick saved only in choiceMap', () => {
        const feat = { featId: 'oracle-dedication', level: 2, source: 'class' as const, choiceMap: { mysteryLore: 'Library' } };
        expect(isSameFeatEntry({ ...feat, choiceMap: { mysteryLore: 'Library' } }, feat)).toBe(true);
        expect(isSameFeatEntry({ ...feat, choiceMap: { mysteryLore: 'Warfare' } }, feat)).toBe(false);
        expect(isSameFeatEntry({ ...feat, choiceMap: undefined }, feat)).toBe(false);
        expect(isSameFeatEntry({ ...feat, choiceMap: {} }, { ...feat, choiceMap: undefined })).toBe(true);
    });
});

describe('warmFeatPlanChoices', () => {
    it('computes the same plan as the synchronous call, in slices, and caches it', () => {
        vi.useFakeTimers();
        const c = choosyCharacter();
        const labels = makeLabels('en');
        const expected = shape(getFeatPlanChoices(c, labels));
        expect(expected.length).toBeGreaterThan(1);
        const other: Character = { ...c, name: 'warm copy' }; // fresh object, nothing cached for it yet
        const expectedForOther = shape(getFeatPlanChoices(other, labels));
        const onDone = vi.fn();
        // slice of 0 ms: one feat entry per tick, as slow machines do
        warmFeatPlanChoices(other, labels, onDone, 0);
        expect(onDone).not.toHaveBeenCalled();
        expect(isFeatPlanChoicesCached(other, labels)).toBe(false);
        vi.runAllTimers();
        expect(onDone).toHaveBeenCalledTimes(1);
        expect(isFeatPlanChoicesCached(other, labels)).toBe(true);
        expect(shape(getFeatPlanChoicesCached(other, labels))).toEqual(expectedForOther);
    });

    it('calls back at once when the plan is already cached', () => {
        const c = choosyCharacter();
        const labels = makeLabels('en');
        getFeatPlanChoicesCached(c, labels);
        const onDone = vi.fn();
        warmFeatPlanChoices({ ...c, activeToggles: ['x'] }, labels, onDone);
        expect(onDone).toHaveBeenCalledTimes(1);
    });

    it('stops when cancelled and caches nothing', () => {
        vi.useFakeTimers();
        const c: Character = { ...choosyCharacter(), name: 'cancelled' };
        const labels = makeLabels('en');
        const onDone = vi.fn();
        const cancel = warmFeatPlanChoices(c, labels, onDone, 0);
        vi.advanceTimersByTime(1);
        cancel();
        vi.runAllTimers();
        expect(onDone).not.toHaveBeenCalled();
        expect(isFeatPlanChoicesCached(c, labels)).toBe(false);
    });
});

describe('warmFeatPlanChoices shared jobs', () => {
    it('two callers of the same character share one computation and both get called back', () => {
        vi.useFakeTimers();
        const c: Character = { ...choosyCharacter(), name: 'shared warm' };
        const labels = makeLabels('en');
        const expected = shape(getFeatPlanChoices({ ...c }, labels));
        const first = vi.fn();
        const second = vi.fn();
        warmFeatPlanChoices(c, labels, first, 0);
        warmFeatPlanChoices(c, { ...labels, getName: e => e.name }, second, 0);
        vi.runAllTimers();
        expect(first).toHaveBeenCalledTimes(1);
        expect(second).toHaveBeenCalledTimes(1);
        expect(shape(getFeatPlanChoicesCached(c, labels))).toEqual(expected);
    });

    it('keeps computing for the remaining caller when one cancels, and stops when all cancel', () => {
        vi.useFakeTimers();
        const labels = makeLabels('en');
        const kept: Character = { ...choosyCharacter(), name: 'shared kept' };
        const onKept = vi.fn();
        const cancelA = warmFeatPlanChoices(kept, labels, vi.fn(), 0);
        warmFeatPlanChoices(kept, labels, onKept, 0);
        cancelA();
        vi.runAllTimers();
        expect(onKept).toHaveBeenCalledTimes(1);
        expect(isFeatPlanChoicesCached(kept, labels)).toBe(true);

        const dropped: Character = { ...choosyCharacter(), name: 'shared dropped' };
        const onA = vi.fn();
        const onB = vi.fn();
        const cancelDroppedA = warmFeatPlanChoices(dropped, labels, onA, 0);
        const cancelDroppedB = warmFeatPlanChoices(dropped, labels, onB, 0);
        vi.advanceTimersByTime(1);
        cancelDroppedA();
        cancelDroppedB();
        vi.runAllTimers();
        expect(onA).not.toHaveBeenCalled();
        expect(onB).not.toHaveBeenCalled();
        expect(isFeatPlanChoicesCached(dropped, labels)).toBe(false);
        // a later warm-up starts a fresh job and completes
        const onLater = vi.fn();
        warmFeatPlanChoices(dropped, labels, onLater, 0);
        vi.runAllTimers();
        expect(onLater).toHaveBeenCalledTimes(1);
        expect(isFeatPlanChoicesCached(dropped, labels)).toBe(true);
    });
});

describe('volatile fields and feat choice predicates', () => {
    /** Every string of a predicate tree (atoms live inside and/or/not/gt arrays) */
    const atomsOf = (node: unknown): string[] => typeof node === 'string' ? [node]
        : Array.isArray(node) ? node.flatMap(atomsOf)
            : node && typeof node === 'object' ? Object.values(node).flatMap(atomsOf) : [];

    it('no feat choice predicate changes its outcome when situational toggles are switched on', () => {
        const base = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10 };
        const withoutToggles = buildSheetFacts(base);
        const offenders: string[] = [];
        for (const feat of getFeats()) {
            for (const choice of parseFeatChoices(feat)) {
                if (!choice.predicate) continue;
                const atoms = atomsOf(choice.predicate);
                const on = { ...withoutToggles, toggles: new Set([...withoutToggles.toggles, ...atoms]) };
                if (evaluateSheetPredicate(choice.predicate, withoutToggles) !== evaluateSheetPredicate(choice.predicate, on)) {
                    offenders.push(`${feat.id}:${choice.flag}`);
                }
            }
        }
        expect(offenders).toEqual([]);
    });
});
