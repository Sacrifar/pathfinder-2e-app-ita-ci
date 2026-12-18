import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';

// Stato di autenticazione finto: i punti con il pulsante «Accedi» devono restare neutri finché `loading` è true.
const authState: { user: unknown; loading: boolean } = { user: null, loading: true };
vi.mock('../contexts/AuthContext', () => ({
    useAuth: () => ({ ...authState, login: vi.fn(), logout: vi.fn() }),
}));
const media = { desktop: true };
vi.mock('../hooks/useMediaQuery', () => ({ useMediaQuery: () => media.desktop }));
// Qui non serve il vero Firebase (initializeFirestore() chiamato due volte nello stesso worker lancia "has already been called with different options").
vi.mock('../services/firebase', () => ({ app: {}, auth: { currentUser: null }, db: {}, googleProvider: {}, firebaseConfig: {} }));
vi.mock('../hooks/useDiceRoller', () => ({
    useDiceRoller: () => ({ rolls: [], setRolls: vi.fn(), rollDice: vi.fn(), isRolling: false }),
}));

// Import statici dopo i vi.mock: il setup (src/testSetup.ts) rivaluta da solo i moduli UI prima di un file con mock; layout, gestore
// sessione e LanguageProvider condividono la stessa istanza del contesto perche' sono rivalutati insieme.
import { ResponsiveLayout } from './ResponsiveLayout';
import { GMSessionManager } from '../components/desktop/GMSessionManager';
import { LanguageProvider } from '../hooks/useLanguage';

const LOGIN_LABELS = [en['auth.loginGoogle'], itDict['auth.loginGoogle'], en['gm.sessionLogin'], itDict['gm.sessionLogin']];

function renderLayout(path = '/browse'): string {
    return renderToStaticMarkup(
        <MemoryRouter initialEntries={[path]}>
            <LanguageProvider><ResponsiveLayout><div /></ResponsiveLayout></LanguageProvider>
        </MemoryRouter>
    );
}

function renderManager(): string {
    return renderToStaticMarkup(
        <MemoryRouter>
            <LanguageProvider><GMSessionManager /></LanguageProvider>
        </MemoryRouter>
    );
}

describe('Stato neutro durante la verifica dell\'accesso (D1)', () => {
    beforeEach(() => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => store.get(k) ?? null,
            setItem: (k: string, v: string) => { store.set(k, v); },
            removeItem: (k: string) => { store.delete(k); },
        });
        // Senza lingua salvata la lingua segue il browser (D7): fissata a en-US perche' il test non dipenda dal PC
        vi.stubGlobal('navigator', { language: 'en-US' });
        authState.user = null;
        authState.loading = true;
        media.desktop = true;
    });
    afterEach(() => { vi.unstubAllGlobals(); });

    it('barra laterale desktop: con loading non mostra «Accedi con Google»', () => {
        const html = renderLayout();
        for (const label of LOGIN_LABELS) expect(html).not.toContain(label);
        expect(html).toContain(en['auth.checking']);
    });

    it('barra laterale desktop: senza utente e a verifica finita mostra il pulsante', () => {
        authState.loading = false;
        const html = renderLayout();
        expect(html).toContain(en['auth.loginGoogle']);
        expect(html).not.toContain(en['auth.checking']);
    });

    it('intestazione mobile: con loading nessun pulsante di accesso', () => {
        media.desktop = false;
        const html = renderLayout();
        expect(html).not.toContain(`aria-label="${en['auth.loginGoogle']}"`);
        authState.loading = false;
        expect(renderLayout()).toContain(`aria-label="${en['auth.loginGoogle']}"`);
    });

    it('pannello Game Master: con loading non mostra «Accedi con Google», a verifica finita sì', () => {
        const loadingHtml = renderManager();
        for (const label of LOGIN_LABELS) expect(loadingHtml).not.toContain(label);
        expect(loadingHtml).toContain(en['auth.checking']);

        authState.loading = false;
        const doneHtml = renderManager();
        expect(doneHtml).toContain(en['gm.sessionLogin']);
        expect(doneHtml).not.toContain(en['auth.checking']);
    });
});
