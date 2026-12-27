// @vitest-environment happy-dom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { loadContentTranslations } from '../../data/i18n';
import { ContentBrowser } from './ContentBrowser';

// Lotto 2U, DIF-5: su telefono le etichette di una riga di /browse stanno sotto il nome, quindi la riga (altezza fissata dalla
// lista virtuale, il CSS non può farla crescere) è più alta. Da 768 px in su resta come prima.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root | undefined;

beforeAll(async () => { await loadContentTranslations(); });
afterEach(async () => {
    if (root) await act(async () => { root!.unmount(); });
    root = undefined;
    container?.remove();
    localStorage.clear();
    vi.unstubAllGlobals();
});

async function rowHeights(narrow: boolean): Promise<{ row: string; slot: string; secondTop: string }> {
    vi.stubGlobal('matchMedia', (query: string) => ({
        matches: narrow && query === '(max-width: 767.98px)', media: query,
        addEventListener: () => { /* fermo */ }, removeEventListener: () => { /* fermo */ },
    }));
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root!.render(<LanguageProvider><ContentBrowser category="deities" /></LanguageProvider>); });
    const [first, second] = Array.from(container.querySelectorAll<HTMLElement>('.content-browser-row'));
    return { row: first.style.height, slot: first.parentElement!.style.height, secondTop: second.parentElement!.style.top };
}

describe('/browse: altezza delle righe', () => {
    it('su telefono la riga è alta 84 px in un posto di 92', async () => {
        expect(await rowHeights(true)).toEqual({ row: '84px', slot: '92px', secondTop: '92px' });
    });

    it('da 768 px in su resta di 56 px in un posto di 64', async () => {
        expect(await rowHeights(false)).toEqual({ row: '56px', slot: '64px', secondTop: '64px' });
    });
});
