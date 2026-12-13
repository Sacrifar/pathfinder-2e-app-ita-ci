import { describe, expect, it } from 'vitest';
import type { Character } from '../types/character';
import {
    getActiveFormulaPicks, getFormulaPicks, getFundamentalFormulas, getPropertyFormulaOptions, getPropertyFormulaSlots, setFormulaPick,
} from './runesmithFormulas';

const makeChar = (level: number, over: Partial<Character> = {}) =>
    ({ classId: 'runesmith', level, feats: [], ...over }) as unknown as Character;

describe('runesmith Runic Crafter formulas', () => {
    it('slot count', () => {
        expect([1, 3, 4, 5, 6, 10, 20].map(getPropertyFormulaSlots)).toEqual([0, 0, 1, 1, 2, 4, 9]);
    });
    it('fundamental formulas follow level and exclude mythic', () => {
        expect(getFundamentalFormulas(1)).toEqual([]);
        const names = getFundamentalFormulas(20).map(f => f.name);
        expect(names).toContain('+1 Potency Rune');
        expect(names.some(n => n.includes('Mythic'))).toBe(false);
        expect(getFundamentalFormulas(4).map(f => f.name)).toContain('Striking Rune');
        expect(getFundamentalFormulas(4).map(f => f.name)).not.toContain('Resilient Rune');
    });
    it('options are limited by level and have no duplicates', () => {
        const opts = getPropertyFormulaOptions(8);
        expect(opts.every(o => o.level <= 8)).toBe(true);
        expect(new Set(opts.map(o => o.key)).size).toBe(opts.length);
    });
    it('a rune no longer sold (Glamered armor rune) is not offered; a saved pick stays on the sheet, inactive', () => {
        const keys = getPropertyFormulaOptions(20).map(o => o.key);
        expect(keys).toContain('armor:raiment');
        expect(keys).not.toContain('armor:glamered');
        const saved = makeChar(20, { runesmithData: { formulaPicks: ['armor:glamered'] } } as unknown as Partial<Character>);
        expect([getFormulaPicks(saved), getActiveFormulaPicks(saved)]).toEqual([['armor:glamered'], []]);
    });
    it('picks: no duplicates, kept above current level', () => {
        const key = getPropertyFormulaOptions(20)[0].key;
        let c = setFormulaPick(makeChar(6), 0, key);
        expect(getFormulaPicks(c)).toEqual([key]);
        expect(setFormulaPick(c, 1, key)).toBe(c);
        const high = getPropertyFormulaOptions(20).find(o => o.level >= 8)!.key;
        c = setFormulaPick(c, 1, high);
        const down = { ...c, level: 4 } as Character;
        expect(getFormulaPicks(down)).toEqual([key, high]);
        expect(getActiveFormulaPicks(down)).toEqual([key]);
        expect(getFormulaPicks(setFormulaPick(c, 1, ''))).toEqual([key]);
    });
});
