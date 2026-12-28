import { describe, it, expect, vi, afterEach } from 'vitest';
import { buildCharacterContext, evaluateFormula, type FormulaContext, type FormulaFlagRule } from './formulaEvaluator';
import { evaluateRuleNumber } from './activeRules';
import { createEmptyCharacter, type Character, type Proficiency } from '../types';

const ctx = (level: number) => ({ actor: { level } }) as unknown as FormulaContext;
const character = (overrides: Partial<Character> = {}): Character => ({ ...createEmptyCharacter(), ...overrides });
afterEach(() => vi.restoreAllMocks());

describe('evaluateFormula', () => {
    it.each([[6, 2], [10, 2], [11, 3], [16, 3], [17, 4]])('btwn: Analyze Weakness at level %i gives %i dice', (level, dice) => {
        expect(evaluateFormula('match(when(lte(@actor.level, 10), 2), when(btwn(@actor.level, 11, 16), 3), when(gte(@actor.level, 17), 4))', ctx(level))).toBe(dice);
    });

    it('divides inside floor (25/2 is not read as 25)', () => {
        expect(evaluateFormula('max(1,floor(@actor.level/2))', ctx(7))).toBe(3);
        expect(evaluateFormula('max(1,floor(@actor.level/2))', ctx(1))).toBe(1);
    });

    it('reduces plain parentheses inside functions (Skeletal Resistance)', () => {
        expect(evaluateFormula('clamp(floor((@actor.level - 1) / 4),2,4)', ctx(9))).toBe(2);
        expect(evaluateFormula('clamp(floor((@actor.level - 1) / 4),2,4)', ctx(13))).toBe(3);
        expect(evaluateFormula('clamp(floor((@actor.level - 1) / 4),2,4)', ctx(20))).toBe(4);
    });

    it.each([[1, -1], [5, 4], [7, 7], [20, 20]])('Untrained Improvisation at level %i gives bonus %i (Foundry clamp order)', (level, bonus) => {
        expect(evaluateFormula('@actor.level + clamp(-2,floor((@actor.level - 7) / 2),0)', ctx(level))).toBe(bonus);
        expect(evaluateFormula('clamp(-2,6,0)', ctx(level))).toBe(0);
    });

    it.each([[0, 0], [1, 0], [2, 0], [3, 1], [4, 2]])('Multilingual: Society rank %i grants %i extra languages', (rank, bonus) => {
        expect(evaluateFormula('ternary(eq(@actor.system.skills.society.rank, 4), 2, ternary(eq(@actor.system.skills.society.rank, 3), 1, 0))',
            { actor: { system: { skills: { society: { rank } } } } })).toBe(bonus);
    });

    it('Foundry semantics: match returns the FIRST true case (Math.match = args.find(a => a !== null)), so the raw Operatic Adventurer formula is always 3', () => {
        // The raw Foundry data is a data error; the errata fix (fixKnownFeatRules) reverses the cases, see errataSystem.test.ts.
        const raw = 'match(when(gte(@actor.level, 1), 3), when(gte(@actor.level, 15), 4))';
        expect([1, 14, 15, 20].map(l => evaluateFormula(raw, ctx(l)))).toEqual([3, 3, 3, 3]);
    });

    it('match chooses the first true case (Foundry), preserves zero, and defaults to zero', () => {
        // Foundry semantics: match(when(1,4), when(1,0)) = 4 (first true case wins, not the last)
        expect(evaluateFormula('match(when(1, 4), when(1, 0))', ctx(20))).toBe(4);
        expect(evaluateFormula('match(when(1, 0), when(1, 4))', ctx(20))).toBe(0);
        expect(evaluateFormula('match(when(0, 3), when(0, 4))', ctx(20))).toBe(0);
        expect(evaluateFormula('2 + match(when(1, max(3, 4)), when(0, 8))', ctx(20))).toBe(6);
    });

    it('match with a trailing default: the first true case wins, otherwise the default (Ooze Form resistance, @item.level = rank)', () => {
        const ooze = 'match(when(lte(@item.level, 3), 5), when(lte(@item.level, 4), 7), when(lte(@item.level, 7), 10), 12)';
        const at = (rank: number) => evaluateFormula(ooze, { item: { level: rank } });
        expect([3, 4, 5, 7, 8, 10].map(at)).toEqual([5, 7, 10, 10, 12, 12]);
        // descending thresholds with a default (e.g. a level-scaled dice count)
        const dice = 'match(when(gte(@actor.level, 15), 4), when(gte(@actor.level, 7), 3),when(gte(@actor.level, 3), 2),1)';
        expect([1, 3, 7, 14, 15].map(l => evaluateFormula(dice, ctx(l)))).toEqual([1, 2, 3, 3, 4]);
    });

    it('btwn is inclusive on both ends (Deadly Aim damage bonus by level)', () => {
        const deadlyAim = 'match(when(btwn(@actor.level, 8, 10), 4), when(btwn(@actor.level, 11, 14), 6), when(gte(@actor.level, 15), 8))';
        const bonus = (level: number) => evaluateFormula(deadlyAim, ctx(level));
        expect([7, 8, 10, 11, 14, 15, 20].map(bonus)).toEqual([0, 4, 4, 6, 6, 8, 8]);
    });

    it('supports modulo consistently inside and outside functions', () => {
        expect(evaluateFormula('max(1, @actor.level % 3)', ctx(8))).toBe(2);
    });

    it('still warns for strings passed to the numeric evaluator and unknown variables', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(evaluateFormula('fire', ctx(1))).toBe(0);
        expect(warn).toHaveBeenCalledWith('Invalid arithmetic expression: fire');
        expect(evaluateFormula('@actor.misspelled', ctx(1))).toBe(0);
        expect(warn).toHaveBeenCalledWith('Formula variable not found: @actor.misspelled');
    });
});

