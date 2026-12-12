import { describe, it, expect } from 'vitest';
import { tickTurnEffects, endedTurnKey, applyTurnStartEffects, applyCombatResetEffects, isEncounterEndTransition } from './turnEffects';
import { createEmptyCharacter } from '../types';
import { startRaging, RAGE_DURATION_ROUNDS } from './barbarianRage';
import { addLingeringCompositionEffect, addInspireCourage } from './activeCompositions';
import { getClassIdByName } from '../data/classMetadata';
import type { Character } from '../types/character';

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

/** Combat reset: what has a single round left has no next turn start to end it */
const lastRound = (): Partial<Character> => ({
    activeRage: { roundsRemaining: 1, damageBonus: 2, tempHP: 7, acPenalty: 0 },
    battleForm: { formId: 'x', rank: 3, source: 'spell', roundsRemaining: 1 } as Character['battleForm'],
    druidWildShape: { isActive: true, currentFormId: 'animal', durationRemaining: 1 } as Character['druidWildShape'],
    activeMutagen: { mutagenType: 'lesser', abilityBoost: 'str', boostValue: 1, drawbackValue: 1, itemBonus: 1, durationRemaining: 1 } as Character['activeMutagen'],
    psychicUnleashPsyche: { isActive: true, roundsRemaining: 1, roundsUntilRecover: 0 },
    pets: [{ id: 'p1', name: 'Wolf', type: 'summon', data: { roundsRemaining: 1, requiresSustain: false, sustained: true, hp: { current: 5, max: 5 } } }] as unknown as Character['pets'],
});

const tick = (c: Character, times: number) => Array.from({ length: times }).reduce<Character>(acc => tickTurnEffects(acc), c);

