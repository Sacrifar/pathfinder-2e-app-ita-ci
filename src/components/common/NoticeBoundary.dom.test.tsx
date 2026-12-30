// @vitest-environment happy-dom
/**
 * Lotto H9b: gli avvisi globali (aggiornamento, contenuti mancanti) stanno FUORI dall'ErrorBoundary di primo livello: se uno va in errore durante il render senza un boundary proprio
 * si smonterebbe tutta l'app (schermo bianco). `NoticeBoundary` rende `null` e scrive l'errore in console.warn: il resto dell'app resta.
 */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { NoticeBoundary } from './NoticeBoundary';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); vi.restoreAllMocks(); });

describe('NoticeBoundary', () => {
    it('un avviso che lancia un errore non smonta il resto dell\'app: nessun elemento al suo posto, errore in console.warn', async () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        const Broken = () => { throw new Error('notice render failed'); };
        await act(async () => {
            root.render(
                <>
                    <NoticeBoundary><div className="pwa-notice-stack"><Broken /></div></NoticeBoundary>
                    <div data-testid="app-rest">resto dell'app</div>
                </>,
            );
        });
        expect(container.querySelector('[data-testid="app-rest"]'), 'il resto dell\'app c\'è ancora').toBeTruthy();
        expect(container.querySelector('.pwa-notice-stack'), 'il contenitore rotto non c\'è').toBeNull();
        expect(warn).toHaveBeenCalled();
        expect(String(warn.mock.calls[0]?.[1] ?? warn.mock.calls[0]?.[0])).toMatch(/notice render failed|notice/i);
    });

    it('senza errori rende i figli così come sono', async () => {
        await act(async () => { root.render(<NoticeBoundary><div className="pwa-notice-stack"><p data-testid="ok">avviso</p></div></NoticeBoundary>); });
        expect(container.querySelector('.pwa-notice-stack [data-testid="ok"]')).toBeTruthy();
    });

    it('App.tsx avvolge il contenitore degli avvisi nel NoticeBoundary', () => {
        const app = readFileSync('src/App.tsx', 'utf8');
        expect(app).toMatch(/<NoticeBoundary>\s*<div className="pwa-notice-stack">/);
    });
});
