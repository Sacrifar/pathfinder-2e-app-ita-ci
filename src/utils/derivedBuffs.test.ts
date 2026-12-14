import { describe, expect, it } from 'vitest';
import { isListedBuff } from './derivedBuffs';
import { listMobileBuffCards } from './mobileBuffCards';
import type { Buff } from '../types/character';

const buff = (id: string, source?: string): Buff => ({ id, source, selector: 'ac', type: 'status', bonus: 1 } as unknown as Buff);

describe('isListedBuff: filtro dei buff derivati', () => {
    it.each(['feat:power-attack', 'equipment:shield', 'effect:Bless'])('nasconde la sorgente %s', source => {
        expect(isListedBuff({ source })).toBe(false);
    });

    it.each([undefined, '', 'custom:x', 'customPack:buff:1', 'ikon', 'features:x'])('mostra la sorgente %s', source => {
        expect(isListedBuff({ source })).toBe(true);
    });

    it('le carte mobili usano lo stesso filtro', () => {
        const all = [buff('a', 'feat:x'), buff('b', 'equipment:y'), buff('c', 'effect:z'), buff('d'), buff('e', 'custom:q')];
        expect(listMobileBuffCards(all, [], []).map(c => c.buff.id)).toEqual(all.filter(isListedBuff).map(b => b.id));
        expect(listMobileBuffCards(all, [], []).map(c => c.buff.id)).toEqual(['d', 'e']);
    });
});