describe('character formula context', () => {
    const ranks: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

    it.each(ranks)('uses numeric attack and defense ranks for %s', proficiency => {
        const context = buildCharacterContext(character({
            weaponProficiencies: [{ category: 'unarmed', proficiency }],
            armorProficiencies: ['light', 'medium', 'heavy', 'unarmored'].map(category => ({ category, proficiency })),
        }));
        for (const path of ['attacks.unarmed', 'defenses.light', 'defenses.medium', 'defenses.heavy', 'defenses.unarmored']) {
            expect(evaluateFormula(`@actor.system.proficiencies.${path}.rank`, context)).toBe(ranks.indexOf(proficiency));
        }
    });

    it('absent attack, defense and skill training has rank zero without warnings', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const context = buildCharacterContext(character({ skills: [], armorProficiencies: [], weaponProficiencies: [] }));
        for (const path of ['proficiencies.attacks.unarmed', 'proficiencies.defenses.light', 'skills.society', 'skills.thievery', 'skills.crafting']) {
            expect(evaluateFormula(`@actor.system.${path}.rank`, context)).toBe(0);
        }
        expect(warn).not.toHaveBeenCalled();
    });

    it.each(['society', 'thievery', 'crafting'])('reads the character %s rank', name => {
        for (const proficiency of ranks) {
            const context = buildCharacterContext(character({ skills: [{ name, ability: 'int', proficiency }] }));
            expect(evaluateFormula(`@actor.system.skills.${name}.rank`, context)).toBe(ranks.indexOf(proficiency));
        }
    });

    it.each(['str', 'dex', 'con', 'int', 'wis', 'cha'] as const)('supports both ability paths for %s', ability => {
        const ch = character();
        ch.abilityScores = { ...ch.abilityScores, [ability]: 16 };
        const context = buildCharacterContext(ch);
        expect(evaluateFormula(`@actor.abilities.${ability}.mod`, context)).toBe(3);
        expect(evaluateFormula(`@actor.system.abilities.${ability}.mod`, context)).toBe(3);
    });

    it('Wild-Haired Fury sums condition badges, with zero for absent conditions', () => {
        const formula = '@actor.conditions.doomed.badge.value + @actor.conditions.wounded.badge.value';
        expect(evaluateFormula(formula, buildCharacterContext(character()))).toBe(0);
        expect(evaluateFormula(formula, buildCharacterContext(character({ conditions: [
            { id: 'doomed', value: 1 }, { id: 'wounded', value: 2 },
        ] })))).toBe(3);
    });

    it('@blast.flags.system.attackItemBonus (Fire Gate critical blast): 0 without buffs, highest item attack bonus with, no warning', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const formula = '@blast.flags.system.attackItemBonus';
        expect(evaluateFormula(formula, buildCharacterContext(character()))).toBe(0);
        const buff = (type: 'item' | 'status', selector: 'attack' | 'impulse-attack', bonus: number) =>
            ({ id: `${type}-${selector}-${bonus}`, name: 'x', type, selector, bonus, source: 'manual' }) as unknown as NonNullable<Character['buffs']>[number];
        const withBuffs = character({ buffs: [buff('item', 'impulse-attack', 1), buff('item', 'attack', 2), buff('status', 'attack', 3)] });
        expect(evaluateFormula(formula, buildCharacterContext(withBuffs))).toBe(2);
        expect(warn).not.toHaveBeenCalled();
    });

    it('resolves scalar and object-valued selections without leaking picks between items', () => {
        const context = buildCharacterContext(character(), { selections: { rank: '2', skill: { rank: 2, slug: 'athletics' } } });
        expect(evaluateFormula('@item.flags.system.rulesSelections.rank', context)).toBe(2);
        expect(evaluateFormula('@item.flags.system.rulesSelections.skill.rank', context)).toBe(2);
        expect((buildCharacterContext(character()).item?.flags as { system: { rulesSelections: object } }).system.rulesSelections).toEqual({});
    });

    it.each([1, 2, 3])('Additional Servings taken %i times has the corresponding vial cap', timesTaken => {
        const context = buildCharacterContext(character(), { timesTaken });
        expect(evaluateFormula('4 + @item.timesTaken', context)).toBe(4 + timesTaken);
        expect(evaluateFormula('4 + (2 * @item.timesTaken)', context)).toBe(4 + 2 * timesTaken);
    });

    it.each(['multilingualTaken', 'barbarian.archetypeFeatCount', 'championDedicationCount', 'exemplar.archetypeFeatCount',
        'fighterDedicationCount', 'guardianDedicationCount', 'monkDedicationCount', 'rangerDedicationCount',
        'hellknightArchetype.featCount', 'reclaimantPlea.count', 'vigilantBenedition.count'])('builds ActiveEffectLike counter %s', flag => {
        const rules: FormulaFlagRule[] = [1, 1, 1].map(value => ({ path: `flags.system.${flag}`, mode: 'add', value }));
        const context = buildCharacterContext(character(), { flagRules: rules });
        expect(evaluateFormula(`@actor.flags.system.${flag}`, context)).toBe(3);
    });

    it('Scaly Hide flag uses level; override priority precedes counter increments', () => {
        const rules: FormulaFlagRule[] = [
            { path: 'flags.system.multilingualTaken', mode: 'add', value: 1 },
            { path: 'flags.system.multilingualTaken', mode: 'override', priority: 19, value: 0 },
            { path: 'flags.system.scalyHideBonus', mode: 'upgrade', priority: 19, value: 'ternary(gte(@actor.level,5),2,1)' },
        ];
        expect(evaluateFormula('@actor.flags.system.multilingualTaken', buildCharacterContext(character(), { flagRules: rules }))).toBe(1);
        for (const [level, bonus] of [[1, 1], [5, 2], [20, 2]]) {
            expect(evaluateFormula('@actor.flags.system.scalyHideBonus', buildCharacterContext(character({ level }), { flagRules: rules }))).toBe(bonus);
        }
    });

    it('flag formulas see their own source selections and earlier actor flags', () => {
        const rules: FormulaFlagRule[] = [
            { path: 'flags.system.base', mode: 'override', priority: 10, value: 3 },
            { path: 'flags.system.total', mode: 'add', value: '@actor.flags.system.base + @item.flags.system.rulesSelections.rank', selections: { rank: 2 } },
            { path: 'flags.system.text', mode: 'override', value: 'fire' },
        ];
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(evaluateFormula('@actor.flags.system.total', buildCharacterContext(character(), { flagRules: rules }))).toBe(5);
        expect(warn).not.toHaveBeenCalled();
    });
});

describe('evaluateRuleNumber with non-numeric and flag values', () => {
    it('returns undefined without warning for plain strings', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        for (const word of ['elf', 'fire', 'none', 'animal-companion', 'bludgeoning']) {
            expect(evaluateRuleNumber(word, character())).toBeUndefined();
        }
        expect(warn).not.toHaveBeenCalled();
    });

    it('treats unset actor flags as zero silently and reads item timesTaken / ranks', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
        expect(evaluateRuleNumber('@actor.flags.system.fighterDedicationCount + 2', character())).toBe(2);
        expect(evaluateRuleNumber('4 + @item.timesTaken', character(), {}, { timesTaken: 3 })).toBe(7);
        expect(evaluateRuleNumber('@actor.system.proficiencies.attacks.unarmed.rank', character())).toBe(0);
        expect(evaluateRuleNumber('max(1, @actor.abilities.con.mod)', character())).toBeGreaterThanOrEqual(1);
        expect(warn).not.toHaveBeenCalled();
    });
});
