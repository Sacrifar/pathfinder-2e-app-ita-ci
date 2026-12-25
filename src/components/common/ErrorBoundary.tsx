/**
 * ErrorBoundary di primo livello (B575): un errore di rendering (es. `GameDataNotReadyError`, chunk lazy non caricato) non lascia
 * piu' la pagina bianca ma un messaggio con «Ricarica». Sta in App.tsx sopra tutte le rotte; il LanguageProvider e' sopra App
 * (bootstrap.tsx), quindi il fallback puo' usare `t()`. Non intercetta errori in handler o codice asincrono (limite di React).
 */
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { isChunkLoadError } from '../../utils/chunkRecovery';
import { reportChunkFailure } from '../../utils/chunkRecoveryRuntime';

export function ErrorFallback({ onReload }: { onReload: () => void }) {
    const { t } = useLanguage();
    return (
        <div role="alert" style={{
            display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
            gap: '12px', minHeight: '100vh', padding: '16px', textAlign: 'center', color: '#444',
        }}>
            <h1 style={{ margin: 0, fontSize: '1.4rem' }}>{t('errorBoundary.title')}</h1>
            <p style={{ margin: 0, maxWidth: '36rem' }}>{t('errorBoundary.message')}</p>
            <button type="button" onClick={onReload}>{t('errorBoundary.reload')}</button>
        </div>
    );
}

interface ErrorBoundaryProps {
    children?: ReactNode;
    /** Per i test: di default ricarica la pagina */
    onReload?: () => void;
}

interface ErrorBoundaryState {
    error: unknown;
    failed: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
    state: ErrorBoundaryState = { error: null, failed: false };

    static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
        return { error, failed: true };
    }

    componentDidCatch(error: unknown, info: ErrorInfo): void {
        console.error('Unhandled rendering error', error, info.componentStack);
        // A lazy page whose chunk is gone after a deploy: one guarded reload on the new build (lotto H9); the fallback below stays as the manual «Reload»
        if (isChunkLoadError(error)) reportChunkFailure();
    }

    private reload = (): void => {
        if (this.props.onReload) this.props.onReload();
        else window.location.reload();
    };

    render(): ReactNode {
        if (this.state.failed) return <ErrorFallback onReload={this.reload} />;
        return this.props.children;
    }
}
