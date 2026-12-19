import { describe, expect, it } from 'vitest';
import { applyStatsOp, tickCooldowns, type CombatantStats, type Cooldowns, type StatsOp } from '../services/gmCombatantStats';
import {
  adjustWaitOp, hasUsesToReset, newlyReadyActions, readyNowOp, rechargeActionStates, resetUsesOps, trackerRechargeChips, startActionOp,
  type RechargeActionState,
} from './monsterRechargeUi';

const BREATH = { name: 'Breath Weapon', text: "The dragon breathes. It can't use Breath Weapon again for 1d4 rounds." };
const RAGE = { name: 'Rage', text: "The ogre rages. It can't Rage again for 1 minute." };
const SPIT = { name: 'Spit', text: 'Frequency three times per day. Effect The creature spits.' };
const ONCE_ROUND = { name: 'Quick', text: 'Frequency once per round. Effect Fast.' };
const REFILL = { name: 'Roar', text: 'The wyrm roars. It recharges its Roar whenever it scores a critical hit.' };
const DAILY_FIXED = { name: 'Dream', text: "It can't use Dream again for 1 day." };
const PLAIN = { name: 'Claw', text: 'The creature claws.' };
const ACTIONS = [BREATH, RAGE, SPIT, ONCE_ROUND, REFILL, DAILY_FIXED, PLAIN];

const find = (states: RechargeActionState[], name: string) => states.find(s => s.name === name)!;
const apply = (stats: CombatantStats, op: StatsOp | null): CombatantStats => {
  expect(op).not.toBeNull();
  return applyStatsOp(stats, op!) ?? stats;
};

describe('rechargeActionStates: quali azioni, in che modo', () => {
  const states = rechargeActionStates(ACTIONS, undefined);

  it('solo le azioni con ricarica o con frequenza contabile; niente contatore per round/turno', () => {
    expect(states.map(s => s.name)).toEqual(['Breath Weapon', 'Rage', 'Spit', 'Roar', 'Dream']);
  });
  it('modi: dado, durata fissa in round, conteggio, manuale (evento, giorno)', () => {
    expect(find(states, 'Breath Weapon')).toMatchObject({ mode: 'roll', formula: '1d4', status: 'idle', canUse: true });
    expect(find(states, 'Rage')).toMatchObject({ mode: 'fixed', rounds: 10 });
    expect(find(states, 'Spit')).toMatchObject({ mode: 'count', frequency: { max: 3, per: 'day', every: 1 } });
    expect(find(states, 'Roar').mode).toBe('manual');
    expect(find(states, 'Dream').mode).toBe('manual');
  });
  it('un nome oltre il limite dei contatori o ripetuto non produce stato', () => {
    expect(rechargeActionStates([{ ...BREATH, name: 'x'.repeat(81) }, BREATH, BREATH], undefined)).toHaveLength(1);
  });
});

describe('Soffio usato al round 1 con tiro 2', () => {
  const states0 = rechargeActionStates([BREATH], undefined);
  const used = apply({}, startActionOp(states0[0], 1, 2));

  it('«In ricarica: 2», poi pronta dopo i due tick, e Usa torna possibile', () => {
    const [a] = rechargeActionStates([BREATH], used.cooldowns);
    expect(a).toMatchObject({ status: 'recharging', left: 2, canUse: false, used: 1 });
    const turn2 = tickCooldowns(used, 2);
    expect(rechargeActionStates([BREATH], turn2.cooldowns)[0]).toMatchObject({ status: 'recharging', left: 1 });
    const turn3 = tickCooldowns(turn2, 3);
    expect(rechargeActionStates([BREATH], turn3.cooldowns)[0]).toMatchObject({ status: 'ready', left: 0, canUse: true });
  });
  it('mentre e\' in ricarica «Usa» non produce operazioni; con un tiro non valido nemmeno', () => {
    expect(startActionOp(rechargeActionStates([BREATH], used.cooldowns)[0], 1, 2)).toBeNull();
    expect(startActionOp(states0[0], 1)).toBeNull();
    expect(startActionOp(states0[0], 1, 0)).toBeNull();
  });
  it('due combattenti della stessa creatura sono indipendenti', () => {
    const second = apply({}, startActionOp(states0[0], 1, 4));
    expect(rechargeActionStates([BREATH], used.cooldowns)[0].left).toBe(2);
    expect(rechargeActionStates([BREATH], second.cooldowns)[0].left).toBe(4);
    expect(rechargeActionStates([BREATH], undefined)[0].status).toBe('idle');
  });
  it('correzione − / +: scende fino a pronta, sale di nuovo; niente − a zero', () => {
    const state = () => rechargeActionStates([BREATH], stats.cooldowns)[0];
    let stats = used;
    stats = apply(stats, adjustWaitOp(state(), -1));
    expect(state()).toMatchObject({ status: 'recharging', left: 1, used: 1 });
    stats = apply(stats, adjustWaitOp(state(), -1));
    expect(state().status).toBe('ready');
    expect(adjustWaitOp(state(), -1)).toBeNull();
    stats = apply(stats, readyNowOp({ ...state(), status: 'recharging', left: 1 }));
    expect(state().status).toBe('ready');
  });
});

