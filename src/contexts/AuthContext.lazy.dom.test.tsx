// @vitest-environment happy-dom
/**
 * AuthProvider con Firebase su richiesta (avvio leggero, passo 2): con il promemoria «non collegato» (`'0'`) Firebase non si scarica;
 * con `'1'` o senza promemoria sì e l'utente si ripristina; il passaggio del puntatore su un pulsante `data-auth-login` lo scarica prima
 * del clic; `popup-blocked` dopo un download fatto al clic avvisa di toccare di nuovo.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';

const loginWithGoogle = vi.fn();
const subscribeToAuth = vi.fn((cb: (user: unknown) => void) => { cb(null); return () => undefined; });
vi.mock('../services/firebaseSync', () => ({
    loginWithGoogle: (...args: unknown[]) => loginWithGoogle(...args),
    subscribeToAuth: (cb: (user: unknown) => void) => subscribeToAuth(cb),
    getCurrentFirebaseUser: () => null,
    isCloudSyncCancelledError: () => false,
    cancelRunningCloudSync: () => undefined,
    saveCharacterToCloud: vi.fn(), deleteCharacterFromCloud: vi.fn(), syncCharactersThrottled: vi.fn(),
    syncCharactersOnReconnect: vi.fn(), syncCharactersWithCloud: vi.fn(), loadCharactersFromCloud: vi.fn(),
    logoutAndClearLocal: vi.fn(),
}));

import { AuthProvider, useAuth } from './AuthContext';
import { LanguageProvider } from '../hooks/useLanguage';
import { AUTH_HINT_KEY } from '../services/authHint';
import { getActionNotice, clearActionNotice } from '../utils/actionNotice';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let api: ReturnType<typeof useAuth>;
function Probe() {
    api = useAuth();
    return <button type="button" data-auth-login data-testid="login">login</button>;
}
let container: HTMLDivElement;
let root: Root;
const mount = () => act(async () => { root.render(<LanguageProvider><AuthProvider><Probe /></AuthProvider></LanguageProvider>); });
const settle = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });

beforeEach(() => {
    localStorage.removeItem(AUTH_HINT_KEY);
    loginWithGoogle.mockReset();
    subscribeToAuth.mockClear();
    clearActionNotice();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.removeItem(AUTH_HINT_KEY);
});

describe('AuthProvider: Firebase su richiesta', () => {
    it('promemoria «non collegato»: non si abbona a Firebase all\'avvio e `loading` finisce subito', async () => {
        localStorage.setItem(AUTH_HINT_KEY, '0');
        await mount();
        await settle();
        expect(subscribeToAuth).not.toHaveBeenCalled();
        expect(api.loading).toBe(false);
        expect(api.user).toBeNull();
    });

    it('senza promemoria (primo avvio dopo l\'aggiornamento) si abbona una volta e salva la risposta', async () => {
        await mount();
        await settle();
        expect(subscribeToAuth).toHaveBeenCalledTimes(1);
        expect(localStorage.getItem(AUTH_HINT_KEY)).toBe('0');
    });

    it('il passaggio del puntatore su un pulsante di accesso scarica Firebase prima del clic', async () => {
        localStorage.setItem(AUTH_HINT_KEY, '0');
        await mount();
        await settle();
        expect(subscribeToAuth).not.toHaveBeenCalled();
        const button = container.querySelector('[data-testid="login"]')!;
        await act(async () => { button.dispatchEvent(new Event('pointerover', { bubbles: true })); });
        await settle();
        expect(subscribeToAuth).toHaveBeenCalledTimes(1);
    });

    it('login con popup bloccato dopo un download fatto al clic: avviso «tocca di nuovo» e l\'errore risale', async () => {
        localStorage.setItem(AUTH_HINT_KEY, '0');
        await mount();
        await settle();
        loginWithGoogle.mockRejectedValue(Object.assign(new Error('blocked'), { code: 'auth/popup-blocked' }));
        await act(async () => { await expect(api.login()).rejects.toThrow('blocked'); });
        expect(getActionNotice()?.message).toMatch(/(Tap "Sign in with Google" again|Tocca di nuovo «Accedi con Google»)/);
    });

    it('login con Firebase già pronto (passaggio del puntatore): niente avviso se il popup fallisce per altro', async () => {
        localStorage.setItem(AUTH_HINT_KEY, '0');
        await mount();
        await act(async () => { container.querySelector('[data-testid="login"]')!.dispatchEvent(new Event('pointerover', { bubbles: true })); });
        await settle();
        loginWithGoogle.mockRejectedValue(Object.assign(new Error('closed'), { code: 'auth/popup-closed-by-user' }));
        await act(async () => { await expect(api.login()).rejects.toThrow('closed'); });
        expect(getActionNotice()).toBeNull();
    });
});
