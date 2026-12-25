/**
 * F6 L17-6b. Stato per azione delle ricariche e delle frequenze di un mostro, pronto per lo statblock e per il tracker.
 * Logica pura: dato il testo delle azioni (parser di monsterRecharge.ts) e i contatori GM-only del combattente
 * (`CombatantStats.cooldowns`, F6 L17-5), dice cosa mostrare e quale operazione (`StatsOp`) scrive ogni pulsante.
 *
 * Modi di una ricarica:
 * - `roll`:   dado in round o minuti («1d4 rounds»): «Usa» tira e scrive i round da aspettare;
 * - `fixed`:  durata nota in round o minuti («1 minute» = 10 round): «Usa» senza tiro;
 * - `manual`: nessun conteggio automatico (ricarica su evento, ore, giorni): «Usa» segna l'azione come spesa, «Ricarica ora» la libera;
 * - `count`:  solo una frequenza a giorno/ora/minuto/N volte: contatore usi n/N. Le frequenze per round/turno non hanno contatore.
 */
import { parseRechargeAll, rechargeRoundsFromRoll, type FrequencyUnit, type RechargeSpec } from './monsterRecharge';
import { MAX_COOLDOWN_NAME_LENGTH, MAX_COOLDOWN_ROUNDS, type Cooldowns, type StatsOp } from '../services/gmCombatantStats';

export type RechargeMode = 'roll' | 'fixed' | 'manual' | 'count';
/** idle = mai usata / libera · recharging = round da aspettare · ready = di nuovo disponibile · spent = usata, si libera a mano */
export type RechargeStatus = 'idle' | 'recharging' | 'ready' | 'spent';

export interface RechargeFrequency { max: number; per: FrequencyUnit; every: number }
export interface RechargeActionState {
  /** Nome dell'azione = chiave del contatore. */
  name: string;
  mode: RechargeMode;
  status: RechargeStatus;
  /** Round ancora da aspettare (0 se non in ricarica). */
  left: number;
  /** Usi registrati. */
  used: number;
  /** Dado della ricarica (solo `roll`), es. «1d4». */
  formula?: string;
  /** Round fissi (solo `fixed`). */
  rounds?: number;
  frequency?: RechargeFrequency;
  /** Il pulsante «Usa» e' attivo. */
  canUse: boolean;
  spec?: Exclude<RechargeSpec, { kind: 'frequency' }>;
}

/** Frequenze che si ripristinano da sole in combattimento: nessun contatore. */
const UNCOUNTED_FREQUENCY: ReadonlySet<FrequencyUnit> = new Set<FrequencyUnit>(['turn', 'round']);

export const isCountedFrequency = (frequency: RechargeFrequency | undefined): frequency is RechargeFrequency =>
  !!frequency && !UNCOUNTED_FREQUENCY.has(frequency.per);

function cooldownMode(spec: Exclude<RechargeSpec, { kind: 'frequency' }>): { mode: RechargeMode; formula?: string; rounds?: number } {
  if (spec.kind === 'dice') {
    return spec.unit === 'round' || spec.unit === 'minute' ? { mode: 'roll', formula: spec.formula } : { mode: 'manual' };
  }
  if (spec.kind === 'fixed') {
    const rounds = rechargeRoundsFromRoll(spec);
    return rounds === null ? { mode: 'manual' } : { mode: 'fixed', rounds };
  }
  return { mode: 'manual' };
}

/**
 * Le azioni del mostro con una ricarica o con una frequenza contabile, col loro stato. `cooldowns` assente = nessun uso registrato.
 * Un nome piu' lungo del limite dei contatori non puo' avere stato (il documento lo scarterebbe): l'azione e' saltata.
 */
export function rechargeActionStates(actions: readonly { name: string; text: string }[], cooldowns: Cooldowns | undefined): RechargeActionState[] {
  const seen = new Set<string>();
  const states: RechargeActionState[] = [];
  for (const action of actions) {
    const name = action.name;
    if (!name || name.length > MAX_COOLDOWN_NAME_LENGTH || seen.has(name)) continue;
    const specs = parseRechargeAll(action.text);
    const cooldown = specs.find((spec): spec is Exclude<RechargeSpec, { kind: 'frequency' }> => spec.kind !== 'frequency');
    const found = specs.find((spec): spec is Extract<RechargeSpec, { kind: 'frequency' }> => spec.kind === 'frequency');
    const frequency = found ? { max: found.max, per: found.per, every: found.every } : undefined;
    const counted = isCountedFrequency(frequency);
    if (!cooldown && !counted) continue;
    seen.add(name);
    const stored = cooldowns && Object.hasOwn(cooldowns, name) ? cooldowns[name] : undefined;
    const used = stored?.used ?? 0;
    const info = cooldown ? cooldownMode(cooldown) : { mode: 'count' as const };
    let status: RechargeStatus = 'idle';
    if (cooldown && stored) {
      if (stored.ready) status = 'ready';
      else if (stored.left > 0) status = 'recharging';
      else if (info.mode === 'manual' && used > 0) status = 'spent';
    }
    const exhausted = counted && frequency && used >= frequency.max;
    states.push({
      name, mode: info.mode, status,
      left: status === 'recharging' ? stored?.left ?? 0 : 0,
      used,
      ...(info.formula ? { formula: info.formula } : {}),
      ...(info.rounds !== undefined ? { rounds: info.rounds } : {}),
      ...(frequency ? { frequency } : {}),
      canUse: status !== 'recharging' && status !== 'spent' && !exhausted,
      ...(cooldown ? { spec: cooldown } : {}),
    });
  }
  return states;
}

