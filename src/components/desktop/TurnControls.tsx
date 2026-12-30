/**
 * The turns of the sheet when no initiative counts them: while a turn of the session's initiative is in progress the hook does
 * (hooks/useTurnEffects.ts), otherwise nothing would ever lower a duration in rounds. These buttons run the very same steps
 * (utils/turnEffects.ts).
 */
import { useState, useSyncExternalStore } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useSessionCharacterRole } from '../../hooks/useSessionCharacterRole';
import type { Character } from '../../types/character';
import { showActionNotice } from '../../utils/actionNotice';
import { getSessionTurn, subscribeSessionTurn } from '../../utils/sessionTurnStore';
import { applyEncounterEndEffects, applyTurnStartEffects, claimTurnMark, clearTurnMarks, endPassingTurnEffects, tickTurnEffects, turnMark, turnMarkKeys } from '../../utils/turnEffects';
import '../../styles/turn-controls.css';

export function TurnControls({ character, onCharacterUpdate }: { character: Character; onCharacterUpdate: (character: Character) => void }) {
    const { t } = useLanguage();
    const role = useSessionCharacterRole(character);
    const turn = useSyncExternalStore(subscribeSessionTurn, getSessionTurn, getSessionTurn);
    const [confirming, setConfirming] = useState(false);
    // The character joined to the session: nothing while the initiative has a turn in progress, or before the session is read
    const table = role === 'self' && turn?.characterId === character.id ? turn : null;
    if (role === 'self' && (!table || table.running)) return null;

    // A tracker stopped on one's own turn (closed table) can take that turn up again: a step done by hand takes the hook's own
    // mark for the round, so it does not run a second time. Stopped on another's turn, or at rest, it takes no mark: one's
    // turn to come is a new one and must count
    const markByHand = (step: 'start' | 'tick') => {
        if (!table || table.currentTurn !== table.uid) return;
        try {
            claimTurnMark(localStorage, turnMarkKeys(character.id)[step], turnMark(table.code, `${table.round}:${table.uid}`));
        } catch { /* storage unavailable: at worst the initiative repeats the step once */ }
    };
    // A finished fight: the next one starts again at round 1 and its first turn counts
    const forgetMarks = () => {
        if (!table) return;
        try { clearTurnMarks(localStorage, character.id); } catch { /* storage unavailable */ }
    };

    const run = (step: (c: Character) => Character, done: string) => {
        // As the session does at every change of turn: what lasted until the end of another creature's turn falls first
        const next = step(endPassingTurnEffects(character));
        if (next !== character) onCharacterUpdate(next);
        // A press that changes nothing still answers
        showActionNotice(t(next !== character ? done : 'turn.nothing'));
    };

    return (
        <div className="turn-controls" role="group" aria-label={t('turn.controls')}>
            <button type="button" className="btn-secondary" onClick={() => { markByHand('start'); run(applyTurnStartEffects, 'turn.startDone'); }}>{t('turn.start')}</button>
            <button type="button" className="btn-secondary" onClick={() => { markByHand('tick'); run(tickTurnEffects, 'turn.endDone'); }}>{t('turn.end')}</button>
            {confirming ? (
                <>
                    {/* It ends the Rage and what lasts for the encounter: a second tap */}
                    <button type="button" className="btn-secondary turn-controls-confirm" onClick={() => { setConfirming(false); forgetMarks(); run(applyEncounterEndEffects, 'turn.encounterDone'); }}>{t('turn.confirmEndEncounter')}</button>
                    <button type="button" className="btn-secondary" onClick={() => setConfirming(false)}>{t('l10n.cancel')}</button>
                </>
            ) : (
                <button type="button" className="btn-secondary turn-controls-encounter" onClick={() => setConfirming(true)}>{t('turn.endEncounter')}</button>
            )}
        </div>
    );
}
