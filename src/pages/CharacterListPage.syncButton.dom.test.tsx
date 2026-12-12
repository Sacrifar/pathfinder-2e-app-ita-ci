// @vitest-environment happy-dom
/**
 * FL-F3 (qa-ondata3-finale.md): il pulsante piccolo «Sync» accanto all'utente in «I miei personaggi» aveva l'etichetta inglese scritta a mano e il
 * title fisso «Sincronizzazione in corso...», anche da fermo. Ora etichetta e title vengono dai dizionari e il title segue lo stato.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { _resetCharacterStorageForTests, upsertCharacter } from '../utils/characterStorage';
import { createEmptyCharacter } from '../types/character';
import { CharacterListPage } from './CharacterListPage';

const h = vi.hoisted(() => ({ lang: 'it' as 'en' | 'it', finishSync: null as null | (() => void) }));
vi.mock('../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (k: string) => (h.lang === 'it' ? itDict : en)[k] ?? k, language: h.lang }),
    useLocalizedName: () => (e: { name: string }) => e.name,
}));
vi.mock('../contexts/AuthContext', () => ({
    useAuth: () => ({
        user: { uid: 'utente-di-prova', displayName: 'Sacrifar Rossi', email: null, photoURL: null },
        login: vi.fn(), loading: false, saveToCloud: vi.fn(), logout: vi.fn(),
        syncCloud: () => new Promise(resolve => { h.finishSync = () => resolve({ uploaded: 0, downloaded: 0 }); }),
    }),
}));
vi.mock('../components/common/useLogoutConfirm', () => ({ useLogoutConfirm: () => ({ requestLogout: vi.fn(), dialog: null }) }));
vi.mock('../data', () => ({ ancestries: [], classes: [] }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const syncButton = () => container.querySelector('button.btn-ghost svg[data-icon="sync"]')?.closest('button') as HTMLButtonElement;

describe.each([
    ['it', 'Sincronizza', 'Sincronizza i personaggi con il cloud', 'Sincronizzazione in corso...'],
    ['en', 'Sync', 'Sync your characters with the cloud', 'Syncing...'],
] as const)('pulsante «Sync» della lista (%s)', (lang, label, idleTitle, busyTitle) => {
    beforeEach(() => {
        h.lang = lang;
        h.finishSync = null;
        localStorage.clear();
        _resetCharacterStorageForTests();
        // con la lista vuota la pagina mostra la vista «nessun personaggio», senza la barra dell'utente
        upsertCharacter({ ...createEmptyCharacter(), id: 'taren', name: 'Taren' });
        vi.stubGlobal('alert', vi.fn());
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        vi.unstubAllGlobals();
        await act(async () => { root.unmount(); });
        container.remove();
    });

    it('da fermo: etichetta e title nella lingua; durante la sincronizzazione il title dice «in corso», poi torna', async () => {
        await act(async () => { root.render(<MemoryRouter><CharacterListPage /></MemoryRouter>); });
        const button = syncButton();
        expect(button.textContent?.trim()).toBe(label);
        expect(button.getAttribute('title')).toBe(idleTitle);
        await act(async () => { button.click(); });
        expect(syncButton().getAttribute('title')).toBe(busyTitle);
        expect(syncButton().disabled).toBe(true);
        await act(async () => { h.finishSync?.(); });
        expect(syncButton().getAttribute('title')).toBe(idleTitle);
        expect(syncButton().textContent?.trim()).toBe(label);
    });
});
