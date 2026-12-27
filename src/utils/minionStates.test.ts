import { describe, it, expect, beforeEach } from 'vitest';
import {
    addMinionCondition, addMinionEffect, getMinionState, removeMinionEffect, removeMinionState,
    setMinionConditionValue, toggleMinionTick,
} from './minionStates';
import { applyCombatResetEffects, applyTurnStartEffects, tickTurnEffects, _resetTurnMarksForTests } from './turnEffects';
import { endTimedEffectsOnRest } from './compositionDuration';
import { dismissSummonsOnRest, removeSummon } from './summonedCreatures';
import { migrateCharacter } from '../types/character';
import { getConditions } from '../data/pf2e-loader';
import type { ActiveEffect, Character, MinionState } from '../types/character';

const mk = (extra: Partial<Character> = {}): Character =>
    ({
        id: 'c1',
        level: 5,
        abilityScores: { str: 10, dex: 10, con: 14, int: 10, wis: 10, cha: 10 },
        feats: [],
        conditions: [],
        buffs: [],
        hitPoints: { current: 40, max: 40, temporary: 0 },
        ...extra,
    }) as unknown as Character;

const effect = (id: string, extra: Partial<ActiveEffect> = {}): ActiveEffect => ({ id, effectId: 'x', ...extra });
const onWolf = (state: MinionState): Character => mk({ minionStates: { wolf: state } });
const wolfEffects = (c: Character) => getMinionState(c, 'wolf').effects ?? [];

beforeEach(() => _resetTurnMarksForTests());

describe('turns of the master and what is on a minion', () => {
    it('lowers frightened and timed conditions at the end of the turn, the character stays as it is', () => {
        const c = onWolf({ conditions: [{ id: 'frightened', value: 2 }, { id: 'slowed', value: 1, duration: 1 }, { id: 'prone' }] });
        const next = tickTurnEffects(c);
        expect(getMinionState(next, 'wolf').conditions).toEqual([{ id: 'frightened', value: 1 }, { id: 'prone' }]);
        expect(next.conditions).toEqual([]);
    });

    it('lowers a frightened added from the condition browser, on the minion and on the character', () => {
        // The browser stores the id of the data (not the slug)
        const id = getConditions().find(c => c.name === 'Frightened')!.id;
        const c = mk({ conditions: [{ id, value: 2 }], minionStates: { wolf: { conditions: [{ id, value: 1 }] } } });
        const next = tickTurnEffects(c);
        expect(next.conditions).toEqual([{ id, value: 1 }]);
        expect(next.minionStates).toBeUndefined();
    });

    it('counts a round at the start of the turn, only after a turn end has seen a card switched on by hand', () => {
        const c = onWolf({ effects: [effect('a', { roundsRemaining: 2 })] });
        const started = applyTurnStartEffects(c);
        expect(wolfEffects(started)[0].roundsRemaining).toBe(2);
        const again = applyTurnStartEffects(tickTurnEffects(started));
        expect(wolfEffects(again)[0].roundsRemaining).toBe(1);
        expect(wolfEffects(applyTurnStartEffects(tickTurnEffects(again)))).toEqual([]);
    });

    it('«until the end of your next turn» on a minion ends with the next turn of the master', () => {
        const c = onWolf({ effects: [effect('a', { roundsRemaining: 1, expiry: 'turn-end' })] });
        const started = applyTurnStartEffects(c);
        expect(wolfEffects(started)).toHaveLength(1);
        expect(wolfEffects(started)[0].roundsRemaining).toBe(0);
        expect(getMinionState(tickTurnEffects(started), 'wolf')).toEqual({});
    });

    it('closes the 1-round cards when the encounter ends and keeps the ones without a duration', () => {
        const c = onWolf({ effects: [effect('a', { roundsRemaining: 1 }), effect('b')] });
        expect(wolfEffects(applyCombatResetEffects(c)).map(e => e.id)).toEqual(['b']);
    });

    it('a long rest closes what counts in rounds', () => {
        const c = onWolf({ effects: [effect('a', { roundsRemaining: 10 })] });
        expect(endTimedEffectsOnRest(c).minionStates).toBeUndefined();
    });
});

