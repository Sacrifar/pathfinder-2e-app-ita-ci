import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../hooks/useLanguage';
import { BrowsePage } from './BrowsePage';

function render(path: string): string {
    return renderToStaticMarkup(
        <MemoryRouter initialEntries={[path]}>
            <LanguageProvider>
                <Routes>
                    <Route path="/browse/:category?" element={<BrowsePage />} />
                </Routes>
            </LanguageProvider>
        </MemoryRouter>
    );
}

describe('BrowsePage category from the URL', () => {
    beforeEach(() => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => { store.set(k, v); },
            removeItem: (k: string) => { store.delete(k); },
        });
    });
    afterEach(() => { vi.unstubAllGlobals(); });

    it('renders a known category', () => {
        const html = render('/browse/classes');
        expect(html).toContain('browse-page');
        expect(html).toContain('browser-list');
    });

    it('does not crash on an unknown category (redirects instead of reading items of undefined)', () => {
        expect(() => render('/browse/traits')).not.toThrow();
    });
});
