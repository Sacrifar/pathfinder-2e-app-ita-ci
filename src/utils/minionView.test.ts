import { describe, it, expect } from 'vitest';
import { adjustDamage, companionView, constructView, familiarSkillsView, familiarView, statblockView } from './minionView';
import { getMinionNumbers, type MinionNature } from './minionModifiers';
import { getEffectLibrary } from '../data/effectLibrary';
import { getConditions } from '../data/pf2e-loader';
import { getConditionSlug } from './conditionModifiers';
import { parsePetDamage } from './petDamageRoll';
import { attackDamageRolls } from './monsterDisplay';
import { createGMMonster } from '../data/gmMonsters';
import { createEmptyCharacter } from '../types';
import type { PetCombatStats } from './petStats';
import type { ConstructStats } from './inventorConstruct';
import type { Character, MinionState } from '../types/character';

const ANTHEM = 'beReeFroAx24hj83';
const condition = (slug: string, value?: number) => ({ id: getConditions().find(c => getConditionSlug(c.id) === slug)!.id, ...(value ? { value } : {}) });
const nature: MinionNature = { level: 5, mindless: false, speaks: false, immunities: [] };
const numbers = (state: MinionState) =>
    getMinionNumbers({ ...createEmptyCharacter(), level: 5, minionStates: { m: state } } as Character, 'm', nature);

const anthem = () => numbers({ effects: [{ id: 'a', effectId: ANTHEM }] });
const clumsy = () => numbers({ conditions: [condition('clumsy', 1)] });
const enfeebled = () => numbers({ conditions: [condition('enfeebled', 2)] });

describe('adjustDamage', () => {
    it('changes the first flat modifier and keeps the rest', () => {
        expect(adjustDamage('1d8+3 piercing', 1)).toBe('1d8+4 piercing');
        expect(adjustDamage('1d8', 1)).toBe('1d8+1');
        expect(adjustDamage('1d8+1 bludgeoning', -3)).toBe('1d8-2 bludgeoning');
        expect(adjustDamage('2d8+5 + 1d6 fire', 1)).toBe('2d8+6 + 1d6 fire');
        expect(adjustDamage('1d4+1d6 fire', 1)).toBe('1d4+1+1d6 fire');
        expect(adjustDamage('4 fire', 1)).toBe('5 fire');
        expect(adjustDamage('see text', 1)).toBe('see text');
        expect(adjustDamage('1d8+3', 0)).toBe('1d8+3');
    });
});

describe('the skills of the familiar\'s abilities', () => {
    it('count what is on the familiar', () => {
        const frightened = { ...createEmptyCharacter(), level: 3, minionStates: { fam: { conditions: [{ id: 'frightened', value: 1 }] } } };
        const numbers = getMinionNumbers(frightened, 'fam', { level: 3, mindless: false, speaks: false, immunities: [] });
        expect(familiarSkillsView([{ skill: 'arcana', modifier: 9 }], numbers)).toEqual([{ skill: 'arcana', modifier: 8 }]);
        expect(familiarSkillsView([{ skill: 'arcana', modifier: 9 }], undefined)).toEqual([{ skill: 'arcana', modifier: 9 }]);
    });
});

describe('adjusted damage as its readers see it', () => {
    it('is still a damage the companion buttons can roll', () => {
        expect(parsePetDamage(adjustDamage('1d8', -2))?.base).toBe('1d8-2');
        expect(parsePetDamage(adjustDamage('1d8+1 + 1d4 poison', 1))).toEqual({ base: '1d8+2', extras: [{ dice: '1d4', damageType: 'poison' }] });
    });

    it('is still a damage the stat block can roll', () => {
        expect(attackDamageRolls(adjustDamage('1d6 piercing plus 1d4 persistent bleed', -2))).toEqual({ initial: '1d6-2', persistent: '1d4', splash: '' });
    });
});

const companion = (): PetCombatStats => ({
    level: 5, size: 'small', armorClass: 20, perception: { rank: 'trained', modifier: 9 },
    saves: { fortitude: { rank: 'expert', modifier: 11 }, reflex: { rank: 'expert', modifier: 12 }, will: { rank: 'trained', modifier: 8 } },
    skills: [{ id: 'athletics', name: 'Athletics', nameIt: 'Atletica', rank: 'trained', modifier: 10 }],
    attacks: [
        { name: 'Jaws', actionCost: 1, attackBonus: 11, damage: '1d8+3', damageType: 'piercing', traits: [] },
        { name: 'Claw', actionCost: 1, attackBonus: 12, damage: '1d6+3', damageType: 'slashing', traits: ['agile', 'finesse'] },
    ],
    speed: { land: 40 }, hitPoints: { current: 20, max: 20 }, attributes: { str: 3, dex: 4 }, abilities: [],
}) as unknown as PetCombatStats;