/**
 * Operazione scritta dal pulsante «Usa» al round `round`. `total` = totale del dado (solo modo `roll`; un totale non valido = nessuna operazione).
 * Null se l'azione non si puo' usare ora.
 */
export function startActionOp(state: RechargeActionState, round: number, total?: number): StatsOp | null {
  if (!state.canUse) return null;
  if (state.mode === 'manual' || state.mode === 'count') return { kind: 'cooldown-count', action: state.name, delta: 1 };
  if (!state.spec) return null;
  if (state.mode === 'fixed') return state.rounds === undefined ? null : { kind: 'cooldown-use', action: state.name, rounds: state.rounds, round };
  if (total === undefined || !Number.isInteger(total) || total < 1) return null;
  const rounds = rechargeRoundsFromRoll(state.spec, total);
  return rounds === null ? null : { kind: 'cooldown-use', action: state.name, rounds, round };
}

/** «Ricarica ora»: per le azioni in attesa o spese a mano (ricarica su evento, ore, giorni); il GM le libera quando accade o prima del tempo. */
export function readyNowOp(state: RechargeActionState): StatsOp | null {
  return state.status === 'recharging' || state.status === 'spent' ? { kind: 'cooldown-ready', action: state.name } : null;
}

/** − / + della riga «In ricarica»: corregge i round da aspettare. */
export function adjustWaitOp(state: RechargeActionState, delta: 1 | -1): StatsOp | null {
  if (state.status !== 'recharging') return null;
  if (delta < 0 && state.left <= 0) return null;
  return { kind: 'cooldown-wait', action: state.name, delta };
}

/** «Azzera usi» della creatura: una operazione per ogni azione con frequenza contabile e almeno un uso. */
export function resetUsesOps(states: readonly RechargeActionState[]): StatsOp[] {
  return states.filter(state => isCountedFrequency(state.frequency) && state.used > 0)
    .map(state => ({ kind: 'cooldown-count', action: state.name, delta: -MAX_COOLDOWN_ROUNDS }));
}

/** Le azioni rimaste con una frequenza contabile e usi da azzerare? (per mostrare o no «Azzera usi») */
export const hasUsesToReset = (states: readonly RechargeActionState[]): boolean =>
  states.some(state => isCountedFrequency(state.frequency) && state.used > 0);

/**
 * Azioni appena diventate pronte per lo scatto di inizio turno tra due letture dei contatori (left 1 -> 0 con `tickedRound` aumentato: solo il
 * tick lo cambia). Una gia' pronta, o liberata a mano («Ricarica ora», «−» fino a 0: `markReady`/`adjustWait` lasciano `tickedRound` com'e'), non conta.
 */
export function newlyReadyActions(before: Cooldowns | undefined, after: Cooldowns | undefined): string[] {
  if (!before || !after) return [];
  const names: string[] = [];
  for (const [name, state] of Object.entries(after)) {
    const previous = Object.hasOwn(before, name) ? before[name] : undefined;
    if (state.ready && previous && !previous.ready && previous.left > 0 && (state.tickedRound ?? -1) > (previous.tickedRound ?? -1)) names.push(name);
  }
  return names;
}

export interface TrackerRechargeChip { name: string; left: number; ready: boolean }

/** Chip del tracker: ogni azione in ricarica («Soffio 2») o pronta («Soffio ✓»). Le frequenze e le azioni spese a mano non compaiono. */
export function trackerRechargeChips(cooldowns: Cooldowns | undefined): TrackerRechargeChip[] {
  if (!cooldowns) return [];
  return Object.entries(cooldowns)
    .filter(([, state]) => state.ready || state.left > 0)
    .map(([name, state]) => ({ name, left: state.ready ? 0 : state.left, ready: state.ready === true }));
}
