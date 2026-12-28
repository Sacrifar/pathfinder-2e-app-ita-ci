import { describe, it, expect } from 'vitest';
import { getMinionNumbers, type MinionNature } from './minionModifiers';
import { mergeDefenses, mergeStatblockDefenses, parseOwnResistance } from './minionDefenses';
import { statblockView } from './minionView';
import { monsterDefenseTextIt } from './monsterTextIt';
import { createGMMonster } from '../data/gmMonsters';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter } from '../types';
import type { ActiveEffect, Character } from '../types/character';

const resist = (type: string, rank = 4): ActiveEffect => ({ id: `r-${type}-${rank}`, effectId: 'con2Hzt47JjpuUej', rank, choices: { resistEnergyType: type } });
const thermalNimbus: ActiveEffect = { id: 'n', effectId: '1WqXbwhfT1f6OrPU', rank: 12, choices: { thermalNimbus: 'cold' } };
const withWolf = (...effects: ActiveEffect[]): Character => ({ ...createEmptyCharacter(), level: 12, minionStates: { wolf: { effects } } });
const animal: MinionNature = { level: 12, mindless: false, speaks: false, immunities: [] };
const numbers = (c: Character) => getMinionNumbers(c, 'wolf', animal);

describe('the defenses the effects give to a minion', () => {
    it('a card with only a resistance counts, and the highest of a type wins', () => {
        const n = numbers(withWolf(resist('fire', 4), resist('fire', 7)));
        expect(n.defenses.resistances).toEqual([{ type: 'fire', value: 15 }]);
        expect(n.none).toBe(false);
    });

    it('leaves out the rule of the kineticist\'s own junction', () => {
        expect(numbers(withWolf(thermalNimbus)).defenses.resistances).toEqual([{ type: 'cold', value: 12 }]);
    });

    it('the Oath of the Defender is said on its card, only the base value, and joins no line', () => {
        const feats = [{ featId: 'imBsp1Tg7KMut4Lf', level: 2, source: 'class', choiceMap: { oathOfTheDefender: 'undead' } }] as Character['feats'];
        const champion = { ...createEmptyCharacter(), classId: getClassIdByName('Champion')!, level: 12, deityId: 'deity-abraxas', feats } as Character;
        const n = numbers(champion);
        const card = n.cards.find(c => c.key === 'aura:champion:oath-of-the-defender')!;
        expect(card.defenses.resistances).toEqual([expect.objectContaining({ value: 4, situational: true })]);
        expect(n.defenses.resistances.some(r => r.value === 4)).toBe(false);
    });

    it('an own entry gives way only to a higher one of its type', () => {
        const own = ['fire 5', 'poison 8'].map(r => parseOwnResistance(r));
        const gained = [{ type: 'fire', value: 10 }, { type: 'poison', value: 5 }, { type: 'cold', value: 3 }];
        expect(mergeDefenses(own, gained, e => `${e.type} ${e.value}`)).toEqual(['poison 8', 'fire 10', 'cold 3']);
    });

    it('a type of two words is the same in the statblock (spaces) and in the rules (dashes)', () => {
        const own = 'all damage 5 (except force, ghost touch)';
        expect(mergeStatblockDefenses(own, [{ type: 'all-damage', value: 3 }])).toBe(own);
        expect(mergeStatblockDefenses('death effects, poison', [{ type: 'death-effects' }])).toBe('death effects, poison');
        expect(mergeStatblockDefenses(own, [{ type: 'all-damage', value: 8, exceptions: ['ghost-touch'] }])).toBe('all damage 8 (except ghost touch)');
    });

    it('joins the free text of a statblock, which still reads in Italian', () => {
        const statblock = { ...createGMMonster(), resistances: 'fire 5, physical 3 (except adamantine)' };
        const view = statblockView(statblock, numbers(withWolf(resist('fire', 4), resist('cold', 2))));
        expect(view.resistances).toBe('physical 3 (except adamantine), fire 10, cold 5');
        expect(monsterDefenseTextIt(view.resistances!)).toContain('fuoco 10');
        expect(monsterDefenseTextIt(view.resistances!)).toContain('freddo 5');
    });
});
