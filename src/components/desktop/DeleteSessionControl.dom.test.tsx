// @vitest-environment happy-dom
/**
 * «Elimina sessione»: conferma che dice che è definitivo, solo dopo si cancella; dove sta (accanto a «Chiudi sessione», e accanto a
 * «Rientra come GM» per un tavolo già chiuso), la vista di un tavolo «in eliminazione» e l'avviso per chi era collegato.
 */
import { afterAll, afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import * as gmSession from '../../services/gmSession';
import * as monstersCloud from '../../services/gmMonstersCloud';
import { clearDeletionStatuses } from '../../services/gmSessionDeletionStatus';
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
const confirm = async (label = 'Elimina sessione') => { await click(label); await click('Sì, elimina per sempre'); };

beforeEach(() => {
    // `unstubGlobals` lo toglie dopo ogni test: con `isolate: false` non deve restare ai file che seguono
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    clearDeletionStatuses();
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
    clearDeletionStatuses();
    localStorage.clear();
});
afterAll(() => { vi.unstubAllGlobals(); });

describe('DeleteSessionControl', () => {
    it('chiede conferma dicendo che è definitivo, e cancella solo dopo il sì', async () => {
        const done = vi.fn();
        await render(<DeleteSessionControl code="ABCD1234" onDeleted={done} />);
        await click('Elimina sessione');
        // il codice non sta davanti al «?»: «…1234?» per l'audit del testo è un «°» perso nella codifica
        expect(text()).toContain('Eliminare la sessione ABCD1234 e i suoi dati?');
        expect(text()).toContain('È definitivo');
        expect(text()).toContain('Le loro schede non cambiano');
        expect(remove).not.toHaveBeenCalled();
        await click('Annulla');
        expect(text()).not.toContain('È definitivo');
        expect(remove).not.toHaveBeenCalled();

        await confirm();
        expect(remove.mock.calls).toEqual([['ABCD1234']]);
        expect(done.mock.calls).toEqual([['ABCD1234']]);
    });

    it('mentre cancella il pulsante è spento, anche se il comando viene rimontato', async () => {
        let finish!: () => void;
        remove.mockImplementation(() => new Promise<void>(resolve => { finish = resolve; }));
        await render(<DeleteSessionControl code="ABCD1234" />);
        await confirm();
        expect(button('Eliminazione in corso…')?.disabled).toBe(true);
        await render(<p>altra linguetta</p>);
        await render(<DeleteSessionControl code="ABCD1234" />);
        expect(button('Eliminazione in corso…')?.disabled).toBe(true);
        await act(async () => { finish(); });
        expect(button('Elimina sessione')?.disabled).toBe(false);
        expect(remove).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['not-gm', 'Solo il GM che ha creato la sessione può eliminarla.', 'Elimina sessione'],
        ['session-missing', 'Non c\'è nessuna sessione con questo codice.', 'Elimina sessione'],
        ['unavailable', 'Eliminazione non completata: controlla la connessione e riprova.', 'Riprendi eliminazione'],
        ['unconfirmed', 'Il server non ha ancora confermato l\'eliminazione: può ancora completarsi. Controlla la connessione e, se la sessione c\'è ancora, riprendi.', 'Riprendi eliminazione'],
    ])('errore %s: lo dice, e il pulsante permette di riprovare', async (message, shown, label) => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        remove.mockRejectedValueOnce(new Error(message));
        const done = vi.fn();
        await render(<DeleteSessionControl code="ABCD1234" onDeleted={done} />);
        await confirm();
        expect(container.querySelector('[role="alert"]')?.textContent).toBe(shown);
        expect(done).not.toHaveBeenCalled();
        await confirm(label);
        expect(remove).toHaveBeenCalledTimes(2);
        expect(container.querySelector('[role="alert"]')).toBeNull();
    });

    it('QA28 bis: risposta persa e poi senza rete, resta Riprendi eliminazione anche riaprendo', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        remove.mockRejectedValueOnce(new Error('unconfirmed'))
            .mockRejectedValueOnce(Object.assign(new Error('offline'), { deletionStarted: false }));
        await render(<DeleteSessionControl code="ABCD1234" />);
        await confirm();
        await confirm('Riprendi eliminazione');
        await render(null);
        await render(<DeleteSessionControl code="ABCD1234" />);
        expect(button('Riprendi eliminazione')?.disabled).toBe(false);
        await confirm('Riprendi eliminazione');
        expect(button('Elimina sessione')?.disabled).toBe(false);
    });

    it('QA28 ter: dopo la risposta persa, il server conferma il tavolo intatto', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        remove.mockRejectedValueOnce(new Error('unconfirmed'))
            .mockRejectedValueOnce(Object.assign(new Error('denied'), { deletionStarted: false, confirmedIntact: true }));
        await render(<DeleteSessionControl code="ABCD1234" />);
        await confirm();
        await confirm('Riprendi eliminazione');
        expect(button('Elimina sessione')?.disabled).toBe(false);
        expect(button('Riprendi eliminazione')).toBeUndefined();
    });

    it('senza un codice valido è spento', async () => {
        await render(<DeleteSessionControl code={undefined} />);
        expect(button('Elimina sessione')?.disabled).toBe(true);
    });

    it('cambiando codice la conferma e il messaggio spariscono, e la conferma non torna col codice di prima', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        remove.mockRejectedValueOnce(new Error('not-gm'));
        await render(<DeleteSessionControl code="ABCD1234" />);
        await confirm();
        await render(<DeleteSessionControl code={undefined} />);
        expect(container.querySelector('[role="alert"]')).toBeNull();
        await render(<DeleteSessionControl code="ABCD1234" />);
        await click('Elimina sessione');
        await render(<DeleteSessionControl code="EEEE5678" />);
        expect(text()).not.toContain('È definitivo');
        await render(<DeleteSessionControl code="ABCD1234" />);
        expect(text()).not.toContain('È definitivo');
        expect(remove).toHaveBeenCalledTimes(1);
    });
});

