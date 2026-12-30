/**
 * Tratti dei Colpi dati da talenti sempre attivi (lotto C4, passo 3): regole Foundry `AdjustStrike` add traits senza predicato.
 * Numeri dal testo dei talenti: Celestial Strikes (Nephilim 13) holy + magical; Fiendish Strikes (13) unholy + magical; Quietus Strikes (Duskwalker 9) magical.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getStrikeTraits } from './championSanctification';

const build = (level: number, featName?: string): Character => {
    const f = featName ? getFeats().find(x => x.name === featName) : undefined;
    if (featName && !f) throw new Error(`feat ${featName} not found`);
    const feats = f ? [{ featId: f.rawId || f.id, level: Number(f.level), source: 'ancestry', slotType: 'ancestry' } as CharacterFeat] : [];
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats } as unknown as Character);
};
const traitsOf = (c: Character, weaponName: string): string[] => {
    const w = getWeapons().find(x => x.name === weaponName)!;
    return getStrikeTraits(w.traits, c, w);
};

describe('tratti dei Colpi dai talenti sempre attivi', () => {
    it('Celestial Strikes: holy e magical su ogni Colpo, dal livello del talento', () => {
        expect(traitsOf(build(13, 'Celestial Strikes'), 'Warhammer')).toEqual(expect.arrayContaining(['holy', 'magical']));
        expect(traitsOf(build(13, 'Celestial Strikes'), 'Longbow')).toEqual(expect.arrayContaining(['holy', 'magical']));
        const below = traitsOf(build(12, 'Celestial Strikes'), 'Warhammer');
        expect(below).not.toContain('holy');
        expect(below).not.toContain('magical');
    });

    it('Fiendish Strikes: unholy e magical, non holy', () => {
        const t = traitsOf(build(13, 'Fiendish Strikes'), 'Warhammer');
        expect(t).toEqual(expect.arrayContaining(['unholy', 'magical']));
        expect(t).not.toContain('holy');
    });

    it('Quietus Strikes: solo magical', () => {
        const t = traitsOf(build(9, 'Quietus Strikes'), 'Warhammer');
        expect(t).toContain('magical');
        expect(t).not.toContain('holy');
        expect(t).not.toContain('unholy');
    });

    it('senza il talento il tratto non compare e non si duplica se l\'arma lo ha gia\'', () => {
        expect(traitsOf(build(13), 'Warhammer')).not.toContain('magical');
        const w = getWeapons().find(x => x.name === 'Warhammer')!;
        const c = build(13, 'Celestial Strikes');
        const t = getStrikeTraits([...w.traits, 'magical'], c, w);
        expect(t.filter(x => x === 'magical')).toHaveLength(1);
    });
});
