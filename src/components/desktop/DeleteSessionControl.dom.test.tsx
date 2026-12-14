// @vitest-environment happy-dom
/**
 * «Elimina sessione»: conferma che dice che è definitivo, solo dopo si cancella; dove sta (accanto a «Chiudi sessione», e accanto a
 * «Rientra come GM» per un tavolo già chiuso) e l'avviso per chi era collegato.
 */
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import * as gmSession from '../../services/gmSession';
import * as monstersCloud from '../../services/gmMonstersCloud';
import { SessionRemovedNotice } from '../common/SessionRemovedNotice';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';

const h = vi.hoisted(() => ({
    auth: { user: { uid: 'gm', displayName: 'GM', email: null }, login: () => Promise.resolve(), loading: false },
}));
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => h.auth }));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice: vi.fn(), addRoll: vi.fn(), rollDiceWithResults: vi.fn() }) }));
vi.mock('./SessionPanel', () => ({ SessionPanel: () => null }));
vi.mock('./GMTreasurePanel', () => ({ GMTreasurePanel: () => null }));
vi.mock('./GMEncounterDifficulty', () => ({ GMEncounterDifficulty: () => null }));
vi.mock('./GMEncounterLibrary', () => ({ GMEncounterLibrary: () => null }));
vi.mock('./GMEncounterNotes', () => ({ GMEncounterNotes: () => null }));

import { DeleteSessionControl } from './DeleteSessionControl';
import { GMSessionManager } from './GMSessionManager';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let remove: MockInstance<typeof gmSession.deleteSession>;

const render = async (node: React.ReactNode) => { await act(async () => { root.render(<LanguageProvider>{node}</LanguageProvider>); }); };
const buttons = () => [...container.querySelectorAll('button')];
const button = (text: string) => buttons().find(b => b.textContent?.trim() === text);
const click = async (text: string) => {
    const found = button(text);
    expect(found, `pulsante «${text}»`).toBeDefined();
    await act(async () => { found!.click(); });
};
const text = () => container.textContent ?? '';

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    remove = vi.spyOn(gmSession, 'deleteSession').mockResolvedValue(undefined);
    vi.spyOn(monstersCloud, 'syncGMMonstersThrottled').mockResolvedValue(undefined as never);
    for (const name of ['watchMembers', 'watchRolls', 'watchManualOrder'] as const) vi.spyOn(gmSession, name).mockImplementation(() => () => undefined);
    vi.spyOn(gmSession, 'watchMonsterStatsLocalOnly').mockImplementation(() => () => undefined);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});

afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    vi.restoreAllMocks();
    localStorage.clear();
});

describe('DeleteSessionControl', () => {
    it('chiede conferma dicendo che è definitivo, e cancella solo dopo il sì', async () => {
        await render(<DeleteSessionControl code="ABCD1234" />);
        await click('Elimina sessione');
        expect(text()).toContain('Eliminare la sessione ABCD1234?');
        expect(text()).toContain('È definitivo');
        expect(text()).toContain('Le loro schede non cambiano');
        expect(remove).not.toHaveBeenCalled();
        await click('Annulla');
        expect(text()).not.toContain('È definitivo');
        expect(remove).not.toHaveBeenCalled();

        await click('Elimina sessione');
        await click('Sì, elimina per sempre');
        expect(remove.mock.calls).toEqual([['ABCD1234']]);
        expect(text()).toContain('Sessione ABCD1234 eliminata.');
    });

    it('mentre cancella il pulsante è spento e non parte due volte', async () => {
        let finish!: () => void;
        remove.mockImplementation(() => new Promise<void>(resolve => { finish = resolve; }));
        const busy: boolean[] = [];
        await render(<DeleteSessionControl code="ABCD1234" onBusyChange={value => busy.push(value)} />);
        await click('Elimina sessione');
        await click('Sì, elimina per sempre');
        expect(button('Eliminazione in corso…')?.disabled).toBe(true);
        expect(busy).toEqual([true]);
        await act(async () => { finish(); });
        expect(busy).toEqual([true, false]);
        expect(remove).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['not-gm', 'Solo il GM che ha creato la sessione può eliminarla.'],
        ['session-missing', 'Non c\'è nessuna sessione con questo codice.'],
        ['timeout', 'Eliminazione non completata: controlla la connessione e riprova.'],
    ])('errore %s: lo dice e si può riprovare', async (message, shown) => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        remove.mockRejectedValueOnce(new Error(message));
        await render(<DeleteSessionControl code="ABCD1234" />);
        await click('Elimina sessione');
        await click('Sì, elimina per sempre');
        expect(container.querySelector('[role="alert"]')?.textContent).toBe(shown);
        expect(text()).not.toContain('eliminata.');
        await click('Elimina sessione');
        await click('Sì, elimina per sempre');
        expect(remove).toHaveBeenCalledTimes(2);
        expect(text()).toContain('Sessione ABCD1234 eliminata.');
    });

    it('senza un codice valido è spento', async () => {
        await render(<DeleteSessionControl code={undefined} />);
        expect(button('Elimina sessione')?.disabled).toBe(true);
    });

    it('cambiando codice la conferma e il messaggio di prima spariscono', async () => {
        await render(<DeleteSessionControl code="ABCD1234" />);
        await click('Elimina sessione');
        await render(<DeleteSessionControl code="EEEE5678" />);
        expect(text()).not.toContain('È definitivo');
        expect(remove).not.toHaveBeenCalled();
    });
});

