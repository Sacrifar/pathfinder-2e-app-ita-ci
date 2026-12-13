import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getInventorActionDamage } from './inventorActionDamage';

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat not found: ${name}`);
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (level: number, names: string[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Inventor')!.id, level, feats: names.map(n => feat(n, 2)) } as Character);
const find = (c: Character, name: string) => getInventorActionDamage(c).find(a => a.feat === name)!;
const dice = (a: { dice: string }[] | undefined) => (a ?? []).map(p => p.dice).join('+');

describe('Inventor action damage', () => {
    it('lists only owned feats', () => {
        expect(getInventorActionDamage(build(10, []))).toEqual([]);
        expect(getInventorActionDamage(build(10, ['Megavolt'])).map(a => a.feat)).toEqual(['Megavolt']);
    });
    it('Megavolt: max(3, level/2) d4, d12 unstable', () => {
        expect(dice(find(build(6, ['Megavolt']), 'Megavolt').normal)).toBe('3d4');
        const m = find(build(14, ['Megavolt']), 'Megavolt');
        expect([dice(m.normal), dice(m.unstable)]).toEqual(['7d4', '7d12']);
    });
    it('Searing Restoration: ceil(level/2) d10, Oil Fire: half level persistent', () => {
        expect(dice(find(build(5, ['Searing Restoration']), 'Searing Restoration').normal)).toBe('3d10');
        expect(dice(find(build(9, ['Oil Fire']), 'Oil Fire').normal)).toBe('4');
    });
    it('Guardian Lion Roar, Celestial Cacophony, Deep Freeze, Xidao scale with level', () => {
        expect(dice(find(build(8, ['Guardian Lion Roar']), 'Guardian Lion Roar').normal)).toBe('2d8');
        expect(dice(find(build(12, ['Guardian Lion Roar']), 'Guardian Lion Roar').normal)).toBe('4d8');
        const c = find(build(12, ['Celestial Cacophony']), 'Celestial Cacophony');
        expect([dice(c.normal), dice(c.unstable)]).toEqual(['3d4+3d4', '3d8+3d8']);
        const d = find(build(12, ['Deep Freeze']), 'Deep Freeze');
        expect([dice(d.normal), dice(d.unstable)]).toEqual(['12', '24']);
        expect(dice(find(build(8, ['Xidao Sea Mine Drop']), 'Xidao Sea Mine Drop').normal)).toBe('4d4+1d4');
    });
    it('Electrify Armor 1d4, Negate Damage 15 / 50', () => {
        expect(dice(find(build(10, ['Electrify Armor']), 'Electrify Armor').normal)).toBe('1d4');
        const n = find(build(18, ['Negate Damage']), 'Negate Damage');
        expect([dice(n.normal), dice(n.unstable)]).toEqual(['15', '50']);
    });
});