describe('tickTurnEffects', () => {
    it('returns the same object when nothing has a duration', () => {
        const c = mk({ conditions: [{ id: 'prone' }], buffs: [{ id: 'b', name: 'B', bonus: 1, type: 'status', selector: 'ac' }] as Character['buffs'] });
        expect(tickTurnEffects(c)).toBe(c);
    });

    it('lowers frightened by 1 and removes it at 0', () => {
        const c = mk({ conditions: [{ id: 'frightened', value: 2 }] });
        const once = tickTurnEffects(c);
        expect(once.conditions).toEqual([{ id: 'frightened', value: 1 }]);
        expect(tickTurnEffects(once).conditions).toEqual([]);
    });

    it('counts timed conditions down and leaves untimed ones', () => {
        const c = mk({ conditions: [{ id: 'slowed', value: 1, duration: 2 }, { id: 'prone' }] });
        expect(tickTurnEffects(c).conditions).toEqual([{ id: 'slowed', value: 1, duration: 1 }, { id: 'prone' }]);
        expect(tick(c, 2).conditions).toEqual([{ id: 'prone' }]);
    });

    it('counts a 1-round buff down at the next turn start, keeps permanent and paused ones', () => {
        const paused = [{ id: 'p', name: 'P', bonus: 1, type: 'status', selector: 'ac', duration: 1 }];
        const c = mk({
            buffs: [
                { id: 'a', name: 'A', bonus: 1, type: 'status', selector: 'attack', duration: 1 },
                { id: 'b', name: 'B', bonus: 2, type: 'item', selector: 'ac' },
                { id: 'c', name: 'C', bonus: -1, type: 'status', selector: 'ac', duration: 3 },
            ] as Character['buffs'],
            pausedBuffs: paused as Character['buffs'],
        });
        const next = applyTurnStartEffects(tickTurnEffects(c));
        expect(next.buffs.map(b => [b.id, b.duration])).toEqual([['b', undefined], ['c', 2]]);
        expect(next.pausedBuffs).toBe(c.pausedBuffs);
    });

    // Player Core p. 435: «If you created an effect lasting for a certain number of rounds, reduce the number of rounds remaining by 1»
    // at the START of your turn. Rage, Wild Shape, mutagens, an Unleashed Psyche and their like are the character's own effects.
    const starts = (c: Character, times: number) => Array.from({ length: times }).reduce<Character>(acc => applyTurnStartEffects(acc), c);

    it('rage starts at 10 rounds, counts down at the turn start and ends with its temp HP at the 10th', () => {
        const raging = startRaging(mk());
        expect(raging.activeRage?.roundsRemaining).toBe(RAGE_DURATION_ROUNDS);
        expect(tickTurnEffects(raging).activeRage?.roundsRemaining).toBe(10);
        expect(applyTurnStartEffects(raging).activeRage?.roundsRemaining).toBe(9);
        const after9 = starts(raging, 9);
        expect(after9.activeRage?.roundsRemaining).toBe(1);
        expect(tickTurnEffects(after9).activeRage?.roundsRemaining).toBe(1);
        const ended = applyTurnStartEffects(after9);
        expect(ended.activeRage).toBeUndefined();
        expect(ended.hitPoints.temporary).toBe(0);
    });

    it('the minute without Rage temp HP counts at the turn start; the start that ends the Rage does not also count it', () => {
        const ended = starts(startRaging(mk()), 10);
        expect(ended.rageTempHpLock).toEqual({ roundsRemaining: 10 });
        expect(tickTurnEffects(ended).rageTempHpLock).toEqual({ roundsRemaining: 10 });
        expect(starts(ended, 9).rageTempHpLock).toEqual({ roundsRemaining: 1 });
        expect(starts(ended, 10).rageTempHpLock).toBeUndefined();
    });

    it('Revitalizing Rage: a Rage that expires at the turn start leaves that whole turn to wait, and its end clears the wait', () => {
        const barbarian = mk({ level: 17, classId: getClassIdByName('Barbarian')! });
        const ended = starts(startRaging(barbarian), 10);
        expect(ended.rageTempHpLock).toEqual({ roundsRemaining: 1 });
        expect(applyTurnStartEffects(ended).rageTempHpLock).toEqual({ roundsRemaining: 1 });
        expect(tickTurnEffects(ended).rageTempHpLock).toBeUndefined();
    });

    it('legacy rage without a timer does not expire', () => {
        const c = mk({ activeRage: { damageBonus: 2, tempHP: 7, acPenalty: 1 } });
        expect(applyTurnStartEffects(c)).toBe(c);
        expect(tickTurnEffects(c)).toBe(c);
    });

    it('mutagen 600 → 599 at the turn start, persistent mutagen untouched', () => {
        const mutagen = { mutagenType: 'lesser', abilityBoost: 'str', boostValue: 1, drawbackValue: 1, itemBonus: 1, durationRemaining: 600 };
        const c = mk({ activeMutagen: mutagen as Character['activeMutagen'] });
        expect(tickTurnEffects(c)).toBe(c);
        expect(applyTurnStartEffects(c).activeMutagen?.durationRemaining).toBe(599);
        const persistent = mk({ activeMutagen: { ...mutagen, durationRemaining: -1 } as Character['activeMutagen'] });
        expect(applyTurnStartEffects(persistent).activeMutagen?.durationRemaining).toBe(-1);
    });

    it('wild shape counts down at the turn start and ends; untimed forms are left alone', () => {
        const c = mk({ druidWildShape: { isActive: true, currentFormId: 'animal', durationRemaining: 2 } as Character['druidWildShape'] });
        expect(tickTurnEffects(c)).toBe(c);
        expect(applyTurnStartEffects(c).druidWildShape?.durationRemaining).toBe(1);
        expect(starts(c, 2).druidWildShape?.isActive).toBe(false);
        const untimed = mk({ druidWildShape: { isActive: true, currentFormId: 'animal' } as Character['druidWildShape'] });
        expect(applyTurnStartEffects(untimed)).toBe(untimed);
    });

    it('battle form counts down at the turn start and ends', () => {
        const c = mk({ battleForm: { formId: 'x', rank: 3, source: 'spell', roundsRemaining: 2 } as Character['battleForm'] });
        expect(tickTurnEffects(c)).toBe(c);
        expect(applyTurnStartEffects(c).battleForm?.roundsRemaining).toBe(1);
        expect(starts(c, 2).battleForm).toBeUndefined();
    });

    // «Your Psyche remains Unleashed for 2 rounds» (trigger: your turn begins) and then 2 rounds of recovery
    it('Unleash Psyche counts at the turn start, then its 2 rounds of recovery', () => {
        const c = mk({ psychicUnleashPsyche: { isActive: true, roundsRemaining: 2, roundsUntilRecover: 0 } });
        expect(tickTurnEffects(c)).toBe(c);
        expect(applyTurnStartEffects(c).psychicUnleashPsyche).toMatchObject({ isActive: true, roundsRemaining: 1 });
        expect(starts(c, 2).psychicUnleashPsyche).toMatchObject({ isActive: false, roundsUntilRecover: 2 });
        expect(starts(c, 4).psychicUnleashPsyche).toMatchObject({ isActive: false, roundsUntilRecover: 0 });
    });

    // Exploit Vulnerability: «You gain the following effects until you Exploit Vulnerabilities again», no duration in rounds
    it('an exploited vulnerability has no round duration: turns do not touch it', () => {
        const exp = { creatureId: 'troll', weaknessType: 'fire', weaknessValue: 5, personalAntithesis: false };
        const c = mk({ thaumaturgeExploitVulnerability: { exploitations: [{ ...exp, exploitedRounds: 1 }] } as Character['thaumaturgeExploitVulnerability'] });
        expect(tickTurnEffects(c)).toBe(c);
        expect(applyTurnStartEffects(c)).toBe(c);
    });

    // Sustained up to 1 minute: not sustaining ends it at the END of the turn, the rounds of the minute drop at the START
    it('summons: the sustain check stays at the turn end, the rounds drop at the turn start', () => {
        const summon = { id: 'p1', name: 'Wolf', type: 'summon', data: { roundsRemaining: 10, requiresSustain: true, sustained: false, hp: { current: 5, max: 5 } } };
        const c = mk({ pets: [summon] as unknown as Character['pets'] });
        const data = (x: Character) => (x.pets![0] as unknown as { data: Record<string, unknown> }).data;
        expect(data(tickTurnEffects(c))).toMatchObject({ lapsed: true, roundsRemaining: 10 });
        expect(data(applyTurnStartEffects(c))).toMatchObject({ roundsRemaining: 9, sustained: false });
        expect(data(applyTurnStartEffects(c)).lapsed).toBeUndefined();
    });

    it('timed compositions count down in rounds, sustained ones stay', () => {
        const courage = addInspireCourage(mk());
        const base = courage.activeCompositions![0];
        const c = addLingeringCompositionEffect(courage, base, 3);
        expect(tickTurnEffects(c).activeCompositions?.map(x => x.roundsRemaining)).toEqual([undefined, 3]);
        expect(applyTurnStartEffects(c).activeCompositions?.map(x => x.roundsRemaining)).toEqual([undefined, 2]);
        expect(applyTurnStartEffects(applyTurnStartEffects(applyTurnStartEffects(c))).activeCompositions).toHaveLength(1);
    });
});

