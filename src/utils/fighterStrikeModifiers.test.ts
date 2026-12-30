import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, getFeats } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getFighterStrikeModifiers, getWeaponDamageDiceCount } from './fighterStrikeModifiers';

const build = (slugs: string[], level = 12): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level,
        feats: slugs.map(s => { const f = getFeats().find(x => x.id === s)!; return { featId: f.rawId || f.id, level: f.level, source: 'class', choices: [] }; }),
    } as Partial<Character> as Character);

const sword = { damage: '1d8', traits: ['two-hand-d12'], range: null };
const bow = { damage: '1d8', traits: [], range: 100 };
const longbow = { damage: '1d8', traits: ['volley-30'], range: 100 };
const dagger = { damage: '1d4', traits: ['agile'], range: null };

describe('fighterStrikeModifiers', () => {
    it('counts weapon dice with the striking rune', () => {
        const c = build([]);
        expect(getWeaponDamageDiceCount(c, sword)).toBe(1);
        expect(getWeaponDamageDiceCount(c, sword, { strikingRune: 'greaterStriking' } as never)).toBe(3);
    });
    it('Advantageous Assault: weapon dice, +2 with two hands', () => {
        const m = getFighterStrikeModifiers(build(['advantageous-assault']), sword, { strikingRune: 'striking' } as never);
        expect(m.map(x => x.bonus)).toEqual([2, 4]);
    });
    it('Fearsome Brute: double the frightened value, triple at master Intimidation', () => {
        const c = build(['fearsome-brute']);
        expect(getFighterStrikeModifiers(c, sword).map(x => x.bonus)).toEqual([2, 4, 6, 8]);
        const master = { ...c, skills: c.skills.map(k => k.name.toLowerCase() === 'intimidation' ? { ...k, proficiency: 'master' } : k) } as Character;
        expect(getFighterStrikeModifiers(master, sword).map(x => x.bonus)).toEqual([3, 6, 9, 12]);
    });
    it('Dual-Handed Assault: ONE tick; two-hand weapon = the trait\'s die + circumstance bonus = dice; other melee weapon = one die step, no bonus', () => {
        const c = build(['dual-handed-assault']);
        const two = getFighterStrikeModifiers(c, sword);
        expect(two.map(x => [x.bonus, x.bonusType, x.dieChange])).toEqual([[1, 'circumstance', { size: 'd12' }]]);
        expect(getFighterStrikeModifiers(c, dagger).map(x => [x.bonus, x.dieChange])).toEqual([[0, { step: 1 }]]);
        // never on a ranged weapon or when the weapon is held in two hands
        expect(getFighterStrikeModifiers(c, bow as never)).toEqual([]);
        expect(getFighterStrikeModifiers(c, sword, undefined, { hands: 2 })).toEqual([]);
        // a die the weapon already increased (Deadly Simplicity, an innovation) takes no second step
        expect(getFighterStrikeModifiers(c, { ...dagger, damage: '1d6' }, undefined, { catalogDamage: '1d4' })).toEqual([]);
    });
    it('Point Blank Stance: +2 damage only while active and for ranged non-volley weapons', () => {
        const c = { ...build(['point-blank-stance']), activeFighterStance: 'point-blank-stance' } as Character;
        expect(getFighterStrikeModifiers(c, bow as never).map(x => x.bonus)).toEqual([2]);
        expect(getFighterStrikeModifiers(c, longbow as never)).toEqual([]);
        expect(getFighterStrikeModifiers(c, sword as never)).toEqual([]);
        expect(getFighterStrikeModifiers(build(['point-blank-stance']), bow as never)).toEqual([]);
        // la posizione salvata senza il talento non conta (01-07)
        expect(getFighterStrikeModifiers({ ...build([]), activeFighterStance: 'point-blank-stance' } as Character, bow as never)).toEqual([]);
    });
    it('Triple Shot and Multishot Stance adjust the Double Shot penalty', () => {
        const c = { ...build(['triple-shot', 'multishot-stance'], 16), activeFighterStance: 'multishot-stance' } as Character;
        const m = getFighterStrikeModifiers(c, bow as never).filter(x => x.selectors.includes('ranged-attack'));
        expect(m.map(x => [x.id, x.bonus])).toEqual([['fighter:triple-shot', -2], ['fighter:multishot-stance:2', 1], ['fighter:multishot-stance:3', 2]]);
        expect(getFighterStrikeModifiers(c, sword as never).filter(x => x.selectors.includes('ranged-attack'))).toEqual([]);
    });
    it('offers nothing without the feats', () => {
        expect(getFighterStrikeModifiers(build([]), sword)).toEqual([]);
    });
});

