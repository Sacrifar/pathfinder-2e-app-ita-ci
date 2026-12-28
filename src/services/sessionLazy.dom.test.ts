// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const shareSessionRoll = vi.fn();
const activeSession = vi.fn(() => ({ code: 'ABC123', uid: 'u1', gm: false }));
const authStateReady = vi.fn(() => Promise.resolve());

vi.mock('./gmSession', () => ({ shareSessionRoll, activeSession }));
vi.mock('./firebase', () => ({ auth: { authStateReady } }));

import { _resetSessionLazyForTests, activeSessionLazy, hasPendingSessionRolls, hasStoredSession, loadGmSession, shareSessionRollLazy } from './sessionLazy';
import { writeAuthHint } from './authHint';
import { ACTIVE_SESSION_KEY, refreshSessionSlotsFromStorage } from '../utils/sessionMemberStorage';

function storeSession(value: string | null) {
    if (value === null) localStorage.removeItem(ACTIVE_SESSION_KEY); else localStorage.setItem(ACTIVE_SESSION_KEY, value);
    refreshSessionSlotsFromStorage(ACTIVE_SESSION_KEY);
}

describe('sessionLazy: la sessione remota (e Firebase) si scarica solo con una sessione salvata', () => {
    beforeEach(() => {
        _resetSessionLazyForTests();
        shareSessionRoll.mockClear();
        authStateReady.mockClear();
        storeSession(null);
    });
    afterEach(() => storeSession(null));

    it('senza sessione salvata non carica nulla e non pubblica', async () => {
        expect(hasStoredSession()).toBe(false);
        expect(activeSessionLazy()).toBeNull();
        shareSessionRollLazy({ id: 'r1' } as never);
        await Promise.resolve();
        expect(shareSessionRoll).not.toHaveBeenCalled();
        expect(authStateReady).not.toHaveBeenCalled();
    });

    it('hasPendingSessionRolls: vero solo con tiri PUBBLICABILI (uid dell\'utente collegato l\'ultima volta)', () => {
        const OUTBOX = 'pf2e-session-roll-outbox';
        const queueOf = (uid: string) => JSON.stringify([{ code: 'A', roll: { id: 'r', uid } }]);
        localStorage.removeItem(OUTBOX);
        writeAuthHint(true, 'u1');
        expect(hasPendingSessionRolls()).toBe(false); // coda vuota
        localStorage.setItem(OUTBOX, '[]');
        expect(hasPendingSessionRolls()).toBe(false);
        localStorage.setItem(OUTBOX, queueOf('u1'));
        expect(hasPendingSessionRolls()).toBe(true);
        localStorage.setItem(OUTBOX, queueOf('altro'));
        expect(hasPendingSessionRolls()).toBe(false); // tiri di un altro account: flushSessionRolls li salterebbe
        localStorage.setItem(OUTBOX, queueOf('u1'));
        writeAuthHint(false);
        expect(hasPendingSessionRolls()).toBe(false); // scollegato: niente da pubblicare, Firebase non si scarica
        writeAuthHint(true, 'u1');
        localStorage.setItem(OUTBOX, 'non json');
        expect(hasPendingSessionRolls()).toBe(false);
        localStorage.removeItem(OUTBOX);
        writeAuthHint(false);
    });

    it('con una sessione salvata carica il modulo, aspetta l\'auth, annuncia pf2e-session e poi risponde', async () => {
        storeSession(JSON.stringify({ code: 'ABC123', uid: 'u1', gm: false }));
        const announced = vi.fn();
        window.addEventListener('pf2e-session', announced);
        try {
            expect(activeSessionLazy()).toBeNull(); // il primo giro avvia il caricamento
            await loadGmSession();
            expect(authStateReady).toHaveBeenCalled();
            expect(announced).toHaveBeenCalled();
            expect(activeSessionLazy()).toEqual({ code: 'ABC123', uid: 'u1', gm: false });
        } finally {
            window.removeEventListener('pf2e-session', announced);
        }
    });

    it('un tiro con sessione salvata aspetta il modulo e poi lo pubblica', async () => {
        storeSession(JSON.stringify({ code: 'ABC123', uid: 'u1', gm: false }));
        const roll = { id: 'r1' } as never;
        shareSessionRollLazy(roll);
        await loadGmSession();
        await Promise.resolve();
        expect(shareSessionRoll).toHaveBeenCalledWith(roll);
    });
});
