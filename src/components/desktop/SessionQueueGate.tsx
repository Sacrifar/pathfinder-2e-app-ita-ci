import { lazy, useCallback, useEffect, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { ChunkSuspense } from '../common/ChunkBoundary';
import { hasPendingSessionRolls, hasStoredSession, loadGmSessionRetrying, peekGmSession } from '../../services/sessionLazy';

// Avvio leggero (passo 2): SessionQueue porta con se' la sessione remota e quindi Firebase. Si carica solo se questo browser ha una
// sessione salvata o dei tiri in coda da pubblicare (tiri fatti offline), oppure quando se ne avvia una (`activateSession` scrive lo slot e
// lancia `pf2e-session`). Una volta montata RESTA montata: quando il GM espelle il giocatore lo slot si svuota prima di `pf2e-session-removed`
// e smontarla farebbe sparire l'avviso di rimozione, l'errore di sessione e gli avvisi dei regali. Prima di montarla si scarica `gmSession` con
// qualche tentativo (rete lenta o caduta; si riprova anche al ritorno della rete): se non ci si riesce un avviso con «Riprova».
const SessionQueue = lazy(() => import('./SessionQueue').then((m) => ({ default: m.SessionQueue })));

// AuthProvider remounts this gate on account changes. The returning author
// can still have suspended edits in the loaded module even without a table.
const needsSessionModule = () => hasStoredSession() || hasPendingSessionRolls() || !!peekGmSession()?.waitingTables().length;

export function SessionQueueGate() {
    const { t } = useLanguage();
    const [needed, setNeeded] = useState(needsSessionModule);
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => {
        // Latch: `needed` only goes from false to true
        const update = () => { if (needsSessionModule()) setNeeded(true); };
        const failedJoin = () => setNeeded(true);
        const retryOnline = () => { update(); setAttempt((n) => n + 1); };
        update();
        window.addEventListener('pf2e-session', update);
        window.addEventListener('pf2e-join-failed', failedJoin);
        window.addEventListener('storage', update);
        window.addEventListener('online', retryOnline);
        return () => {
            window.removeEventListener('pf2e-session', update);
            window.removeEventListener('pf2e-join-failed', failedJoin);
            window.removeEventListener('storage', update);
            window.removeEventListener('online', retryOnline);
        };
    }, []);
    useEffect(() => {
        if (!needed || ready) return;
        let cancelled = false;
        setFailed(false);
        loadGmSessionRetrying()
            .then(() => { if (!cancelled) setReady(true); })
            .catch((err) => { console.error('Session module failed to load', err); if (!cancelled) setFailed(true); });
        return () => { cancelled = true; };
    }, [needed, ready, attempt]);
    const retry = useCallback(() => setAttempt((n) => n + 1), []);
    if (!needed) return null;
    if (failed) {
        return (
            <div role="alert" style={{ position: 'fixed', left: 8, bottom: 8, zIndex: 9999, padding: '6px 10px', borderRadius: 6, background: 'rgba(20, 24, 33, 0.95)', border: '1px solid rgba(212, 154, 55, 0.5)', color: '#d49a37', fontSize: 13 }}>
                {t('session.loadFailed')}{' '}
                <button type="button" onClick={retry}>{t('session.loadRetry')}</button>
            </div>
        );
    }
    if (!ready) return null;
    // Chunk di SessionQueue mancante (vecchia build): si ferma qui, l'avviso globale c'è e il resto dell'app resta (lotto I5)
    return <ChunkSuspense fallback={null}><SessionQueue /></ChunkSuspense>;
}
