import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getOptionalRollModifiers, listOptionalRollModifiers } from './situationalEffects';

// Vindicator Dedication (Ranger archetype, level 2): "If the target of the check is also a worshipper of your deity or is your hunted prey,
// you gain a +2 circumstance bonus to the check" (Coerce, Gather Information, Make an Impression, Request with Religion).
const ranger = classes.find(c => c.name === 'Ranger')!;
const dedication = (level: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === 'Vindicator Dedication')!;
    return { featId: f.rawId || f.id, level, source: 'class' };
};
const build = (level: number, feats: CharacterFeat[]): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: ranger.id, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats } as Character);

describe('Vindicator Dedication: +2 circumstance to Religion', () => {
    it('is an optional modifier on Religion, +2 circumstance, only for the social actions', () => {
        const c = build(2, [dedication(2)]);
        const mods = getOptionalRollModifiers(c, 'skill-religion');
        expect(mods).toHaveLength(1);
        expect(mods[0].bonus).toBe(2);
        expect(mods[0].bonusType).toBe('circumstance');
        expect(mods[0].source).toBe('Vindicator Dedication');
        // the player confirms the situation: the conditions are on the tick
        expect(mods[0].conditions.length).toBeGreaterThan(0);
    });
    it('is never part of the always-on totals', () => {
        const base = build(2, []);
        const withDed = build(2, [dedication(2)]);
        const religion = (c: Character) => c.skills.find(s => s.name.toLowerCase() === 'religion');
        expect(religion(withDed)).toEqual(religion(base));
        expect(withDed.buffs.filter(b => b.selector === ('skill-religion' as never))).toEqual([]);
    });
    it('is absent on other skills', () => {
        const c = build(2, [dedication(2)]);
        expect(getOptionalRollModifiers(c, 'skill-athletics')).toEqual([]);
        expect(getOptionalRollModifiers(c, 'perception')).toEqual([]);
    });
    it('is absent without the dedication', () => {
        expect(getOptionalRollModifiers(build(2, []), 'skill-religion')).toEqual([]);
    });
    it('Ranger with the Vindication edge: the granted dedication gives the tick from level 2, not at level 1', () => {
        const edge = (level: number) => recalculateCharacter({ ...createEmptyCharacter(), classId: ranger.id, level, classSpecializationId: 'edge_vindication' } as Character);
        expect(getOptionalRollModifiers(edge(1), 'skill-religion')).toEqual([]);
        const l2 = getOptionalRollModifiers(edge(2), 'skill-religion');
        expect(l2.map(m => [m.bonus, m.bonusType])).toEqual([[2, 'circumstance']]);
        expect(getOptionalRollModifiers(edge(8), 'skill-religion')).toHaveLength(1);
    });
    it('is absent while the dedication was taken above the current level (builder invariant), back at its level', () => {
        const high = build(6, [dedication(6)]);
        expect(getOptionalRollModifiers(high, 'skill-religion')).toHaveLength(1);
        const down = recalculateCharacter({ ...high, level: 4 });
        expect(down.feats).toHaveLength(1);
        expect(getOptionalRollModifiers(down, 'skill-religion')).toEqual([]);
        expect(listOptionalRollModifiers(down).filter(m => m.source === 'Vindicator Dedication')).toEqual([]);
    });
});
