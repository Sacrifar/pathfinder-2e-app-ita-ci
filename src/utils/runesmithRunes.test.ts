import { describe, expect, it } from 'vitest';
import type { Character } from '../types/character';
import { getClassProgression } from '../data/classProgressions';
import {
    addRepertoireRune, etchRune, getMaxEtchedRunes, getRepertoireSize, getRuneCounteractRank,
    getRuneDC, getRunicOptimizationDamage, setTattooInvoked,
} from './runesmithRunes';

function makeChar(over: Partial<Character> = {}): Character {
    return {
        classId: '5RK0O6eiijmC7NmA',
        level: 1,
        abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
        abilityBoosts: { ancestry: [], background: [], class: 'int', free: [], levelUp: {} },
        classKeyAbility: 'int',
        feats: [],
        ...over,
    } as unknown as Character;
}

describe('runesmith progression ranks', () => {
    const p = getClassProgression('5RK0O6eiijmC7NmA');
    const at = (arr: number[], lvl: number) => arr[lvl - 1];
    it('saves and perception', () => {
        expect(at(p.savingThrows!.fortitude, 1)).toBe(2);
        expect(at(p.savingThrows!.fortitude, 11)).toBe(3);
        expect(at(p.savingThrows!.reflex, 6)).toBe(1);
        expect(at(p.savingThrows!.reflex, 7)).toBe(2);
        expect(at(p.savingThrows!.will, 1)).toBe(2);
        expect(at(p.perception!, 12)).toBe(1);
        expect(at(p.perception!, 13)).toBe(2);
    });
    it('weapons, armor and class DC', () => {
        expect(at(p.weaponProficiencies.martial, 4)).toBe(1);
        expect(at(p.weaponProficiencies.martial, 5)).toBe(2);
        expect(at(p.weaponProficiencies.martial, 13)).toBe(3);
        expect(at(p.armorProficiencies.heavy, 20)).toBe(0);
        expect(at(p.armorProficiencies.medium, 13)).toBe(2);
        expect(at(p.armorProficiencies.light, 19)).toBe(3);
        expect([1, 7, 15, 19].map(l => at(p.classDC!, l))).toEqual([1, 2, 3, 4]);
        expect(p.hitPointsPerLevel).toBe(8);
    });
});

describe('runes by level', () => {
    it('repertoire size and etched limit follow the class table', () => {
        expect([1, 4, 5, 8, 9, 13, 17, 20].map(l => getRepertoireSize(l))).toEqual([4, 4, 6, 6, 8, 10, 12, 12]);
        expect([1, 4, 5, 9, 13, 17, 20].map(getMaxEtchedRunes)).toEqual([2, 2, 3, 4, 5, 6, 6]);
    });
    it('feats extend the repertoire', () => {
        const c = makeChar({ level: 12, feats: [{ featId: 'expanded-glossary', level: 12, source: 'class' }] as Character['feats'] });
        expect(getRepertoireSize(12, c)).toBe(8 + 2);
    });
    it('rune counteract rank is half level rounded up', () => {
        expect(getRuneCounteractRank(5)).toBe(3);
    });
    it('oldest etched rune fades over the maximum', () => {
        let c = makeChar();
        for (const n of ['A', 'B', 'C']) c = addRepertoireRune(c, n, 1);
        for (const n of ['A', 'B', 'C']) c = etchRune(c, n);
        expect(c.runesmithData!.etched).toEqual(['B', 'C']);
    });
    it('repertoire is capped', () => {
        let c = makeChar();
        for (const n of ['A', 'B', 'C', 'D', 'E']) c = addRepertoireRune(c, n, 1);
        expect(c.runesmithData!.repertoire).toHaveLength(4);
    });
});

describe('rune DC', () => {
    it('is 10 + Int mod + level + rank bonus (class DC)', () => {
        expect(getRuneDC(makeChar({ level: 1, classDCProficiency: 'trained' } as Partial<Character>))).toBe(10 + 4 + 1 + 2);
        expect(getRuneDC(makeChar({ level: 7, classDCProficiency: 'expert' } as Partial<Character>))).toBe(10 + 4 + 7 + 4);
    });
    it('Frightened 1 lowers the rune DC by 1 (Stupefied 1 too, Clumsy 1 does not on an Int DC)', () => {
        const base = { level: 1, classDCProficiency: 'trained' } as Partial<Character>;
        expect(getRuneDC(makeChar({ ...base, conditions: [{ id: 'frightened', value: 1 }] } as Partial<Character>))).toBe(10 + 4 + 1 + 2 - 1);
        expect(getRuneDC(makeChar({ ...base, conditions: [{ id: 'stupefied', value: 1 }] } as Partial<Character>))).toBe(10 + 4 + 1 + 2 - 1);
        expect(getRuneDC(makeChar({ ...base, conditions: [{ id: 'clumsy', value: 1 }] } as Partial<Character>))).toBe(10 + 4 + 1 + 2);
    });
    it('runic optimization damage', () => {
        expect(getRunicOptimizationDamage(6, 3)).toBe(0);
        expect([1, 2, 3].map(r => getRunicOptimizationDamage(7, r))).toEqual([2, 3, 4]);
        expect([1, 2, 3].map(r => getRunicOptimizationDamage(15, r))).toEqual([4, 6, 8]);
    });
});

