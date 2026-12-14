import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const gm = vi.hoisted(() => ({
    active: null as null | { code: string; uid: string; gm: boolean },
    emit: null as null | ((members: unknown[]) => void),
    fail: null as null | ((e: Error) => void),
    watch: vi.fn(),
    stop: vi.fn(),
}));
vi.mock('./gmSession', () => ({
    activeSession: () => gm.active,
    watchMembers: (code: string, next: (m: unknown[]) => void, error: (e: Error) => void) => {
        gm.emit = next;
        gm.fail = error;
        gm.watch(code);
        return gm.stop;
    },
}));

// Import statico dopo il vi.mock (sollevato da vitest): con isolate:false src/testSetup.ts rivaluta allyOffersStore prima di un file con
// mock, quindi vede il finto gmSession senza vi.resetModules() (che svuoterebbe anche il dataset di gioco: B558).
import { dismissTacticSignal, getAllyOffersReady, getAllyOffersSnapshot, getTacticSignalNotices, resetAllyOffersStore, subscribeAllyOffers } from './allyOffersStore';

const NOW = new Date('2026-11-15T12:00:00Z').getTime();
const ANTHEM = { key: 'composition:courageous-anthem', kind: 'composition' };
const LIFE = { key: 'aura:champion:aura-of-life', kind: 'aura' };
const member = (uid: string, over: Record<string, unknown> = {}) => ({ uid, characterName: `PG ${uid}`, connected: true, lastSeen: NOW - 1_000, offers: [], ...over });

let listeners: Record<string, () => void>;
beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    listeners = {};
    vi.stubGlobal('window', {
        addEventListener: (type: string, cb: () => void) => { listeners[type] = cb; },
        removeEventListener: (type: string) => { delete listeners[type]; },
    });
    gm.active = null; gm.emit = null; gm.fail = null;
    gm.watch.mockReset(); gm.stop.mockReset();
    resetAllyOffersStore();
});
afterEach(() => {
    resetAllyOffersStore();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('allyOffersStore', () => {
    it('un segnale di tattica nuovo avvisa anche se le offerte non cambiano; chiuso l’avviso non torna', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        const listener = vi.fn();
        const unsubscribe = subscribeAllyOffers(listener);
        const com = (n: string) => member('com', { tacticSignal: { tactic: '73W3mBLXRPfeVl3G', n } });
        gm.emit?.([com('1')]);
        expect(getTacticSignalNotices()).toEqual([]);
        listener.mockClear();
        gm.emit?.([com('2')]);
        expect(listener).toHaveBeenCalled();
        expect(getTacticSignalNotices().map(x => x.id)).toEqual(['com:2']);
        gm.emit?.([com('3')]);
        expect(getTacticSignalNotices().map(x => x.id)).toEqual(['com:3']);
        dismissTacticSignal('com:3');
        gm.emit?.([com('3')]);
        expect(getTacticSignalNotices()).toEqual([]);
        unsubscribe();
    });

    it('members finti → solo le 2 offerte valide del membro fresco; la propria non compare', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        const unsubscribe = subscribeAllyOffers(() => {});
        expect(gm.watch).toHaveBeenCalledWith('ABC');
        gm.emit?.([
            member('fresco', { characterName: 'Mario', offers: [ANTHEM, LIFE] }),
            member('scaduto', { lastSeen: NOW - 10 * 60_000, offers: [ANTHEM] }),
            member('ignota', { offers: [{ key: 'spell:non-esiste' }] }),
            member('grado99', { offers: [{ key: ANTHEM.key, rank: 99 }] }),
            member('nonarray', { offers: 'ciao' }),
            member('io', { offers: [ANTHEM] }),
        ]);
        const snap = getAllyOffersSnapshot();
        expect(snap.offers.map(o => [o.fromUid, o.fromName, o.key])).toEqual([
            ['fresco', 'Mario', ANTHEM.key],
            ['fresco', 'Mario', LIFE.key],
        ]);
        expect(snap.unconfirmed.map(o => o.fromUid)).toEqual(['scaduto']);
        unsubscribe();
    });

    it('il GM non ascolta e non riceve nulla', () => {
        gm.active = { code: 'ABC', uid: 'gm1', gm: true };
        const unsubscribe = subscribeAllyOffers(() => {});
        expect(gm.watch).not.toHaveBeenCalled();
        expect(getAllyOffersSnapshot().offers).toEqual([]);
        unsubscribe();
    });

    it('senza sessione attiva non ascolta; quando la sessione parte (pf2e-session) si aggancia', () => {
        subscribeAllyOffers(() => {});
        expect(gm.watch).not.toHaveBeenCalled();
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        listeners['pf2e-session']();
        expect(gm.watch).toHaveBeenCalledTimes(1);
        gm.emit?.([member('a', { offers: [ANTHEM] })]);
        expect(getAllyOffersSnapshot().offers).toHaveLength(1);
        // la sessione finisce: ascolto chiuso e offerte svuotate
        gm.active = null;
        listeners['pf2e-session']();
        expect(gm.stop).toHaveBeenCalledTimes(1);
        expect(getAllyOffersSnapshot().offers).toEqual([]);
    });

    it('un solo ascolto condiviso tra piu\' consumatori; chiuso quando esce l\'ultimo', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        const first = subscribeAllyOffers(() => {});
        const second = subscribeAllyOffers(() => {});
        expect(gm.watch).toHaveBeenCalledTimes(1);
        first();
        expect(gm.stop).not.toHaveBeenCalled();
        second();
        expect(gm.stop).toHaveBeenCalledTimes(1);
        expect(listeners['pf2e-session']).toBeUndefined();
    });

    it('notifica solo se il risultato cambia e mantiene lo stesso oggetto', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        const listener = vi.fn();
        const unsubscribe = subscribeAllyOffers(listener);
        listener.mockClear(); // l'aggancio alla sessione cambia il flag ready: non e' oggetto di questo test
        const members = [member('a', { offers: [ANTHEM] })];
        gm.emit?.(members);
        const before = getAllyOffersSnapshot();
        expect(listener).toHaveBeenCalledTimes(1);
        gm.emit?.([member('a', { offers: [ANTHEM] })]);
        expect(listener).toHaveBeenCalledTimes(1);
        expect(getAllyOffersSnapshot()).toBe(before);
        unsubscribe();
    });

    it('un membro che smette di battere diventa «non confermato» anche senza nuovi snapshot', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        const unsubscribe = subscribeAllyOffers(() => {});
        gm.emit?.([member('a', { offers: [ANTHEM] })]);
        expect(getAllyOffersSnapshot().offers).toHaveLength(1);
        vi.advanceTimersByTime(120_000);
        const snap = getAllyOffersSnapshot();
        expect(snap.offers).toEqual([]);
        expect(snap.unconfirmed.map(o => o.fromUid)).toEqual(['a']);
        expect(snap.freshUids).toEqual([]);
        unsubscribe();
    });

    it('errore dell\'ascolto → nessuna offerta, nessun errore lanciato; il successivo pf2e-session lo riaggancia', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        const unsubscribe = subscribeAllyOffers(() => {});
        gm.emit?.([member('a', { offers: [ANTHEM] })]);
        gm.fail?.(new Error('permission-denied'));
        expect(getAllyOffersSnapshot().offers).toEqual([]);
        expect(gm.watch).toHaveBeenCalledTimes(1);
        // stessa chiave, ma l'ascolto era morto: si riapre
        listeners['pf2e-session']();
        expect(gm.watch).toHaveBeenCalledTimes(2);
        gm.emit?.([member('a', { offers: [ANTHEM] })]);
        expect(getAllyOffersSnapshot().offers).toHaveLength(1);
        error.mockRestore();
        unsubscribe();
    });

    it('un errore arrivato in modo sincrono non lascia un ascolto aperto', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        gm.watch.mockImplementationOnce(() => { gm.fail?.(new Error('subito')); });
        const unsubscribe = subscribeAllyOffers(() => {});
        expect(gm.stop).toHaveBeenCalledTimes(1);
        listeners['pf2e-session']();
        expect(gm.watch).toHaveBeenCalledTimes(2);
        error.mockRestore();
        unsubscribe();
    });
});