describe('GMSessionManager: dove si elimina', () => {
    const table = (session: Partial<gmSession.Session>, gm = true) => {
        vi.spyOn(gmSession, 'watchSession').mockImplementation((_code, next) => {
            next({ gmUid: 'gm', showRolls: true, hiddenPlayers: [], currentTurn: '', monsters: [], ...session });
            return () => undefined;
        });
        localStorage.setItem('pf2e-active-session', JSON.stringify({ code: 'ABCD1234', uid: 'gm', gm }));
        vi.spyOn(gmSession, 'activeSession').mockReturnValue({ code: 'ABCD1234', uid: 'gm', gm });
    };
    const input = () => container.querySelector<HTMLInputElement>('input.gm-code-input')!;

    it('QA28 bis: il pannello GM mostra il lavoro in corso e riabilita i comandi dopo un errore', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        localStorage.setItem('pf2e-last-session-code', 'ABCD1234');
        let reject!: (e: Error) => void;
        const create = vi.spyOn(gmSession, 'createSession').mockImplementation(() => new Promise<string>((_, no) => { reject = no; }));
        await render(<GMSessionManager />);
        const start = button('Crea sessione')!;
        await act(async () => { start.click(); start.click(); });
        expect(start.disabled).toBe(true);
        expect(start.textContent).toContain('Creazione in corso…');
        expect(create).toHaveBeenCalledTimes(1);
        await act(async () => { reject(new Error('offline')); });
        expect(button('Crea sessione')?.disabled).toBe(false);
        const join = vi.spyOn(gmSession, 'joinSessionAsGM').mockImplementation(() => new Promise<void>((_, no) => { reject = no; }));
        await click('Usa codice');
        const enter = button('Entra come GM')!;
        await act(async () => { enter.click(); enter.click(); });
        expect(enter.disabled).toBe(true);
        expect(enter.textContent).toContain('Ingresso in corso…');
        expect(join).toHaveBeenCalledTimes(1);
        await act(async () => { reject(new Error('missing')); });
        expect(text()).toContain("Non c'è nessuna sessione con questo codice.");
        expect(button('Entra come GM')?.disabled).toBe(false);
    });

    it('QA28: registra solo i rifiuti degli ascolti non spiegati dalla rimozione', async () => {
        table({});
        const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const denied = Object.assign(new Error('denied'), { code: 'permission-denied' });
        vi.spyOn(gmSession, 'isRemovalFailure').mockResolvedValueOnce(true).mockResolvedValueOnce(false);
        await render(<GMSessionManager />);
        const fail = vi.mocked(gmSession.watchMembers).mock.calls.at(-1)![2];
        await act(async () => { fail(denied); });
        expect(log).not.toHaveBeenCalledWith('Session listener error:', denied);
        await act(async () => { fail(denied); });
        expect(log).toHaveBeenCalledWith('Session listener error:', denied);
    });

    it('QA28: se il server non ha nemmeno risposto alla lettura iniziale resta «Elimina sessione»', async () => {
        table({});
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
        remove.mockRejectedValueOnce(Object.assign(new Error('offline'), { code: 'unavailable', deletionStarted: false }));
        await render(<GMSessionManager />);
        await confirm();
        expect(button('Chiudi sessione')).toBeDefined();
        expect(button('Elimina sessione')).toBeDefined();
        expect(button('Riprendi eliminazione')).toBeUndefined();
    });

    it('tavolo aperto: «Elimina sessione» accanto a «Chiudi sessione», e cancella quella sessione', async () => {
        table({});
        await render(<GMSessionManager />);
        const close = button('Chiudi sessione')!;
        expect(close.parentElement).toBe(button('Elimina sessione')!.closest('.gm-session-controls'));
        await confirm();
        expect(remove.mock.calls).toEqual([['ABCD1234']]);
    });

    it('tavolo già chiuso (altro dispositivo): si può eliminare senza riaprirlo', async () => {
        table({ closed: true });
        await render(<GMSessionManager />);
        expect(button('Chiudi sessione')).toBeUndefined();
        expect(button('Elimina sessione')?.disabled).toBe(false);
    });

    it('mentre cancella non offre «Riapri», «Esci (resta aperta)» né il tavolo', async () => {
        table({ closed: true });
        remove.mockImplementation(() => new Promise<void>(() => undefined));
        await render(<GMSessionManager />);
        expect(button('Riapri la sessione')).toBeDefined();
        expect(container.querySelector('.gm-strip')).not.toBeNull();
        await confirm();
        expect(button('Riapri la sessione')).toBeUndefined();
        expect(button('Esci (resta aperta)')).toBeUndefined();
        expect(container.querySelector('.gm-strip')).toBeNull();
        expect(text()).toContain('Questa sessione è in eliminazione');
    });

    it('tavolo lasciato a metà («in eliminazione»): solo «Riprendi eliminazione», mai «Riapri»', async () => {
        table({ closed: true, deleting: true });
        await render(<GMSessionManager />);
        expect(button('Riapri la sessione')).toBeUndefined();
        expect(button('Chiudi sessione')).toBeUndefined();
        expect(button('Esci (resta aperta)')).toBeUndefined();
        expect(container.querySelector('.gm-strip')).toBeNull();
        expect(text()).toContain('non si può più riaprire');
        await confirm('Riprendi eliminazione');
        expect(remove.mock.calls).toEqual([['ABCD1234']]);
    });

    it('il creatore di una sessione senza GM vi è entrato come giocatore: nessun comando su quel tavolo', async () => {
        table({ gmUid: '', gmless: true }, false);
        await render(<GMSessionManager />);
        expect(button('Elimina sessione')?.disabled).toBe(true);
        expect(button('Chiudi sessione')).toBeUndefined();
    });

    it('fuori dalla sessione (tavolo chiuso e lasciato): si elimina con il codice, senza rientrare', async () => {
        const join = vi.spyOn(gmSession, 'joinSessionAsGM');
        localStorage.setItem('pf2e-last-session-code', 'ABCD1234');
        await render(<GMSessionManager />);
        expect(button('Elimina sessione')?.disabled).toBe(true);
        await click('Usa codice');
        await confirm();
        expect(remove.mock.calls).toEqual([['ABCD1234']]);
        expect(join).not.toHaveBeenCalled();
        expect(input().value).toBe('');
    });

    it('mentre cancella per codice non si può rientrare né cambiare codice', async () => {
        let finish!: () => void;
        remove.mockImplementation(() => new Promise<void>(resolve => { finish = resolve; }));
        localStorage.setItem('pf2e-last-session-code', 'ABCD1234');
        await render(<GMSessionManager />);
        await click('Usa codice');
        expect(button('Entra come GM')?.disabled).toBe(false);
        await confirm();
        expect(input().disabled).toBe(true);
        expect(button('Entra come GM')?.disabled).toBe(true);
        await act(async () => { finish(); });
        expect(input().disabled).toBe(false);
    });
});

