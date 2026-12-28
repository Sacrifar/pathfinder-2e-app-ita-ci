import React, { useEffect, useSyncExternalStore } from 'react';
import { activeSession, watchSession } from '../../services/gmSession';
import { reportSessionListenerFailure } from '../../services/sessionFeedback';
import { getTactics } from '../../data/tactics';
import { useLanguage, useLocalizedDescription, useLocalizedName } from '../../hooks/useLanguage';
import { dismissTacticSignal, getTacticSignalNotices, subscribeAllyOffers } from '../../services/allyOffersStore';
import { isSignalTurnOver } from '../../utils/tacticSignal';
import '../../styles/tactic-signal.css';

/**
 * Avviso per chi gioca con un Comandante: la tattica segnalata, con il suo testo, finche' non lo si chiude o l'iniziativa lascia il turno in cui e' partito.
 * Montato da SessionQueue (solo giocatore in sessione, dati di gioco pronti).
 */
/** Per gli avvisi senza turno di invio: i dati arrivati entro questo tempo dall'ascolto sono la partenza */
const SETTLE_MS = 3000;

export const TacticSignalNotices: React.FC = () => {
    const { t } = useLanguage();
    const getName = useLocalizedName();
    const getDescription = useLocalizedDescription();
    const notices = useSyncExternalStore(subscribeAllyOffers, getTacticSignalNotices, getTacticSignalNotices);
    const open = notices.length > 0;

    // Il documento della sessione si ascolta solo a avviso aperto
    useEffect(() => {
        const code = open ? activeSession()?.code : undefined;
        if (!code) return;
        let previous: string | undefined;
        const settledAt = Date.now() + SETTLE_MS;
        return watchSession(code, session => {
            const current = `${session.round ?? 1}|${session.currentTurn || ''}`;
            const settled = Date.now() >= settledAt;
            getTacticSignalNotices().filter(n => isSignalTurnOver(n.turn, previous, current, settled)).forEach(n => dismissTacticSignal(n.id));
            previous = current;
        }, error => void reportSessionListenerFailure(code, error, 'Session turn unavailable for tactic notices'));
    }, [open]);

    return (
        // Sempre nel DOM: uno screen reader annuncia il testo aggiunto a una regione che c'era gia'
        <div className="tactic-signals" role="status">
            {notices.map(notice => {
                const tactic = getTactics().find(x => x.id === notice.tactic);
                if (!tactic) return null;
                const tacticName = getName(tactic);
                const template = t('tactics.signal.notice');
                // Il punto della frase non si aggiunge a un nome che ha gia' la sua punteggiatura («Colpire Forte!», «Aspetta...»)
                const message = (/[.!?…]$/.test(tacticName) ? template.replace('{tactic}.', '{tactic}') : template)
                    .replace('{name}', () => notice.fromName || t('character.unnamed'))
                    .replace('{tactic}', () => tacticName);
                return (
                    <div key={notice.id} className="tactic-signal">
                        <p>{message}</p>
                        <details>
                            <summary>{t('tactics.signal.read')}</summary>
                            <div className="tactic-signal-text" dangerouslySetInnerHTML={{ __html: getDescription(tactic) }} />
                        </details>
                        <button type="button" onClick={() => dismissTacticSignal(notice.id)}>{t('tactics.signal.dismiss')}</button>
                    </div>
                );
            })}
        </div>
    );
};

export default TacticSignalNotices;
