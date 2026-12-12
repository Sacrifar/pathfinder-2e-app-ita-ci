/**
 * Boundary locale per i chunk lazy che mancano (lotto H9b, `utils/chunkRecovery.ts`). Dopo un deploy una parte lazy della build vecchia (pagina, scheda, modale) può non caricarsi:
 * senza questo boundary l'errore arrivava all'ErrorBoundary di primo livello, che sostituisce tutta la scheda con «Qualcosa è andato storto». Qui l'errore di chunk si ferma vicino alla
 * parte che manca: l'avviso globale (`ChunkRecoveryNotice`) c'è, il resto resta, il ripiego locale offre «Ricarica» (che prima salva i personaggi).
 *  - un errore che NON è di chunk si rilancia in `render`: arriva al boundary di primo livello come prima;
 *  - la segnalazione al coordinatore è in `componentDidCatch` (non in `getDerivedStateFromError`, che deve essere puro); con `reloading` (la pagina sta per ricaricarsi) si mostra
 *    il caricamento, non l'errore;
 *  - niente «Riprova»: `React.lazy` tiene il rifiuto in cache, un secondo render rilancerebbe senza riscaricare;
 *  - `resetKey` (pagina, scheda, modale aperto): cambiandola il ripiego sparisce, così uscire dalla parte rotta riporta il contenuto buono;
 *  - `silent`: per i punti dei modali, il ripiego è vuoto (basta l'avviso globale).
 */
import { Component, Suspense, type ReactNode } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { isChunkLoadError, type ChunkOutcome } from '../../utils/chunkRecovery';
import { reportChunkFailure } from '../../utils/chunkRecoveryRuntime';
import { reloadAfterFlush } from './reloadAfterFlush';
import '../../styles/pwa-update-notice.css';

/** Il testo con un ripiego bilingue: se è il dizionario stesso a mancare (`t` rende la chiave) il ripiego resta leggibile */
const FALLBACK: Record<string, string> = {
    'chunk.partFailed': 'This part could not be loaded. / Questa parte non si è caricata.',
    'chunk.reload': 'Reload / Ricarica',
    'gameData.loading': 'Loading… / Caricamento…',
};

function LocalFallback({ outcome }: { outcome: ChunkOutcome }) {
    const { t } = useLanguage();
    const text = (key: string) => { const value = t(key); return value && value !== key ? value : FALLBACK[key]; };
    if (outcome === 'reloading') return <p role="status" data-testid="chunk-reloading">{text('gameData.loading')}</p>;
    return (
        <div role="status" data-testid="chunk-fallback" className="chunk-fallback">
            <p>{text('chunk.partFailed')}</p>
            <button type="button" onClick={reloadAfterFlush}>{text('chunk.reload')}</button>
        </div>
    );
}

interface ChunkBoundaryProps {
    children?: ReactNode;
    resetKey?: string | number;
    silent?: boolean;
}

interface ChunkBoundaryState {
    error: unknown;
    outcome: ChunkOutcome;
}

/**
 * `Suspense` that also stops a missing-chunk error silently (the global notice says it): for the lazy modals and browsers, which are mounted only while open, so closing one unmounts
 * the boundary and resets it; a modal that stays mounted passes a `resetKey`.
 */
export function ChunkSuspense({ fallback, resetKey, children }: { fallback: ReactNode; resetKey?: string | number; children?: ReactNode }) {
    return <ChunkBoundary silent resetKey={resetKey}><Suspense fallback={fallback}>{children}</Suspense></ChunkBoundary>;
}

export class ChunkBoundary extends Component<ChunkBoundaryProps, ChunkBoundaryState> {
    state: ChunkBoundaryState = { error: null, outcome: 'notice' };

    static getDerivedStateFromError(error: unknown): Partial<ChunkBoundaryState> {
        return { error };
    }

    componentDidCatch(error: unknown): void {
        if (!isChunkLoadError(error)) return;
        console.error('Lazy chunk failed to load', error);
        // `reloading` → the page is about to reload on the new build; `notice` / `pending` → the global notice is (or will be) up
        this.setState({ outcome: reportChunkFailure() });
    }

    componentDidUpdate(prev: ChunkBoundaryProps): void {
        if (prev.resetKey !== this.props.resetKey && this.state.error !== null) this.setState({ error: null, outcome: 'notice' });
    }

    render(): ReactNode {
        const { error, outcome } = this.state;
        if (error === null) return this.props.children;
        // Not a missing chunk: the top-level boundary shows it as before
        if (!isChunkLoadError(error)) throw error;
        if (this.props.silent) return null;
        return <LocalFallback outcome={outcome} />;
    }
}
