// @vitest-environment happy-dom
/**
 * Lotto I5: `SessionQueueGate` sta in App.tsx fuori dai boundary di rotta. Con il chunk di `SessionQueue` mancante (vecchia build dopo un deploy)
 * il rifiuto saliva all'ErrorBoundary di primo livello («Qualcosa è andato storto»). Ora lo ferma `ChunkSuspense`: il resto dell'app resta,
 * l'avviso globale è segnalato.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

const reportChunkFailure = vi.fn(() => 'notice' as const);
vi.mock('../../utils/chunkRecoveryRuntime', async importOriginal => ({ ...(await importOriginal<object>()), reportChunkFailure: () => reportChunkFailure() }));
vi.mock('../../services/sessionLazy', () => ({
    hasStoredSession: () => true,
    hasPendingSessionRolls: () => false,
    loadGmSessionRetrying: () => Promise.resolve({}),
}));
vi.mock('./SessionQueue', () => ({
    get SessionQueue(): never { throw new Error('Failed to fetch dynamically imported module: https://x/assets/js/SessionQueue-abc.js'); },
}));

import { SessionQueueGate } from './SessionQueueGate';
import { ChunkBoundary } from '../common/ChunkBoundary';
import { LanguageProvider } from '../../hooks/useLanguage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    reportChunkFailure.mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try { localStorage.clear(); localStorage.setItem('pf2e-language', 'en'); } catch { /* nessun localStorage */ }
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    vi.restoreAllMocks();
    act(() => { root.unmount(); });
    container.remove();
});

describe('SessionQueueGate: chunk di SessionQueue mancante', () => {
    it('il resto dell\'app resta, nessun riquadro a tutta pagina, avviso globale segnalato', async () => {
        await act(async () => {
            root.render(<LanguageProvider><ChunkBoundary resetKey="/">
                <p data-testid="resto">resto dell'app</p>
                <SessionQueueGate />
            </ChunkBoundary></LanguageProvider>);
        });
        await act(async () => { await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); });
        expect(reportChunkFailure).toHaveBeenCalled();
        expect(container.querySelector('[data-testid="chunk-fallback"]')).toBeNull();
        expect(container.querySelector('[data-testid="resto"]')).toBeTruthy();
    });
});
