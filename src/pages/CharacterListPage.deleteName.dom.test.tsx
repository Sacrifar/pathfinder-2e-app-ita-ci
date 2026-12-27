// @vitest-environment happy-dom
/**
 * QA n252: il dialogo di eliminazione diceva «Sei sicuro di voler eliminare ?» senza il nome (personaggio con il nome fatto di soli spazi).
 * Il nome mostrato è quello del personaggio ripulito, altrimenti «Avventuriero sconosciuto» / «Unknown Adventurer».
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { createEmptyCharacter } from '../types/character';
import { _resetCharacterStorageForTests, upsertCharacter } from '../utils/characterStorage';
import { CharacterListPage } from './CharacterListPage';

const lang = vi.hoisted(() => ({ current: 'en' as 'en' | 'it' }));
vi.mock('../hooks/useLanguage', async () => {
    const { en: english } = await import('../i18n/en');
    const { it: italiano } = await import('../i18n/it');
    return {
        useLanguage: () => ({ t: (k: string) => ((lang.current === 'it' ? italiano : english) as Record<string, string>)[k] ?? k, language: lang.current }),
        useLocalizedName: () => (e: { name: string }) => e.name,
    };
});
vi.mock('../contexts/AuthContext', () => ({
    useAuth: () => ({ user: null, login: vi.fn(), loading: false, syncCloud: vi.fn(), saveToCloud: vi.fn(), logout: vi.fn() }),
}));
vi.mock('../components/common/useLogoutConfirm', () => ({ useLogoutConfirm: () => ({ requestLogout: vi.fn(), dialog: null }) }));
vi.mock('../data', () => ({ ancestries: [], classes: [] }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

async function openDeleteDialog(name: string): Promise<string> {
    upsertCharacter({ ...createEmptyCharacter(), id: 'pg-prova', name }, { immediate: true });
    // I pulsanti della carta compaiono con l'hover, o sempre su touch: si emula il touch ((hover: none))
    vi.stubGlobal('matchMedia', (query: string) => ({
        matches: query.includes('hover: none'), media: query, onchange: null,
        addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
    }));
    await act(async () => { root.render(<MemoryRouter><CharacterListPage /></MemoryRouter>); });
    const label = (lang.current === 'it' ? italian : en)['characters.delete'];
    const button = document.body.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
    await act(async () => { button.click(); });
    return document.body.querySelector('.modal-content, .selection-modal, [role="dialog"]')?.textContent ?? document.body.textContent ?? '';
}

describe('dialogo di eliminazione del personaggio', () => {
    it.each(['it', 'en'] as const)('conteggio al singolare %s', async language => {
        lang.current = language;
        await openDeleteDialog('Zeta');
        expect(container.querySelector('.page-subtitle')?.textContent).toBe(language === 'it' ? '1 personaggio salvato' : '1 saved character');
    });
    beforeEach(() => {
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

    it('nome fatto di soli spazi: la frase usa «Avventuriero sconosciuto»', async () => {
        lang.current = 'it';
        const text = await openDeleteDialog('   ');
        expect(text).toContain(`${italian['characters.deleteMessage']} ${italian['character.unnamed']}?`);
    });

    it('in inglese: «Unknown Adventurer»; con un nome vero la frase lo contiene', async () => {
        lang.current = 'en';
        expect(await openDeleteDialog('  ')).toContain(`${en['characters.deleteMessage']} ${en['character.unnamed']}?`);
    });

    it('copia di un personaggio con il nome di soli spazi: «Avventuriero sconosciuto (copia)»', async () => {
        lang.current = 'it';
        upsertCharacter({ ...createEmptyCharacter(), id: 'pg-prova', name: '   ' }, { immediate: true });
        vi.stubGlobal('matchMedia', (query: string) => ({
            matches: query.includes('hover: none'), media: query, onchange: null,
            addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
        }));
        await act(async () => { root.render(<MemoryRouter><CharacterListPage /></MemoryRouter>); });
        const duplicate = document.body.querySelector<HTMLButtonElement>(`button[aria-label="${italian['characters.duplicate']}"]`)!;
        await act(async () => { duplicate.click(); });
        const titles = [...document.body.querySelectorAll('.card-title')].map(el => el.textContent);
        expect(titles).toContain(`${italian['character.unnamed']} ${italian['characters.copySuffix']}`);
    });

    it('con un nome vero la frase lo contiene', async () => {
        lang.current = 'en';
        expect(await openDeleteDialog('Valeros')).toContain(`${en['characters.deleteMessage']} Valeros?`);
    });
});
