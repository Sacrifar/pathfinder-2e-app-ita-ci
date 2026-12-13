import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import { fadeAllTracedRunes, getRuneInvocationNumbers, getTracedRunes, removeTracedRune, traceRune } from './runesmithTrace';

const mk = (level: number, data: Character['runesmithData']) => ({
    classId: '5RK0O6eiijmC7NmA', level, classKeyAbility: 'int', feats: [], runesmithData: data,
    abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
    abilityBoosts: { ancestry: [], background: [], class: 'int', free: [], levelUp: {} },
}) as unknown as Character;

describe('Runesmith traced runes', () => {
    const base = mk(5, { repertoire: [{ name: 'Atryl, Rune of Fire', level: 1 }, { name: 'Lyskel, Rune of Frost', level: 1 }], etched: ['Atryl, Rune of Fire'], tattoo: 'Lyskel, Rune of Frost' });
    it('traces only etched or tattoo runes, once', () => {
        expect(traceRune(base, 'Zohk, Rune of Homecoming')).toBe(base);
        const t1 = traceRune(base, 'Atryl, Rune of Fire');
        expect(getTracedRunes(t1)).toEqual(['Atryl, Rune of Fire']);
        expect(traceRune(t1, 'Atryl, Rune of Fire')).toBe(t1);
        expect(getTracedRunes(traceRune(t1, 'Lyskel, Rune of Frost'))).toHaveLength(2);
    });
    it('invoking or fading removes them', () => {
        const t = traceRune(traceRune(base, 'Atryl, Rune of Fire'), 'Lyskel, Rune of Frost');
        expect(getTracedRunes(removeTracedRune(t, 'Atryl, Rune of Fire'))).toEqual(['Lyskel, Rune of Frost']);
        expect(getTracedRunes(fadeAllTracedRunes(t))).toEqual([]);
    });
    it('invocation damage grows by one die every 2 levels', () => {
        expect(getRuneInvocationNumbers(mk(1, undefined), 'Atryl, Rune of Fire')?.dice).toBe('1d8');
        expect(getRuneInvocationNumbers(mk(5, undefined), 'Atryl, Rune of Fire')).toMatchObject({ dice: '3d8', type: 'fire', save: 'fortitude' });
        expect(getRuneInvocationNumbers(mk(5, undefined), 'Zohk, Rune of Homecoming')).toBeUndefined();
    });
});
