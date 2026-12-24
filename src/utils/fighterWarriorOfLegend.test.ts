import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, getFeats } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { buildClassWeaponProficiencies } from './classProficiency';
import { setSituationToggle } from './situationalToggles';
import { collectSituationalEffects } from './situationalEffects';
import { formatSelectors } from './selectorLabel';

const fighter = () => classes.find(c => c.name === 'Fighter')!.id;
const build = (level: number, extra: Partial<Character> = {}): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter(), level, ...extra } as Character);

describe('Warrior of Legend', () => {
    it('adds the cursed weakness (half level, min 1), Diehard, no heavy armor and both skills trained', () => {
        const c = build(7, { fighterWarriorOfLegend: 'slashing' });
        expect(c.weaknesses?.find(w => w.type === 'slashing')?.value).toBe(3);
        expect(build(1, { fighterWarriorOfLegend: 'piercing' }).weaknesses?.find(w => w.type === 'piercing')?.value).toBe(1);
        expect(c.feats?.some(f => f.featId === 'diehard')).toBe(true);
        expect(c.armorProficiencies?.some(p => p.category === 'heavy')).toBe(false);
        expect(c.armorProficiencies?.some(p => p.category === 'light')).toBe(true);
        for (const name of ['acrobatics', 'athletics']) expect(c.skills.find(s => s.name.toLowerCase() === name)?.proficiency).not.toBe('untrained');
    });
    it('a standard Fighter is untouched and removing the choice removes the effects', () => {
        const plain = build(7);
        expect(plain.weaknesses?.length ?? 0).toBe(0);
        expect(plain.feats?.some(f => f.featId === 'diehard')).toBeFalsy();
        expect(plain.armorProficiencies?.some(p => p.category === 'heavy')).toBe(true);
        const back = recalculateCharacter({ ...build(7, { fighterWarriorOfLegend: 'slashing' }), fighterWarriorOfLegend: undefined } as Character);
        expect(back.weaknesses?.length ?? 0).toBe(0);
        expect(back.feats?.some(f => f.featId === 'diehard')).toBeFalsy();
    });
    it('Weapon Mastery applies to spears and polearms only', () => {
        const c = build(5, { fighterWarriorOfLegend: 'bludgeoning', fighterWeaponGroup: 'sword' });
        const cats = buildClassWeaponProficiencies(c).map(e => e.category);
        expect(cats).toContain('group:spear');
        expect(cats).toContain('group:polearm');
        expect(cats).not.toContain('group:sword');
    });
    it('ignored for other classes', () => {
        const other = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Wizard')!.id, level: 4, fighterWarriorOfLegend: 'slashing' } as Character);
        expect(other.weaknesses?.length ?? 0).toBe(0);
    });
});

describe('Warrior of Legend: dedication and cursed damage', () => {
    it('grants the Dedication from level 2 and removes it when the choice goes', () => {
        const dedication = (c: Character) => c.feats?.some(f => f.featId === 'warrior-of-legend-dedication');
        expect(dedication(build(1, { fighterWarriorOfLegend: 'slashing' }))).toBeFalsy();
        const c = build(2, { fighterWarriorOfLegend: 'slashing' });
        expect(dedication(c)).toBe(true);
        expect(build(3, { feats: c.feats, fighterWarriorOfLegend: 'slashing' }).feats?.filter(f => f.featId === 'warrior-of-legend-dedication')).toHaveLength(1);
        expect(dedication(recalculateCharacter({ ...c, fighterWarriorOfLegend: undefined } as Character))).toBeFalsy();
    });
    it('lowering the level keeps the granted Dedication entry (builder mode), raising it back restores the same feats', () => {
        const high = build(11, { fighterWarriorOfLegend: 'slashing' });
        const low = recalculateCharacter({ ...high, level: 1 } as Character);
        expect(low.feats?.map(f => f.featId)).toEqual(high.feats?.map(f => f.featId));
        expect(low.feats?.some(f => f.featId === 'warrior-of-legend-dedication')).toBe(true);
        const back = recalculateCharacter({ ...low, level: 11 } as Character);
        expect(back.feats?.map(f => f.featId)).toEqual(high.feats?.map(f => f.featId));
    });
    it('replaces the feat already picked in the 2nd-level class slot', () => {
        const other = { featId: 'double-slice', level: 2, source: 'class', slotType: 'class', choices: [] };
        const c = build(2, { feats: [other], fighterWarriorOfLegend: 'slashing' } as Partial<Character>);
        const ids = c.feats?.filter(f => f.level === 2).map(f => f.featId);
        expect(ids).toEqual(['warrior-of-legend-dedication']);
    });
    it('cursed damage sets Doomed 2 without lowering a higher value', async () => {
        const { applyCursedDamageDoomed } = await import('./fighterWarriorOfLegend');
        const c = build(4, { fighterWarriorOfLegend: 'piercing' });
        expect(applyCursedDamageDoomed(c).conditions.find(x => x.id === 'doomed')?.value).toBe(2);
        const three = { ...c, conditions: [{ id: 'doomed', value: 3 }] } as Character;
        expect(applyCursedDamageDoomed(three).conditions[0].value).toBe(3);
        const one = { ...c, conditions: [{ id: 'doomed', value: 1 }] } as Character;
        expect(applyCursedDamageDoomed(one).conditions[0].value).toBe(2);
    });
});

describe('Dueling Parry', () => {
    it('toggle gives +2 circumstance to AC', () => {
        const f = getFeats().find(x => x.id === 'dueling-parry')!;
        const c = build(2, { feats: [{ featId: f.rawId || f.id, level: 2, source: 'class', choices: [] }] } as Partial<Character>);
        const on = recalculateCharacter(setSituationToggle(c, 'self:effect:dueling-parry', true));
        expect(on.buffs?.some(b => b.selector === 'ac' && b.bonus === 2 && b.type === 'circumstance')).toBe(true);
        expect(c.buffs?.some(b => b.selector === 'ac' && b.bonus === 2)).toBe(false);
    });
});

describe('Warrior of Legend: Doomed toggle label', () => {
    const doomedEffect = (c: Character) => collectSituationalEffects(c).groups
        .find(g => g.toggle === 'self:condition:doomed')?.effects.find(e => e.selectors?.includes('polearm-weapon-group-damage'));
    it('the damage equals the Doomed value, so the toggle shows no fake +0', () => {
        const c = build(11, { fighterWarriorOfLegend: 'slashing' });
        const off = doomedEffect(c);
        expect(off?.valueFromCondition).toBe('doomed');
        expect(off?.value).toBeUndefined();
        const on = doomedEffect(setSituationToggle(c, 'self:condition:doomed', true));
        expect(on?.value).toBe(1);
    });
    it('weapon group selectors are readable, not raw Foundry ids', () => {
        const dict: Record<string, string> = { 'situational.selector.weaponGroupDamage': 'Danni gruppo: {group}', 'situational.weaponGroup.polearm': 'Armi in asta' };
        expect(formatSelectors(['polearm-weapon-group-damage'], { t: k => dict[k] ?? k })).toBe('Danni gruppo: Armi in asta');
    });
});
