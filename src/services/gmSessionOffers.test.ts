import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import type { PublishedOffer } from '../utils/allyOffers';
import { getSessionCharacterStats, limitPublishedOffers, MAX_OFFER_STRING_LENGTH, MAX_PUBLISHED_OFFERS } from './gmSessionCharacter';

// F7 L2: pubblicazione delle offerte di buff nel documento del membro. SDK Firestore finto, come gmSessionLeave.test.ts.
const fb = vi.hoisted(() => ({
    auth: { currentUser: { uid: 'p1' } as { uid: string } | null },
    updateDoc: vi.fn<(...a: unknown[]) => Promise<void>>(),
    // Offerte forzate per il prossimo getAllyOffers (stato nel hoisted, non in un'istanza del modulo: con isolate:false
    // il modulo puo' essere gia' in cache o ricaricato da resetModules e il mock vi.fn non sarebbe piu' l'istanza usata)
    forcedOffers: null as { key: string; kind: 'spell' }[] | null,
}));
// getAllyOffers passa dall'originale, salvo nel test che gli fa restituire 20 offerte lunghe (percorso reale getSessionCharacterStats -> publish)
vi.mock('../utils/allyOffers', async importOriginal => {
    const actual = await importOriginal<typeof import('../utils/allyOffers')>();
    return {
        ...actual,
        getAllyOffers: (character: Parameters<typeof actual.getAllyOffers>[0]) => {
            const forced = fb.forcedOffers;
            fb.forcedOffers = null;
            return forced ?? actual.getAllyOffers(character);
        },
    };
});
vi.mock('./firebase', () => ({ auth: fb.auth, db: {} }));
vi.mock('firebase/auth', () => ({ onAuthStateChanged: () => () => {} }));
vi.mock('firebase/firestore', () => ({
    collection: vi.fn(), getDoc: vi.fn(), getDocs: vi.fn(), onSnapshot: vi.fn(), query: vi.fn(), orderBy: vi.fn(),
    serverTimestamp: () => 'ts', writeBatch: vi.fn(), setDoc: vi.fn(), runTransaction: vi.fn(),
    updateDoc: fb.updateDoc, deleteDoc: vi.fn(),
    doc: (_db: unknown, ...path: string[]) => path.join('/'),
}));

// Import statico dopo i vi.mock (sollevati da vitest): src/testSetup.ts rivaluta i servizi prima di un file con mock, quindi gmSession e
// gmSessionCharacter (importato in cima) sono la stessa istanza e vedono i finti, senza vi.resetModules() (B558).
import * as mod from './gmSession';
const store = new Map<string, string>();
// vitest.config.ts (unstubGlobals) toglie gli stub prima di ogni test: vanno rifatti in beforeEach.
const stubGlobals = () => {
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } });
    vi.stubGlobal('window', { dispatchEvent: () => true });
    vi.stubGlobal('Event', class { constructor(public type: string) {} });
};
afterAll(() => { vi.unstubAllGlobals(); });
beforeEach(() => {
    stubGlobals();
    fb.forcedOffers = null;
    store.clear();
    fb.updateDoc.mockReset().mockResolvedValue(undefined);
    fb.auth.currentUser = { uid: 'p1' };
});

const champion = classes.find(c => c.name === 'Champion')!;
const feat = (featId: string, level: number): CharacterFeat => ({ featId, level, source: 'class' });
const build = (feats: CharacterFeat[]): Character => ({ ...createEmptyCharacter(), classId: champion.id, level: 14, feats }) as Character;

/** Sessione attiva di un giocatore (non GM) con il suo documento membro in localStorage */
function joinAsPlayer() {
    mod.activateSession({ code: 'ABC', uid: 'p1', gm: false });
    store.set('pf2e-session-member', JSON.stringify({ uid: 'p1', rollerName: 'P', characterId: 'c1', connected: true }));
}
const lastPayload = () => fb.updateDoc.mock.calls.at(-1)![1] as Record<string, unknown>;

describe('getSessionCharacterStats: offers', () => {
    it('personaggio con un\'aura del catalogo -> offers con chiave e kind aura', () => {
        const stats = getSessionCharacterStats(build([feat('aura-of-life', 14)]));
        expect(stats.offers).toEqual([{ key: 'aura:champion:aura-of-life', kind: 'aura' }]);
    });

    it('senza offerte -> [] (non undefined)', () => {
        expect(getSessionCharacterStats(build([])).offers).toEqual([]);
    });
});

describe('limitPublishedOffers', () => {
    const offer = (i: number): PublishedOffer => ({ key: `aura:test:${i}`, kind: 'aura' });

    it('20 offerte -> 16 (le prime, nell\'ordine)', () => {
        const out = limitPublishedOffers(Array.from({ length: 20 }, (_, i) => offer(i)));
        expect(out).toHaveLength(MAX_PUBLISHED_OFFERS);
        expect(out[15].key).toBe('aura:test:15');
    });

    it('stringa lunga -> 80 caratteri (chiave, nomi e valori delle scelte)', () => {
        const long = 'x'.repeat(200);
        const [out] = limitPublishedOffers([{ key: long, kind: 'spell', rank: 3, rounds: 5, choices: { [long]: long } }]);
        expect(out.key).toHaveLength(MAX_OFFER_STRING_LENGTH);
        expect(Object.keys(out.choices!)[0]).toHaveLength(MAX_OFFER_STRING_LENGTH);
        expect(Object.values(out.choices!)[0]).toHaveLength(MAX_OFFER_STRING_LENGTH);
        expect(out.rank).toBe(3);
        expect(out.rounds).toBe(5);
    });

    it('niente undefined (Firestore li rifiuta) e nessun campo estraneo', () => {
        const dirty = { key: 'k', kind: 'aura', rank: undefined, rules: [{ key: 'FlatModifier' }] } as unknown as PublishedOffer;
        const [out] = limitPublishedOffers([dirty]);
        expect(out).toEqual({ key: 'k', kind: 'aura' });
        expect(Object.keys(out)).toEqual(['key', 'kind']);
    });

    it('undefined o vuoto -> []', () => {
        expect(limitPublishedOffers(undefined)).toEqual([]);
        expect(limitPublishedOffers([])).toEqual([]);
    });
});