describe('fighterStrikeModifiers: Vicious Swing, Brutal Finish, Savage Critical, Agile Grace', () => {
    it('Vicious Swing: extra weapon dice by level, melee only', () => {
        const dice = (lvl: number) => getFighterStrikeModifiers(build(['vicious-swing'], lvl), sword).find(m => m.id === 'fighter:vicious-swing')?.dice;
        expect([dice(8), dice(10), dice(18)]).toEqual(['1d8', '2d8', '3d8']);
        expect(getFighterStrikeModifiers(build(['vicious-swing'], 10), bow)).toEqual([]);
    });
    it('Brutal Finish: 1 die, 2 from level 18, melee only', () => {
        const dice = (lvl: number) => getFighterStrikeModifiers(build(['brutal-finish'], lvl), sword).find(m => m.id === 'fighter:brutal-finish')?.dice;
        expect([dice(12), dice(18)]).toEqual(['1d8', '2d8']);
        expect(getFighterStrikeModifiers(build(['brutal-finish'], 12), bow)).toEqual([]);
    });
    it('Savage Critical: no longer a note here (L-K16-3b-3): the weapon card offers the real degree rule once (attackRollDegree.test.ts)', () => {
        expect(getFighterStrikeModifiers(build(['savage-critical'], 18), sword).find(x => x.id === 'fighter:savage-critical')).toBeUndefined();
    });
});

describe('Disarming Stance', () => {
    it('+1 circumstance to Athletics (Disarm) as an optional modifier while the stance is active', async () => {
        const { getFighterRollModifiers } = await import('./fighterStrikeModifiers');
        const { getOptionalRollModifiers } = await import('./situationalEffects');
        const c = build(['disarming-stance'], 6);
        expect(getFighterRollModifiers(c)).toEqual([]);
        const active = { ...c, activeFighterStance: 'disarming-stance' } as Character;
        const mods = getOptionalRollModifiers(active, 'skill-athletics').filter(m => m.id === 'fighter:disarming-stance');
        expect(mods).toHaveLength(1);
        expect(mods[0]).toMatchObject({ bonus: 1, bonusType: 'circumstance', conditions: ['action:disarm'] });
    });
});

describe('Disarming Twist', () => {
    it('+1 circumstance to the attack roll of a melee Strike only in Disarming Stance', () => {
        const c = build(['disarming-twist', 'disarming-stance'], 10);
        expect(getFighterStrikeModifiers(c, sword).some(m => m.id === 'fighter:disarming-twist')).toBe(false);
        const active = { ...c, activeFighterStance: 'disarming-stance' } as Character;
        expect(getFighterStrikeModifiers(active, sword).find(m => m.id === 'fighter:disarming-twist')).toMatchObject({ bonus: 1, bonusType: 'circumstance', selectors: ['attack'] });
        expect(getFighterStrikeModifiers(active, bow).some(m => m.id === 'fighter:disarming-twist')).toBe(false);
    });
});

describe('fighterStrikeModifiers: Lunge, Dazing Blow, Overwhelming Blow', () => {
    it('Affondo aggiunge 5 piedi alla portata di Jotun o alla portata numerica', () => {
        const c = build(['lunge', "jotun's-heart"], 17);
        const note = (traits: string[]) => getFighterStrikeModifiers(c, { ...sword, traits }).find(m => m.id === 'fighter:lunge')!;
        expect(note([]).degreeNote).toBe('reach 15 ft for this Strike');
        expect(note(['reach']).degreeNoteIt).toBe('portata 6 m per questo Colpo');
        expect(note(['reach-20']).degreeNote).toBe('reach 25 ft for this Strike');
        expect(note(['reach-0']).degreeNote).toBe('reach 5 ft for this Strike');
    });
    it('Lunge shows the extended reach on melee Strikes only', () => {
        const c = build(['lunge'], 4);
        expect(getFighterStrikeModifiers(c, sword).find(m => m.id === 'fighter:lunge')?.degreeNote).toBe('reach 10 ft for this Strike');
        expect(getFighterStrikeModifiers(c, { ...sword, traits: ['reach'] }).find(m => m.id === 'fighter:lunge')?.degreeNote).toBe('reach 15 ft for this Strike');
        expect(getFighterStrikeModifiers(c, bow as never).some(m => m.id === 'fighter:lunge')).toBe(false);
    });
    it('Dazing Blow lists the Fortitude save against the class DC', () => {
        const m = getFighterStrikeModifiers(build(['dazing-blow'], 6), sword).find(x => x.id === 'fighter:dazing-blow');
        expect(m?.degreeNote).toMatch(/Fortitude DC \d+/);
        expect(m?.degreeNoteIt).toMatch(/Tempra CD \d+/);
        expect(getFighterStrikeModifiers(build([], 6), sword).some(x => x.id === 'fighter:dazing-blow')).toBe(false);
    });
    it('Overwhelming Blow: critical hit reminder and deadly d12 dice by striking', () => {
        const c = build(['overwhelming-blow'], 16);
        const m = getFighterStrikeModifiers(c, sword);
        expect(m.find(x => x.id === 'fighter:overwhelming-blow')?.degreeNote).toMatch(/3 attacks for MAP/);
        expect(m.find(x => x.id === 'fighter:overwhelming-blow-deadly')).toMatchObject({ dice: '1d12', critical: true });
        const greater = getFighterStrikeModifiers(c, sword, { strikingRune: 'greaterStriking' } as never);
        expect(greater.find(x => x.id === 'fighter:overwhelming-blow-deadly')?.dice).toBe('2d12');
        const deadly = getFighterStrikeModifiers(c, { ...sword, traits: ['deadly-d8'] });
        expect(deadly.find(x => x.id === 'fighter:overwhelming-blow-deadly')?.name).toMatch(/replaces d8/);
        expect(getFighterStrikeModifiers(c, bow as never).some(x => x.id === 'fighter:overwhelming-blow')).toBe(false);
    });
});
