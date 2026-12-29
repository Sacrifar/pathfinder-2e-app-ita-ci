// @vitest-environment happy-dom
/**
 * Lotto H9: quando un chunk non si carica e la pagina non si ricarica da sola, l'avviso lo dice (mai la scheda in inglese in silenzio), in italiano e in inglese, con «Ricarica».
 * Il coordinatore è un singleton di modulo: ogni caso lo importa da capo (`vi.resetModules`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => { container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); vi.restoreAllMocks(); vi.resetModules(); });

describe('Avviso dei contenuti mancanti', () => {
    it.each([['it', /senza connessione/, 'Ricarica'], ['en', /offline/, 'Reload']] as const)('lingua %s: nessun avviso finché non c\'è un errore; poi testo e pulsante', async (language, text, button) => {
        vi.resetModules();
        localStorage.setItem('pf2e-language', language);
        const { LanguageProvider } = await import('../../hooks/useLanguage');
        const { chunkRecovery } = await import('../../utils/chunkRecoveryRuntime');
        const { ChunkRecoveryNotice } = await import('./ChunkRecoveryNotice');
        await act(async () => { root.render(<LanguageProvider><ChunkRecoveryNotice /></LanguageProvider>); });
        expect(container.querySelector('[data-testid="chunk-recovery-notice"]')).toBeNull();
        // senza rete la pagina non può scaricare la build nuova: niente ricaricamento, l'avviso
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
        await act(async () => { expect(chunkRecovery.report()).toBe('notice'); });
        const notice = container.querySelector('[data-testid="chunk-recovery-notice"]');
        expect(notice, 'avviso').toBeTruthy();
        expect(notice!.textContent).toMatch(text);
        expect(notice!.querySelector('button')!.textContent).toBe(button);
    });
});
