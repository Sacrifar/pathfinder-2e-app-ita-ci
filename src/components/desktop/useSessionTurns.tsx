import { useEffect, useRef, useState } from 'react';
import { nextTurn, prevTurn, type InitiativeEntry, type PendingTurn } from '../../services/gmSessionLogic';
import type { StatsOp } from '../../services/gmCombatantStats';
import { sanitizeConditions, type ConditionOp, type PlayerConditions } from '../../services/gmCombatantConditions';
import { PersistentDamageReminder } from './PersistentDamageReminder';
import { END_OF_TURN_DROP, persistentDamageItems, persistentEndOp, planTurnEndDrop, planTurnEndUndo, recordTurnEndTick, takeTurnEndTick, turnEndMark, type TurnEndTick } from '../../utils/gmTurnEnd';

interface TurnControls {
    entries: InitiativeEntry[];
    currentTurn: string;
    currentRound: number;
    pendingTurn?: PendingTurn;
    manualIds?: string[];
    initiativeClearedAt?: number;
    gm: boolean;
    nameOf: (entry: InitiativeEntry) => string;
    onTurn: (id: string, round: number) => void;
    onStats?: (id: string, op: StatsOp) => void;
    onConditions?: (id: string, op: ConditionOp) => void;
    playerConditions?: PlayerConditions;
    onPlayerConditions?: (uid: string, op: ConditionOp) => void;
}

export function useSessionTurns({
    entries, currentTurn, currentRound, pendingTurn, manualIds, initiativeClearedAt, gm, nameOf,
    onTurn, onStats, onConditions, playerConditions, onPlayerConditions,
}: TurnControls) {
    const next = nextTurn(entries, currentTurn, currentRound, pendingTurn, manualIds);
    const nextCombatant = entries.find(e => e.id === next.nextTurnId);

    // B475/B476: what the end of a turn does to the combatant whose turn it was. Frightened goes down by 1: the drop is an op evaluated by the writer
    // on the list it reads, and it leaves a marker of that turn on the condition (so a turn never lowers it twice, whatever the reload or device, and
    // going back one turn gives the point back only for that turn). The ref only remembers «Frightened 1 → gone» for this session (no entry to mark).
    // Persistent Damage raises a reminder with a roll and a flat check.
    const turnEndTicks = useRef<TurnEndTick[]>([]);
    // «Reset initiative»: the history of the fight that ended must not reach the next one (round 1 and the same ids again).
    // An empty current turn is not the sign: removing the combatant whose turn it is leaves one too, in the same fight
    useEffect(() => { turnEndTicks.current = []; setPersistentFor(null); }, [initiativeClearedAt]);
    const [persistentFor, setPersistentFor] = useState<string | null>(null);
    const conditionsOf = (entry: InitiativeEntry) => sanitizeConditions(entry.isMonster ? entry.conditions : playerConditions?.[entry.id]);
    const conditionWriter = (entry: InitiativeEntry) => (entry.isMonster ? onConditions : onPlayerConditions);
    const handleNextTurn = () => {
        const ended = gm ? entries.find(e => e.id === currentTurn) : undefined;
        if (ended) {
            const conditions = conditionsOf(ended);
            const plan = planTurnEndDrop(conditions, turnEndMark(currentRound, ended.id));
            const write = conditionWriter(ended);
            if (write && plan.ops.length > 0) {
                plan.ops.forEach(op => write(ended.id, op));
                turnEndTicks.current = recordTurnEndTick(turnEndTicks.current, { id: ended.id, round: currentRound, dropped: plan.dropped });
            }
            setPersistentFor(persistentDamageItems(conditions).length > 0 ? ended.id : null);
        } else {
            setPersistentFor(null);
        }
        onTurn(next.nextTurnId, next.round);
    };
    const handlePrevTurn = () => {
        const res = prevTurn(entries, currentTurn, currentRound);
        setPersistentFor(null);
        // Back to the turn that had just ended: what its end dropped comes back (only a condition that still has that turn's marker)
        const back = gm ? entries.find(e => e.id === res.prevTurnId) : undefined;
        if (back) {
            const turn = turnEndMark(res.round, back.id);
            const { tick, rest } = takeTurnEndTick(turnEndTicks.current, back.id, res.round);
            turnEndTicks.current = rest;
            const write = conditionWriter(back);
            // Worth a write only when this turn's drop is visible (marker) or was made from here (tick): any other Back changes nothing
            if (write && (tick || conditionsOf(back).some(c => END_OF_TURN_DROP.has(c.id) && c.droppedAt === turn))) {
                planTurnEndUndo(tick?.dropped, turn).forEach(op => write(back.id, op));
            }
        }
        onTurn(res.prevTurnId, res.round);
    };
    const persistentEntry = gm && persistentFor ? entries.find(e => e.id === persistentFor) : undefined;
    const persistentItems = persistentEntry ? persistentDamageItems(conditionsOf(persistentEntry)) : [];
    const reminder = persistentEntry && persistentItems.length > 0 ? (
        <PersistentDamageReminder
            name={persistentEntry.name}
            shownName={nameOf(persistentEntry)}
            monsterId={persistentEntry.isMonster ? persistentEntry.monsterId : undefined}
            items={persistentItems}
            onEnd={item => conditionWriter(persistentEntry)?.(persistentEntry.id, persistentEndOp(item))}
            onApplyDamage={persistentEntry.isMonster && onStats ? total => { void onStats(persistentEntry.id, { kind: 'hp', expression: { kind: 'damage', amount: total } }); } : undefined}
            onDismiss={() => setPersistentFor(null)}
        />
    ) : null;
    return { nextCombatant, handleNextTurn, handlePrevTurn, reminder };
}
