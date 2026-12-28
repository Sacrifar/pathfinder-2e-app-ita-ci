import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiceRoll } from '../types/dice';

// B606: con localStorage pieno (setItem lancia QuotaExceededError) la sessione GM non deve lanciare e deve continuare in memoria;
// la coda dei tiri (OUTBOX) segnala il fallimento con l'avviso comune di salvataggio (safeSetItem).
const firebase = vi.hoisted(() => ({
    auth: { currentUser: { uid: 'gm', displayName: 'Game Master' } },
    setDoc: vi.fn<(...args: unknown[]) => Promise<void>>(),
    updateDoc: vi.fn<(...args: unknown[]) => Promise<void>>(),
    getDoc: vi.fn(),
}));
vi.mock('./firebase', () => ({ auth: firebase.auth, db: {} }));
vi.mock('firebase/auth', () => ({ onAuthStateChanged: vi.fn(() => () => {}) }));
vi.mock('firebase/firestore', () => ({
    FieldPath: class { parts: string[]; constructor(...parts: string[]) { this.parts = parts; } },
    collection: vi.fn(), getDocs: vi.fn(), onSnapshot: vi.fn(), query: vi.fn(), orderBy: vi.fn(), writeBatch: vi.fn(),
    getDoc: firebase.getDoc, setDoc: firebase.setDoc, updateDoc: firebase.updateDoc,
    serverTimestamp: () => 'server-time',
    doc: (_db: unknown, ...path: string[]) => path.join('/'),
    runTransaction: async (_db: unknown, work: (tx: unknown) => Promise<unknown>) => work({ get: async () => ({ exists: () => false }), set: vi.fn(), update: vi.fn() }),
}));

// Import statici dopo i vi.mock (sollevati da vitest): src/testSetup.ts rivaluta gmSession e chi lo importa (sessionMemberStorage,
// sessionCharacter) prima di un file con mock, quindi sono la stessa istanza e vedono i finti, senza vi.resetModules() (B558).
import {
    activateSession, activeSession, createSession, joinSessionAsGM, shareSessionRoll, flushSessionRolls, publishSessionCharacter, OUTBOX,
} from './gmSession';
import { joinWithSessionMember, sessionMemberSlot, lastSessionCodeSlot, activeSessionSlot } from '../utils/sessionMemberStorage';
import * as safeStorage from '../utils/safeStorage';

const roll: DiceRoll = {
    id: 'roll-1', formula: '1d20+11', label: 'Goblin: Perception', total: 23, modifier: 11,
    rolls: [{ count: 1, sides: 20, results: [12], total: 12 }],
    timestamp: 100, isCritSuccess: false, isCritFailure: false,
};

let store: Map<string, string>;
const pendingSends: (() => void)[] = [];
let full: boolean;
let writes: number;

function quotaError() {
    const error = new Error('quota');
    error.name = 'QuotaExceededError';
    return error;
}

