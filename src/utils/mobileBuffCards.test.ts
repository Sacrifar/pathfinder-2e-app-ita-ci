import { describe, expect, it } from 'vitest';
import type { Buff } from '../types/character';
import { listMobileBuffCards } from './mobileBuffCards';

const buff = (over: Partial<Buff>): Buff => ({ id: 'b', name: 'B', bonus: 1, type: 'status', selector: 'ac', ...over });

describe('listMobileBuffCards', () => {
    it('hides a conditional bonus until its optional modifier is ticked', () => {
        const alloy = buff({ id: 'customPack:shield:0', name: 'Test-Alloy', source: 'customPack:Test-Alloy', condition: 'Contro creature magiche' });
        expect(listMobileBuffCards([alloy], [], [])).toEqual([]);
        const ticked = listMobileBuffCards([alloy], [], ['buff:customPack:shield:0']);
        expect(ticked).toHaveLength(1);
        // rebuilt by the recalculation from the material: no toggle, no ×
        expect(ticked[0].derived).toBe(true);
    });
    it('keeps unconditional custom buffs removable and listed even when paused', () => {
        const own = buff({ id: 'mine', name: 'Mine' });
        const paused = buff({ id: 'paused', name: 'Paused' });
        const cards = listMobileBuffCards([own], [paused], []);
        expect(cards.map(c => [c.buff.id, c.derived])).toEqual([['mine', false], ['paused', false]]);
    });
    it('keeps an applied custom-pack buff instance removable', () => {
        const applied = buff({ id: 'customPack:buff:abc:0', source: 'customPack:Benedizione' });
        expect(listMobileBuffCards([applied], [], [])[0].derived).toBe(false);
    });
    it('does not list buffs derived from feats, equipment or library effects', () => {
        const list = listMobileBuffCards([buff({ id: 'a', source: 'feat:x' }), buff({ id: 'b', source: 'equipment:y' }), buff({ id: 'c', source: 'effect:z' })], [], []);
        expect(list).toEqual([]);
    });
});
