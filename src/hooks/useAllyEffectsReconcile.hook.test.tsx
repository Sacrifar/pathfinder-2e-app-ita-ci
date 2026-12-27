import type React from 'react';
import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import type { ReceivedOffer } from '../utils/allyOffers';
import { acceptAllyOffer } from '../utils/allyEffects';
import { resetAllyOffersStore } from '../services/allyOffersStore';
import { useAllyEffectsReconcile } from './useAllyEffectsReconcile';
import { mountFake, type FakeRoot } from './fakeReactRoot';

// Lo store vero, con la sola sessione finta: l'hook gira in un albero React vero (act + DOM finto, vedi fakeReactRoot.ts)
const gm = vi.hoisted(() => ({
    active: null as null | { code: string; uid: string; gm: boolean },
    emit: null as null | ((members: unknown[]) => void),
    stop: vi.fn(),
}));
vi.mock('../services/gmSession', () => ({
    activeSession: () => gm.active,
    watchMembers: (_code: string, next: (m: unknown[]) => void) => { gm.emit = next; return gm.stop; },
}));

const ANTHEM = 'composition:courageous-anthem';
const anthem: ReceivedOffer = { key: ANTHEM, kind: 'composition', fromUid: 'u-mario', fromName: 'Mario' };
const member = (over: Record<string, unknown> = {}) => ({ uid: 'u-mario', characterName: 'Mario', connected: true, lastSeen: Date.now(), offers: [{ key: ANTHEM, kind: 'composition' }], ...over });

// Import statici dopo i vi.mock: il setup (src/testSetup.ts) rivaluta da solo i moduli UI (hooks, services) prima di un file con mock,
// quindi allyOffersStore e l'hook ricevono il gmSession finto; React resta la stessa istanza per act, react-dom e hook.
const m = {
    act: act as unknown as (fn: () => void) => void,
    createEmptyCharacter: createEmptyCharacter as () => Character,
    acceptAllyOffer,
    resetAllyOffersStore,
    useAllyEffectsReconcile: useAllyEffectsReconcile as (character: Character | null, onUpdate: (c: Character) => void) => void,
    mountFake,
};
const HostElement = createElement as unknown as (c: unknown, p: unknown) => React.ReactElement;

const withAlly = (): Character => m.acceptAllyOffer(m.createEmptyCharacter(), anthem);

let root: FakeRoot;
let spy: ReturnType<typeof vi.fn>;
const Host = ({ character }: { character: Character | null }) => { m.useAllyEffectsReconcile(character, spy as unknown as (c: Character) => void); return null; };
// N2: con una sessione da giocatore il personaggio montato e' quello del membro locale (salvo i test che stubbano un altro membro)
let memberCharacterId = '';
const mount = (character: Character | null) => { memberCharacterId = character?.id ?? ''; root.render(HostElement(Host, { character })); };
const emit = (members: unknown[]) => { m.act(() => { gm.emit!(members); }); };

beforeEach(() => {
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => (key === 'pf2e-session-member' ? JSON.stringify({ uid: 'io', characterId: memberCharacterId }) : null),
        setItem: () => undefined,
    });
    gm.active = null; gm.emit = null; gm.stop.mockReset();
    m.resetAllyOffersStore();
    spy = vi.fn();
    root = m.mountFake();
});
afterEach(() => {
    root.unmount();
    m.resetAllyOffersStore();
    vi.unstubAllGlobals();
});

describe('useAllyEffectsReconcile (hook montato)', () => {
    it('personaggio senza effetti da alleati: 0 chiamate, anche con un snapshot', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        mount(m.createEmptyCharacter());
        emit([member()]);
        expect(spy).not.toHaveBeenCalled();
    });

    it('personaggio null: 0 chiamate', () => {
        mount(null);
        expect(spy).not.toHaveBeenCalled();
    });

    it('sessione attiva ma primo snapshot non ancora arrivato: nessuna chiamata (niente falso «non confermato»)', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        mount(withAlly());
        expect(spy).not.toHaveBeenCalled();
    });

    it('primo snapshot con il concedente fresco che offre ancora: 0 chiamate', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        mount(withAlly());
        emit([member()]);
        expect(spy).not.toHaveBeenCalled();
    });

    it('primo snapshot con il concedente fresco che ha ritirato l\'offerta: 1 chiamata, effetto tolto', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        mount(withAlly());
        emit([member({ offers: [] })]);
        expect(spy).toHaveBeenCalledTimes(1);
        expect((spy.mock.calls[0][0] as Character).activeEffects ?? []).toHaveLength(0);
    });

    it('concedente non fresco: 1 chiamata con «non confermato»; riproposto lo stesso personaggio aggiornato, nessuna altra chiamata', () => {
        gm.active = { code: 'ABC', uid: 'io', gm: false };
        mount(withAlly());
        emit([member({ connected: false })]);
        expect(spy).toHaveBeenCalledTimes(1);
        const updated = spy.mock.calls[0][0] as Character;
        expect(updated.activeEffects![0].fromAlly?.unconfirmed).toBe(true);
        mount(updated);
        expect(spy).toHaveBeenCalledTimes(1);
    });

    describe('N2: solo il personaggio della sessione si riconcilia', () => {
        const stubMember = (characterId: string) => vi.stubGlobal('localStorage', {
            getItem: (key: string) => (key === 'pf2e-session-member' ? JSON.stringify({ uid: 'io', characterId }) : null),
            setItem: () => undefined,
        });
        afterEach(() => { vi.unstubAllGlobals(); });

        it('sessione su X, personaggio X con offerta ritirata: 1 chiamata, effetto tolto', () => {
            gm.active = { code: 'ABC', uid: 'io', gm: false };
            const x = withAlly();
            stubMember(x.id);
            mount(x);
            emit([member({ offers: [] })]);
            expect(spy).toHaveBeenCalledTimes(1);
        });

        it('sessione salvata ma non riconosciuta (auth assente al ricaricamento): 0 chiamate, effetti intatti', () => {
            gm.active = null;
            vi.stubGlobal('localStorage', {
                getItem: (key: string) => (key === 'pf2e-active-session' ? JSON.stringify({ code: 'ABC', uid: 'io', gm: false }) : null),
                setItem: () => undefined,
            });
            mount(withAlly());
            expect(spy).not.toHaveBeenCalled();
        });

        it('sessione su X, personaggio Y con effetto da alleato: 0 chiamate (resta invariato, anche se l\'offerta non c\'e\' piu\')', () => {
            gm.active = { code: 'ABC', uid: 'io', gm: false };
            const y = withAlly();
            stubMember('altro-personaggio');
            mount(y);
            emit([member({ offers: [] })]);
            emit([member({ connected: false })]);
            expect(spy).not.toHaveBeenCalled();
        });
    });

    it('senza sessione (nulla da aspettare): effetto da alleato marcato «non confermato» una sola volta', () => {
        mount(withAlly());
        expect(spy).toHaveBeenCalledTimes(1);
        mount(spy.mock.calls[0][0] as Character);
        expect(spy).toHaveBeenCalledTimes(1);
    });
});
