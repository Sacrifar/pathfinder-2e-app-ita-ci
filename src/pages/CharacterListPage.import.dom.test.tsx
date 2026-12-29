// @vitest-environment happy-dom
/**
 * SF2-UX L10 (S13): «Importa da file» nella lista personaggi, anche vuota. Riusa la pipeline della scheda
 * (importCharacterFileAsNew): il personaggio importato è NUOVO (id nuovo), compare in lista e in localStorage;
 * un file non valido mostra l'errore localizzato e non aggiunge nulla. Pragma valido solo per questo file.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { createEmptyCharacter, type Character } from '../types/character';
import { CHARACTERS_STORAGE_KEY, _resetCharacterStorageForTests, flushCharacterStorage } from '../utils/characterStorage';
import { CharacterListPage } from './CharacterListPage';

const lang = vi.hoisted(() => ({ value: 'en' as 'en' | 'it' }));
vi.mock('../hooks/useLanguage', () => ({
    useLanguage: () => ({
        t: (k: string) => (lang.value === 'it' ? itDict : en)[k] ?? k,
        language: lang.value,
    }),
    useLocalizedName: () => (e: { name: string }) => e.name,
}));
vi.mock('../contexts/AuthContext', () => ({
    useAuth: () => ({
        user: null, login: vi.fn(), loading: false, syncCloud: vi.fn(), saveToCloud: vi.fn(), logout: vi.fn(),
    }),
}));
vi.mock('../components/common/useLogoutConfirm', () => ({ useLogoutConfirm: () => ({ requestLogout: vi.fn(), dialog: null }) }));
vi.mock('../data', () => ({ ancestries: [], classes: [] }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const storedCharacters = (): Character[] => {
    flushCharacterStorage();
    return JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY) ?? '[]') as Character[];
};
const importButton = () =>
    Array.from(document.body.querySelectorAll('button')).find(b => b.textContent?.includes(en['characters.importFromFile']) || b.textContent?.includes(itDict['characters.importFromFile']));
const messageText = () => document.body.querySelector('[data-testid="character-import-message-text"]')?.textContent;
const fileInput = () =>document.body.querySelector<HTMLInputElement>('input[type="file"]')!;

async function renderPage(): Promise<void> {
    await act(async () => {
        root.render(<MemoryRouter><CharacterListPage /></MemoryRouter>);
    });
}

/**
 * Simula la scelta di un file nell'input nascosto e aspetta l'esito dell'importazione (il messaggio di conferma o di errore).
 * Niente attesa a tempo fisso: la lettura del file è asincrona e sotto carico (suite in parallelo) può superare qualunque soglia.
 */
