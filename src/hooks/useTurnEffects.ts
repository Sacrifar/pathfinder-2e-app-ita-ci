import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { activeSession, watchSession, type ActiveSession, type Member } from '../services/gmSession';
import { applyEncounterEndEffects, applyTurnStartEffects, claimTurnMark, clearTurnMarks, endPassingTurnEffects, hasTurnPassed, isEncounterEndTransition,endedTurnKey, startedTurnKey, tickTurnEffects, turnMark, turnMarkKeys, type TurnSnapshot } from '../utils/turnEffects';
import type { Character } from '../types/character';
import { sessionMemberSlot } from '../utils/sessionMemberStorage';

function sessionCharacterId(active: ActiveSession): string | null {
    try {
        const member = JSON.parse(sessionMemberSlot().read() || 'null') as Member | null;
        return member && member.uid === active.uid ? member.characterId : null;
    } catch {
        return null;
    }
}

/**
 * Applies the turn effects of the remote session's initiative: at the start of the owner's turn the durations in rounds
 * (offers, buffs, received effects, Rage, forms, summons…), at its end the conditions and what lasts "until the end of
 * your turn", and the reset effects when the initiative is cleared (see turnEffects.ts). Clearing the initiative ends
 * the encounter: what ends with it (the Rage) ends here.
 * Only the character joined to the session ticks, only while its sheet is open; a per-character localStorage key stops
 * two tabs ticking the same turn.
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
        return watchSession(active.code, session => {
            const next: TurnSnapshot = { currentTurn: session.currentTurn || '', round: session.round ?? 1, initiativeClearedAt: session.initiativeClearedAt };
            const key = prev ? endedTurnKey(prev, next, active.uid) : null;
            const sKey = prev ? startedTurnKey(prev, next, active.uid) : null;
            const encounterEnded = prev ? isEncounterEndTransition(prev, next) : false;
            const passed = prev ? hasTurnPassed(prev, next) : false;
            prev = next;
            let current = characterRef.current;
            // Another creature's turn is over (whoever's): what lasted until its end falls, before the owner's own counts below
            if (passed && current && current.id === characterId && sessionCharacterId(active) === characterId) {
                const dropped = endPassingTurnEffects(current);
                if (dropped !== current) { current = dropped; updateRef.current(dropped); }
            }
            if (sKey && current && current.id === characterId && sessionCharacterId(active) === characterId) {
                try {
                    if (claimTurnMark(localStorage, turnMarkKeys(characterId).start, turnMark(active.code, sKey))) {
                        const started = applyTurnStartEffects(current);
                        if (started !== current) updateRef.current(started);
                    }
                } catch { /* storage unavailable: the manual button still works */ }
            }
            if (encounterEnded && current && current.id === characterId && sessionCharacterId(active) === characterId) {
                // A new combat starts again at round 1: forget the old marks so its first turn is not taken for a repeat
                try { clearTurnMarks(localStorage, characterId); } catch { /* storage unavailable */ }
                const reset = applyEncounterEndEffects(current);
                // The end-of-turn tick below may run in this same snapshot (initiative cleared during one's own turn): it must start from the reset sheet
                if (reset !== current) { current = reset; updateRef.current(reset); }
            }
            if (!key || !current || current.id !== characterId || sessionCharacterId(active) !== characterId) return;
            try {
                if (!claimTurnMark(localStorage, turnMarkKeys(characterId).tick, turnMark(active.code, key))) return;
            } catch {
                return;
            }
            const ticked = tickTurnEffects(current);
            if (ticked !== current) updateRef.current(ticked);
        }, e => console.error('Session turn tracking unavailable', e));
    }, [active, characterId]);
}
