import { describe, it, expect } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { getGrantedUnarmedStrikes } from './grantedUnarmedStrikes';
import { hasWitchsArmaments, hasWitchsArmamentType, hasWildWitchsArmaments, getFocusAfterRefocus, getWildNailsDamage } from './witchSimpleFeats';
import { listOptionalRollModifiers } from './situationalEffects';
import type { Character } from '../types';

function feat(slug: string, level: number, choice?: string) {
    const f = getFeats().find(x => x.id === slug)!;
    return { featId: f.rawId || f.id, level, ...(choice ? { choices: [choice], choiceMap: { 'witchs-armaments': choice } } : {}) };
}
function witch(level: number, feats: unknown[]): Character {
    return { classId: getClassIdByName('Witch') ?? '', level, feats, abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 } } as unknown as Character;
}

describe('Witch armaments strikes', () => {
    it("Witch's Armaments: Living Hair 1d4 bludgeoning, named Hair", () => {
        const s = getGrantedUnarmedStrikes(witch(1, [feat("witch's-armaments", 1, 'hair')]));
        expect(s.map(w => [w.name, w.damage, w.damageType])).toEqual([['Hair', '1d4', 'bludgeoning']]);
    });
    it('Deadly Hair: 1d6 and grapple; Wild Witch quills: 1d4 piercing, 15 ft, dart group', () => {
        const s = getGrantedUnarmedStrikes(witch(6, [feat("witch's-armaments", 1, 'hair'), feat("wild-witch's-armaments", 6), feat("syu-tak-nwa's-deadly-hair", 6)]));
        expect(s.find(w => w.name === 'Hair')).toMatchObject({ damage: '1d6' });
        expect(s.find(w => w.name === 'Hair')!.traits).toContain('grapple');
        expect(s.find(w => w.name === 'Quills')).toMatchObject({ damage: '1d4', damageType: 'piercing', range: 15, group: 'dart' });
    });
    it('quills need Living Hair and the Wild feat', () => {
        expect(getGrantedUnarmedStrikes(witch(6, [feat("witch's-armaments", 1, 'nails'), feat("wild-witch's-armaments", 6)])).map(w => w.name)).toEqual(['Nails']);
    });
    it('i detector riconoscono i talenti con apostrofo (slug e rawId)', () => {
        const ch = witch(6, [feat("witch's-armaments", 1, 'hair'), feat("wild-witch's-armaments", 6)]);
        expect(hasWitchsArmaments(ch)).toBe(true);
        expect(hasWitchsArmamentType(ch, 'hair')).toBe(true);
        expect(hasWildWitchsArmaments(ch)).toBe(true);
        expect(hasWitchsArmaments(witch(6, []))).toBe(false);
    });
    it('Hex Focus: il Refocus riempie la riserva, altrimenti +1', () => {
        const plain = witch(12, []);
        const hf = witch(12, [feat('hex-focus', 12)]);
        expect(getFocusAfterRefocus(plain, 0, 3)).toBe(1);
        expect(getFocusAfterRefocus(hf, 0, 3)).toBe(3);
        expect(getFocusAfterRefocus({ ...hf, level: 11 }, 0, 3)).toBe(1);
    });
    it('Wild nails: modificatore opzionale di mezzo livello sul danno, solo con unghie', () => {
        const ch = witch(8, [feat("witch's-armaments", 1, 'nails'), feat("wild-witch's-armaments", 6)]);
        expect(getWildNailsDamage(ch)).toBe(4);
        expect(listOptionalRollModifiers(ch).find(m => m.id === 'witch:wild-nails')).toMatchObject({ bonus: 4, selectors: ['damage'] });
        expect(getWildNailsDamage(witch(8, [feat("witch's-armaments", 1, 'hair'), feat("wild-witch's-armaments", 6)]))).toBe(0);
    });
});
