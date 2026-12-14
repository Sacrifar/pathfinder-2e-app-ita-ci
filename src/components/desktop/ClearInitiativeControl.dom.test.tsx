// @vitest-environment happy-dom
/**
 * QA n264 «sessione»: senza GM l'iniziativa non si poteva svuotare, quindi le carte e i PF temporanei «di scontro» non si chiudevano mai.
 * In una sessione gmless qualunque giocatore ha il pulsante (con conferma), che chiama la stessa funzione del GM; nelle sessioni col GM
 * resta solo al GM. Due viste: la tabella condivisa (telefono e /gm/session) e il pannello fluttuante della scheda desktop.
 */
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as languageModule from '../../hooks/useLanguage';
import * as authModule from '../../contexts/AuthContext';
import * as session from '../../services/gmSession';
import type { Session } from '../../services/gmSession';
import { SharedInitiativeTable } from './SharedInitiativeTable';
import { SheetInitiativePanel } from './SheetInitiativePanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const CODE = 'ABCD1234';
let current: Session;
const clear = vi.fn(async () => undefined);
// Stessi oggetti a ogni chiamata: il pannello li confronta per identità
const playerSession = { code: CODE, uid: 'p1', gm: false };
const gmSession = { code: CODE, uid: 'p1', gm: true };

const table = (patch: Partial<Session> = {}): Session =>
    ({ gmUid: '', gmless: true, showRolls: true, hiddenPlayers: [], currentTurn: '', round: 3, monsters: [], ...patch }) as Session;

beforeAll(() => {
    // Spie e non vi.mock: con isolate:false il componente può essere già in cache
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ t: (key: string) => key, language: 'it' })) as never);
    const auth = { user: { uid: 'p1' } };
    vi.spyOn(authModule, 'useAuth').mockImplementation((() => auth) as never);
    vi.spyOn(session, 'activeSession').mockImplementation(() => playerSession);
    vi.spyOn(session, 'watchSession').mockImplementation((_code, next) => { next(current); return () => undefined; });
    vi.spyOn(session, 'watchMembers').mockImplementation(() => () => undefined);
    vi.spyOn(session, 'watchRolls').mockImplementation(() => () => undefined);
    vi.spyOn(session, 'watchManualOrder').mockImplementation(() => () => undefined);
    vi.spyOn(session, 'clearSessionInitiative').mockImplementation(clear);
});
afterAll(() => { vi.restoreAllMocks(); });

let root: Root;
let container: HTMLDivElement;
beforeEach(() => { clear.mockClear(); });
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); localStorage.clear(); });

async function render(element: ReactElement) {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(element); });
}

const buttons = () => [...container.querySelectorAll('button')];
const button = (label: string) => buttons().find(b => (b.textContent ?? '').includes(label) || b.getAttribute('aria-label') === label);
const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };

const shared = () => <SharedInitiativeTable code={CODE} session={current} entries={[]} rolls={[]} manualOrder={false}
    onMove={() => undefined} onResetOrder={() => undefined} run={work => { void work; }} />;

/** Il pannello fluttuante parte ridotto a pillola */
async function renderPanel() {
    localStorage.setItem('pf2e-sheet-init-min', 'false');
    await render(<SheetInitiativePanel />);
}

describe.each([
    ['tabella condivisa (telefono e /gm/session)', () => render(shared())],
    ['pannello della scheda desktop', renderPanel],
] as const)('«Svuota iniziativa» — %s', (_name, show) => {
    it('senza GM: un giocatore la svuota, ma solo dopo la conferma', async () => {
        current = table();
        await show();
        const start = button('gm.clearInitiative');
        expect(start, 'manca il pulsante').toBeTruthy();
        await click(start!);
        expect(clear).not.toHaveBeenCalled();
        expect(container.textContent).toContain('gm.clearInitiativeConfirm');
        await click(button('gm.tools.clearYes')!);
        expect(clear).toHaveBeenCalledTimes(1);
        expect(clear).toHaveBeenCalledWith(CODE);
    });

    it('«Annulla» richiude la conferma senza svuotare', async () => {
        current = table();
        await show();
        await click(button('gm.clearInitiative')!);
        await click(button('actions.cancel')!);
        expect(clear).not.toHaveBeenCalled();
        expect(button('gm.tools.clearYes')).toBeFalsy();
    });

    it('col GM il giocatore non ha il pulsante', async () => {
        current = table({ gmless: undefined, gmUid: 'gm1' });
        await show();
        expect(button('gm.clearInitiative')).toBeFalsy();
    });

    it('niente da chiudere (tabella vuota al round 1): nessun pulsante', async () => {
        current = table({ round: 1 });
        await show();
        expect(button('gm.clearInitiative')).toBeFalsy();
    });
});

describe('pannello della scheda: se lo svuotamento è rifiutato compare l’avviso', () => {
    const alertText = () => container.querySelector('[role="alert"]')?.textContent;
    const refuse = () => { clear.mockRejectedValueOnce(new Error('permission-denied')); vi.spyOn(console, 'error').mockImplementationOnce(() => undefined); };

    it('senza GM: dopo «Sì, svuota»; al tentativo riuscito l’avviso sparisce', async () => {
        current = table();
        await renderPanel();
        refuse();
        await click(button('gm.clearInitiative')!);
        expect(alertText()).toBeUndefined();
        await click(button('gm.tools.clearYes')!);
        expect(alertText()).toBe('gm.sessionError');
        await click(button('gm.clearInitiative')!);
        await click(button('gm.tools.clearYes')!);
        expect(alertText()).toBeUndefined();
    });

    it('col GM: dal cestino in testata', async () => {
        vi.mocked(session.activeSession).mockImplementation(() => gmSession);
        try {
            current = table({ gmless: undefined, gmUid: 'p1' });
            await renderPanel();
            refuse();
            await click(button('gm.clearInitiative')!);
            await click(button('l10n.confirmClear')!);
            expect(clear).toHaveBeenCalledWith(CODE);
            expect(alertText()).toBe('gm.sessionError');
        } finally {
            vi.mocked(session.activeSession).mockImplementation(() => playerSession);
        }
    });
});
