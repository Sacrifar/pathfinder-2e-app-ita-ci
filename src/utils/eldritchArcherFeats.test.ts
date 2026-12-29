import { describe, it, expect } from 'vitest';
import { getEnchantingShotModifiers, getEnchantingShotDice } from './eldritchArcherFeats';
import type { Character } from '../types/character';

const ch = (featId?: string) => ({ level: 12, feats: featId ? [{ featId }] : [] } as unknown as Character);

describe('Enchanting Shot', () => {
    it('scales with the striking rune (max(2, weapon dice))', () => {
        const ctx = { character: ch(), weapon: { damage: '1d6' } };
        expect([undefined, 'striking', 'greaterStriking', 'majorStriking'].map(r => getEnchantingShotDice(r, ctx))).toEqual([2, 2, 3, 4]);
    });
    it('the automatic bonus progression counts (two dice from level 4, three from 12, four from 19), and a multi-die weapon gains none', () => {
        const abp = (level: number) => ({ character: { ...ch(), level, variantRules: { automaticBonusProgression: true } } as unknown as Character, weapon: { damage: '1d6' } });
        expect([3, 4, 12, 19].map(level => getEnchantingShotDice(undefined, abp(level)))).toEqual([2, 2, 3, 4]);
        expect(getEnchantingShotDice('greaterStriking', { character: ch(), weapon: { damage: '2d6' } })).toBe(2);
    });
    it('is a 2d6 tick for bow/crossbow only, by slug or _id', () => {
        const m = getEnchantingShotModifiers(ch('enchanting-shot'), { group: 'bow' });
        expect(m).toHaveLength(1);
        expect(m[0].dice).toBe('2d6');
        expect(getEnchantingShotModifiers(ch('m8iP2OCzit9WUrMD'), { group: 'crossbow', damage: '1d8' }, { strikingRune: 'greaterStriking' })[0].dice).toBe('3d6');
        expect(getEnchantingShotModifiers(ch('enchanting-shot'), { group: 'sword' })).toEqual([]);
        expect(getEnchantingShotModifiers(ch(), { group: 'bow' })).toEqual([]);
    });
});
