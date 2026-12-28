import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getMonkActionStrikeModifiers, applyMonkStrikeAlterations } from './monkStrikeAlterations';
import { getWeapons } from '../data/pf2e-loader';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier } from './optionalRollStore';

const monk = classes.find(c => c.name === 'Monk')!;
const feat = (name: string, level = 1): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (level: number, featName: string, on: boolean, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: monk.id, ancestryId: ancestries.find(a => a.name === 'Human')!.id, level, feats: [feat(featName, 1)],
        activeToggles: on ? [`stance:${featName.toLowerCase().replace(/ /g, '-')}`] : [], ...extra,
    } as Character);
const res = (c: Character, type: string) => c.resistances.filter(r => r.type === type && !r.conditional).map(r => r.value);
const buffs = (c: Character, selector: string) => c.buffs.filter(b => b.selector === selector).map(b => [b.bonus, b.type]);

describe('Monk stance effects (toggle on = applied)', () => {
    it('Ironblood Stance: resistance 2/3/4/5 to all damage', () => {
        expect(res(build(8, 'Ironblood Stance', true), 'all-damage')).toEqual([2]);
        expect(res(build(12, 'Ironblood Stance', true), 'all-damage')).toEqual([3]);
        expect(res(build(16, 'Ironblood Stance', true), 'all-damage')).toEqual([4]);
        expect(res(build(20, 'Ironblood Stance', true), 'all-damage')).toEqual([5]);
        expect(res(build(8, 'Ironblood Stance', false), 'all-damage')).toEqual([]);
    });

    it('Rain of Embers Stance: fire resistance half level', () => {
        expect(res(build(8, 'Rain of Embers Stance', true), 'fire')).toEqual([4]);
        expect(res(build(8, 'Rain of Embers Stance', false), 'fire')).toEqual([]);
    });

    it('Cobra Stance: +1 circumstance Fortitude and poison resistance', () => {
        const on = build(8, 'Cobra Stance', true);
        expect(buffs(on, 'fortitude')).toContainEqual([1, 'circumstance']);
        expect(res(on, 'poison')).toEqual([4]);
        expect(buffs(build(8, 'Cobra Stance', false), 'fortitude')).not.toContainEqual([1, 'circumstance']);
    });

    it('Jellyfish Stance: +2 circumstance Reflex', () => {
        expect(buffs(build(8, 'Jellyfish Stance', true), 'reflex')).toContainEqual([2, 'circumstance']);
        expect(buffs(build(8, 'Jellyfish Stance', false), 'reflex')).not.toContainEqual([2, 'circumstance']);
    });

    it('Stoked Flame Stance: Speed +5 (+Incredible Movement) only while on', () => {
        const off = build(5, 'Stoked Flame Stance', false).speed.land;
        const on = build(5, 'Stoked Flame Stance', true).speed.land;
        expect(on - off).toBe(5);
        expect(build(1, 'Stoked Flame Stance', true).speed.land - build(1, 'Stoked Flame Stance', false).speed.land).toBe(5);
    });

    it('Asp Stance: poison resistance half level', () => {
        expect(res(build(6, 'Asp Stance', true), 'poison')).toEqual([3]);
        expect(res(build(6, 'Asp Stance', false), 'poison')).toEqual([]);
    });

    it('Sense Ki: imprecise lifesense 30 ft', () => {
        const c = build(12, 'Sense Ki', false);
        expect(JSON.stringify(c.senses ?? c)).toContain('lifesense');
    });

    it('Cobra Envenom raises the Cobra Stance Fortitude bonus to +2', () => {
        const c = build(10, 'Cobra Stance', true, { feats: [feat('Cobra Stance', 4), feat('Cobra Envenom', 10)] });
        expect(Math.max(...c.buffs.filter(b => b.selector === 'fortitude' && b.type === 'circumstance').map(b => b.bonus))).toBe(2);
    });

    it('Blazing Talon Surge, Culvert Collapse and Dragon Roar, Wolf Drag are optional Strike modifiers while their stance is on', () => {
        const w = { id: 'stance-fire-talon', damage: '1d4', category: 'unarmed', group: 'brawling', traits: [] } as never;
        const surge = build(6, 'Blazing Talon Surge', true, { feats: [feat('Rain of Embers Stance'), feat('Blazing Talon Surge', 6)], activeToggles: ['stance:rain-of-embers-stance'] });
        // Persistent damage is taken at the end of the target's turns (Player Core, "Persistent Damage Rules"), so it is a reminder with the value, not dice in the roll
        const surgeMods = getMonkActionStrikeModifiers(surge, w);
        expect(surgeMods.map(m => [m.id, m.dice, m.undoubled])).toEqual([['monk-blazing-talon-surge', undefined, undefined]]);
        expect(surgeMods[0].bonus).toBe(0);
        // Lotto F1 (revisione): the critical hit rolls the 1d4 once and multiplies ×2 (Player Core «Doubling and Halving Damage»): it is a button of the Strike (persistentRoll), the note says ×2
        expect(surgeMods[0].degreeNote).toMatch(/1d4 persistent fire.*×2 on a critical hit/);
        expect(surgeMods[0].degreeNoteIt).toMatch(/1d4 danni persistenti da fuoco.*×2/);
        expect(surgeMods[0].persistentRoll).toEqual({ base: '1d4', multiplies: true, damageType: 'fire', criticalOnly: false, nonCriticalOnly: false });
        clearArmedModifiers();
        setArmedModifier(surgeMods[0], true);
        expect(applyArmedToFormula('damage', '1d4+2', [], undefined, false, undefined, false).formula).toBe('1d4+2');
        expect(applyArmedToFormula('damage', '1d4+2', [], undefined, true, undefined, false)).toMatchObject({ formula: '1d4+2', criticalExtra: '' });
        clearArmedModifiers();
        expect(getMonkActionStrikeModifiers({ ...surge, activeToggles: [] }, w)).toEqual([]);
        const roar = build(6, 'Dragon Roar', true, { feats: [feat('Dragon Stance'), feat('Dragon Roar', 6)], activeToggles: ['stance:dragon-stance'] });
        expect(getMonkActionStrikeModifiers(roar, w).map(m => [m.id, m.bonus])).toEqual([['monk-dragon-roar', 4]]);
        // Wolf Drag is the action itself: its toggle (in the situational panel) gives fatal d12 and the prone reminder; in the stance alone there is neither
        const dragStance = build(6, 'Wolf Drag', true, { feats: [feat('Wolf Stance'), feat('Wolf Drag', 6)], activeToggles: ['stance:wolf-stance'] });
        expect(getMonkActionStrikeModifiers(dragStance, { ...(w as object), id: 'stance-wolf-jaw' } as never).map(m => m.id)).toEqual([]);
        const drag = build(6, 'Wolf Drag', true, { feats: [feat('Wolf Stance'), feat('Wolf Drag', 6)], activeToggles: ['stance:wolf-stance', 'wolf-drag'] });
        expect(getMonkActionStrikeModifiers(drag, { ...(w as object), id: 'stance-wolf-jaw' } as never).map(m => m.id)).toEqual(['monk-wolf-drag']);
    });

    it('sf2: Culvert\'s Collapse is a reminder of 1d8 persistent bleed, never part of the roll total (persistent damage is taken at the end of the target\'s turns)', () => {
        const flooded = { id: 'stance-flooded-river', damage: '1d6', category: 'unarmed', group: 'brawling', traits: [] } as never;
        const c = build(6, "Culvert's Collapse", true, { feats: [feat('Flood Stance'), feat("Culvert's Collapse", 6)], activeToggles: ['stance:flood-stance'] });
        const mods = getMonkActionStrikeModifiers(c, flooded).filter(m => m.id === 'monk-culverts-collapse');
        expect(mods).toHaveLength(1);
        const [m] = mods;
        // no dice and no number: the roll cannot grow
        expect(m.dice).toBeUndefined();
        expect(m.bonus).toBe(0);
        expect(m.undoubled).toBeUndefined();
        // the note carries the computed value: 1d8 persistent bleed (×2 on a critical hit: rolled once, total multiplied), English and Italian
        expect(m.degreeNote).toMatch(/1d8/);
        expect(m.degreeNote).toMatch(/persistent bleed/i);
        expect(m.degreeNote).toMatch(/×2/);
        expect(m.degreeNoteIt).toMatch(/1d8/);
        expect(m.degreeNoteIt).toMatch(/danni persistenti da sanguinamento/i);
        // armed: the damage formula (normal hit and critical) is unchanged, the note shows in the roll label
        clearArmedModifiers();
        setArmedModifier(m, true);
        const normal = applyArmedToFormula('damage', '1d6+2', [], undefined, false, undefined, false);
        expect(normal.formula).toBe('1d6+2');
        expect(normal.criticalExtra).toBe('');
        expect(normal.labelSuffix).toContain('1d8');
        const crit = applyArmedToFormula('damage', '1d6+2', [], undefined, true, undefined, false);
        expect(crit.formula).toBe('1d6+2');
        expect(crit.criticalExtra).toBe('');
        clearArmedModifiers();
        // shown only when it applies: stance off, other Strike or feat missing -> nothing
        expect(getMonkActionStrikeModifiers({ ...c, activeToggles: [] }, flooded).some(x => x.id === 'monk-culverts-collapse')).toBe(false);
        expect(getMonkActionStrikeModifiers(c, { ...(flooded as object), id: 'stance-fire-talon' } as never).some(x => x.id === 'monk-culverts-collapse')).toBe(false);
    });

    it('Waterfowl Stance gives the monk trait to scimitars (with Monastic Weaponry)', () => {
        const scimitar = getWeapons().find(x => x.name === 'Scimitar')!;
        const base = { feats: [feat('Waterfowl Stance'), feat('Monastic Weaponry', 1)] };
        const on = build(2, 'Waterfowl Stance', true, { ...base, activeToggles: ['stance:waterfowl-stance'] });
        expect(applyMonkStrikeAlterations(scimitar, on).traits).toContain('monk');
        expect(applyMonkStrikeAlterations(scimitar, { ...on, activeToggles: [] }).traits).not.toContain('monk');
    });
});
