import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { activeSession, watchSession, type ActiveSession } from '../services/gmSession';
import {
    applyEncounterEndEffects, applyTurnStartEffects, claimTurnMark, clearTurnMarks, endPassingTurnEffects, hasTurnPassed,
    isEncounterEndTransition, endedTurnKey, startedTurnKey, tickTurnEffects, turnMark, turnMarkKeys, type TurnSnapshot,
} from '../utils/turnEffects';
import type { Character } from '../types/character';
import { sessionCharacterRole } from '../utils/sessionCharacter';
import { setSessionTurn } from '../utils/sessionTurnStore';
import { getCharacter } from '../utils/characterStorage';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { shouldAdoptStoredCopy } from '../utils/storedCopyAdoption';

function applyTransition(current: Character, active: ActiveSession, before: TurnSnapshot, next: TurnSnapshot, clear?: number) {
    let updated = hasTurnPassed(before, next) ? endPassingTurnEffects(current) : current;
    if (clear) {
        try { clearTurnMarks(localStorage, current.id); } catch { /* storage unavailable */ }
        updated = { ...applyEncounterEndEffects(updated), lastInitiativeClear: { sessionCode: active.code, initiativeClearedAt: clear } };
    }
    const start = startedTurnKey(before, next, active.uid);
    const end = endedTurnKey(before, next, active.uid);
    try {
        if (start && claimTurnMark(localStorage, turnMarkKeys(current.id).start, turnMark(active.code, start))) {
            updated = applyTurnStartEffects(updated);
        }
        if (end && claimTurnMark(localStorage, turnMarkKeys(current.id).tick, turnMark(active.code, end))) {
            updated = tickTurnEffects(updated);
        }
    } catch { /* storage unavailable: keep the other changes and the listener */ }
    return updated;
}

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
    const { user, syncCloud } = useAuth();
    const syncRef = useRef(user ? syncCloud : null);
    syncRef.current = user ? syncCloud : null;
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
        let stopped = false;
        const joined = (c: Character | null): c is Character => {
            const session = activeSession();
            return !stopped && c?.id === characterId && session?.code === active.code && session.uid === active.uid && sessionCharacterRole(c) === 'self';
        };
        const latest = () => {
            const current = characterRef.current;
            if (!joined(current)) return null;
            // A download can be in storage before CharacterSheetPage's deferred adoption runs.
            const stored = getCharacter(characterId);
            // A sync may also have removed a character deleted on another device.
            if (!stored && syncRef.current) return null;
            return stored && shouldAdoptStoredCopy(stored, current, characterId) ? prepareStoredCharacter(stored) : current;
        };
        const alreadyApplied = (c: Character, at: number) =>
            c.lastInitiativeClear?.sessionCode === active.code && c.lastInitiativeClear.initiativeClearedAt >= at;

        // A sleeping phone can receive the table before the PC's newer sheet. Sync before
        // stamping an edit, otherwise the stale reset itself wins the updatedAt comparison.
        // Keep subsequent turns in order while waiting, including the first of a new fight.
        const pending: TurnSnapshot[] = [];
        let busy = false;
        const drain = async () => {
            if (busy || stopped) return;
            busy = true;
            try {
                while (pending.length && !stopped) {
                    const next = pending[0];
                    const before = prev;
                    let current = latest();
                    const at = next.initiativeClearedAt;
                    const clear = before && isEncounterEndTransition(before, next) ? at : undefined;
                    if (current && clear && !alreadyApplied(current, clear) && syncRef.current) {
                        try {
                            await syncRef.current();
                        } catch {
                            // Never upload an unchecked reset. Retry with the next snapshot or reconnect.
                            return;
                        }
                        current = latest();
                    }
                    pending.shift();
                    prev = next;
                    if (!before || !current || (clear && alreadyApplied(current, clear))) continue;
                    const updated = applyTransition(current, active, before, next, clear);
                    if (updated !== current) {
                        characterRef.current = updated;
                        updateRef.current(updated);
                    }
                }
            } finally {
                busy = false;
            }
        };
        const retry = () => { void drain(); };
        window.addEventListener('online', retry);
        const stop = watchSession(active.code, session => {
            const next: TurnSnapshot = { currentTurn: session.currentTurn || '', round: session.round ?? 1, initiativeClearedAt: session.initiativeClearedAt };
            const last = pending[pending.length - 1] ?? prev;
            if ((next.initiativeClearedAt ?? 0) < (last?.initiativeClearedAt ?? 0)) return;
            publish(next.round, next.currentTurn, !session.closed && !!(next.currentTurn || session.pendingTurn));
            if (!last || last.currentTurn !== next.currentTurn || last.round !== next.round || isEncounterEndTransition(last, next)) {
                pending.push(next);
            }
            retry();
        }, e => {
            // Nobody will advance the turns from here: the buttons come back
            publish(1, '', false);
            console.error('Session turn tracking unavailable', e);
        });
        return () => {
            stopped = true;
            window.removeEventListener('online', retry);
            stop?.();
            setSessionTurn(null);
        };
    }, [active, characterId]);
}
