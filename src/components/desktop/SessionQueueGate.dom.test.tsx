// @vitest-environment happy-dom
/**
 * SessionQueueGate (avvio leggero, passo 2): niente caricamento senza sessione salvata né tiri in coda; con l'una o gli altri carica `gmSession`
 * e monta SessionQueue; una volta montata RESTA montata anche quando lo slot della sessione si svuota (espulsione del giocatore: l'avviso
 * di rimozione arriva dopo); il caricamento fallito mostra l'avviso con «Riprova».
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

const state = { stored: false, pending: false, loadFails: false };
const loadGmSessionRetrying = vi.fn(() => (state.loadFails ? Promise.reject(new Error('offline')) : Promise.resolve({})));
vi.mock('../../services/sessionLazy', () => ({
    hasStoredSession: () => state.stored,
    hasPendingSessionRolls: () => state.pending,
    peekGmSession: () => null,
    loadGmSessionRetrying: () => loadGmSessionRetrying(),
}));
vi.mock('./SessionQueue', () => ({ SessionQueue: () => <div data-testid="queue">queue</div> }));

import { SessionQueueGate } from './SessionQueueGate';
import { LanguageProvider } from '../../hooks/useLanguage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
const flush = () => act(async () => { await Promise.resolve(); await Promise.resolve(); });

beforeEach(() => {
    state.stored = false; state.pending = false; state.loadFails = false;
    loadGmSessionRetrying.mockClear();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    vi.restoreAllMocks();
});

describe('SessionQueueGate', () => {
    it('senza sessione salvata né tiri in coda non carica nulla', async () => {
        await act(async () => { root.render(<LanguageProvider><SessionQueueGate /></LanguageProvider>); });
        await flush();
        expect(loadGmSessionRetrying).not.toHaveBeenCalled();
        expect(container.querySelector('[data-testid="queue"]')).toBeNull();
    });

    it('con una sessione salvata carica e monta SessionQueue; se lo slot si svuota (espulsione) resta montata', async () => {
        state.stored = true;
        await act(async () => { root.render(<LanguageProvider><SessionQueueGate /></LanguageProvider>); });
        await flush();
        expect(loadGmSessionRetrying).toHaveBeenCalled();
        expect(container.querySelector('[data-testid="queue"]')).not.toBeNull();
        state.stored = false;
        await act(async () => { window.dispatchEvent(new Event('pf2e-session')); });
        await flush();
        expect(container.querySelector('[data-testid="queue"]')).not.toBeNull();
    });

    it('con soli tiri in coda (offline, nessuna sessione) monta SessionQueue per svuotarla', async () => {
        state.pending = true;
        await act(async () => { root.render(<LanguageProvider><SessionQueueGate /></LanguageProvider>); });
        await flush();
        expect(container.querySelector('[data-testid="queue"]')).not.toBeNull();
    });

    it('una sessione che parte dopo il primo render monta SessionQueue all\'evento pf2e-session', async () => {
        await act(async () => { root.render(<LanguageProvider><SessionQueueGate /></LanguageProvider>); });
        state.stored = true;
        await act(async () => { window.dispatchEvent(new Event('pf2e-session')); });
        await flush();
        expect(container.querySelector('[data-testid="queue"]')).not.toBeNull();
    });

    it('caricamento fallito: avviso con «Riprova», che riprova e poi monta', async () => {
        state.stored = true; state.loadFails = true;
        await act(async () => { root.render(<LanguageProvider><SessionQueueGate /></LanguageProvider>); });
        await flush();
        const alert = container.querySelector('[role="alert"]');
        expect(alert).not.toBeNull();
        expect(container.querySelector('[data-testid="queue"]')).toBeNull();
        state.loadFails = false;
        await act(async () => { alert!.querySelector('button')!.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
        await flush();
        expect(container.querySelector('[role="alert"]')).toBeNull();
        expect(container.querySelector('[data-testid="queue"]')).not.toBeNull();
    });
});
