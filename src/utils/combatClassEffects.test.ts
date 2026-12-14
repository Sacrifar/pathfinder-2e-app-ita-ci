import { describe, expect, it } from 'vitest';
import type { Character } from '../types/character';
import {
    addRepertoireRune, etchRune, applyDiacritic, markDiacriticInvoked, isDiacriticLockedOut,
    resetInvokedDiacritic, resetAllInvokedDiacritics, getInvokedDiacritics,
} from './runesmithRunes';
import {
    getDrainingStrikeMaxThralls, getDrainingStrikeDice, getBodyShieldInfo, canReclaimPowerReduceCondition,
    hasDrainingStrike, hasBodyShield,
} from './necromancerSimpleFeats';
import { getSwingTheCenserInfo } from './thaumaturgeImplement';

function makeChar(over: Partial<Character> = {}): Character {
    return {
        classId: '5RK0O6eiijmC7NmA', level: 9,
        abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
        classKeyAbility: 'int', feats: [], ...over,
    } as unknown as Character;
}

describe('runesmith invoked diacritic lockout', () => {
    const base = () => {
        let c = makeChar();
        c = addRepertoireRune(c, 'Thullax, Rune of Corrosion', 1);
        c = addRepertoireRune(c, 'Av-, Diacritic Rune of Succession', 5);
        c = etchRune(c, 'Thullax, Rune of Corrosion');
        return c;
    };
    it('locks out a unique diacritic after invoking and unlocks on reset', () => {
        let c = applyDiacritic(base(), 'Thullax, Rune of Corrosion', 'Av-, Diacritic Rune of Succession');
        expect(c.runesmithData!.diacritics).toEqual({ 'Thullax, Rune of Corrosion': 'Av-, Diacritic Rune of Succession' });
        c = markDiacriticInvoked(c, 'Av-, Diacritic Rune of Succession');
        expect(c.runesmithData!.diacritics).toEqual({});
        expect(isDiacriticLockedOut(c, 'Av-, Diacritic Rune of Succession')).toBe(true);
        // can't be applied again while locked out
        const again = applyDiacritic(c, 'Thullax, Rune of Corrosion', 'Av-, Diacritic Rune of Succession');
        expect(again.runesmithData!.diacritics).toEqual({});
        c = resetInvokedDiacritic(c, 'Av-, Diacritic Rune of Succession');
        expect(getInvokedDiacritics(c)).toEqual([]);
        const ok = applyDiacritic(c, 'Thullax, Rune of Corrosion', 'Av-, Diacritic Rune of Succession');
        expect(Object.keys(ok.runesmithData!.diacritics!)).toHaveLength(1);
    });
    it('rest resets all lockouts', () => {
        let c = applyDiacritic(base(), 'Thullax, Rune of Corrosion', 'Av-, Diacritic Rune of Succession');
        c = markDiacriticInvoked(c, 'Av-, Diacritic Rune of Succession');
        expect(getInvokedDiacritics(resetAllInvokedDiacritics(c))).toEqual([]);
    });
});

describe('necromancer combat feats', () => {
    it('Draining Strike thrall cap by level', () => {
        expect([2, 9, 10, 17, 18].map(getDrainingStrikeMaxThralls)).toEqual([1, 1, 2, 2, 3]);
        expect(getDrainingStrikeDice(10, 3)).toBe(2);
        expect(getDrainingStrikeDice(18, 3)).toBe(3);
    });
    it('Body Shield and Reclaim Power', () => {
        expect(getBodyShieldInfo(7)).toEqual({ acBonus: 2, resistance: 7 });
        expect(canReclaimPowerReduceCondition(2)).toBe(false);
        expect(canReclaimPowerReduceCondition(3)).toBe(true);
    });
    it('detects feats by raw id or slug', () => {
        const c = makeChar({ feats: [{ featId: '7dRLt7NO4AxziQ8T', level: 2 }, { featId: 'body-shield', level: 4 }] as Character['feats'] });
        expect(hasDrainingStrike(c)).toBe(true);
        expect(hasBodyShield(c)).toBe(true);
    });
});

describe('Swing the Censer', () => {
    it('requires the censer; frequency improves with Paragon', () => {
        const none = makeChar({ level: 5 });
        expect(getSwingTheCenserInfo(none).available).toBe(false);
        const c = makeChar({ level: 5, thaumaturgeImplements: { implements: ['censer'] } } as Partial<Character>);
        const info = getSwingTheCenserInfo(c);
        expect(info.available).toBe(true);
        expect(info.frequency).toBe('once-per-10-minutes');
        expect(getSwingTheCenserInfo({ ...c, level: 17 } as Character).frequency).toBe('once-per-round');
    });
});