describe('allyOffersStore: flag ready', () => {
    it('senza sessione e per il GM e\' subito pronto (nulla da aspettare)', () => {
        expect(getAllyOffersReady()).toBe(true);
        gm.active = { code: 'ABC', uid: 'gm1', gm: true };
        const unsubscribe = subscribeAllyOffers(() => {});
        expect(getAllyOffersReady()).toBe(true);
        unsubscribe();
    });

    it('con una sessione da giocatore non e\' pronto (nemmeno prima di sottoscrivere) fino al primo snapshot, anche vuoto', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        expect(getAllyOffersReady()).toBe(false);
        const notify = vi.fn();
        const unsubscribe = subscribeAllyOffers(notify);
        expect(getAllyOffersReady()).toBe(false);
        gm.emit?.([]);
        expect(getAllyOffersReady()).toBe(true);
        expect(notify).toHaveBeenCalled();
        unsubscribe();
    });

    it('cambio di sessione: torna non pronto finche\' non arriva lo snapshot della nuova; errore dell\'ascolto: resta non pronto', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        const unsubscribe = subscribeAllyOffers(() => {});
        gm.emit?.([member('a')]);
        expect(getAllyOffersReady()).toBe(true);
        gm.active = { code: 'XYZ', uid: 'io', gm: false };
        listeners['pf2e-session']();
        expect(getAllyOffersReady()).toBe(false);
        gm.emit?.([]);
        expect(getAllyOffersReady()).toBe(true);
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        gm.fail?.(new Error('permission-denied'));
        expect(getAllyOffersReady()).toBe(false);
        error.mockRestore();
        unsubscribe();
    });
});
