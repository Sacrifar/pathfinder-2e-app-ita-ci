import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { activeSession, watchSession, type ActiveSession } from '../services/gmSession';
import { applyEncounterEndEffects, applyTurnStartEffects, claimTurnMark, clearTurnMarks, endPassingTurnEffects, hasTurnPassed, isEncounterEndTransition,endedTurnKey, startedTurnKey, tickTurnEffects, turnMark, turnMarkKeys, type TurnSnapshot } from '../utils/turnEffects';
import type { Character } from '../types/character';
import { sessionCharacterRole } from '../utils/sessionCharacter';
import { setSessionTurn } from '../utils/sessionTurnStore';

/**
 * Applies the turn effects of the remote session's initiative: at the start of the owner's turn the durations in rounds
 * (offers, buffs, received effects, Rage, forms, summons…), at its end the conditions and what lasts "until the end of
 * your turn", and the reset effects when the initiative is cleared (see turnEffects.ts). Clearing the initiative ends
 * the encounter: what ends with it (the Rage) ends here.
 * Only the character joined to the session ticks, only while its sheet is open; a per-character localStorage key stops
 * two tabs ticking the same turn.
 * While no turn is in progress the sheet's buttons (TurnControls) take over: what the hook read is published for them
 * (sessionTurnStore.ts). On a tracker stopped on the owner's turn a step they run takes the same mark, so the hook does not repeat it.
 */
export function useTurnEffects(character: Character | null, onCharacterUpdate: (c: Character) => void): void {
    const { user } = useAuth();
    const [active, setActive] = useState<ActiveSession | null>(activeSession);
    const characterRef = useRef(character);
    characterRef.current = character;
    const updateRef = useRef(onCharacterUpdate);
    updateRef.current = onCharacterUpdate;
    const characterId = character?.id;

    useEffect(() => {
        const update = () => setActive(activeSession());
        window.addEventListener('pf2e-session', update);
        update();
        return () => window.removeEventListener('pf2e-session', update);
    }, [user]);

    useEffect(() => {
        if (!active || active.gm || !characterId) return;
        let prev: TurnSnapshot | null = null; // the first snapshot only sets the baseline
        // The sheet's own turn buttons read this: they are there while no turn of the initiative is in progress
        const publish = (round: number, currentTurn: string, running: boolean) => setSessionTurn({ code: active.code, uid: active.uid, characterId, round, currentTurn, running });
        const stop = watchSession(active.code, session => {
            const next: TurnSnapshot = { currentTurn: session.currentTurn || '', round: session.round ?? 1, initiativeClearedAt: session.initiativeClearedAt };
            publish(next.round, next.currentTurn, !session.closed && !!(next.currentTurn || session.pendingTurn));
            const key = prev ? endedTurnKey(prev, next, active.uid) : null;
            const sKey = prev ? startedTurnKey(prev, next, active.uid) : null;
            const encounterEnded = prev ? isEncounterEndTransition(prev, next) : false;
            const passed = prev ? hasTurnPassed(prev, next) : false;
            prev = next;
            let current = characterRef.current;
            // The character joined to the session: the initiative counts only its turns
            const joined = (c: Character) => c.id === characterId && sessionCharacterRole(c) === 'self';
            // Another creature's turn is over (whoever's): what lasted until its end falls, before the owner's own counts below
            if (passed && current && joined(current)) {
                const dropped = endPassingTurnEffects(current);
                if (dropped !== current) { current = dropped; updateRef.current(dropped); }
            }
            if (sKey && current && joined(current)) {
                try {
                    if (claimTurnMark(localStorage, turnMarkKeys(characterId).start, turnMark(active.code, sKey))) {
                        const started = applyTurnStartEffects(current);
                        if (started !== current) updateRef.current(started);
                    }
                } catch { /* storage unavailable: a step that fails must not stop the listener; the cards stay editable by hand */ }
            }
            if (encounterEnded && current && joined(current)) {
                // A new combat starts again at round 1: forget the old marks so its first turn is not taken for a repeat
                try { clearTurnMarks(localStorage, characterId); } catch { /* storage unavailable */ }
                const reset = applyEncounterEndEffects(current);
                // The end-of-turn tick below may run in this same snapshot (initiative cleared during one's own turn): it must start from the reset sheet
                if (reset !== current) { current = reset; updateRef.current(reset); }
            }
            if (!key || !current || !joined(current)) return;
            try {
                if (!claimTurnMark(localStorage, turnMarkKeys(characterId).tick, turnMark(active.code, key))) return;
            } catch {
                return;
            }
            const ticked = tickTurnEffects(current);
            if (ticked !== current) updateRef.current(ticked);
        }, e => {
            // Nobody will advance the turns from here: the buttons come back
            publish(1, '', false);
            console.error('Session turn tracking unavailable', e);
        });
        return () => {
            stop?.();
            setSessionTurn(null);
        };
    }, [active, characterId]);
}
