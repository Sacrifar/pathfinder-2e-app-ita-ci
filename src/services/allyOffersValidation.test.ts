import { describe, expect, it } from 'vitest';
import type { AllyBuffEntry } from '../utils/allyOffers';
import {
    ALLY_OFFER_FRESH_MS,
    MAX_OFFERS_PER_MEMBER,
    isMemberFresh,
    receiveAllyOffers,
    validateMemberOffers,
    validateOffer,
    type OfferMemberLike,
} from './allyOffersValidation';

const NOW = 1_000_000_000;
const ANTHEM = { key: 'composition:courageous-anthem', kind: 'composition' };
const LIFE = { key: 'aura:champion:aura-of-life', kind: 'aura' };

const member = (uid: string, over: Partial<OfferMemberLike> = {}): OfferMemberLike => ({
    uid, characterName: `PG ${uid}`, connected: true, lastSeen: NOW - 5_000, offers: [], ...over,
});

const scalable: AllyBuffEntry = {
    key: 'spell:test-scalable', name: 'Test', nameIt: 'Prova', category: 'spell',
    source: { type: 'library', effectId: 'x' }, range: '', rangeIt: '', minRank: 2, maxRank: 5,
};
const scalableLookup = (key: string) => (key === scalable.key ? scalable : undefined);

describe('isMemberFresh', () => {
    it('richiede connected e un heartbeat entro 90 s', () => {
        expect(isMemberFresh(member('a'), NOW)).toBe(true);
        expect(isMemberFresh(member('a', { lastSeen: NOW - ALLY_OFFER_FRESH_MS }), NOW)).toBe(true);
        expect(isMemberFresh(member('a', { lastSeen: NOW - ALLY_OFFER_FRESH_MS - 1 }), NOW)).toBe(false);
        expect(isMemberFresh(member('a', { connected: false }), NOW)).toBe(false);
        expect(isMemberFresh(member('a', { lastSeen: undefined }), NOW)).toBe(false);
        expect(isMemberFresh(member('a', { lastSeen: 'ieri' }), NOW)).toBe(false);
    });
});

describe('validateOffer / validateMemberOffers', () => {
    it('accetta una chiave del catalogo e prende il kind dal catalogo, non dalla rete', () => {
        expect(validateOffer({ key: ANTHEM.key, kind: 'aura' })).toEqual({ key: ANTHEM.key, kind: 'composition' });
    });
    it('scarta forme sbagliate senza lanciare', () => {
        for (const bad of [null, undefined, 3, 'x', [], {}, { key: 5 }, { key: 'inventata' }, { key: ANTHEM.key, rank: 'alto' }]) {
            expect(validateOffer(bad)).toBeUndefined();
        }
    });
    it('un grado e\' ammesso solo per le voci scalabili e dentro i limiti', () => {
        expect(validateOffer({ key: scalable.key, rank: 3 }, scalableLookup)).toEqual({ key: scalable.key, kind: 'spell', rank: 3 });
        expect(validateOffer({ key: scalable.key, rank: 5 }, scalableLookup)?.rank).toBe(5);
        expect(validateOffer({ key: scalable.key, rank: 99 }, scalableLookup)).toBeUndefined();
        expect(validateOffer({ key: scalable.key, rank: 1 }, scalableLookup)).toBeUndefined();
        expect(validateOffer({ key: scalable.key, rank: 2.5 }, scalableLookup)).toBeUndefined();
        expect(validateOffer({ key: scalable.key }, scalableLookup)).toEqual({ key: scalable.key, kind: 'spell' });
        // voce non scalabile: qualunque grado e' fuori limite
        expect(validateOffer({ key: ANTHEM.key, rank: 99 })).toBeUndefined();
    });
    it('conserva scelte e round solo se ben formati, senza scartare l\'offerta', () => {
        const withDuration = (rounds: number): AllyBuffEntry => ({ ...scalable, key: 'spell:test-duration', rounds });
        const durationLookup = (key: string) => (key === 'spell:test-duration' ? withDuration(10) : undefined);
        expect(validateOffer({ key: 'spell:test-duration', rounds: 3, choices: { energy: 'fire' } }, durationLookup)).toEqual({ key: 'spell:test-duration', kind: 'spell', rounds: 3, choices: { energy: 'fire' } });
        expect(validateOffer({ key: ANTHEM.key, rounds: -1, choices: { energy: 5 } })).toEqual({ key: ANTHEM.key, kind: 'composition' });
        expect(validateOffer({ key: ANTHEM.key, rounds: 1.5, choices: 'x' })).toEqual({ key: ANTHEM.key, kind: 'composition' });
    });
    it('i round sono limitati alla durata del catalogo e tolti per le voci senza durata', () => {
        // Inno di Coraggio dura 1 round (4 con Lingering Composition: tetto di rete, B466)
        expect(validateOffer({ key: ANTHEM.key, rounds: 50 })?.rounds).toBe(4);
        expect(validateOffer({ key: ANTHEM.key, rounds: 0 })?.rounds).toBe(0);
        // Aura di Vita non ha durata: i round dalla rete si ignorano, l'offerta resta
        expect(validateOffer({ key: LIFE.key, rounds: 5 })).toEqual({ key: LIFE.key, kind: 'aura' });
        const lookup = (key: string) => (key === 'spell:test-duration' ? { ...scalable, key, rounds: 10 } : undefined);
        expect(validateOffer({ key: 'spell:test-duration', rounds: 999 }, lookup)?.rounds).toBe(10);
    });
    it('scarta le scelte con chiavi pericolose (__proto__, constructor, prototype)', () => {
        const withProto = JSON.parse('{"key":"composition:courageous-anthem","choices":{"__proto__":"x","energy":"fire"}}');
        expect(validateOffer(withProto)).toEqual({ key: ANTHEM.key, kind: 'composition' });
        expect(validateOffer({ key: ANTHEM.key, choices: { constructor: 'x' } })).toEqual({ key: ANTHEM.key, kind: 'composition' });
        expect(validateOffer({ key: ANTHEM.key, choices: { prototype: 'x' } })).toEqual({ key: ANTHEM.key, kind: 'composition' });
        expect(({} as Record<string, unknown>).energy).toBeUndefined();
    });
    it('offers non array → nessuna offerta; doppioni scartati; tetto di 16', () => {
        expect(validateMemberOffers('x')).toEqual([]);
        expect(validateMemberOffers({ 0: ANTHEM })).toEqual([]);
        expect(validateMemberOffers(undefined)).toEqual([]);
        expect(validateMemberOffers([ANTHEM, ANTHEM, LIFE]).map(o => o.key)).toEqual([ANTHEM.key, LIFE.key]);
        const many = Array.from({ length: 40 }, (_, i) => ({ key: `spell:test-${i}` }));
        const lookup = (key: string): AllyBuffEntry | undefined => (key.startsWith('spell:test-') ? { ...scalable, key } : undefined);
        expect(validateMemberOffers(many, lookup)).toHaveLength(MAX_OFFERS_PER_MEMBER);
    });
});

