import { describe, it, expect, afterEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { generalPanelModifiers, getWeaponOptionalModifiers, isWeaponOnlyModifier } from './weaponOptionalModifiers';
import { listOptionalRollModifiers } from './situationalEffects';
import { recalculateCharacter } from './characterRecalculator';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier } from './optionalRollStore';

const feat = (name: string, level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
/** La Dedizione che ogni talento d'archetipo di queste prove richiede */
const DEDICATION: Record<string, string> = { 'Counterclockwork Focus': 'Shieldmarshal Dedication', 'Discerning Strike': 'Pathfinder Agent Dedication' };
const build = (level: number, featName: string): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    feats: [feat(DEDICATION[featName], 2), feat(featName, Math.min(level, 8))],
} as Character);
const weapon = (n: string) => getWeapons().find(w => w.name === n)!;

/** The damage formula the dice window builds after ticking every optional modifier of `source` on the weapon. */
const damage = (ch: Character, w: string, source: string, tick: boolean, ranged: boolean): string => {
    const mods = getWeaponOptionalModifiers(ch, weapon(w), undefined, undefined, 'k').filter(m => m.source === source && m.dice);
    expect(mods.length, `${source} offered on ${w}`).toBeGreaterThan(0);
    if (tick) mods.forEach(m => setArmedModifier(m, true));
    return applyArmedToFormula(ranged ? 'ranged-damage' : 'damage', '1d4+6', [], 'k').formula;
};

describe('optional dice reach the damage roll', () => {
    afterEach(() => clearArmedModifiers());

    it('Counterclockwork Focus: ticked 2d6 (3d6 from level 18) is in the Strike damage formula, unticked is not', () => {
        expect(damage(build(8, 'Counterclockwork Focus'), 'Flintlock Pistol', 'Counterclockwork Focus', true, true)).toBe('1d4+6+2d6');
        clearArmedModifiers();
        expect(damage(build(8, 'Counterclockwork Focus'), 'Flintlock Pistol', 'Counterclockwork Focus', false, true)).toBe('1d4+6');
        clearArmedModifiers();
        expect(damage(build(18, 'Counterclockwork Focus'), 'Flintlock Pistol', 'Counterclockwork Focus', true, true)).toBe('1d4+6+3d6');
    });

    it('Counterclockwork Focus: a weapon of another group (Longsword) gets no tick and the formula is unchanged', () => {
        const ch = build(8, 'Counterclockwork Focus');
        expect(getWeaponOptionalModifiers(ch, weapon('Longsword'), undefined, undefined, 'k').filter(m => m.source === 'Counterclockwork Focus')).toEqual([]);
        expect(applyArmedToFormula('damage', '1d8+6', [], 'k').formula).toBe('1d8+6');
    });

    it('group dice are weapon-only and do not appear at all in the general panel; plain damage dice do', () => {
        const all = listOptionalRollModifiers(build(8, 'Counterclockwork Focus')).filter(m => m.source === 'Counterclockwork Focus' && m.dice);
        expect(all.length).toBeGreaterThan(0);
        expect(all.every(m => isWeaponOnlyModifier(m))).toBe(true);
        // what the general panel lists after the filter
        expect(generalPanelModifiers(all)).toEqual([]);
        expect(generalPanelModifiers([{ selectors: ['damage'] }, ...all]).length).toBe(1);
        expect(isWeaponOnlyModifier({ selectors: ['damage'] })).toBe(false);
        expect(isWeaponOnlyModifier({ selectors: ['group-firearm-damage', 'damage'] })).toBe(false);
    });

    it('Discerning Strike: the ticked 1d6 is in the damage formula, unticked is not', () => {
        expect(damage(build(8, 'Discerning Strike'), 'Longsword', 'Discerning Strike', true, false)).toBe('1d4+6+1d6');
        clearArmedModifiers();
        expect(damage(build(8, 'Discerning Strike'), 'Longsword', 'Discerning Strike', false, false)).toBe('1d4+6');
    });
});