describe('publishSessionCharacter: payload di updateDoc', () => {
    it('B2002: la presenza da sola ripulisce il vecchio rollerName senza cambiare il PG', () => {
        joinAsPlayer();
        store.set('pf2e-session-member', JSON.stringify({ uid: 'p1', rollerName: 'old@example.test', characterName: 'Kyra', characterId: 'c1' }));
        mod.heartbeatSession();
        expect(lastPayload()).toMatchObject({ rollerName: 'Kyra', connected: true });
        expect(lastPayload()).not.toHaveProperty('characterId');
        expect(JSON.parse(store.get('pf2e-session-member')!).rollerName).toBe('Kyra');
    });

    it('B2007: la pubblicazione sostituisce l’email dell’account e conserva i nomi scelti per il PG', () => {
        joinAsPlayer();
        store.set('pf2e-session-member', JSON.stringify({
            uid: 'p1', rollerName: 'old@example.test', characterId: 'c1', characterName: 'Aria',
            previousNames: ['K@ra', 'p1', 'Rosa'],
        }));
        const stats = getSessionCharacterStats(build([]));
        mod.publishSessionCharacter({ ...stats, characterName: 'Kyra' });
        for (const data of [lastPayload(), JSON.parse(store.get('pf2e-session-member')!)]) {
            expect(data).toMatchObject({ characterName: 'Kyra', rollerName: 'Kyra', previousNames: ['K@ra', 'p1', 'Rosa', 'Aria'] });
        }
        mod.publishSessionCharacter({ ...stats, characterName: 'K@ra' });
        expect(lastPayload()).toMatchObject({ characterName: 'K@ra', rollerName: 'K@ra' });
    });

    it('con un\'aura -> offers: [{key, kind:\'aura\'}] sul documento del proprio membro', () => {
        joinAsPlayer();
        mod.publishSessionCharacter(getSessionCharacterStats(build([feat('aura-of-life', 14)])));
        expect(fb.updateDoc).toHaveBeenCalledTimes(1);
        expect(fb.updateDoc.mock.calls[0][0]).toBe('gmSessions/ABC/members/p1');
        expect(lastPayload().offers).toEqual([{ key: 'aura:champion:aura-of-life', kind: 'aura' }]);
    });

    it('senza offerte -> offers: [] (cosi\' l\'offerta tolta sparisce dal documento)', () => {
        joinAsPlayer();
        mod.publishSessionCharacter(getSessionCharacterStats(build([])));
        expect(lastPayload()).toHaveProperty('offers', []);
    });

    it('statistiche senza il campo (chiamante vecchio) -> comunque offers: []', () => {
        joinAsPlayer();
        const { offers: _omit, ...stats } = getSessionCharacterStats(build([]));
        void _omit;
        mod.publishSessionCharacter(stats);
        expect(lastPayload()).toHaveProperty('offers', []);
    });

    it('20 offerte con chiavi lunghe da getAllyOffers -> payload con 16 voci da 80 caratteri (percorso reale)', () => {
        joinAsPlayer();
        const many = Array.from({ length: 20 }, (_, i) => ({ key: `${'k'.repeat(100)}${i}`, kind: 'spell' as const }));
        fb.forcedOffers = many;
        mod.publishSessionCharacter(getSessionCharacterStats(build([])));
        const offers = lastPayload().offers as PublishedOffer[];
        expect(offers).toHaveLength(16);
        expect(offers.every(o => o.key.length <= 80)).toBe(true);
    });

    it('il payload non contiene regole: solo chiave, kind, grado, scelte, round', () => {
        joinAsPlayer();
        mod.publishSessionCharacter(getSessionCharacterStats(build([feat('aura-of-life', 14), feat('aura-of-righteousness', 14)])));
        const json = JSON.stringify(lastPayload());
        expect(json).not.toMatch(/FlatModifier|"rules"|selector/);
        for (const o of lastPayload().offers as PublishedOffer[]) {
            expect(Object.keys(o).every(k => ['key', 'kind', 'rank', 'choices', 'rounds'].includes(k))).toBe(true);
        }
    });

    it('il GM non pubblica nulla (anche con il membro salvato: esce su s.gm)', () => {
        store.set('pf2e-session-member', JSON.stringify({ uid: 'p1', rollerName: 'P', characterId: 'c1', connected: true }));
        mod.activateSession({ code: 'ABC', uid: 'p1', gm: true });
        mod.publishSessionCharacter(getSessionCharacterStats(build([feat('aura-of-life', 14)])));
        expect(fb.updateDoc).not.toHaveBeenCalled();
    });
});