describe('companionView', () => {
    it('adds the bonus to Strikes and damage and leaves the calculator result alone', () => {
        const stats = companion();
        const view = companionView(stats, anthem());
        expect(view.attacks.map(a => [a.attackBonus, a.damage])).toEqual([[12, '1d8+4'], [13, '1d6+4']]);
        expect(view.armorClass).toBe(20);
        expect(stats.attacks[0].attackBonus).toBe(11);
    });

    it('a Strength penalty hits the Strength Strike and both damages, a Dexterity one the finesse Strike, AC and Reflex', () => {
        const weak = companionView(companion(), enfeebled());
        expect(weak.attacks.map(a => [a.attackBonus, a.damage])).toEqual([[9, '1d8+1'], [12, '1d6+1']]);
        expect(weak.skills![0].modifier).toBe(8);
        const slow = companionView(companion(), clumsy());
        expect(slow.attacks.map(a => a.attackBonus)).toEqual([11, 11]);
        expect([slow.armorClass, slow.saves.reflex.modifier, slow.saves.will.modifier]).toEqual([19, 11, 8]);
    });

    it('gives back the same object when nothing changes a number', () => {
        const stats = companion();
        expect(companionView(stats, numbers({}))).toBe(stats);
    });
});

describe('familiarView and constructView', () => {
    it('lowers the numbers of a frightened familiar', () => {
        const stats = { ac: 22, saves: { fortitude: 12, reflex: 13, will: 14 }, perception: 9, stealth: 9, acrobatics: 9, otherSkills: 5, hp: 25 };
        const view = familiarView(stats, numbers({ conditions: [condition('frightened', 1)] }));
        expect(view).toMatchObject({ ac: 21, saves: { fortitude: 11, reflex: 12, will: 13 }, perception: 8, stealth: 8, acrobatics: 8, otherSkills: 4, hp: 25 });
    });

    it('changes the construct Strikes, the launcher and the turret damage', () => {
        const stats = {
            modifiers: { str: 3, dex: 3 }, ac: 20, saves: { fortitude: 11, reflex: 11, will: 8 }, perception: 9, skills: [{ name: 'Athletics', rank: 'trained', bonus: 10 }],
            attacks: [{ key: 'slam', damage: '1d8+3', traits: [], attackBonus: 10 }, { key: 'launcher', damage: '1d4+1', traits: ['propulsive'], attackBonus: 10 }],
            turret: { active: false, damage: '1d6+1', range: 60 },
        } as unknown as ConstructStats;
        const view = constructView(stats, anthem());
        expect(view.attacks.map(a => [a.attackBonus, a.damage])).toEqual([[11, '1d8+4'], [11, '1d4+2']]);
        expect(view.turret?.damage).toBe('1d6+2');
    });
});

describe('statblockView', () => {
    const statblock = () => ({
        ...createGMMonster(), level: 2, str: 3, dex: 2, ac: 17, fortitude: 9, reflex: 8, will: 5, perception: 7,
        skills: 'Athletics +7 (+9 to Climb, +11 to Jump), Stealth +5',
        attacks: [{ name: 'Jaws', bonus: 9, damage: '1d8+3 piercing', traits: '' }, { name: 'Bow', bonus: 8, damage: '1d6 piercing', traits: 'range increment 60 feet' }],
        spellcasting: [{ tradition: 'arcane', kind: 'innate' as const, dc: 18, attack: 10, groups: [] }],
    });

    it('applies conditions to every number, the spells included', () => {
        const view = statblockView(statblock(), numbers({ conditions: [condition('frightened', 1)] }));
        expect([view.ac, view.fortitude, view.reflex, view.will, view.perception]).toEqual([16, 8, 7, 4, 6]);
        expect(view.skills).toBe('Athletics +6 (+8 to Climb, +10 to Jump), Stealth +4');
        expect(view.attacks.map(a => a.bonus)).toEqual([8, 7]);
        expect(view.spellcasting![0]).toMatchObject({ dc: 17, attack: 9 });
    });

    it('adds the damage penalty of Strength to the melee Strike only', () => {
        const view = statblockView(statblock(), enfeebled());
        expect(view.attacks.map(a => a.damage)).toEqual(['1d8+1 piercing', '1d6 piercing']);
    });

    it('does not add a status bonus on top of the +1 of the intact remains', () => {
        const heroism = numbers({ effects: [{ id: 'h', effectId: getEffectLibrary().find(d => d.name === 'Heroism')!.id, rank: 3 }] });
        expect(statblockView(statblock(), heroism).attacks[0].bonus).toBe(10);
        expect(statblockView(statblock(), heroism, true).attacks[0].bonus).toBe(9);
    });
});
