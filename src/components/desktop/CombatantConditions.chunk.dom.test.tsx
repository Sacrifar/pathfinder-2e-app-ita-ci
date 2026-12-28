// @vitest-environment happy-dom
/**
 * Lotto I5: il browser delle condizioni (lazy, in portale) di `CombatantConditions` con il chunk mancante (vecchia build dopo un deploy).
 * Prima il rifiuto saliva al boundary della rotta e il ripiego prendeva il posto di tutta la pagina; ora lo ferma `ChunkSuspense` sul
 * browser: il resto resta, l'avviso globale c'è (`reportChunkFailure`), il tasto «Aggiungi» resta usabile.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

const reportChunkFailure = vi.fn(() => 'notice' as const);
vi.mock('../../utils/chunkRecoveryRuntime', async importOriginal => ({ ...(await importOriginal<object>()), reportChunkFailure: () => reportChunkFailure() }));
// Il chunk di ConditionBrowser manca: l'accesso al modulo fallisce come un import dinamico rifiutato
vi.mock('./ConditionBrowser', () => ({
    get ConditionBrowser(): never { throw new Error('Failed to fetch dynamically imported module: https://x/assets/js/ConditionBrowser-abc.js'); },
}));

import { CombatantConditions } from './CombatantConditions';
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
    document.body.innerHTML = '';
});

describe('CombatantConditions: chunk del browser delle condizioni mancante', () => {
    it('la pagina resta (nessun riquadro che prende il posto di tutto), l\'avviso globale è segnalato', async () => {
        await act(async () => {
            root.render(<LanguageProvider><ChunkBoundary resetKey="/gm">
                <p data-testid="resto">resto della pagina</p>
                <CombatantConditions name="Goblin" conditions={[]} onChange={vi.fn()} />
            </ChunkBoundary></LanguageProvider>);
        });
        const add = container.querySelector<HTMLButtonElement>('.gm-condition-add')!;
        expect(add).toBeTruthy();
        await act(async () => { add.click(); });
        await act(async () => { await Promise.resolve(); await Promise.resolve(); });
        expect(reportChunkFailure).toHaveBeenCalled();
        expect(document.querySelector('[data-testid="chunk-fallback"]'), 'nessun riquadro di ripiego a tutta pagina').toBeNull();
        expect(container.querySelector('[data-testid="resto"]'), 'il resto della pagina c\'è ancora').toBeTruthy();
        expect(container.querySelector('.gm-condition-add'), 'il tasto Aggiungi resta').toBeTruthy();
    });
});
