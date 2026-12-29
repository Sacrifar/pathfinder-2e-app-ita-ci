import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../hooks/useLanguage';
import { BrowsePage } from './BrowsePage';
import { ClassBrowser } from '../components/desktop/ClassBrowser';
import { classes } from '../data';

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

    it.each([['it', 'Variabile', 'Tradizione variabile in base alla scelta'], ['en', 'Variable', 'Tradition varies by choice']])('tradizione variabile in elenco e nella scelta della classe (%s)', (lang, short, full) => {
        localStorage.setItem('pf2e-language', lang);
        expect.soft(render('/browse/classes').split('>' + short + '<')).toHaveLength(4);
        for (const name of ['Witch', 'Summoner', 'Sorcerer']) {
            const id = classes.find(c => c.name === name)!.id;
            const html = renderToStaticMarkup(<LanguageProvider><ClassBrowser currentClassId={id} onClose={() => undefined} onSelect={() => undefined} /></LanguageProvider>);
            expect.soft(html.includes('>' + full + '<'), name).toBe(true);
        }
    });

    it('renders a known category', () => {
        const html = render('/browse/classes');
        expect(html).toContain('browse-page');
        expect(html).toContain('browser-list');
    });

    it('does not crash on an unknown category (redirects instead of reading items of undefined)', () => {
        expect(() => render('/browse/traits')).not.toThrow();
    });
});
