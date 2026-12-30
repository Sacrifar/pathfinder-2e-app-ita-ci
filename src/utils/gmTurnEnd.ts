/**
 * B475 / B476. What happens to a tracker combatant when its turn ENDS (pure functions, no UI, no document access):
 *  - the conditions that go down by themselves at the end of the turn (Frightened, Player Core: "at the end of each of your turns, the value
 *    of your frightened condition decreases by 1"; at 0 it goes away). Doomed and Drained recover with a full night's rest, Sickened and
 *    Slowed/Stunned have their own rules: none of those is touched here;
 *  - the Persistent Damage entries, which the GM is reminded of (damage roll and DC 15 flat check to end each one).
 * The drop is expressed as `turnEnd` / `turnEndUndo` ops on the existing condition writers. The op is evaluated when it is WRITTEN (on the list
 * read at that moment, in the serialized write queue), and the drop leaves a marker on the condition (`droppedAt`, «round:combatant»): the same
 * turn never lowers it twice, and going back one turn («Turno precedente») gives the point back only if the marker of that turn is still there.
 * Only the case «Frightened 1 → gone» leaves no entry to carry a marker: the tracker remembers it for the session (see `TurnEndTick`).
 */
import { PERSISTENT_DAMAGE_ID, END_OF_TURN_DROP, conditionKey, turnEndMark, type CombatantCondition, type ConditionOp } from '../services/gmCombatantConditions';
import { isRollFinal, type InlineRollLike } from './inlineRollResult';

export { END_OF_TURN_DROP, turnEndMark };

/** DC of the flat check that ends one Persistent Damage (DC 10 with suitable help: the GM sees that in the rules text). */
export const PERSISTENT_FLAT_DC = 15;

export interface DroppedCondition { id: string; from: number }
export interface TurnEndPlan { ops: ConditionOp[]; dropped: DroppedCondition[] }

/**
 * The ops for the end of the turn marked `turn`: each condition of `END_OF_TURN_DROP` goes down by 1 (removed when it reaches 0), once per turn.
 * `conditions` (as shown now) only decides what to ask for and what to remember in `dropped`; the writer re-checks on the list it reads.
 * Nothing to do (no such condition, or this turn already lowered it) → empty plan.
 */
export function planTurnEndDrop(conditions: readonly CombatantCondition[] | undefined, turn: string): TurnEndPlan {
    const ops: ConditionOp[] = [];
    const dropped: DroppedCondition[] = [];
    for (const c of conditions ?? []) {
        if (!END_OF_TURN_DROP.has(c.id) || typeof c.value !== 'number' || c.value < 1 || c.droppedAt === turn) continue;
        dropped.push({ id: c.id, from: c.value });
        ops.push({ type: 'turnEnd', id: c.id, turn });
    }
    return { ops, dropped };
}

/**
 * The ops that take the turn end of `turn` back. One per condition of `END_OF_TURN_DROP`; the writer gives the point back only to a condition
 * that still carries that turn's marker (one the GM changed meanwhile has none and stays as set). `dropped` (the tracker's memory of this
 * session) only says that a condition went from 1 to gone, which leaves no marker: that one comes back at 1 if it is still absent.
 */
export function planTurnEndUndo(dropped: readonly DroppedCondition[] | undefined, turn: string): ConditionOp[] {
    return [...END_OF_TURN_DROP].map(id => ({ type: 'turnEndUndo', id, turn, ...((dropped ?? []).some(d => d.id === id && d.from === 1) ? { restoreRemoved: true } : {}) }));
}

/** One turn end that dropped something: whose turn (`id`), in which round, and what it took. */
export interface TurnEndTick { id: string; round: number; dropped: DroppedCondition[] }
const MAX_TICKS = 60;

/** The history with this tick in it (a tick of the same combatant and round is replaced). Ticks that dropped nothing are not kept. */
export function recordTurnEndTick(history: readonly TurnEndTick[], tick: TurnEndTick): TurnEndTick[] {
    const rest = history.filter(t => !(t.id === tick.id && t.round === tick.round));
    if (tick.dropped.length === 0) return rest;
    return [...rest, tick].slice(-MAX_TICKS);
}

/** The tick of that turn (if the turn end dropped something) and the history without it. */
export function takeTurnEndTick(history: readonly TurnEndTick[], id: string, round: number): { tick: TurnEndTick | undefined; rest: TurnEndTick[] } {
    const tick = history.find(t => t.id === id && t.round === round);
    return { tick, rest: tick ? history.filter(t => t !== tick) : [...history] };
}

/** One Persistent Damage on a combatant, as the reminder shows it. `formula` and `damageType` may be missing on an entry added before they existed. */
export interface PersistentDamageItem { key: string; formula?: string; damageType?: string }

export function persistentDamageItems(conditions: readonly CombatantCondition[] | undefined): PersistentDamageItem[] {
    return (conditions ?? []).filter(c => c.id === PERSISTENT_DAMAGE_ID).map(c => ({
        key: conditionKey(c),
        ...(c.formula ? { formula: c.formula } : {}),
        ...(c.damageType ? { damageType: c.damageType } : {}),
    }));
}

/**
 * Total of a damage roll tracked in component state. `live` is the roll in the dice log: while its 3D dice are in flight the total is
 * provisional (`undefined`, the UI shows «…»); once they stop it is the real one. If the log no longer holds it (cleared) the dice give
 * nothing more: the last settled total, else the one pre-rolled when the roll was made.
 */
export function rollTotalFor(live: (InlineRollLike & { total: number }) | undefined, lastSeen: number | undefined, provisional: { total: number } | undefined): number | undefined {
    if (live) return isRollFinal(live) ? live.total : undefined;
    if (lastSeen !== undefined) return lastSeen;
    return provisional?.total;
}

/** The flat check against `PERSISTENT_FLAT_DC` (DC 10 when `assisted`): reached or exceeded, the damage ends. */
export function persistentFlatCheckEnds(natural: number, assisted = false): boolean {
    return natural >= (assisted ? 10 : PERSISTENT_FLAT_DC);
}

/** The op that ends one Persistent Damage (the flat check succeeded). */
export function persistentEndOp(item: PersistentDamageItem): ConditionOp {
    return { type: 'remove', id: PERSISTENT_DAMAGE_ID, ...(item.damageType ? { damageType: item.damageType } : {}) };
}