describe('receiveAllyOffers', () => {
    const members: OfferMemberLike[] = [
        member('fresco', { characterName: ' Mario ', offers: [ANTHEM, LIFE] }),
        member('scaduto', { characterName: 'Lia', lastSeen: NOW - 5 * 60_000, offers: [ANTHEM] }),
        member('ignota', { offers: [{ key: 'spell:non-esiste', kind: 'spell' }] }),
        member('grado99', { offers: [{ key: ANTHEM.key, rank: 99 }] }),
        member('nonarray', { offers: 'ciao' }),
        member('io', { characterName: 'Io', offers: [ANTHEM] }),
    ];

    it('solo le offerte valide del membro fresco, con uid e nome del concedente', () => {
        const res = receiveAllyOffers(members, 'io', NOW);
        expect(res.offers).toEqual([
            { ...ANTHEM, fromUid: 'fresco', fromName: 'Mario' },
            { ...LIFE, fromUid: 'fresco', fromName: 'Mario' },
        ]);
    });
    it('l\'offerta del giocatore stesso non compare mai', () => {
        const res = receiveAllyOffers(members, 'io', NOW);
        expect([...res.offers, ...res.unconfirmed].some(o => o.fromUid === 'io')).toBe(false);
        expect(res.freshUids).not.toContain('io');
    });
    it('i membri non freschi restano come «non confermati» ma non generano offerte nuove', () => {
        const res = receiveAllyOffers(members, 'io', NOW);
        expect(res.unconfirmed).toEqual([{ ...ANTHEM, fromUid: 'scaduto', fromName: 'Lia' }]);
        expect(res.offers.some(o => o.fromUid === 'scaduto')).toBe(false);
        expect(res.freshUids).toEqual(['fresco', 'ignota', 'grado99', 'nonarray']);
    });
    it('esclude gli uid indicati (es. il GM) e i membri senza uid', () => {
        const res = receiveAllyOffers([...members, { connected: true, lastSeen: NOW, offers: [ANTHEM] }, null as unknown as OfferMemberLike], 'io', NOW, { excludeUids: ['fresco'] });
        expect(res.offers).toEqual([]);
        expect(res.freshUids).not.toContain('fresco');
    });
    it('nome mancante o non stringa → vuoto: chi legge mostra il nome predefinito nella sua lingua (FL-A3)', () => {
        const res = receiveAllyOffers([member('a', { characterName: 42, offers: [ANTHEM] })], 'io', NOW);
        expect(res.offers[0].fromName).toBe('');
    });
});
