// @vitest-environment happy-dom
/**
 * FL-F2 (qa-ondata3-finale.md): in /join, se il personaggio con cui il giocatore è in sessione è stato eliminato, «Apri scheda» portava a
 * «404 · Personaggio non trovato». Ora il pulsante non c'è: al suo posto una riga che lo dice e la scelta di un altro personaggio (stessa
 * sessione, stesso codice: come «Usa questa scheda» del menu). Finché i membri non sono arrivati non c'è né il pulsante né l'avviso.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../types/character';

const h = vi.hoisted(() => ({
    characters: [] as Character[],
    members: null as null | Array<Record<string, unknown>>,
    joinSession: vi.fn((..._args: unknown[]) => Promise.resolve()),
    // oggetti stabili: la pagina li usa come dipendenze degli effetti (un oggetto nuovo a ogni render li rilancerebbe all'infinito)
    auth: { user: { uid: 'player', displayName: 'Sacrifar', email: null }, login: () => Promise.resolve(), loading: false },
    active: { code: 'F3394477', uid: 'player', gm: false },
}));
vi.mock('../contexts/AuthContext', () => ({ useAuth: () => h.auth }));
vi.mock('../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice: vi.fn() }) }));
vi.mock('../utils/characterStorage', () => ({ loadCharacters: () => h.characters }));
vi.mock('../services/gmSessionCharacter', () => ({ getSessionCharacterStats: (c: Character) => ({ characterName: c.name, level: c.level, perception: 0 }) }));
vi.mock('../components/desktop/SharedInitiativeTable', () => ({ SharedInitiativeTable: () => null }));
vi.mock('../components/desktop/GMSessionManager', () => ({ GMSessionManager: () => null }));
vi.mock('../utils/sessionMemberStorage', () => ({
    joinWithSessionMember: (_member: unknown, join: () => Promise<void>) => join(),
    lastSessionCodeSlot: () => ({ read: () => null, write: () => undefined, remove: () => undefined }),
}));
vi.mock('../services/gmSession', () => ({
    activeSession: () => h.active,
    createSession: vi.fn(), joinSessionAsGM: vi.fn(), leaveSession: vi.fn(() => Promise.resolve()), saveManualOrder: vi.fn(), isRemovalFailure: vi.fn(() => Promise.resolve(false)),
    joinSession: h.joinSession,
    watchSession: (_code: string, next: (s: unknown) => void) => { next({ gmUid: 'gm', closed: true, monsters: [] }); return () => undefined; },
    watchMembers: (_code: string, next: (m: unknown[]) => void) => { if (h.members) next(h.members); return () => undefined; },
    watchRolls: (_code: string, _secret: boolean, next: (r: unknown[]) => void) => { next([]); return () => undefined; },
    watchManualOrder: (_code: string, next: (ids: string[]) => void) => { next([]); return () => undefined; },
}));

import { GMSessionPage } from './GMSessionPage';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const character = (id: string, name: string): Character => ({ ...createEmptyCharacter(), id, name, level: 5 });
const member = (characterId: string, characterName: string) => ({ uid: 'player', rollerName: 'Sacrifar', characterId, characterName, perception: 0, connected: true });
const mount = async () => {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><MemoryRouter initialEntries={['/join']}><GMSessionPage /></MemoryRouter></LanguageProvider>); });
};
const sheetLinks = () => [...container.querySelectorAll('a')].filter(a => (a.getAttribute('href') ?? '').startsWith('/sheet'));
const missingText = 'Il personaggio con cui sei in sessione non c\'è più su questo dispositivo: scegline un altro per continuare.';

beforeEach(() => { h.joinSession.mockClear(); h.members = null; h.characters = []; });
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
});

describe('/join: personaggio della sessione eliminato', () => {
    it('personaggio presente: «Apri scheda» porta alla sua scheda, nessun avviso', async () => {
        h.characters = [character('taren', 'Taren')];
        h.members = [member('taren', 'Taren')];
        await mount();
        expect(sheetLinks().map(a => a.getAttribute('href'))).toEqual(['/sheet/taren']);
        expect(container.textContent).not.toContain(missingText);
    });

    it('personaggio eliminato: niente «Apri scheda», l\'avviso e la scelta di un altro personaggio che rientra nella stessa sessione', async () => {
        h.characters = [character('taren', 'Taren'), character('shamal', 'Shamal')];
        h.members = [member('deleted-id', '')];
        await mount();
        expect(sheetLinks()).toEqual([]);
        expect(container.textContent).toContain(missingText);
        const select = container.querySelector('.gm-character-missing select') as HTMLSelectElement;
        expect([...select.options].map(o => o.textContent)).toEqual(['Taren (Livello 5)', 'Shamal (Livello 5)']);
        await act(async () => {
            select.value = 'shamal';
            select.dispatchEvent(new Event('change', { bubbles: true }));
        });
        const use = [...container.querySelectorAll('button')].find(b => b.textContent?.includes('Usa questo personaggio')) as HTMLButtonElement;
        await act(async () => { use.click(); });
        expect(h.joinSession).toHaveBeenCalledTimes(1);
        expect(h.joinSession.mock.calls[0][0]).toBe('F3394477');
        expect((h.joinSession.mock.calls[0][1] as { characterId: string }).characterId).toBe('shamal');
    });

    it('personaggio eliminato e nessun altro sul dispositivo: solo l\'avviso, nessun pulsante', async () => {
        h.members = [member('deleted-id', 'Vecchio')];
        await mount();
        expect(sheetLinks()).toEqual([]);
        expect(container.textContent).toContain(missingText);
        expect([...container.querySelectorAll('button')].some(b => b.textContent?.includes('Usa questo personaggio'))).toBe(false);
    });

    it('membri non ancora arrivati: né «Apri scheda» verso /sheet/ vuoto né l\'avviso', async () => {
        h.characters = [character('taren', 'Taren')];
        await mount();
        expect(sheetLinks()).toEqual([]);
        expect(container.textContent).not.toContain(missingText);
    });
});
