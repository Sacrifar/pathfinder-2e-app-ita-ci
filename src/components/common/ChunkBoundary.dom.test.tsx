// @vitest-environment happy-dom
/**
 * Lotto H9b: un chunk lazy che manca a scheda già aperta (oltre i 20 s: nessun ricaricamento da soli) non deve far sparire la scheda dietro la schermata intera «Qualcosa è andato
 * storto». Il boundary locale (`ChunkBoundary`) ferma l'errore di chunk vicino alla parte che manca: l'avviso (`ChunkRecoveryNotice`) c'è, il resto della scheda resta, il ripiego locale
 * offre «Ricarica». Un errore che non è di chunk arriva ancora all'ErrorBoundary di primo livello. Il coordinatore è un singleton di modulo: ogni caso lo importa da capo.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, lazy, Suspense, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    vi.resetModules();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); sessionStorage.clear(); vi.restoreAllMocks(); vi.useRealTimers(); vi.resetModules(); });

const missingChunk = () => lazy(() => Promise.reject(new Error('Failed to fetch dynamically imported module: https://x/assets/js/BrowsePage-abc.js')));

async function load() {
    const { LanguageProvider } = await import('../../hooks/useLanguage');
    const { ErrorBoundary } = await import('./ErrorBoundary');
    const { ChunkBoundary } = await import('./ChunkBoundary');
    const { ChunkRecoveryNotice } = await import('./ChunkRecoveryNotice');
    return { LanguageProvider, ErrorBoundary, ChunkBoundary, ChunkRecoveryNotice };
}

describe('Chunk lazy mancante a scheda già aperta (oltre i 20 s)', () => {
    it('avviso presente, il resto della scheda resta, nessuna schermata intera; nessun ricaricamento da soli né segno in sessionStorage', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
        const { LanguageProvider, ErrorBoundary, ChunkBoundary, ChunkRecoveryNotice } = await load();
        const Missing = missingChunk();
        vi.setSystemTime(new Date('2026-01-01T00:00:21Z')); // la pagina è aperta da 21 s
        const reload = vi.fn();
        await act(async () => {
            root.render(
                <LanguageProvider>
                    <ErrorBoundary onReload={reload}>
                        <div data-testid="sheet-rest">resto della scheda</div>
                        <ChunkBoundary>
                            <Suspense fallback={<p>carico…</p>}><Missing /></Suspense>
                        </ChunkBoundary>
                    </ErrorBoundary>
                    <ChunkRecoveryNotice />
                </LanguageProvider>,
            );
        });
        await act(async () => { await Promise.resolve(); });
        expect(container.querySelector('[data-testid="sheet-rest"]'), 'la scheda c\'è ancora').toBeTruthy();
        expect(container.querySelector('[data-testid="chunk-recovery-notice"]'), 'avviso').toBeTruthy();
        expect(container.querySelector('[data-testid="chunk-fallback"]'), 'ripiego locale').toBeTruthy();
        expect(container.textContent).not.toMatch(/Qualcosa è andato storto|Something went wrong/);
        expect(sessionStorage.getItem('pf2e-chunk-reload')).toBeNull();
    });

    it('un errore che NON è di chunk non è inghiottito: arriva alla schermata di primo livello', async () => {
        const { LanguageProvider, ErrorBoundary, ChunkBoundary } = await load();
        const Broken = () => { throw new Error('x is not a function'); };
        await act(async () => {
            root.render(
                <LanguageProvider>
                    <ErrorBoundary onReload={() => undefined}>
                        <ChunkBoundary><Broken /></ChunkBoundary>
                    </ErrorBoundary>
                </LanguageProvider>,
            );
        });
        expect(container.querySelector('[data-testid="chunk-fallback"]')).toBeNull();
        expect(container.querySelector('[role="alert"]')).toBeTruthy();
    });

    it('«resetKey»: cambiando pagina / scheda il ripiego sparisce e torna il contenuto buono', async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
        const { LanguageProvider, ChunkBoundary } = await load();
        const Missing = missingChunk();
        vi.setSystemTime(new Date('2026-01-01T00:00:21Z')); // scheda in uso: niente ricaricamento da soli, il ripiego locale
        let setTab: (tab: string) => void = () => undefined;
        const Host = () => {
            const [tab, set] = useState('a');
            setTab = set;
            return <ChunkBoundary resetKey={tab}>{tab === 'a' ? <Suspense fallback={null}><Missing /></Suspense> : <p data-testid="good">scheda buona</p>}</ChunkBoundary>;
        };
        await act(async () => { root.render(<LanguageProvider><Host /></LanguageProvider>); });
        await act(async () => { await Promise.resolve(); });
        expect(container.querySelector('[data-testid="chunk-fallback"]')).toBeTruthy();
        await act(async () => { setTab('b'); });
        expect(container.querySelector('[data-testid="chunk-fallback"]')).toBeNull();
        expect(container.querySelector('[data-testid="good"]')).toBeTruthy();
    });

    it('«silent»: nei punti dei modali il ripiego è vuoto (basta l\'avviso globale)', async () => {
        const { LanguageProvider, ChunkBoundary } = await load();
        const Missing = missingChunk();
        await act(async () => { root.render(<LanguageProvider><ChunkBoundary silent><Suspense fallback={null}><Missing /></Suspense></ChunkBoundary></LanguageProvider>); });
        await act(async () => { await Promise.resolve(); });
        expect(container.querySelector('[data-testid="chunk-fallback"]')).toBeNull();
        expect(container.textContent).toBe('');
    });
});
