/**
 * Buff degli alleati (fase 7, lotto L3): convalida e filtri puri delle offerte ricevute dai membri della sessione.
 *
 * Il campo `offers` di `members/{uid}` e' scritto dal client dell'altro giocatore: va letto come dato non fidato (unknown).
 * Qui non c'e' Firestore, ne' UI, ne' stato di modulo. Architettura: docs/buff-alleati/architettura.md (§4.2, §4.6, §5 L3).
 */

import { getAllyBuffEntry } from '../data/allyBuffCatalog';
import { maxOfferRounds } from '../utils/allyOffers';
import type { AllyBuffEntry, PublishedOffer, ReceivedOffer } from '../utils/allyOffers';

/** Stessa soglia con cui il GM considera online un giocatore (GMSessionManager.tsx) */
export const ALLY_OFFER_FRESH_MS = 90_000;
/** Al piu' 16 offerte per membro */
export const MAX_OFFERS_PER_MEMBER = 16;
const MAX_CHOICES = 8;
const MAX_TEXT_LENGTH = 80;
/** Chiavi che non possono essere scelte: `__proto__` e simili arrivano come chiavi proprie da JSON/Firestore */
const FORBIDDEN_CHOICE_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

/** Quanto serve di un membro: nessun campo e' garantito (documenti di versioni vecchie o di client ostili) */
export interface OfferMemberLike {
    uid?: unknown;
    characterName?: unknown;
    connected?: unknown;
    lastSeen?: unknown;
    offers?: unknown;
}

export interface ReceivedOffersResult {
    /** Offerte valide dei soli membri freschi: sono quelle che si possono accettare */
    offers: ReceivedOffer[];
    /** Offerte valide dei membri non freschi: non generano offerte nuove, servono solo a distinguere «non confermato» da «ritirata» */
    unconfirmed: ReceivedOffer[];
    /** Uid dei membri freschi: solo di loro si puo' dire che un'offerta e' stata ritirata (D3: nessuna rimozione per un guasto di rete) */
    freshUids: string[];
}

type EntryLookup = (key: string) => AllyBuffEntry | undefined;

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);

/** Membro online: `connected` e heartbeat entro 90 s (stessa regola del GM) */
export function isMemberFresh(member: OfferMemberLike, now: number): boolean {
    if (!member.connected) return false;
    const lastSeen = member.lastSeen;
    return typeof lastSeen === 'number' && Number.isFinite(lastSeen) && now - lastSeen <= ALLY_OFFER_FRESH_MS;
}

function sanitizeChoices(raw: unknown): Record<string, string> | undefined {
    if (!isRecord(raw)) return undefined;
    const entries = Object.entries(raw);
    if (entries.length === 0 || entries.length > MAX_CHOICES) return undefined;
    const choices: Record<string, string> = {};
    for (const [key, value] of entries) {
        if (FORBIDDEN_CHOICE_KEYS.has(key)) return undefined;
        if (typeof value !== 'string' || key.length > MAX_TEXT_LENGTH || value.length > MAX_TEXT_LENGTH) return undefined;
        choices[key] = value;
    }
    return choices;
}

/** Una offerta: chiave nel catalogo, grado nei limiti della voce; `undefined` se la forma o i valori non vanno. Il `kind` si prende dal catalogo, non dalla rete. */
export function validateOffer(raw: unknown, lookup: EntryLookup = getAllyBuffEntry): PublishedOffer | undefined {
    if (!isRecord(raw)) return undefined;
    const key = raw.key;
    if (typeof key !== 'string') return undefined;
    const entry = lookup(key);
    if (!entry) return undefined;
    const offer: PublishedOffer = { key: entry.key, kind: entry.category };
    if (raw.rank !== undefined) {
        // Un grado e' ammesso solo per le voci scalabili (con `maxRank`) e dentro [minRank, maxRank]
        const rank = raw.rank;
        if (typeof rank !== 'number' || !Number.isInteger(rank)) return undefined;
        if (entry.maxRank === undefined || rank > entry.maxRank || rank < (entry.minRank ?? 1)) return undefined;
        offer.rank = rank;
    }
    const choices = sanitizeChoices(raw.choices);
    if (choices) offer.choices = choices;
    const rounds = raw.rounds;
    // I round rimasti hanno senso solo per una voce con durata, e non superano quella del catalogo
    if (entry.rounds !== undefined && typeof rounds === 'number' && Number.isInteger(rounds) && rounds >= 0) offer.rounds = Math.min(rounds, maxOfferRounds(entry) ?? entry.rounds);
    return offer;
}

/** Le offerte di un membro: forma sbagliata (non array, voci non valide, doppioni) scartata senza errori; al piu' 16 */
export function validateMemberOffers(raw: unknown, lookup: EntryLookup = getAllyBuffEntry): PublishedOffer[] {
    if (!Array.isArray(raw)) return [];
    const offers: PublishedOffer[] = [];
    const seen = new Set<string>();
    for (const item of raw.slice(0, MAX_OFFERS_PER_MEMBER)) {
        const offer = validateOffer(item, lookup);
        if (!offer || seen.has(offer.key)) continue;
        seen.add(offer.key);
        offers.push(offer);
    }
    return offers;
}

/**
 * Dai membri della sessione alle offerte ricevute. Esclusi: se stesso e i membri senza uid (il GM non ha un documento
 * membro: `joinSession` lo attiva come GM senza crearlo; `excludeUids` copre comunque un uid noto).
 */
export function receiveAllyOffers(
    members: readonly OfferMemberLike[],
    selfUid: string,
    now: number,
    options: { excludeUids?: readonly string[]; lookup?: EntryLookup } = {},
): ReceivedOffersResult {
    const result: ReceivedOffersResult = { offers: [], unconfirmed: [], freshUids: [] };
    for (const member of members) {
        const uid = member?.uid;
        if (typeof uid !== 'string' || !uid || uid === selfUid || options.excludeUids?.includes(uid)) continue;
        const fresh = isMemberFresh(member, now);
        if (fresh) result.freshUids.push(uid);
        const rawName = typeof member.characterName === 'string' ? member.characterName.trim() : '';
        const fromName = rawName.slice(0, MAX_TEXT_LENGTH); // '' = sheet without a name: the reader shows t('character.unnamed')
        const target = fresh ? result.offers : result.unconfirmed;
        for (const offer of validateMemberOffers(member.offers, options.lookup)) target.push({ ...offer, fromUid: uid, fromName });
    }
    return result;
}

/** Chiave di confronto: lo store notifica solo se il risultato cambia davvero */
export function receivedOffersSignature(result: ReceivedOffersResult): string {
    return JSON.stringify(result);
}
