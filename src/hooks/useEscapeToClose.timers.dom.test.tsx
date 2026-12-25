// @vitest-environment happy-dom
/**
 * useEscapeToClose: i timer del ripristino del focus (60 ms dopo Esc, 0 ms dopo la rimozione di un overlay) non devono
 * sopravvivere allo smontaggio dell'hook. Se scattassero dopo la chiusura dell'ambiente di test (o della finestra)
 * `restoreFocusAfterClose` leggerebbe `document` che non c'e' piu': «ReferenceError: document is not defined».
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { useEscapeToClose } from './useEscapeToClose';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Planner() {
    useEscapeToClose();
    const [open, setOpen] = useState(false);
    return (
        <>
            <button type="button" id="card" onClick={() => setOpen(true)}>Apri</button>
            {open && (
                <div className="modal-overlay">
                    <div className="selection-modal">
                        <div className="modal-header"><button type="button" className="modal-close" onClick={() => setOpen(false)}>x</button></div>
                        <div className="modal-content"><button type="button" id="voce">Voce</button></div>
                    </div>
                </div>
            )}
        </>
    );
}

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    vi.useRealTimers();
    container.remove();
    document.body.innerHTML = '';
});

describe('useEscapeToClose: nessun timer residuo dopo lo smontaggio', () => {
    it('Esc che chiude un modale e smontaggio subito dopo: nessun timer pendente, nessun errore quando scadrebbe', async () => {
        await act(async () => { root.render(<Planner />); });
        const card = document.getElementById('card') as HTMLElement;
        act(() => { card.focus(); card.click(); });
        await act(async () => { await vi.advanceTimersByTimeAsync(1); });
        expect(document.querySelector('.modal-overlay')).not.toBeNull();
        act(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); });
        act(() => { root.unmount(); });
        expect(vi.getTimerCount()).toBe(0);
        expect(() => vi.advanceTimersByTime(200)).not.toThrow();
    });

    it('overlay rimosso e smontaggio prima del timer a 0 ms: nessun timer pendente', async () => {
        await act(async () => { root.render(<Planner />); });
        const card = document.getElementById('card') as HTMLElement;
        act(() => { card.focus(); card.click(); });
        await act(async () => { await vi.advanceTimersByTimeAsync(1); });
        act(() => { document.querySelector<HTMLElement>('.modal-close')!.click(); });
        await act(async () => { await Promise.resolve(); }); // il MutationObserver (microtask) accoda il timer di ripristino
        act(() => { root.unmount(); });
        expect(vi.getTimerCount()).toBe(0);
    });
});
