// @vitest-environment happy-dom
/**
 * B21: il toggle «Filtri» dei browser su mobile è raggiungibile con Tab (il checkbox non è display:none) e riceve il
 * focus iniziale del modale al posto di «Annulla»; su desktop resta nascosto.
 */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { focusIntoOverlay, tabbablesIn } from '../../hooks/useEscapeToClose';
import { BrowserFiltersToggle } from './BrowserFiltersToggle';

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: 'it', t: (k: string) => itDict[k] ?? en[k] ?? k }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const css = readFileSync('src/styles/browser-filters-toggle.css', 'utf8');

let container: HTMLDivElement;
let root: Root;
let style: HTMLStyleElement;

async function render(mobile: boolean): Promise<HTMLElement> {
    style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    if (mobile) { const host = document.createElement('div'); host.className = 'mobile-sheet-host'; document.body.appendChild(host); }
    await act(async () => {
        root.render(
            <div className="modal-overlay">
                <div className="selection-modal">
                    <div className="modal-header"><button className="modal-close" aria-label="Chiudi">×</button></div>
                    <div className="browser-filters">
                        <input type="text" className="browser-search" />
                        <BrowserFiltersToggle />
                        <select><option>a</option></select>
                    </div>
                    <div className="modal-footer"><button>Annulla</button></div>
                </div>
            </div>,
        );
    });
    return container.querySelector('.modal-overlay') as HTMLElement;
}

describe('BrowserFiltersToggle: tastiera su mobile', () => {
    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        style.remove();
        document.body.innerHTML = '';
    });

    it('mobile: il checkbox «Filtri» è nel giro del Tab e il focus iniziale va lì, non su «Annulla»', async () => {
        const overlay = await render(true);
        const check = overlay.querySelector('.browser-filters-check') as HTMLInputElement;
        expect(tabbablesIn(overlay)).toContain(check);
        // ordine del Tab = ordine a schermo: ricerca, poi «Filtri»
        const order = tabbablesIn(overlay);
        expect(order.indexOf(overlay.querySelector('.browser-search') as HTMLElement)).toBeLessThan(order.indexOf(check));
        expect(document.querySelector(`label[for="${check.id}"]`)?.textContent).toBe(itDict['browser.filters']);
        expect(focusIntoOverlay(overlay, document, false)).toBe(true);
        expect(document.activeElement).toBe(check);
    });

    it('desktop: nessun toggle, il checkbox resta fuori dal Tab', async () => {
        const overlay = await render(false);
        const check = overlay.querySelector('.browser-filters-check') as HTMLInputElement;
        expect(tabbablesIn(overlay)).not.toContain(check);
    });
});
