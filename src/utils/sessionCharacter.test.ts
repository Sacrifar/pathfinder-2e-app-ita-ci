import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const gm = vi.hoisted(() => ({ active: null as null | { code: string; uid: string; gm: boolean } }));
vi.mock('../services/gmSession', () => ({ activeSession: () => gm.active }));

// Import statici dopo il vi.mock: il setup (src/testSetup.ts) rivaluta da solo hooks/services e chi li importa (sessionCharacter incluso)
// prima di un file con mock, quindi `activeSession()` legge `gm.active` anche con isolate:false.
import { subscribeSessionChange } from '../hooks/useSessionCharacterRole';
import { isSessionStorageKey, sessionCharacterRole } from './sessionCharacter';
import { joinWithSessionMember } from './sessionMemberStorage';

let store: Map<string, string>;
beforeEach(() => {
    store = new Map();
    gm.active = null;
    vi.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v); },
        removeItem: (k: string) => { store.delete(k); },
    });
});
afterEach(() => { vi.unstubAllGlobals(); });

const member = (characterId: string) => JSON.stringify({ uid: 'io', characterId });

describe('sessionCharacterRole', () => {
    it('nessuna sessione e nessuna sessione salvata: none', () => {
        expect(sessionCharacterRole({ id: 'x' })).toBe('none');
    });

    it('sessione salvata ma non riconosciuta (auth non ancora ripristinata): pending, non none', () => {
        store.set('pf2e-active-session', JSON.stringify({ code: 'ABC', uid: 'io', gm: false }));
        expect(sessionCharacterRole({ id: 'x' })).toBe('pending');
    });

    it('chiave di sessione illeggibile: none (non blocca nulla)', () => {
        store.set('pf2e-active-session', '{rotto');
        expect(sessionCharacterRole({ id: 'x' })).toBe('none');
    });

    it('GM: none', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: true };
        expect(sessionCharacterRole({ id: 'x' })).toBe('none');
    });

    it('sessione da giocatore: self sul personaggio del membro, other sugli altri', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        store.set('pf2e-session-member', member('x'));
        expect(sessionCharacterRole({ id: 'x' })).toBe('self');
        expect(sessionCharacterRole({ id: 'y' })).toBe('other');
    });

    it('sessione attiva e membro assente o di un altro utente: other', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        expect(sessionCharacterRole({ id: 'x' })).toBe('other');
        store.set('pf2e-session-member', JSON.stringify({ uid: 'altro', characterId: 'x' }));
        expect(sessionCharacterRole({ id: 'x' })).toBe('other');
    });

    it('sessione attiva e membro rovinato (JSON non valido): other, non none', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        store.set('pf2e-session-member', '{rotto');
        expect(sessionCharacterRole({ id: 'x' })).toBe('other');
    });
});

describe('ascolto delle modifiche di sessione', () => {
    it('chiavi rilevanti per l\'evento storage', () => {
        expect(isSessionStorageKey('pf2e-active-session')).toBe(true);
        expect(isSessionStorageKey('pf2e-session-member')).toBe(true);
        expect(isSessionStorageKey(null)).toBe(true);
        expect(isSessionStorageKey('pf2e-characters')).toBe(false);
    });

    it('subscribeSessionChange: pf2e-session e storage rilevante chiamano l\'ascoltatore, una chiave estranea no; l\'annullamento toglie entrambi', () => {
        const handlers = new Map<string, (e: unknown) => void>();
        const target = {
            addEventListener: (type: string, fn: (e: never) => void) => { handlers.set(type, fn as (e: unknown) => void); },
            removeEventListener: (type: string) => { handlers.delete(type); },
        };
        const listener = vi.fn();
        const stop = subscribeSessionChange(listener, target);
        handlers.get('pf2e-session')!({});
        expect(listener).toHaveBeenCalledTimes(1);
        handlers.get('storage')!({ key: 'pf2e-session-member' });
        expect(listener).toHaveBeenCalledTimes(2);
        handlers.get('storage')!({ key: 'pf2e-characters' });
        expect(listener).toHaveBeenCalledTimes(2);
        stop();
        expect(handlers.size).toBe(0);
    });
});

describe('joinWithSessionMember', () => {
    it('ingresso riuscito: il membro nuovo resta e viene scritto prima dell\'ingresso', async () => {
        store.set('pf2e-session-member', member('vecchio'));
        let seenDuringJoin = '';
        await joinWithSessionMember({ uid: 'io', characterId: 'nuovo' }, async () => { seenDuringJoin = store.get('pf2e-session-member')!; });
        expect(JSON.parse(seenDuringJoin).characterId).toBe('nuovo');
        expect(JSON.parse(store.get('pf2e-session-member')!).characterId).toBe('nuovo');
    });

    it('ingresso fallito: si rimette il membro di prima e l\'errore passa', async () => {
        store.set('pf2e-session-member', member('vecchio'));
        await expect(joinWithSessionMember({ uid: 'io', characterId: 'nuovo' }, async () => { throw new Error('missing'); })).rejects.toThrow('missing');
        expect(JSON.parse(store.get('pf2e-session-member')!).characterId).toBe('vecchio');
    });

    it('ingresso fallito senza membro precedente: la chiave sparisce', async () => {
        await expect(joinWithSessionMember({ uid: 'io', characterId: 'nuovo' }, async () => { throw new Error('auth'); })).rejects.toThrow('auth');
        expect(store.has('pf2e-session-member')).toBe(false);
    });
});