// Player Core, «Durations»: i round calano all'inizio del turno di chi lancia. «Fino alla fine del turno» resta alla fine.
describe('durate in round: inizio o fine del proprio turno', () => {
    const buff = (duration: number, extra: Record<string, unknown> = {}) =>
        ({ id: 'x', name: 'X', bonus: 1, type: 'status', selector: 'ac', duration, ...extra }) as unknown as Character['buffs'][number];
    const left = (c: Character) => c.buffs.map(b => b.duration);
    const endTurn = tickTurnEffects;
    const startTurn = applyTurnStartEffects;

    it('bonus di 1 round messo nel proprio turno: resta durante i turni nemici e sparisce al proprio inizio turno', () => {
        const afterMyTurn = endTurn(mk({ buffs: [buff(1)] }));
        expect(left(afterMyTurn)).toEqual([1]);
        expect(startTurn(afterMyTurn).buffs).toEqual([]);
    });

    it('bonus di 1 round messo prima del proprio turno (alleato che agisce prima): vale per tutto il proprio turno', () => {
        const c = mk({ buffs: [buff(1)] });
        expect(startTurn(c)).toBe(c);
        const afterMyTurn = endTurn(startTurn(c));
        expect(left(afterMyTurn)).toEqual([1]);
        expect(startTurn(afterMyTurn).buffs).toEqual([]);
    });

    it('bonus di 3 round messo nel proprio turno: cala a ogni inizio turno e finisce al terzo', () => {
        let c = endTurn(mk({ buffs: [buff(3)] }));
        c = startTurn(c);
        expect(left(c)).toEqual([2]);
        c = startTurn(endTurn(c));
        expect(left(c)).toEqual([1]);
        expect(startTurn(endTurn(c)).buffs).toEqual([]);
    });

    it('«fino alla fine del turno» (expiry turn-end): sparisce alla fine, non aspetta l\'inizio', () => {
        expect(endTurn(mk({ buffs: [buff(1, { expiry: 'turn-end' })] })).buffs).toEqual([]);
        const two = mk({ buffs: [buff(2, { expiry: 'turn-end' })] });
        expect(startTurn(two)).toBe(two);
        expect(left(endTurn(two))).toEqual([1]);
    });

    it('effetto ricevuto da un alleato offline: la fine turno non lo tocca, l\'inizio turno si\'', () => {
        const c = mk({ activeEffects: [{ id: 'e', effectId: 'x', roundsRemaining: 2, fromAlly: { uid: 'u', name: 'M', key: 'k' } }] as Character['activeEffects'] });
        expect(endTurn(c)).toBe(c);
        const during = startTurn(c);
        expect(during.activeEffects?.map(e => e.roundsRemaining)).toEqual([1]);
        expect(startTurn(endTurn(during)).activeEffects).toEqual([]);
    });

    it('combattimento finito: cadono i bonus con un solo round rimasto, restano i piu\' lunghi, i permanenti e quelli in pausa', () => {
        const c = mk({
            buffs: [buff(1), buff(10, { id: 'long' }), { id: 'perm', name: 'P', bonus: 1, type: 'status', selector: 'ac' }] as Character['buffs'],
            pausedBuffs: [buff(1, { id: 'paused' })],
        });
        const reset = applyCombatResetEffects(c);
        expect(reset.buffs.map(b => b.id)).toEqual(['long', 'perm']);
        expect(reset.pausedBuffs).toBe(c.pausedBuffs);
        const longOnly = mk({ buffs: [buff(10)] });
        expect(applyCombatResetEffects(longOnly)).toBe(longOnly);
    });

    it('combattimento finito: anche Furia, forme, mutageno, Psiche ed evocazioni all\'ultimo round finiscono', () => {
        const reset = applyCombatResetEffects(mk(lastRound()));
        expect(reset.activeRage).toBeUndefined();
        expect(reset.battleForm).toBeUndefined();
        expect(reset.druidWildShape?.isActive).toBe(false);
        expect(reset.activeMutagen).toBeUndefined();
        expect(reset.psychicUnleashPsyche?.isActive).toBe(false);
        expect((reset.pets![0] as unknown as { data: { roundsRemaining: number } }).data.roundsRemaining).toBe(0);
    });

    // 2 round di Psiche e 2 di recupero: finito il combattimento sono passati, nel successivo si può scatenare subito
    it('combattimento finito: la Psiche Scatenata torna a riposo, anche con più round o in recupero', () => {
        const states = [
            { isActive: true, roundsRemaining: 2, roundsUntilRecover: 0 },
            { isActive: true, roundsRemaining: 1, roundsUntilRecover: 0 },
            { isActive: false, roundsRemaining: 0, roundsUntilRecover: 2 },
        ];
        for (const state of states) {
            expect(applyCombatResetEffects(mk({ psychicUnleashPsyche: state })).psychicUnleashPsyche)
                .toEqual({ isActive: false, roundsRemaining: 0, roundsUntilRecover: 0 });
        }
        const resting = mk({ psychicUnleashPsyche: { isActive: false, roundsRemaining: 0, roundsUntilRecover: 0 } });
        expect(applyCombatResetEffects(resting)).toBe(resting);
    });
});

