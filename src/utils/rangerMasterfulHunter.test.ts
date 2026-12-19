import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { setSituationToggle } from './situationalToggles';
import { getClassFeatureStrikeDamage, getStrikeMapModifiers } from './classFeatureStrikes';
import { getOptionalRollModifiers } from './situationalEffects';

const ranger = classes.find(c => c.name === 'Ranger')!;
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const hunting = (edge: string, level: number): Character =>
    recalculateCharacter(setSituationToggle(
        recalculateCharacter({ ...createEmptyCharacter(), classId: ranger.id, level, classSpecializationId: `edge_${edge}` } as Character),
        'self:effect:hunt-prey', true));
const withSkill = (c: Character, name: string, proficiency: 'master' | 'expert'): Character => ({
    ...c, skills: c.skills.map(s => (s.name.toLowerCase() === name ? { ...s, proficiency } : s)),
});

describe('Masterful Hunter (level 17)', () => {
    it('Outwit: skill bonus +2 -> +4 only for skills with master proficiency, AC +1 -> +2 with master armor', () => {
        const base = hunting('outwit', 17);
        const dec = (c: Character) => getOptionalRollModifiers(c, 'skill-deception').map(m => m.bonus);
        expect(dec(withSkill(base, 'deception', 'expert'))).toEqual([2]);
        expect(dec(withSkill(base, 'deception', 'master'))).toEqual([4]);
        // other skills keep +2 when only Deception is master
        expect(getOptionalRollModifiers(withSkill(base, 'deception', 'master'), 'skill-stealth').map(m => m.bonus)).toEqual([2]);
        const ac = (c: Character, rank: 'expert' | 'master') => getOptionalRollModifiers({ ...c, armorProficiencies: [{ category: 'unarmored', proficiency: rank }] }, 'ac').map(m => m.bonus);
        expect(ac(base, 'expert')).toEqual([1]);
        expect(ac(base, 'master')).toEqual([2]);
    });

    it('Outwit below level 17 keeps +2 / +1', () => {
        const c = hunting('outwit', 16);
        expect(getOptionalRollModifiers(c, 'skill-deception').map(m => m.bonus)).toEqual([2]);
        expect(getOptionalRollModifiers(c, 'ac').map(m => m.bonus)).toEqual([1]);
    });

    it('Precision: second hit of the round 1d8 (2d8 at 19), third hit 1d8 from 19', () => {
        const dice = (level: number) => getClassFeatureStrikeDamage(hunting('precision', level), weapon('Shortbow')).optional
            .map(o => [o.dice, o.conditions.find(a => a.startsWith('hit:'))]);
        expect(dice(16)).toEqual([['2d8', undefined]]);
        expect(dice(17)).toEqual([['2d8', undefined], ['1d8', 'hit:second-in-round']]);
        expect(dice(19)).toEqual([['3d8', undefined], ['2d8', 'hit:second-in-round'], ['1d8', 'hit:third-in-round']]);
    });

    it('Flurry: -2 (-1 agile) replaces the Flurry penalty only with a master weapon', () => {
        const c = hunting('flurry', 17);
        const map = (x: Character, w: string) => getStrikeMapModifiers(x, weapon(w)).map(m => m.mapPenalty);
        const ranks = (proficiency: 'master' | 'expert') => ['simple', 'martial', 'unarmed'].map(category => ({ category, proficiency }));
        const masterAll = { ...c, weaponProficiencies: ranks('master') } as Character;
        expect(map(masterAll, 'Longsword')).toEqual([2]);
        expect(map(masterAll, 'Dagger')).toEqual([1]);
        const expertAll = { ...c, weaponProficiencies: ranks('expert') } as Character;
        expect(map(expertAll, 'Longsword')).toEqual([3]);
        expect(map(expertAll, 'Dagger')).toEqual([2]);
    });
});

describe('Hunt Prey: +2 Seek / Track', () => {
    it('optional circumstance bonus to Perception (Seek) and Survival (Track) only while hunting', () => {
        const c = hunting('precision', 1);
        const seek = getOptionalRollModifiers(c, 'perception');
        expect(seek.map(m => m.bonus)).toEqual([2]);
        expect(seek[0].conditions).toContain('action:seek');
        expect(getOptionalRollModifiers(c, 'skill-survival').map(m => m.bonus)).toEqual([2]);
        const off = recalculateCharacter(setSituationToggle(c, 'self:effect:hunt-prey', false));
        expect(getOptionalRollModifiers(off, 'perception')).toEqual([]);
    });

    it('Masterful Hunter: +4 with master Perception', () => {
        const c = hunting('precision', 17);
        expect(getOptionalRollModifiers({ ...c, perception: 'master' }, 'perception').map(m => m.bonus)).toEqual([4]);
        expect(getOptionalRollModifiers({ ...c, perception: 'expert' }, 'perception').map(m => m.bonus)).toEqual([2]);
    });
});
