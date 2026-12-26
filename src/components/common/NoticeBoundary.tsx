/**
 * Boundary minimo per gli avvisi globali (`PwaUpdateNotice`, `ChunkRecoveryNotice`), che in App.tsx stanno FUORI dall'ErrorBoundary di primo livello (lotto H9b): senza questo,
 * un errore nel loro render smonterebbe tutta l'app (schermo bianco). In caso di errore non mostra nulla (un avviso è accessorio) e scrive l'errore in console.warn.
 */
import { Component, type ReactNode } from 'react';

interface NoticeBoundaryState {
    failed: boolean;
}

export class NoticeBoundary extends Component<{ children?: ReactNode }, NoticeBoundaryState> {
    state: NoticeBoundaryState = { failed: false };

    static getDerivedStateFromError(): NoticeBoundaryState {
        return { failed: true };
    }

    componentDidCatch(error: unknown): void {
        console.warn('Notice failed to render', error);
    }

    render(): ReactNode {
        return this.state.failed ? null : this.props.children;
    }
}