async function chooseFile(content: string): Promise<void> {
    const input = fileInput();
    const file = new File([content], 'pg.json', { type: 'application/json' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    // 1) il «change» azzera il messaggio precedente (setState sincrono nel gestore): lo si fa applicare prima di aspettare il nuovo esito
    await act(async () => {
        input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    // 2) aspetta il messaggio dell'esito (ogni percorso lo produce: ok, errore di lettura, memoria piena)
    await settleUntil(() => !!messageText(), 'nessun messaggio di esito dopo la scelta del file');
}

/**
 * Attende una condizione sul DOM con un `act` breve a ogni giro: dentro un solo `act` lungo React non pubblica i render
 * finché non esce, quindi un `waitFor` interno non vedrebbe mai l'aggiornamento.
 */
async function settleUntil(cond: () => boolean, what: string, timeoutMs = 10_000): Promise<void> {
    const start = Date.now();
    while (!cond()) {
        if (Date.now() - start > timeoutMs) throw new Error(`${what} (dopo ${timeoutMs} ms)`);
        await act(async () => { await new Promise(r => setTimeout(r, 20)); });
    }
}

describe('CharacterListPage: Importa da file', () => {
    beforeEach(() => {
        lang.value = 'en';
        localStorage.clear();
        _resetCharacterStorageForTests();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });

    afterEach(async () => {
        vi.unstubAllGlobals();
        await act(async () => { root.unmount(); });
        container.remove();
        document.body.innerHTML = '';
        localStorage.clear();
        _resetCharacterStorageForTests();
    });

    it('lista vuota: il pulsante «Importa da file» è visibile (IT)', async () => {
        lang.value = 'it';
        await renderPage();
        expect(document.body.textContent).toContain(itDict['characters.empty.title']);
        const b = importButton();
        expect(b).toBeTruthy();
        expect(b!.textContent).toContain('Importa da file');
        expect(fileInput().accept).toContain('json');
    });

    it('JSON valido: il personaggio compare in lista e in localStorage con un id nuovo', async () => {
        await renderPage();
        const source = { ...createEmptyCharacter(), id: 'id-del-file', name: 'Importata Ardita', level: 3 } as Character;
        await chooseFile(JSON.stringify(source));

        expect(document.body.textContent).toContain('Importata Ardita');
        expect(document.body.textContent).not.toContain(en['characters.empty.title']);
        expect(document.body.textContent).toContain(en['menu.importedAsNew']);
        // l'azione resta disponibile anche a lista non vuota
        expect(importButton()).toBeTruthy();
        const saved = storedCharacters();
        expect(saved).toHaveLength(1);
        expect(saved[0].name).toBe('Importata Ardita');
        expect(saved[0].id).not.toBe('id-del-file');
    });

    it('JSON non valido: messaggio d\'errore localizzato (IT), nessun personaggio aggiunto', async () => {
        lang.value = 'it';
        await renderPage();
        await chooseFile('{ questo non è json');
        expect(messageText()).toBe(itDict['menu.importError']);
        expect(document.body.textContent).toContain(itDict['characters.empty.title']);
        expect(storedCharacters()).toHaveLength(0);
    });

    it('JSON valido ma non è un personaggio (es. altro formato): errore, nessun personaggio aggiunto', async () => {
        await renderPage();
        await chooseFile(JSON.stringify({ build: { name: 'Altro formato' } }));
        expect(messageText()).toBe(en['menu.importError']);
        expect(document.body.querySelector('[role="alert"]')).toBeTruthy();
        expect(storedCharacters()).toHaveLength(0);
    });

    it('memoria piena: nessuna conferma «importato come nuovo», errore localizzato (IT) con ✕ che lo chiude', async () => {
        lang.value = 'it';
        await renderPage();
        vi.stubGlobal('localStorage', {
            getItem: () => null,
            setItem: () => { throw new DOMException('full', 'QuotaExceededError'); },
            removeItem: () => {},
        });
        await chooseFile(JSON.stringify({ ...createEmptyCharacter(), name: 'Troppo Grande' }));
        expect(messageText()).toBe(itDict['share.import.error.save']);
        expect(document.body.querySelector('[role="alert"]')).toBeTruthy();
        expect(document.body.textContent).not.toContain(itDict['menu.importedAsNew']);
        await act(async () => { document.body.querySelector<HTMLButtonElement>('[role="alert"] button')!.click(); });
        expect(document.body.querySelector('[role="alert"]')).toBeNull();
    });

    it('contenuti personalizzati mancanti: la conferma porta l\'avviso con gli id e resta finché non si chiude', async () => {
        await renderPage();
        await chooseFile(JSON.stringify({ ...createEmptyCharacter(), name: 'Con Custom', heritageId: 'custom:zzz-test-mancante' }));
        const status = document.body.querySelector('[role="status"]');
        expect(status?.textContent).toContain(en['menu.importedAsNew']);
        expect(status?.textContent).toContain('custom:zzz-test-mancante');
        // l'avviso non sparisce da solo: ha la ✕
        await act(async () => { await new Promise(r => setTimeout(r, 3300)); });
        expect(document.body.querySelector('[role="status"]')).toBeTruthy();
        await act(async () => { document.body.querySelector<HTMLButtonElement>('[role="status"] button')!.click(); });
        expect(document.body.querySelector('[role="status"]')).toBeNull();
    });

    it('conferma semplice: sparisce da sola dopo 3 s', async () => {
        await renderPage();
        await chooseFile(JSON.stringify({ ...createEmptyCharacter(), name: 'Breve' }));
        expect(messageText()).toBe(en['menu.importedAsNew']);
        // il timer è di 3 s: si aspetta che scompaia (con margine ampio sotto carico) invece di un'attesa fissa appena oltre la soglia
        await settleUntil(() => !document.body.querySelector('[role="status"]'), 'la conferma è ancora visibile');
        expect(document.body.querySelector('[role="status"]')).toBeNull();
        expect(document.body.textContent).toContain('Breve');
    });

    it('stesso file scelto due volte: l\'input viene azzerato e la seconda importazione crea un secondo personaggio', async () => {
        await renderPage();
        const content = JSON.stringify({ ...createEmptyCharacter(), id: 'stesso', name: 'Gemella' });
        await chooseFile(content);
        expect(fileInput().value).toBe('');
        await chooseFile(content);
        const saved = storedCharacters();
        expect(saved).toHaveLength(2);
        expect(new Set(saved.map(c => c.id)).size).toBe(2);
    });
});
