import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getOptionalRollModifiers } from './situationalEffects';
import { getCraftingFormulaItems } from './alchemicalCraftingFormulas';
import { getStratagemStrikeModifiers } from './investigatorDeviseStratagem';
import {
    getVersatileVialsRemaining, spendVersatileVial, restoreVersatileVial, resetVersatileVials,
    getInvestigatorFormulaAllowance, getAthleticStrategistBonus, getQuickTinctureOptions, applyQuickTincture, getInvestigatorSituationalModifiers, getInvestigatorFormulaOptions, addInvestigatorFormula, removeInvestigatorFormula, getInvestigatorFormulas,
} from './investigatorVials';

const feat = (featId: string) => ({ featId, level: 1, source: 'class' as const });
const base = (): Character => ({
    ...createEmptyCharacter(), level: 4, classId: getClassIdByName('Investigator')!,
    investigatorMethodology: 'alchemical-sciences',
    abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
});

describe('Investigator versatile vials', () => {
    it('spends, restores and resets vials within the Int-based maximum', () => {
        let c = base(); // Int +4
        expect(getVersatileVialsRemaining(c)).toBe(4);
        for (let i = 0; i < 6; i++) c = spendVersatileVial(c);
        expect(getVersatileVialsRemaining(c)).toBe(0);
        c = restoreVersatileVial(c);
        expect(getVersatileVialsRemaining(c)).toBe(1);
        expect(getVersatileVialsRemaining(resetVersatileVials(c))).toBe(4);
    });

    it('has no vials without Alchemical Sciences', () => {
        const c = { ...base(), investigatorMethodology: 'empiricism' as const };
        expect(getVersatileVialsRemaining(spendVersatileVial(c))).toBe(0);
    });

    it('formula allowance: 2 at level 1, +1 per level, +2 per level with Alchemical Discoveries', () => {
        expect(getInvestigatorFormulaAllowance({ ...base(), level: 1 })).toBe(2);
        expect(getInvestigatorFormulaAllowance(base())).toBe(5);
        expect(getInvestigatorFormulaAllowance({ ...base(), feats: [feat('alchemical-discoveries')] })).toBe(8);
    });
});

describe('Athletic Strategist', () => {
    it('offers an optional Athletics modifier equal to Int minus Str', () => {
        const c = { ...base(), feats: [feat('Tu1hOEr6Ko9Df54L')] };
        expect(getAthleticStrategistBonus(c)).toBe(4);
        expect(getOptionalRollModifiers(c, 'skill-athletics').some(m => m.id === 'investigator:athletic-strategist' && m.bonus === 4)).toBe(true);
        expect(getAthleticStrategistBonus(base())).toBe(0);
    });
});

describe('Quick Tincture and situational reminders', () => {
    it('creates a known elixir as a daily item and spends a vial', async () => {
        const { getGear } = await import('../data');
        const elixir = getGear().find(g => g.traits.includes('elixir') && g.traits.includes('alchemical') && g.level <= 4 && g.category === 'consumable')!;
        const c = { ...base(), formulas: [elixir.id] };
        expect(getQuickTinctureOptions(c).map(i => i.id)).toContain(elixir.id);
        const out = applyQuickTincture(c, elixir.id);
        expect(getVersatileVialsRemaining(out)).toBe(3);
        expect(out.crafting?.dailyItems).toEqual([{ id: elixir.id, quantity: 1 }]);
        expect(applyQuickTincture(c, 'unknown-formula')).toBe(c);
    });

    it('offers Takedown Expert, Just One More Thing and Strategic Repose as optional notes', () => {
        const c = { ...base(), feats: [feat('takedown-expert'), feat('just-one-more-thing'), feat('3geVePXUZELDVQZG')] };
        const ids = getInvestigatorSituationalModifiers(c).map(m => m.id);
        expect(ids).toEqual(['investigator:takedown-expert:nonlethal', 'investigator:just-one-more-thing']);
        expect(getOptionalRollModifiers(c, 'skill-deception').some(m => m.id === 'investigator:just-one-more-thing')).toBe(true);
        expect(getOptionalRollModifiers(c, 'attack').some(m => m.id === 'investigator:takedown-expert:nonlethal')).toBe(true);
        const strike = getStratagemStrikeModifiers(c, { name: 'Dagger', traits: ['agile', 'finesse'], range: null });
        expect(strike.some(m => m.id === 'investigator:strategic-repose' && m.degreeNote)).toBe(true);
    });
});

describe('Investigator formula book', () => {
    it('offers only common alchemical elixirs/tools: 1st level for the first two, up to the level afterwards', () => {
        const c = base();
        const opts = getInvestigatorFormulaOptions(c);
        expect(opts.length).toBeGreaterThan(0);
        expect(opts.every(i => i.level === 1 && i.rarity === 'common' && i.traits.includes('alchemical') && !i.traits.includes('bomb') && !i.traits.includes('poison'))).toBe(true);
        let ch = addInvestigatorFormula(c, opts[0].id);
        ch = addInvestigatorFormula(ch, getInvestigatorFormulaOptions(ch)[0].id);
        expect(getInvestigatorFormulas(ch)).toHaveLength(2);
        expect(ch.formulas).toHaveLength(2);
        const third = getInvestigatorFormulaOptions(ch);
        expect(third.some(i => i.level > 1)).toBe(true);
        expect(third.every(i => i.level <= 4)).toBe(true);
    });

    it('rejects bombs, poisons and unlisted items, and removes picks from the book', () => {
        const c = base();
        const bomb = getCraftingFormulaItems().find(i => i.traits.includes('alchemical') && i.traits.includes('bomb') && i.level === 1)!;
        expect(addInvestigatorFormula(c, bomb.id)).toBe(c);
        const pick = getInvestigatorFormulaOptions(c)[0].id;
        const added = addInvestigatorFormula(c, pick);
        const removed = removeInvestigatorFormula(added, pick);
        expect(removed.formulas).toEqual([]);
        expect(getInvestigatorFormulas(removed)).toEqual([]);
    });

    it('stops at the granted allowance', () => {
        let c = { ...base(), level: 1 };
        for (let i = 0; i < 4; i++) { const o = getInvestigatorFormulaOptions(c)[0]; c = addInvestigatorFormula(c, o.id); }
        expect(getInvestigatorFormulas(c)).toHaveLength(2);
    });
});
