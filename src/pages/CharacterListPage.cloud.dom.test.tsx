// @vitest-environment happy-dom
/**
 * SF2-UX L10 (seguiti): da loggati, importare da file e duplicare dalla lista caricano il personaggio nel cloud UNA volta
 * sola. Lo fa già upsertCharacter (immediate) tramite il cloudSynchronizer: la pagina non deve chiamare anche
 * saveToCloud dell'AuthContext. Pragma valido solo per questo file.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { en } from '../i18n/en';
import { createEmptyCharacter, type Character } from '../types/character';
import { _resetCharacterStorageForTests, getStorageSaveError, setCloudSynchronizer, upsertCharacter, waitForCloudOps } from '../utils/characterStorage';
import { CharacterListPage } from './CharacterListPage';

const auth = vi.hoisted(() => ({ saveToCloud: vi.fn() }));
vi.mock('../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (k: string) => en[k] ?? k, language: 'en' }),
    useLocalizedName: () => (e: { name: string }) => e.name,
}));
vi.mock('../contexts/AuthContext', () => ({
    useAuth: () => ({
        user: { uid: 'utente-di-prova' },
        login: vi.fn(), loading: false, syncCloud: vi.fn(), saveToCloud: auth.saveToCloud, logout: vi.fn(),
    }),
}));
vi.mock('../components/common/useLogoutConfirm', () => ({ useLogoutConfirm: () => ({ requestLogout: vi.fn(), dialog: null }) }));
vi.mock('../data', () => ({ ancestries: [], classes: [] }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const cloudSave = vi.fn();
const cloudDelete = vi.fn();
const pendingSale = {
    saleId: 'vendita-1', code: 'TAVOLO01', fromUid: 'mio', fromName: 'Valeros',
    lines: [{ key: 'corda', label: 'Corda', quantity: 1 }],
    shares: [{ uid: 'kyra', name: 'Kyra', copper: 12 }], sellerCp: 13, totalCp: 25,
};

async function renderPage(): Promise<void> {
    await act(async () => {
        root.render(<MemoryRouter><CharacterListPage /></MemoryRouter>);
    });
}

describe('CharacterListPage: cloud una sola volta (utente loggato)', () => {
    beforeEach(() => {
        localStorage.clear();
        _resetCharacterStorageForTests();
        auth.saveToCloud.mockReset().mockResolvedValue(undefined);
        cloudSave.mockReset().mockResolvedValue(undefined);
        cloudDelete.mockReset().mockResolvedValue(undefined);
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });

    afterEach(async () => {
        vi.unstubAllGlobals();
        setCloudSynchronizer(null);
        await act(async () => { root.unmount(); });
        container.remove();
        document.body.innerHTML = '';
        localStorage.clear();
        _resetCharacterStorageForTests();
    });

    it('aggiorna il livello e la rimozione da un’altra scheda senza risalvare', async () => {
        const pg = { ...createEmptyCharacter(), id: 'pg', name: 'PG', level: 7 };
        localStorage.setItem('pf2e-characters', JSON.stringify([pg]));
        await renderPage();
        setCloudSynchronizer({ save: cloudSave, delete: cloudDelete });
        const level = () => container.querySelector('.tag-level')?.textContent;
        expect(level()).toMatch(/ 7$/);
        localStorage.setItem('pf2e-characters', JSON.stringify([{ ...pg, level: 8 }]));
        await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: 'pf2e-characters' })); });
        expect(level()).toMatch(/ 8$/);
        localStorage.clear();
        await act(async () => { window.dispatchEvent(new StorageEvent('storage', { key: null })); });
        expect(level()).toBeUndefined();
        expect(cloudSave).not.toHaveBeenCalled();
    });

    it('importa da file: il cloudSynchronizer salva una sola volta e saveToCloud della pagina non viene chiamato', async () => {
        await renderPage();
        setCloudSynchronizer({ save: cloudSave, delete: vi.fn().mockResolvedValue(undefined) });
        const input = document.body.querySelector<HTMLInputElement>('input[type="file"]')!;
        const file = new File([JSON.stringify({ ...createEmptyCharacter(), name: 'Dal File', pendingSale, receivedSessionGiftIds: ['coin_sale'] })], 'pg.json', { type: 'application/json' });
        Object.defineProperty(input, 'files', { value: [file], configurable: true });
        await act(async () => { input.dispatchEvent(new Event('change', { bubbles: true })); });
        // La lettura del file e' asincrona: si aspetta il suo effetto (col processo carico 50 ms fissi non bastavano), poi il tempo per un doppione
        for (let giro = 0; giro < 500 && cloudSave.mock.calls.length === 0; giro++) await act(async () => { await new Promise(r => setTimeout(r, 5)); });
        await act(async () => { await new Promise(r => setTimeout(r, 50)); });
        expect(document.body.textContent).toContain('Dal File');
        expect(cloudSave).toHaveBeenCalledTimes(1);
        expect((cloudSave.mock.calls[0][0] as Character).name).toBe('Dal File');
        expect(cloudSave.mock.calls[0][0].pendingSale).toBeUndefined();
        expect(cloudSave.mock.calls[0][0].receivedSessionGiftIds).toBeUndefined();
        expect(auth.saveToCloud).not.toHaveBeenCalled();
    });

    it('duplica: il cloudSynchronizer salva la copia una sola volta e saveToCloud della pagina non viene chiamato', async () => {
        upsertCharacter({ ...createEmptyCharacter(), id: 'originale', name: 'Originale', pendingSale, receivedSessionGiftIds: ['coin_sale'] } as Character, { immediate: true });
        // I pulsanti della carta compaiono con l'hover, o sempre su touch: si emula il touch ((hover: none))
        vi.stubGlobal('matchMedia', (query: string) => ({
            matches: query.includes('hover: none'), media: query, onchange: null,
            addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
        }));
        await renderPage();
        setCloudSynchronizer({ save: cloudSave, delete: vi.fn().mockResolvedValue(undefined) });
        const duplicateButton = document.body.querySelector<HTMLButtonElement>(`button[aria-label="${en['characters.duplicate']}"]`);
        expect(duplicateButton).toBeTruthy();
        await act(async () => { duplicateButton!.click(); });
        expect(cloudSave).toHaveBeenCalledTimes(1);
        const copy = cloudSave.mock.calls[0][0] as Character;
        expect(copy.id).not.toBe('originale');
        expect(copy.name).toContain('Originale');
        expect(copy.pendingSale).toBeUndefined();
        expect(copy.receivedSessionGiftIds).toBeUndefined();
        expect(auth.saveToCloud).not.toHaveBeenCalled();
    });

    // Cancellazione: deleteCharacter chiama gia' cloudSynchronizer.delete (anche se il salvataggio locale fallisce: flush non lancia mai),
    // la pagina non fa una seconda cancellazione (due tombstone per lo stesso id): l'API dell'AuthContext non ha piu' deleteFromCloud,
    // quindi qui si conta solo cloudDelete.
    const deleteFromList = async (beforeConfirm?: () => void): Promise<void> => {
        upsertCharacter({ ...createEmptyCharacter(), id: 'da-cancellare', name: 'Da Cancellare' } as Character, { immediate: true });
        vi.stubGlobal('matchMedia', (query: string) => ({
            matches: query.includes('hover: none'), media: query, onchange: null,
            addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
        }));
        await renderPage();
        setCloudSynchronizer({ save: cloudSave, delete: cloudDelete });
        const deleteButton = document.body.querySelector<HTMLButtonElement>(`button[aria-label="${en['characters.delete']}"]`);
        expect(deleteButton).toBeTruthy();
        await act(async () => { deleteButton!.click(); });
        const confirm = document.body.querySelector<HTMLButtonElement>('button.btn-danger');
        expect(confirm).toBeTruthy();
        beforeConfirm?.();
        await act(async () => { confirm!.click(); });
    };

    it('cancella: il cloudSynchronizer cancella una sola volta', async () => {
        await deleteFromList();
        expect(cloudDelete).toHaveBeenCalledTimes(1);
        expect(cloudDelete).toHaveBeenCalledWith('da-cancellare');
        expect(document.body.textContent).not.toContain('Da Cancellare');
    });

    it('la cancellazione dalla lista e\' tracciata: waitForCloudOps non si risolve finche\' la cancellazione cloud e\' in attesa', async () => {
        let settle!: () => void;
        cloudDelete.mockReset().mockImplementation(() => new Promise<void>((resolve) => { settle = resolve; }));
        await deleteFromList();
        expect(cloudDelete).toHaveBeenCalledTimes(1);
        let done = false;
        const waiting = waitForCloudOps().then(() => { done = true; });
        await new Promise((resolve) => setTimeout(resolve, 20)); // qualche giro del loop: una promessa non tracciata si sarebbe gia' risolta
        expect(done).toBe(false);
        settle();
        await waiting;
        expect(done).toBe(true);
    });

    it('cancella con il salvataggio locale fallito: la cancellazione nel cloud avviene comunque (una volta), come prima', async () => {
        await deleteFromList(() => {
            vi.stubGlobal('localStorage', {
                getItem: () => null,
                setItem: () => { throw new DOMException('full', 'QuotaExceededError'); },
                removeItem: () => {},
            });
        });
        expect(getStorageSaveError()?.reason).toBe('quota'); // il salvataggio locale e' davvero fallito
        expect(cloudDelete).toHaveBeenCalledTimes(1);
        expect(cloudDelete).toHaveBeenCalledWith('da-cancellare');
    });
});