describe('endedTurnKey', () => {
    it('keys the round of the turn that ended for the owner', () => {
        expect(endedTurnKey({ currentTurn: 'me', round: 2 }, { currentTurn: 'goblin', round: 2 }, 'me')).toBe('2:me');
        expect(endedTurnKey({ currentTurn: 'me', round: 2 }, { currentTurn: 'ally', round: 3 }, 'me')).toBe('2:me');
    });
    it('ignores other turns, staying on the owner and going back a round', () => {
        expect(endedTurnKey({ currentTurn: 'ally', round: 1 }, { currentTurn: 'me', round: 1 }, 'me')).toBeNull();
        expect(endedTurnKey({ currentTurn: 'me', round: 1 }, { currentTurn: 'me', round: 1 }, 'me')).toBeNull();
        expect(endedTurnKey({ currentTurn: 'me', round: 3 }, { currentTurn: 'goblin', round: 2 }, 'me')).toBeNull();
        expect(endedTurnKey({ currentTurn: '', round: 1 }, { currentTurn: 'goblin', round: 1 }, '')).toBeNull();
    });
});

describe('iniziativa azzerata durante il proprio turno al 1° round', () => {
    // Il conto di fine turno partirebbe dalla scheda di prima dell'azzeramento (rimettendo cio' che e' caduto) e segnerebbe il turno 1 come gia' contato
    it('non e\' una fine turno', () => {
        expect(endedTurnKey({ currentTurn: 'me', round: 1 }, { currentTurn: '', round: 1 }, 'me')).toBeNull();
        expect(endedTurnKey({ currentTurn: 'me', round: 1 }, { currentTurn: 'foe', round: 1 }, 'me')).toBe('1:me');
    });
});

