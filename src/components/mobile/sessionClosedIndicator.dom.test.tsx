// @vitest-environment happy-dom
/** QA #302 (2): a sessione chiusa dal GM l'indicatore di collegamento (pallino del telefono, link alla sessione su desktop) non resta verde. */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as languageModule from '../../hooks/useLanguage';
import * as session from '../../services/gmSession';
import * as lazy from '../../services/sessionLazy';
import { SessionLink } from '../desktop/SessionLink';
import { useSessionConnection } from './useSessionConnection';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let closed = false;
const active = { code: 'ABCD1234', uid: 'p1', gm: false };
const snapshot = () => ({ gmUid: 'gm', showRolls: true, hiddenPlayers: [], currentTurn: '', round: 1, monsters: [], closed });
beforeAll(() => {
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ t: (key: string) => key, language: 'it' })) as never);
    vi.spyOn(session, 'activeSession').mockImplementation(() => active);
    vi.spyOn(session, 'watchSession').mockImplementation((_code, next) => { next(snapshot()); return () => undefined; });
    vi.spyOn(session, 'watchSessionClosed').mockImplementation((_code, next) => { next(closed); return () => undefined; });
    vi.spyOn(lazy, 'activeSessionLazy').mockImplementation(() => active);
    vi.spyOn(lazy, 'loadGmSession').mockImplementation(async () => session);
});
afterAll(() => { vi.restoreAllMocks(); });

let root: Root;
let container: HTMLDivElement;
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); });
async function show(node: React.ReactNode) {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<MemoryRouter>{node}</MemoryRouter>); });
    await act(async () => { await Promise.resolve(); });
}

const Probe = () => <span className="stato">{useSessionConnection().status}</span>;

describe('indicatore di collegamento a sessione chiusa', () => {
    it.each([[false, 'online'], [true, 'closed']])('telefono: chiusa=%s → stato del pallino «%s»', async (isClosed, expected) => {
        closed = isClosed;
        await show(<Probe />);
        expect(container.querySelector('.stato')?.textContent).toBe(expected);
    });
    it('desktop: link flottante «Sessione chiusa dal GM», pallino non verde', async () => {
        closed = true;
        await show(<SessionLink floating />);
        expect(container.textContent).toContain('mobileSheet.session.closed');
        expect(container.querySelector('.session-link-dot')?.className).toContain('closed');
    });
    it('desktop: sessione aperta, il link resta com\'era', async () => {
        closed = false;
        await show(<SessionLink floating />);
        expect(container.textContent).toContain('gm.session · ABCD1234');
        expect(container.querySelector('.session-link-dot')?.className).not.toContain('closed');
    });
    it('il link usa solo l\'ascolto leggero del documento della sessione, non quello della tabella (con i documenti del GM)', async () => {
        const table = vi.mocked(session.watchSession);
        const light = vi.mocked(session.watchSessionClosed);
        table.mockClear();
        light.mockClear();
        closed = false;
        await show(<SessionLink floating />);
        expect(light).toHaveBeenCalledWith('ABCD1234', expect.any(Function), expect.any(Function));
        expect(table).not.toHaveBeenCalled();
    });
    it('i testi esistono in italiano e in inglese', () => {
        expect(itDict['mobileSheet.session.closed']).toBe('Sessione chiusa dal GM');
        expect(enDict['mobileSheet.session.closed']).toBe('Session closed by the GM');
    });
});