describe('rune catalogue', () => {
    it('has 44 runes with the expected level distribution', async () => {
        const { RUNESMITH_RUNES, getRunesAvailableAtLevel, findRune } = await import('../data/runesmithRunes');
        const count = (l: number) => RUNESMITH_RUNES.filter(r => r.level === l).length;
        expect([1, 5, 9, 13, 17].map(count)).toEqual([16, 8, 12, 4, 4]);
        expect(new Set(RUNESMITH_RUNES.map(r => r.id)).size).toBe(44);
        expect(RUNESMITH_RUNES.filter(r => r.diacritic)).toHaveLength(12);
        expect(getRunesAvailableAtLevel(4)).toHaveLength(16);
        expect(findRune('ATRYL')?.name).toMatch(/Fire/);
    });
    it('adds catalogue runes respecting level, keeps free-text legacy entries', async () => {
        const { addCatalogRune } = await import('./runesmithRunes');
        let c = makeChar({ level: 1 });
        c = addCatalogRune(c, 'ur'); // level 5 rune at level 1: refused
        expect(c.runesmithData).toBeUndefined();
        c = addCatalogRune(c, 'atryl');
        expect(c.runesmithData!.repertoire[0].level).toBe(1);
        const legacy = makeChar({ runesmithData: { repertoire: [{ name: 'My custom rune', level: 1 }], etched: [] } });
        expect(etchRune(legacy, 'My custom rune').runesmithData!.etched).toEqual(['My custom rune']);
    });
});

describe('diacritics', () => {
    it('apply to an etched base rune without using a slot, prune with the base', async () => {
        const { applyDiacritic, removeEtchedRune } = await import('./runesmithRunes');
        let c = makeChar({ level: 5 });
        for (const n of ['Atryl, Rune of Fire', 'Lyskel, Rune of Frost', 'En-, Diacritic Rune of Expansion', 'Per-, Diacritic Rune of Continuum']) c = addRepertoireRune(c, n, 1);
        c = etchRune(c, 'En-, Diacritic Rune of Expansion'); // refused: diacritics aren't etched alone
        expect(c.runesmithData!.etched).toEqual([]);
        c = etchRune(etchRune(c, 'Atryl, Rune of Fire'), 'Lyskel, Rune of Frost');
        c = applyDiacritic(c, 'Atryl, Rune of Fire', 'En-, Diacritic Rune of Expansion');
        expect(c.runesmithData!.etched).toHaveLength(2);
        expect(c.runesmithData!.diacritics).toEqual({ 'Atryl, Rune of Fire': 'En-, Diacritic Rune of Expansion' });
        // unique diacritic moves instead of duplicating
        c = applyDiacritic(c, 'Atryl, Rune of Fire', 'Per-, Diacritic Rune of Continuum');
        c = applyDiacritic(c, 'Lyskel, Rune of Frost', 'Per-, Diacritic Rune of Continuum');
        expect(c.runesmithData!.diacritics).toEqual({ 'Lyskel, Rune of Frost': 'Per-, Diacritic Rune of Continuum' });
        c = removeEtchedRune(c, 'Lyskel, Rune of Frost');
        expect(c.runesmithData!.diacritics).toEqual({});
    });
    it('level 2-4 repertoire/etched stay at 4/2', () => {
        expect([2, 3, 4].map(l => [getRepertoireSize(l), getMaxEtchedRunes(l)])).toEqual([[4, 2], [4, 2], [4, 2]]);
    });
});

describe('Living Lexicon: one rune of any level', () => {
    it('allows a single rune above the level cap only with the feat', () => {
        const without = addRepertoireRune(makeChar({ level: 5 }), 'Custom Big Rune', 10);
        expect(without.runesmithData!.repertoire[0].level).toBe(5);
        const withFeat = makeChar({ level: 5, feats: [{ featId: 'living-lexicon', level: 5 } as never] });
        const one = addRepertoireRune(withFeat, 'Custom Big Rune', 10);
        expect(one.runesmithData!.repertoire[0].level).toBe(10);
        const two = addRepertoireRune(one, 'Second Big Rune', 10);
        expect(two.runesmithData!.repertoire[1].level).toBe(5);
    });
});

describe('Runic Tattoo invoked state', () => {
    it('toggles only when a tattoo exists', () => {
        const none = makeChar();
        expect(setTattooInvoked(none, true)).toBe(none);
        const c = makeChar({ runesmithData: { repertoire: [{ name: 'Atryl, Rune of Fire', level: 1 }], etched: [], tattoo: 'Atryl, Rune of Fire' } });
        const on = setTattooInvoked(c, true);
        expect(on.runesmithData!.tattooInvoked).toBe(true);
        expect(setTattooInvoked(on, false).runesmithData!.tattooInvoked).toBeUndefined();
    });
});

describe('Living Lexicon swap', () => {
    it('swaps a same-level rune once per day', async () => {
        const { RUNESMITH_RUNES } = await import('../data/runesmithRunes');
        const { swapLexiconRune, canSwapLexiconRune, resetLexiconSwap } = await import('./runesmithRunes');
        const a = RUNESMITH_RUNES[0];
        const b = RUNESMITH_RUNES.find(r => r.level === a.level && r.name !== a.name)!;
        const c = makeChar({
            level: 5,
            feats: [{ featId: 'living-lexicon', level: 1 }] as unknown as Character['feats'],
            runesmithData: { repertoire: [{ name: a.name, level: a.level }], etched: [] },
        });
        expect(canSwapLexiconRune(c)).toBe(true);
        const s = swapLexiconRune(c, a.name, b.id);
        expect(s.runesmithData!.repertoire).toEqual([{ name: b.name, level: a.level }]);
        expect(canSwapLexiconRune(s)).toBe(false);
        expect(swapLexiconRune(s, b.name, a.id)).toBe(s);
        expect(canSwapLexiconRune(resetLexiconSwap(s))).toBe(true);
        const other = RUNESMITH_RUNES.find(r => r.level !== a.level)!;
        expect(swapLexiconRune(c, a.name, other.id)).toBe(c);
    });
});
