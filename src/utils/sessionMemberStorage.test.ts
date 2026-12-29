import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sessionStorageSlot } from './sessionMemberStorage';

// sessionMemberStorage importa le chiavi da sessionCharacter, che importa gmSession (Firebase): qui non serve
vi.mock('../services/gmSession', () => ({ activeSession: () => null }));

// B606 correttivo: con la quota piena la copia in memoria di una chiave di sessione non deve nascondere
// un cambiamento fatto in un'altra scheda (evento `storage`).
describe('sessionStorageSlot e evento storage', () => {
    let store: Map<string, string>;
    let full: boolean;
    let handlers: ((event: StorageEvent) => void)[];

    beforeEach(() => {
        store = new Map();
        full = false;
        handlers = [];
        vi.stubGlobal('localStorage', {
            getItem: (key: string) => store.get(key) ?? null,
            setItem: (key: string, value: string) => { if (full) throw new Error('quota'); store.set(key, value); },
            removeItem: (key: string) => { store.delete(key); },
        });
        vi.stubGlobal('window', { addEventListener: (type: string, handler: (event: StorageEvent) => void) => { if (type === 'storage') handlers.push(handler); } });
        vi.spyOn(console, 'warn').mockImplementation(() => {});
    });
    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    const fire = (key: string | null) => handlers.forEach(handler => handler({ key } as StorageEvent));

    it('l\'uscita dalla sessione fatta in un\'altra scheda (chiave rimossa) azzera la copia in memoria', () => {
        const slot = sessionStorageSlot('pf2e-active-session');
        full = true;
        slot.write('{"code":"A"}');
        expect(slot.read()).toBe('{"code":"A"}');
        fire('pf2e-active-session'); // l'altra scheda ha tolto la chiave: nello storage non c'e' piu' nulla
        expect(slot.read()).toBeNull();
    });

    it('un valore nuovo scritto da un\'altra scheda vince sulla copia in memoria', () => {
        const slot = sessionStorageSlot('pf2e-active-session');
        full = true;
        slot.write('{"code":"A"}');
        store.set('pf2e-active-session', '{"code":"Z"}');
        fire('pf2e-active-session');
        expect(slot.read()).toBe('{"code":"Z"}');
    });

    it('uno storage svuotato (key null) azzera la copia; un\'altra chiave non la tocca', () => {
        const slot = sessionStorageSlot('pf2e-active-session');
        full = true;
        slot.write('{"code":"A"}');
        fire('pf2e-session-member');
        expect(slot.read()).toBe('{"code":"A"}');
        fire(null);
        expect(slot.read()).toBeNull();
    });
});
