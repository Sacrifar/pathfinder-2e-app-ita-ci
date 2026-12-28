import { describe, it, expect } from 'vitest';
import { hasEternalGuide, hasSpiritFamiliar, hasTrueChannelSpell } from './animistSimpleFeats';
import type { Character } from '../types/character';

const withFeat = (featId: string) => ({ feats: [{ featId }] }) as unknown as Character;

describe('animist feat detection (id o slug dopo migrateFeatIds)', () => {
    it('riconosce Eternal Guide per _id e per slug', () => {
        expect(hasEternalGuide(withFeat('7VTVnJFV6btUiG3b'))).toBe(true);
        expect(hasEternalGuide(withFeat('eternal-guide'))).toBe(true);
        expect(hasEternalGuide(withFeat('other'))).toBe(false);
    });
    it('B393: riconosce True Channel Spell per _id e per slug', () => {
        expect(hasTrueChannelSpell(withFeat('1Yo3FD5HKJpGbQFD'))).toBe(true);
        expect(hasTrueChannelSpell(withFeat('true-channel-spell'))).toBe(true);
        expect(hasTrueChannelSpell(withFeat('other'))).toBe(false);
    });
    it('riconosce Spirit Familiar per slug', () => {
        expect(hasSpiritFamiliar(withFeat('spirit-familiar'))).toBe(true);
        expect(hasSpiritFamiliar(withFeat('spirit-familiar-animist'))).toBe(true);
        expect(hasSpiritFamiliar(withFeat('8VvRnIQI2x9bmlmQ'))).toBe(true);
    });
});
