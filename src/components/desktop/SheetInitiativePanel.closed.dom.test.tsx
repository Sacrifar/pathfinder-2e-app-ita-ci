// @vitest-environment happy-dom
/** QA #299: con il pannello d'iniziativa ridotto a pillola la sessione chiusa si deve vedere (etichetta «Sessione chiusa»), senza aprirlo. */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as languageModule from '../../hooks/useLanguage';
import * as authModule from '../../contexts/AuthContext';
import * as session from '../../services/gmSession';
import { SheetInitiativePanel } from './SheetInitiativePanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let closed = false;
beforeAll(() => {
    // Spie e non vi.mock: con isolate:false il componente può essere già in cache
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ t: (key: string) => key, language: 'it' })) as never);
    // oggetti STABILI: gli effetti del pannello dipendono da `user` e dalla sessione attiva (oggetti nuovi a ogni render = ciclo infinito)
    const auth = { user: { uid: 'p1' } };
    const active = { code: 'ABCD1234', uid: 'p1', gm: false };
    vi.spyOn(authModule, 'useAuth').mockImplementation((() => auth) as never);
    vi.spyOn(session, 'activeSession').mockImplementation(() => active);
    vi.spyOn(session, 'watchSession').mockImplementation((_code, next) => { next({ gmUid: 'gm', showRolls: true, hiddenPlayers: [], currentTurn: '', round: 1, monsters: [], closed }); return () => undefined; });
    vi.spyOn(session, 'watchMembers').mockImplementation(() => () => undefined);
    vi.spyOn(session, 'watchRolls').mockImplementation(() => () => undefined);
    vi.spyOn(session, 'watchManualOrder').mockImplementation(() => () => undefined);
});
afterAll(() => { vi.restoreAllMocks(); });

let root: Root;
let container: HTMLDivElement;
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); localStorage.clear(); });

async function pill(isClosed: boolean): Promise<HTMLElement> {
    closed = isClosed;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<SheetInitiativePanel />); });
    const button = container.querySelector<HTMLElement>('.sheet-initiative-toggle-btn');
    expect(button, 'il pannello parte ridotto a pillola').toBeTruthy();
    return button!;
}

describe('pillola dell\'iniziativa e sessione chiusa', () => {
    it('chiusa: la pillola mostra «Sessione chiusa» e ha lo stile dedicato', async () => {
        const button = await pill(true);
        expect(button.textContent).toContain('gm.sessionClosedShort');
        expect(button.className).toContain('sheet-initiative-toggle-closed');
        expect(button.getAttribute('title')).toBe('gm.sessionClosedNotice');
    });
    it('aperta: nessuna etichetta né stile', async () => {
        const button = await pill(false);
        expect(button.textContent).not.toContain('gm.sessionClosedShort');
        expect(button.className).not.toContain('sheet-initiative-toggle-closed');
    });
});