describe('Guardian Ever Ready with the remote session', () => {
    const guardianChar = { ...createEmptyCharacter(), classId: '1L7geK3aoosye3Xj' } as Character;

    it('is spent when the first turn starts and returns on initiative reset', () => {
        const started = applyTurnStartEffects(guardianChar);
        expect(started.guardianEverReadyUsed).toBe(true);
        expect(applyCombatResetEffects(started).guardianEverReadyUsed).toBe(false);
        expect(applyCombatResetEffects(guardianChar)).toBe(guardianChar);
        expect(applyTurnStartEffects(createEmptyCharacter() as Character).guardianEverReadyUsed).toBeUndefined();
    });

    it('only «clear initiative» is a reset: the GM removing the member of the turn at round 1 is not', () => {
        expect(isEncounterEndTransition({ currentTurn: 'a', round: 3 }, { currentTurn: '', round: 1, initiativeClearedAt: 2 })).toBe(true);
        expect(isEncounterEndTransition({ currentTurn: 'a', round: 1, initiativeClearedAt: 2 }, { currentTurn: '', round: 1, initiativeClearedAt: 2 })).toBe(false);
        expect(isEncounterEndTransition({ currentTurn: 'a', round: 1 }, { currentTurn: '', round: 1 })).toBe(false);
    });
});