describe('a creature that is gone', () => {
    const summoner = () => mk({
        pets: [{ id: 's1', name: 'Wolf', type: 'summon', data: {} }] as unknown as Character['pets'],
        minionStates: { s1: { conditions: [{ id: 'prone' }] }, wolf: { conditions: [{ id: 'prone' }] } },
    });

    it('takes its cards with it when dismissed, the others stay', () => {
        expect(Object.keys(removeSummon(summoner(), 's1').minionStates ?? {})).toEqual(['wolf']);
        expect(Object.keys(dismissSummonsOnRest(summoner()).minionStates ?? {})).toEqual(['wolf']);
    });

    it('removing the last state removes the field', () => {
        const c = onWolf({ conditions: [{ id: 'prone' }] });
        expect(removeMinionState(c, 'wolf')).not.toHaveProperty('minionStates');
        expect(removeMinionState(c, 'other')).toBe(c);
    });
});

describe('cards of one minion', () => {
    it('keeps the higher value of a condition and removes it at 0', () => {
        const c = addMinionCondition(mk(), 'wolf', { id: 'frightened', value: 2 });
        expect(addMinionCondition(c, 'wolf', { id: 'frightened', value: 1 })).toBe(c);
        expect(getMinionState(addMinionCondition(c, 'wolf', { id: 'frightened', value: 3 }), 'wolf').conditions).toEqual([{ id: 'frightened', value: 3 }]);
        expect(setMinionConditionValue(c, 'wolf', 'frightened', 0)).not.toHaveProperty('minionStates');
    });

    it('renews the same effect instead of doubling it, and keeps the one of an ally', () => {
        const ally = effect('ally', { fromAlly: { uid: 'u', name: 'Ann', key: 'k' } });
        const c = addMinionEffect(addMinionEffect(onWolf({ effects: [ally] }), 'wolf', effect('a')), 'wolf', effect('b'));
        expect(wolfEffects(c).map(e => e.id)).toEqual(['ally', 'b']);
        expect(wolfEffects(removeMinionEffect(c, 'wolf', 'b')).map(e => e.id)).toEqual(['ally']);
    });

    it('the boxes ticked on a removed card go with it', () => {
        const c = toggleMinionTick(toggleMinionTick(onWolf({ effects: [effect('a')] }), 'wolf', 'a|0'), 'wolf', 'aura|1');
        expect(getMinionState(removeMinionEffect(c, 'wolf', 'a'), 'wolf')).toEqual({ ticks: ['aura|1'] });
    });

    it('a ticked condition of a card is switched on and off', () => {
        const c = toggleMinionTick(mk(), 'wolf', 'aura|0');
        expect(getMinionState(c, 'wolf').ticks).toEqual(['aura|0']);
        expect(toggleMinionTick(c, 'wolf', 'aura|0')).not.toHaveProperty('minionStates');
    });
});

describe('migrateCharacter', () => {
    it('reads back what is valid and drops the rest', () => {
        const stored = mk({
            minionStates: {
                wolf: { effects: [effect('a', { roundsRemaining: 3 }), { id: 1 }], conditions: [{ id: 'prone', value: 'x' }, {}], ticks: ['k', 4] },
                empty: { effects: 'no' },
            } as unknown as Character['minionStates'],
        });
        expect(migrateCharacter(stored).minionStates).toEqual({ wolf: { effects: [effect('a', { roundsRemaining: 3 })], conditions: [{ id: 'prone' }], ticks: ['k'] } });
        expect(migrateCharacter(mk({ minionStates: 'broken' as unknown as Character['minionStates'] }))).not.toHaveProperty('minionStates');
    });
});
