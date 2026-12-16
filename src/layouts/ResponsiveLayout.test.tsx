import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const media = vi.hoisted(() => ({ desktop: false }));

vi.mock('../hooks/useMediaQuery', () => ({ useMediaQuery: () => media.desktop }));
vi.mock('../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: 'it', toggleLanguage: () => undefined, t: (key: string) => key }),
}));
vi.mock('../contexts/AuthContext', () => ({
    useAuth: () => ({ user: null, login: () => Promise.resolve(), loading: false }),
}));
vi.mock('../components/common/useLogoutConfirm', () => ({
    useLogoutConfirm: () => ({ requestLogout: () => undefined, dialog: null }),
}));

// Import statico dopo i vi.mock: il setup (src/testSetup.ts) rivaluta da solo i moduli UI prima di un file con mock.
import { ResponsiveLayout } from './ResponsiveLayout';

function render(pathname: string): string {
    // react-router's <Link> usa useLayoutEffect: in SSR React avvisa a ogni Link, rumore senza informazione
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
        return renderToStaticMarkup(
            <MemoryRouter initialEntries={[pathname]}>
                <ResponsiveLayout><p>contenuto</p></ResponsiveLayout>
            </MemoryRouter>,
        );
    } finally {
        spy.mockRestore();
    }
}

describe('ResponsiveLayout: navigazione in basso su telefono (F6 L16-9)', () => {
    beforeEach(() => { media.desktop = false; });

    it('su /gm/monsters la mobile-nav globale non c\'è, l\'intestazione è ridotta e ha il menu ☰', () => {
        const html = render('/gm/monsters');
        expect(html).not.toContain('class="mobile-nav"');
        expect(html).not.toContain('mobile-nav-item');
        expect(html).toContain('app-container--gm-mobile');
        expect(html).toContain('mobile-header');
        expect(html).toContain('gm-mobile-menu-btn');
        expect(html).toContain('aria-expanded="false"');
        expect(html).toContain('contenuto');
    });

    it('su una pagina diversa (/browse) la mobile-nav c\'è e il menu ☰ no', () => {
        const html = render('/browse');
        expect(html).toContain('class="mobile-nav"');
        expect(html).toContain('mobile-nav-item');
        expect(html).not.toContain('app-container--gm-mobile');
        expect(html).not.toContain('gm-mobile-menu-btn');
    });

    it('su desktop /gm/monsters usa la barra laterale e nessuna delle due barre da telefono', () => {
        media.desktop = true;
        const html = render('/gm/monsters');
        expect(html).toContain('main-sidebar');
        expect(html).not.toContain('mobile-nav');
        expect(html).not.toContain('app-container--gm-mobile');
    });
});