describe('durata fissa, manuale e «Ricarica ora»', () => {
  it('Rage (1 minuto) senza tiro: 10 round', () => {
    const [rage] = rechargeActionStates([RAGE], undefined);
    expect(startActionOp(rage, 3)).toEqual({ kind: 'cooldown-use', action: 'Rage', rounds: 10, round: 3 });
  });
  it('ricarica su evento: Usa la segna spesa, Ricarica ora la libera, Usa di nuovo la spende', () => {
    const state = (stats: CombatantStats) => rechargeActionStates([REFILL], stats.cooldowns)[0];
    let stats: CombatantStats = {};
    expect(readyNowOp(state(stats))).toBeNull();
    stats = apply(stats, startActionOp(state(stats), 1));
    expect(state(stats)).toMatchObject({ status: 'spent', canUse: false });
    stats = apply(stats, readyNowOp(state(stats)));
    expect(state(stats)).toMatchObject({ status: 'ready', canUse: true });
    stats = apply(stats, startActionOp(state(stats), 4));
    expect(state(stats)).toMatchObject({ status: 'spent', used: 2 });
  });
  it('durata fissa in giorni: spunta manuale', () => {
    const [dream] = rechargeActionStates([DAILY_FIXED], undefined);
    expect(startActionOp(dream, 1)).toEqual({ kind: 'cooldown-count', action: 'Dream', delta: 1 });
  });
});

describe('frequenze: contatore n/N e «Azzera usi»', () => {
  it('3 al giorno, tre usi: 3/3 e Usa disattivo; Azzera usi: 0/3', () => {
    const state = (stats: CombatantStats) => rechargeActionStates([SPIT], stats.cooldowns)[0];
    let stats: CombatantStats = {};
    for (let i = 0; i < 3; i++) stats = apply(stats, startActionOp(state(stats), 1));
    expect(state(stats)).toMatchObject({ used: 3, canUse: false, status: 'idle' });
    expect(startActionOp(state(stats), 1)).toBeNull();
    expect(hasUsesToReset([state(stats)])).toBe(true);
    for (const op of resetUsesOps([state(stats)])) stats = apply(stats, op);
    expect(state(stats)).toMatchObject({ used: 0, canUse: true });
    expect(stats.cooldowns).toBeUndefined();
    expect(hasUsesToReset([state(stats)])).toBe(false);
    expect(resetUsesOps([state(stats)])).toEqual([]);
  });
  it('un contatore di una frequenza non viene toccato dal tick', () => {
    const stats = apply({}, startActionOp(rechargeActionStates([SPIT], undefined)[0], 1));
    expect(tickCooldowns(stats, 2)).toBe(stats);
  });
});

describe('newlyReadyActions: avviso «ora disponibile»', () => {
  const before: Cooldowns = { Breath: { left: 1, tickedRound: 2 }, Rage: { left: 0, ready: true } };
  it('segnala le azioni passate da 1 a pronta', () => {
    const after = tickCooldowns({ cooldowns: before }, 3).cooldowns;
    expect(newlyReadyActions(before, after)).toEqual(['Breath']);
  });
  it('left 1 -> 0 con tickedRound invariato (−, «Ricarica ora») non e\' lo scatto del turno: []; con tickedRound aumentato: Soffio', () => {
    const waiting: Cooldowns = { Soffio: { left: 1, tickedRound: 2, used: 1 } };
    const byHand = applyStatsOp({ cooldowns: waiting }, { kind: 'cooldown-wait', action: 'Soffio', delta: -1 })!.cooldowns;
    expect(byHand!.Soffio).toMatchObject({ left: 0, ready: true, tickedRound: 2 });
    expect(newlyReadyActions(waiting, byHand)).toEqual([]);
    const readyNow = applyStatsOp({ cooldowns: waiting }, { kind: 'cooldown-ready', action: 'Soffio' })!.cooldowns;
    expect(newlyReadyActions(waiting, readyNow)).toEqual([]);
    expect(newlyReadyActions(waiting, { Soffio: { left: 0, ready: true, tickedRound: 3, used: 1 } })).toEqual(['Soffio']);
  });
  it('nessuna se erano gia\' pronte, ancora in attesa o senza lettura precedente', () => {
    expect(newlyReadyActions(before, before)).toEqual([]);
    expect(newlyReadyActions({ Breath: { left: 2 } }, { Breath: { left: 1 } })).toEqual([]);
    expect(newlyReadyActions(undefined, before)).toEqual([]);
    expect(newlyReadyActions(before, undefined)).toEqual([]);
  });
});

describe('trackerRechargeChips', () => {
  it('«Soffio 2» e «Soffio ✓»; frequenze e azioni spese a mano non compaiono', () => {
    const cooldowns: Cooldowns = { Breath: { left: 2 }, Rage: { left: 0, ready: true }, Spit: { left: 0, used: 2 }, Roar: { left: 0, used: 1 } };
    expect(trackerRechargeChips(cooldowns)).toEqual([{ name: 'Breath', left: 2, ready: false }, { name: 'Rage', left: 0, ready: true }]);
    expect(trackerRechargeChips(undefined)).toEqual([]);
  });
});