describe('avviso a chi era collegato', () => {
    it.each([
        ['pf2e-session-deleted', 'La sessione è stata eliminata: non sei più collegato.'],
        ['pf2e-session-removed', 'Il GM ti ha rimosso dalla sessione.'],
        ['pf2e-session-left', 'Non sei più collegato alla sessione.'],
        ['pf2e-session-delete-done', 'Sessione ABCD1234 eliminata.'],
    ])('%s', async (event, shown) => {
        await render(<SessionRemovedNotice />);
        expect(text()).toBe('');
        await act(async () => { window.dispatchEvent(new CustomEvent(event, { detail: { code: 'ABCD1234' } })); });
        expect(container.querySelector('[role="status"]')?.textContent).toContain(shown);
    });

    it('i testi ci sono in italiano e in inglese', () => {
        for (const key of ['gm.deleteSession', 'gm.deleteSessionHint', 'gm.deleteSessionAsk', 'gm.deleteSessionYes', 'gm.deleteSessionBusy', 'gm.deleteSessionDone', 'gm.deleteSessionMissing', 'gm.deleteSessionNotGm', 'gm.deleteSessionFailed', 'gm.deleteSessionUnconfirmed', 'gm.deleteSessionResume', 'gm.deletingNotice', 'gm.sessionLeft', 'gm.sessionDeleted']) {
            expect((en as Record<string, string>)[key], `en ${key}`).toBeTruthy();
            expect((italian as Record<string, string>)[key], `it ${key}`).toBeTruthy();
        }
    });
});