describe('sessione GM con localStorage pieno (B606)', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        store = new Map();
        full = false;
        writes = 0;
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => store.get(key) ?? null,
            setItem: (key: string, value: string) => { writes++; if (full) throw quotaError(); store.set(key, value); },
            removeItem: (key: string) => { store.delete(key); },
        });
        vi.stubGlobal('window', { dispatchEvent: vi.fn() });
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        safeStorage._resetSafeStorageForTests();
        firebase.setDoc.mockReset().mockResolvedValue(undefined);
        firebase.updateDoc.mockReset().mockResolvedValue(undefined);
        firebase.getDoc.mockReset().mockResolvedValue({ exists: () => true, data: () => ({ gmUid: 'gm' }) });
        firebase.auth.currentUser = { uid: 'gm', displayName: 'Game Master' };
        activateSession(null);
    });
    afterEach(async () => {
        // Un invio rimasto in volo tiene il suo id in `sending` (gmSession, stato del modulo): senza chiuderlo un altro test con lo stesso id di tiro non partirebbe.
        pendingSends.splice(0).forEach((resolve) => resolve());
        await new Promise((resolve) => setTimeout(resolve, 0));
        activateSession(null);
        // la copia in memoria vive quanto il modulo: azzera tutte e tre le chiavi di sessione tra un test e l'altro (anche con --sequence.shuffle)
        sessionMemberSlot().remove();
        lastSessionCodeSlot().remove();
        activeSessionSlot().remove();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('activateSession non lancia e la sessione attiva resta leggibile in memoria', () => {
        full = true;
        expect(() => activateSession({ code: 'ABCD1234', uid: 'gm', gm: true })).not.toThrow();
        expect(store.has('pf2e-active-session')).toBe(false);
        expect(activeSession()).toEqual({ code: 'ABCD1234', uid: 'gm', gm: true });
        // uscire dalla sessione azzera anche la copia in memoria
        activateSession(null);
        expect(activeSession()).toBeNull();
    });

    it('con lo storage di nuovo scrivibile vale lo storage, non la copia in memoria', () => {
        full = true;
        activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        full = false;
        activateSession({ code: 'ZZZZ9999', uid: 'gm', gm: true });
        expect(JSON.parse(store.get('pf2e-active-session')!).code).toBe('ZZZZ9999');
        expect(activeSession()?.code).toBe('ZZZZ9999');
    });

    it('joinSessionAsGM e createSession entrano in sessione anche se non riescono a scrivere ultimo codice e sessione attiva', async () => {
        full = true;
        await expect(joinSessionAsGM(' abcd1234 ')).resolves.toBeUndefined();
        expect(activeSession()).toEqual({ code: 'ABCD1234', uid: 'gm', gm: true });
        activateSession(null);
        const code = await createSession();
        expect(code).toMatch(/^[0-9A-F]{8}$/);
        expect(activeSession()).toEqual({ code, uid: 'gm', gm: true });
        expect(writes).toBeGreaterThan(0);
    });

    it('shareSessionRoll non lancia: il tiro parte lo stesso, la coda resta in memoria e compare l\'avviso comune', async () => {
        activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        full = true;
        expect(() => shareSessionRoll({ ...roll })).not.toThrow();
        await vi.waitFor(() => expect(firebase.setDoc).toHaveBeenCalledTimes(1));
        expect(String(firebase.setDoc.mock.calls[0][0])).toBe('gmSessions/ABCD1234/gmRolls/roll-1');
        expect(store.has(OUTBOX)).toBe(false);
        expect(safeStorage.hasCustomSaveError()).toBe(true);
        expect(safeStorage.getFailedCustomKeys()).toContain(OUTBOX);
        expect(safeStorage.getCustomSaveError()?.reason).toBe('quota');
    });

    it('la rimozione dopo l\'invio con lo storage pieno non lancia e non fa rispedire il tiro', async () => {
        activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        shareSessionRoll({ ...roll });
        // scritto nello storage e subito inviato: la coda si svuota
        await vi.waitFor(() => expect(JSON.parse(store.get(OUTBOX) || '[]')).toEqual([]));
        firebase.setDoc.mockClear();
        let release: () => void = () => {};
        firebase.setDoc.mockImplementation(() => new Promise<void>((resolve) => { release = resolve; pendingSends.push(resolve); }));
        shareSessionRoll({ ...roll, id: 'roll-2' });
        expect(JSON.parse(store.get(OUTBOX)!)).toHaveLength(1);
        full = true; // la quota si riempie mentre il tiro e' in volo
        release();
        await vi.waitFor(() => expect(safeStorage.hasCustomSaveError()).toBe(true));
        flushSessionRolls();
        await new Promise((resolve) => setTimeout(resolve, 0));
        expect(firebase.setDoc).toHaveBeenCalledTimes(1);
    });

    it('l\'avviso di riprova riscrive la coda corrente quando lo spazio si libera', async () => {
        activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        firebase.setDoc.mockImplementation(() => new Promise<void>((resolve) => { pendingSends.push(resolve); })); // il tiro resta in coda (si chiude nell'afterEach)
        full = true;
        shareSessionRoll({ ...roll });
        expect(safeStorage.hasCustomSaveError()).toBe(true);
        full = false;
        safeStorage.retryCustomSaves();
        expect(safeStorage.hasCustomSaveError()).toBe(false);
        expect(JSON.parse(store.get(OUTBOX)!)).toHaveLength(1);
    });

    it('joinWithSessionMember non lancia con lo storage pieno e poi publishSessionCharacter aggiorna il documento del membro', async () => {
        activateSession({ code: 'ABCD1234', uid: 'p1', gm: false });
        firebase.auth.currentUser = { uid: 'p1', displayName: 'P' };
        try {
            full = true;
            const join = vi.fn(async () => 'ok');
            await expect(joinWithSessionMember({ uid: 'p1', rollerName: 'P', characterId: 'c1', connected: true }, join)).resolves.toBe('ok');
            expect(join).toHaveBeenCalledTimes(1);
            expect(store.has('pf2e-session-member')).toBe(false);
            expect(() => publishSessionCharacter({ characterName: 'Ada', level: 3 } as never)).not.toThrow();
            expect(firebase.updateDoc).toHaveBeenCalledTimes(1);
            expect(firebase.updateDoc.mock.calls[0][1]).toMatchObject({ characterName: 'Ada', level: 3 });
        } finally {
            firebase.auth.currentUser = { uid: 'gm', displayName: 'Game Master' };
        }
    });

    it('rientro con un altro personaggio a quota piena: membro e ruolo seguono il nuovo personaggio, non quello rimasto nello storage', async () => {
        firebase.auth.currentUser = { uid: 'p1', displayName: 'P' };
        try {
            activateSession({ code: 'ABCD1234', uid: 'p1', gm: false });
            await joinWithSessionMember({ uid: 'p1', rollerName: 'P', characterId: 'A', connected: true }, async () => 'ok');
            expect(JSON.parse(store.get('pf2e-session-member')!).characterId).toBe('A');
            full = true;
            await joinWithSessionMember({ uid: 'p1', rollerName: 'P', characterId: 'B', connected: true }, async () => 'ok');
            // nello storage c'e' ancora A, in memoria B: tutti i lettori (SessionQueue, regali, useTurnEffects, ruolo) leggono lo slot
            expect(JSON.parse(store.get('pf2e-session-member')!).characterId).toBe('A');
            expect(JSON.parse(sessionMemberSlot().read()!).characterId).toBe('B');
            const { sessionCharacterRole } = await import('../utils/sessionCharacter');
            expect(sessionCharacterRole({ id: 'B' })).toBe('self');
            expect(sessionCharacterRole({ id: 'A' })).toBe('other');
            // la pubblicazione va al membro B
            publishSessionCharacter({ characterName: 'Bea', level: 2 } as never);
            expect(firebase.updateDoc).toHaveBeenCalledTimes(1);
        } finally {
            firebase.auth.currentUser = { uid: 'gm', displayName: 'Game Master' };
        }
    });

    it('senza quota piena il membro scritto e quello letto coincidono (nessuna copia in memoria)', async () => {
        await joinWithSessionMember({ uid: 'p1', rollerName: 'P', characterId: 'A', connected: true }, async () => 'ok');
        await joinWithSessionMember({ uid: 'p1', rollerName: 'P', characterId: 'B', connected: true }, async () => 'ok');
        expect(JSON.parse(store.get('pf2e-session-member')!).characterId).toBe('B');
        expect(JSON.parse(sessionMemberSlot().read()!).characterId).toBe('B');
        store.set('pf2e-session-member', JSON.stringify({ uid: 'p1', characterId: 'C' })); // un'altra scheda cambia il membro
        expect(JSON.parse(sessionMemberSlot().read()!).characterId).toBe('C');
    });

    it('dopo una riprova riuscita la coda torna allo storage: il tiro aggiunto da un\'altra scheda non va perso', async () => {
        activateSession({ code: 'ABCD1234', uid: 'gm', gm: true });
        firebase.setDoc.mockImplementation(() => new Promise<void>((resolve) => { pendingSends.push(resolve); })); // i tiri restano in coda (si chiudono nell'afterEach)
        full = true;
        shareSessionRoll({ ...roll });
        expect(safeStorage.hasCustomSaveError()).toBe(true);
        full = false;
        safeStorage.retryCustomSaves();
        expect(safeStorage.hasCustomSaveError()).toBe(false);
        // un'altra scheda aggiunge un tiro direttamente nello storage
        const queued = JSON.parse(store.get(OUTBOX)!) as { code: string; roll: DiceRoll & { uid: string } }[];
        store.set(OUTBOX, JSON.stringify([...queued, { code: 'ABCD1234', roll: { ...queued[0].roll, id: 'altra-scheda' } }]));
        shareSessionRoll({ ...roll, id: 'roll-3' });
        const ids = (JSON.parse(store.get(OUTBOX)!) as { roll: { id: string } }[]).map(q => q.roll.id).sort();
        expect(ids).toEqual(['altra-scheda', 'roll-1', 'roll-3']);
    });

    it('ingresso fallito con lo storage pieno: passa l\'errore originale e il membro non resta in memoria', async () => {
        firebase.auth.currentUser = { uid: 'p1', displayName: 'P' };
        try {
            activateSession({ code: 'ABCD1234', uid: 'p1', gm: false });
            full = true;
            await expect(joinWithSessionMember({ uid: 'p1', rollerName: 'P', characterId: 'c1', connected: true }, async () => { throw new Error('missing'); })).rejects.toThrow('missing');
            // nessun membro precedente: la copia in memoria e' stata tolta, quindi non c'e' nulla da pubblicare
            publishSessionCharacter({ characterName: 'Ada', level: 3 } as never);
            expect(firebase.updateDoc).not.toHaveBeenCalled();
        } finally {
            firebase.auth.currentUser = { uid: 'gm', displayName: 'Game Master' };
        }
    });
});
