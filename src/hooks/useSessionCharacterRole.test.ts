import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const gm = vi.hoisted(() => ({ active: null as null | { code: string; uid: string; gm: boolean } }));
vi.mock('../services/gmSession', () => ({ activeSession: () => gm.active }));

import { subscribeSessionChange } from './useSessionCharacterRole';
import { sessionCharacterRole } from '../utils/sessionCharacter';
import { refreshSessionSlotsFromStorage, sessionMemberSlot } from '../utils/sessionMemberStorage';

type StorageHandler = (event: { key: string | null }) => void;

// B606 seguito: il listener `storage` dell'hook e quello dello slot (che butta la copia in memoria) vedono lo stesso evento; il ruolo letto
// dall'hook non deve dipendere da quale dei due scatta per primo.
// Gli slot sono singleton del modulo e registrano il proprio listener una volta sola (alla creazione), sulla `window` di allora: niente
// vi.resetModules (svuoterebbe anche il dataset di gioco, B558). La finestra finta e' quindi unica per tutto il file e il suo elenco di
// listener resta; l'hook si iscrive su un bersaglio separato per test, e l'ordine di scatto lo decide `fire`, non l'ordine di registrazione.
describe('useSessionCharacterRole: ordine dei listener storage', () => {
    const windowHandlers: StorageHandler[] = []; // i listener `storage` registrati sulla finestra (quello degli slot)
    const fakeWindow = {
        addEventListener: (type: string, handler: StorageHandler) => { if (type === 'storage') windowHandlers.push(handler); },
        removeEventListener: () => {},
    };
    let store: Map<string, string>;
    let full: boolean;
    let hookHandlers: StorageHandler[];
    let hookTarget: {
        addEventListener: (type: string, handler: StorageHandler) => void;
        removeEventListener: (type: string, handler: unknown) => void;
    };

    beforeEach(() => {
        store = new Map();
        full = false;
        hookHandlers = [];
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        hookTarget = {
            addEventListener: (type, handler) => { if (type === 'storage') hookHandlers.push(handler); },
            removeEventListener: () => {},
        };
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => store.get(key) ?? null,
            setItem: (key: string, value: string) => { if (full) throw new Error('quota'); store.set(key, value); },
            removeItem: (key: string) => { store.delete(key); },
        });
        vi.stubGlobal('window', fakeWindow);
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        sessionMemberSlot(); // lo slot nasce (se non c'e' gia') con la finestra finta come `window`
        refreshSessionSlotsFromStorage(null); // niente copie in memoria rimaste dal test precedente (o da altri file dello stesso worker)
    });
    afterEach(() => {
        // L'ultimo test scrive con la quota piena: la copia in memoria dello slot (singleton che vive quanto il worker) non deve restare ai file dopo
        refreshSessionSlotsFromStorage(null);
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    const member = (characterId: string) => JSON.stringify({ uid: 'io', characterId });
    /** Fa scattare l'evento `storage` su tutti i listener, nell'ordine scelto dal test. */
    const fire = (key: string | null, order: 'hook-first' | 'slot-first') => {
        const hook = hookHandlers.slice();
        const slot = windowHandlers.slice();
        (order === 'hook-first' ? [...hook, ...slot] : [...slot, ...hook]).forEach((handler) => handler({ key }));
    };

    it('listener dell\'hook PRIMA di quello dello slot: dopo l\'evento il ruolo letto e\' quello nuovo', () => {
        const roles: string[] = [];
        subscribeSessionChange(() => { roles.push(sessionCharacterRole({ id: 'B' })); }, hookTarget as never);
        const slot = sessionMemberSlot();
        expect(hookHandlers).toHaveLength(1);

        full = true;
        slot.write(member('A')); // quota piena: il membro «A» resta solo in memoria
        store.set('pf2e-session-member', member('B')); // un'altra scheda e' entrata con «B»
        fire('pf2e-session-member', 'hook-first');

        expect(roles).toEqual(['self']);
    });

    it('storage svuotato (key null) con l\'hook PRIMA dello slot: la copia in memoria non nasconde l\'assenza del membro', () => {
        const roles: string[] = [];
        // senza refreshSessionSlotsFromStorage il ruolo leggerebbe ancora «A» (self)
        subscribeSessionChange(() => { roles.push(sessionCharacterRole({ id: 'A' })); }, hookTarget as never);
        const slot = sessionMemberSlot();
        expect(hookHandlers).toHaveLength(1);

        full = true;
        slot.write(member('A')); // quota piena: «A» resta solo in memoria
        store.clear(); // l'altra scheda svuota tutto
        fire(null, 'hook-first');
        expect(roles).toEqual(['other']); // sessione attiva, nessun membro nello storage (con la copia vecchia sarebbe 'self')
        expect(slot.read()).toBeNull();
    });

    it('stesso risultato con l\'ordine inverso (slot prima, hook dopo)', () => {
        const slot = sessionMemberSlot();
        const roles: string[] = [];
        subscribeSessionChange(() => { roles.push(sessionCharacterRole({ id: 'A' })); }, hookTarget as never);

        full = true;
        slot.write(member('A'));
        store.set('pf2e-session-member', member('B'));
        fire('pf2e-session-member', 'slot-first');
        expect(roles).toEqual(['other']);
    });

    it('un evento su un\'altra chiave conserva la copia in memoria (e non notifica l\'hook)', () => {
        const roles: string[] = [];
        subscribeSessionChange(() => { roles.push(sessionCharacterRole({ id: 'A' })); }, hookTarget as never);
        const slot = sessionMemberSlot();

        full = true;
        slot.write(member('A')); // solo in memoria
        store.set('pf2e-session-member', member('B')); // lo storage ha un valore diverso, ma l'evento riguarda un'altra chiave
        fire('pf2e-characters', 'hook-first');
        expect(roles).toEqual([]);
        expect(slot.read()).toBe(member('A'));
    });
});
