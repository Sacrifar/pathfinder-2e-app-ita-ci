/**
 * Gate dei dati di gioco (fase 8, lotto 2). I dati (~24 MB, `data/gameDataLoader.ts`) non si caricano piu' all'avvio:
 * le rotte che usano i getter del loader (`getFeats()`, `getSpells()`...) sono avvolte da questo gate, che non rende i figli
 * finche' `loadGameData()` non ha risolto. La home `/` e la 404 restano fuori e si aprono senza scaricare il blob.
 * Fallback: lo stesso `PageLoader` delle rotte lazy; in errore (rete caduta sul chunk) messaggio e «Riprova».
 * Velo (`overlay`): e' un dialogo modale in attesa (role="dialog", aria-modal, aria-busy), prende il focus al montaggio ed Esc lo chiude
 * chiamando `onClose` (B571); senza `onClose` Esc non fa nulla. `data-focus-transient`: il velo si smonta da solo, quindi
 * `useEscapeToClose` non lo registra come elemento a cui restituire il focus (resta il pulsante che ha aperto il modale).
 */
import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { loadGameData } from '../../data/gameDataLoader';
import { isGameDataReady } from '../../data/gameDataStore';
import { useLanguage } from '../../hooks/useLanguage';
import { PageLoader } from './PageLoader';
import { isChunkLoadError } from '../../utils/chunkRecovery';
import { reportChunkFailure } from '../../utils/chunkRecoveryRuntime';

type GateState = 'loading' | 'ready' | 'error';

interface GameDataGateProps {
    children?: ReactNode;
    /** Per i modali aperti da pagine fuori dal gate (home): caricamento ed errore in un velo a tutto schermo, senza spostare la pagina. */
    overlay?: boolean;
    /** Solo con `overlay`: pulsante «Chiudi» sul velo (rete lenta o in errore). */
    onClose?: () => void;
}

export function GameDataGate({ children, overlay = false, onClose }: GameDataGateProps) {
    const { t } = useLanguage();
    const [state, setState] = useState<GateState>(() => (isGameDataReady() ? 'ready' : 'loading'));
    const [attempt, setAttempt] = useState(0);
    const veilRef = useRef<HTMLDivElement | null>(null);

    // Velo (overlay): il focus passa al velo appena si monta, cosi' la tastiera non resta sulla pagina coperta e Esc arriva qui
    // L'elemento che aveva il focus prima del velo (il pulsante che ha aperto il modale) si ricorda alla prima presa di focus,
    // cosi' la chiusura del velo (Esc o «Chiudi», B578) glielo restituisce invece di lasciarlo su <body>.
    const openerRef = useRef<HTMLElement | null>(null);
    useEffect(() => {
        const veil = veilRef.current;
        if (!overlay || state === 'ready' || !veil) return;
        const active = document.activeElement as HTMLElement | null;
        if (!openerRef.current && active && active !== document.body && active !== veil && !veil.contains(active)) {
            openerRef.current = active;
        }
        veil.focus({ preventScroll: true });
    }, [overlay, state]);

    useEffect(() => {
        if (isGameDataReady()) { setState('ready'); return; }
        let cancelled = false;
        setState('loading');
        loadGameData().then(
            () => { if (!cancelled) setState('ready'); },
            (err) => {
                console.error('Game data failed to load', err);
                // A chunk gone after a deploy (stale build): the retry button could never succeed; one guarded reload on the new build, else the notice (lotto H9)
                if (isChunkLoadError(err)) reportChunkFailure();
                if (!cancelled) setState('error');
            },
        );
        return () => { cancelled = true; };
    }, [attempt]);

    if (state === 'ready') return <>{children}</>;
    // Esc chiude il velo solo se c'e' `onClose`; senza, il velo non si chiude (ma gli unici usi, in HomePage, passano `onClose`)
    // Chiusura del velo: prima il focus torna all'elemento di apertura (se ancora nel documento), poi `onClose` smonta il velo
    const closeVeil = () => {
        const opener = openerRef.current;
        if (opener?.isConnected && !(opener as HTMLButtonElement).disabled) opener.focus({ preventScroll: true });
        onClose?.();
    };
    const onVeilKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key !== 'Escape' || !onClose) return;
        e.preventDefault();
        closeVeil();
    };
    const wrap = (inner: ReactElement): ReactElement => (overlay ? (
        <div
            ref={veilRef}
            role="dialog"
            aria-modal="true"
            aria-busy={state === 'loading'}
            aria-label={state === 'error' ? t('gameData.loadErrorLabel') : t('gameData.loading')}
            data-focus-transient=""
            tabIndex={-1}
            onKeyDown={onVeilKeyDown}
            style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(255,255,255,0.92)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', overflow: 'auto', outline: 'none' }}
        >
            {inner}
            {onClose && <button type="button" onClick={closeVeil}>{t('common.close')}</button>}
        </div>
    ) : inner);
    if (state === 'error') {
        return wrap(
            <div role="alert" style={{
                display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
                gap: '12px', minHeight: '60vh', padding: '16px', textAlign: 'center', color: '#666',
            }}>
                <p style={{ margin: 0, fontSize: '1.1rem' }}>{t('gameData.loadError')}</p>
                <button type="button" onClick={() => setAttempt(n => n + 1)}>{t('gameData.retry')}</button>
            </div>,
        );
    }
    return wrap(<PageLoader />);
}
