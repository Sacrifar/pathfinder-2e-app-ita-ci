import { describe, it, expect } from 'vitest';
import { getSpells } from '../data/pf2e-loader';
import { getDisplayedSpellDamage } from './spellDisplayDamage';
import { getAutoHeightenedSpellData } from './spellHeightening';

describe('getDisplayedSpellDamage', () => {
    const acid = () => getSpells().find(s => s.name === 'Acid Splash')!;
    it('auto-heightens cantrips with the character level (detail = row = roll)', () => {
        const spell = acid();
        const low = getDisplayedSpellDamage(spell, 1);
        const high = getDisplayedSpellDamage(spell, 11);
        expect(high).toBe(getAutoHeightenedSpellData(spell, 11).damage);
        expect(high).not.toBe(low);
    });
    it('uses the spell own damage when an explicit rank was chosen', () => {
        const spell = acid();
        expect(getDisplayedSpellDamage(spell, 11, 3)).toBe(spell.damage);
        expect(getDisplayedSpellDamage({ ...spell, heightenedLevel: 3 }, 11)).toBe(spell.damage);
    });
    it('leaves ranked non-focus spells untouched', () => {
        const spell = getSpells().find(s => s.rank === 3 && s.damage && !s.traits.includes('focus'))!;
        expect(getDisplayedSpellDamage(spell, 11)).toBe(spell.damage);
    });
});