describe('GMSessionManager: dove si elimina', () => {
    const table = (session: Partial<gmSession.Session>) => {
        vi.spyOn(gmSession, 'watchSession').mockImplementation((_code, next) => {
            next({ gmUid: 'gm', showRolls: true, hiddenPlayers: [], currentTurn: '', monsters: [], ...session });
            return () => undefined;
        });
        localStorage.setItem('pf2e-active-session', JSON.stringify({ code: 'ABCD1234', uid: 'gm', gm: true }));
        vi.spyOn(gmSession, 'activeSession').mockReturnValue({ code: 'ABCD1234', uid: 'gm', gm: true });
    };

    it('tavolo aperto: «Elimina sessione» accanto a «Chiudi sessione», e cancella quella sessione', async () => {
        table({});
        await render(<GMSessionManager />);
        const close = button('Chiudi sessione')!;
        expect(close.parentElement).toBe(button('Elimina sessione')!.closest('.gm-session-controls'));
        remove.mockImplementation(async () => {
            vi.mocked(gmSession.activeSession).mockReturnValue(null);
            window.dispatchEvent(new Event('pf2e-session'));
        });
        await click('Elimina sessione');
        await click('Sì, elimina per sempre');
        expect(remove.mock.calls).toEqual([['ABCD1234']]);
        // il GM torna alla schermata iniziale, che dice com'è andata
        expect(button('Chiudi sessione')).toBeUndefined();
        expect(text()).toContain('Sessione ABCD1234 eliminata.');
    });

    it('tavolo già chiuso (altro dispositivo): si può eliminare senza riaprirlo', async () => {
        table({ closed: true });
        await render(<GMSessionManager />);
        expect(button('Chiudi sessione')).toBeUndefined();
        expect(button('Elimina sessione')?.disabled).toBe(false);
    });

    it('mentre cancella non offre «Riapri la sessione»', async () => {
        table({ closed: true });
        remove.mockImplementation(() => new Promise<void>(() => undefined));
        await render(<GMSessionManager />);
        expect(button('Riapri la sessione')).toBeDefined();
        await click('Elimina sessione');
        await click('Sì, elimina per sempre');
        expect(button('Riapri la sessione')).toBeUndefined();
    });

    it('sessione senza GM: niente «Elimina sessione»', async () => {
        table({ gmUid: '', gmless: true });
        await render(<GMSessionManager />);
        expect(button('Elimina sessione')).toBeUndefined();
    });

    it('fuori dalla sessione (tavolo chiuso e lasciato): si elimina con il codice, senza rientrare', async () => {
        const join = vi.spyOn(gmSession, 'joinSessionAsGM');
        localStorage.setItem('pf2e-last-session-code', 'ABCD1234');
        await render(<GMSessionManager />);
        expect(button('Elimina sessione')?.disabled).toBe(true);
        await click('Usa codice');
        await click('Elimina sessione');
        await click('Sì, elimina per sempre');
        expect(remove.mock.calls).toEqual([['ABCD1234']]);
        expect(join).not.toHaveBeenCalled();
        expect(text()).toContain('Sessione ABCD1234 eliminata.');
        expect(container.querySelector<HTMLInputElement>('input.gm-code-input')!.value).toBe('');
    });
});

describe('avviso a chi era collegato', () => {
    it.each([
        ['pf2e-session-deleted', 'La sessione è stata eliminata: non sei più collegato.'],
        ['pf2e-session-removed', 'Il GM ti ha rimosso dalla sessione.'],
    ])('%s', async (event, shown) => {
        await render(<SessionRemovedNotice />);
        expect(text()).toBe('');
        await act(async () => { window.dispatchEvent(new Event(event)); });
        expect(container.querySelector('[role="status"]')?.textContent).toContain(shown);
    });

    it('i testi ci sono in italiano e in inglese', () => {
        for (const key of ['gm.deleteSession', 'gm.deleteSessionHint', 'gm.deleteSessionAsk', 'gm.deleteSessionYes', 'gm.deleteSessionBusy', 'gm.deleteSessionDone', 'gm.deleteSessionMissing', 'gm.deleteSessionNotGm', 'gm.deleteSessionFailed', 'gm.sessionDeleted']) {
            expect((en as Record<string, string>)[key], `en ${key}`).toBeTruthy();
            expect((italian as Record<string, string>)[key], `it ${key}`).toBeTruthy();
        }
    });
});
