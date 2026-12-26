import type { CoinShareWithId } from '../services/gmSession';
import { treasureRowForLevel } from '../data/treasureByLevel';
import { setItemNoRetry } from './safeStorage';
import { validCoinGiftCopper } from './sessionGift';
import { cpToCoins } from './coinPurse';
import { sessionStorageSlot, type SessionStorageSlot } from './sessionMemberStorage';
import { TREASURE_LEDGER_PREFIX, treasureLedgerKey, treasurePendingKey } from './sessionLocalKeys';

/**
 * «Tesoro» del GM: calcoli puri (monete in rame, divisione, registro dei doni dati, confronto con il tesoro per livello).
 * Nessun accesso a Firestore o ai dati di gioco: lo usano il pannello e i test.
 */

export type TreasureCoins = { pp: number; gp: number; sp: number; cp: number };

/** Rame per moneta: 1 mp = 10 mo = 100 ma = 1000 mr. */
export const CP_PER_COIN: Record<keyof TreasureCoins, number> = { pp: 1000, gp: 100, sp: 10, cp: 1 };

/** Importo digitato → intero non negativo (testo vuoto o non numerico = 0, decimali scartati). */
export function parseCoinAmount(value: string | number): number {
    const n = typeof value === 'number' ? value : Number(String(value).trim().replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

export function coinsToCp(coins: Partial<Record<keyof TreasureCoins, number | string>>): number {
    return (Object.keys(CP_PER_COIN) as Array<keyof TreasureCoins>)
        .reduce((sum, coin) => sum + parseCoinAmount(coins[coin] ?? 0) * CP_PER_COIN[coin], 0);
}

export type CoinDistributionMode = 'each' | 'split';

export interface CoinDistributionPlan {
    /** Rame che riceve ciascun destinatario (0 = niente da dare) */
    shareCp: number;
    /** Rame totali che escono dal bottino del GM */
    totalCp: number;
    /** Rame non distribuiti perche' il totale non e' divisibile per i destinatari (solo in modalita' «dividi») */
    remainderCp: number;
    recipients: number;
}

/**
 * `each`: ogni destinatario riceve l'intero importo scritto. `split`: l'importo e' il totale e si divide in parti uguali; il resto
 * (meno di 1 rame per destinatario: le monete piu' piccole sono i rami) resta al GM. La consegna lo converte poi nelle monete piu' grandi.
 */
export function planCoinDistribution(totalOrEachCp: number, recipients: number, mode: CoinDistributionMode): CoinDistributionPlan {
    const cp = Math.max(0, Math.floor(totalOrEachCp));
    if (recipients < 1 || cp < 1) return { shareCp: 0, totalCp: 0, remainderCp: 0, recipients: Math.max(0, recipients) };
    if (mode === 'each') return { shareCp: cp, totalCp: cp * recipients, remainderCp: 0, recipients };
    const shareCp = Math.floor(cp / recipients);
    return { shareCp, totalCp: shareCp * recipients, remainderCp: cp - shareCp * recipients, recipients };
}

/** Voce del registro del GM: scritta solo dopo che la consegna e' stata confermata. */
export interface TreasureLedgerEntry {
    id: string;
    at: number;
    kind: 'coin' | 'item';
    recipients: string[];
    /** Valore dato in rame (per gli oggetti: prezzo × quantita' × destinatari; 0 se senza prezzo) */
    valueCp: number;
    label: string;
    /** Livello del gruppo indicato dal GM al momento del dono: il confronto con la tabella usa solo le voci del livello scelto */
    level?: number;
    /** Oggetto senza prezzo nei dati: conta 0 ma viene segnalato */
    unpriced?: boolean;
}

export { TREASURE_LEDGER_PREFIX };

const ledgerKey = treasureLedgerKey;

export function loadTreasureLedger(code: string): TreasureLedgerEntry[] {
    try {
        const parsed = JSON.parse(localStorage.getItem(ledgerKey(code)) || '[]') as unknown;
        return Array.isArray(parsed) ? parsed.filter((e): e is TreasureLedgerEntry =>
            !!e && typeof e === 'object' && typeof (e as TreasureLedgerEntry).id === 'string'
            && typeof (e as TreasureLedgerEntry).valueCp === 'number') : [];
    } catch { return []; }
}

/** Aggiunge una voce (idempotente sull'id). Ritorna il registro nuovo; se lo storage e' pieno ritorna comunque la lista aggiornata in memoria. */
export function appendTreasureLedger(code: string, entry: TreasureLedgerEntry): TreasureLedgerEntry[] {
    const current = loadTreasureLedger(code);
    if (current.some(e => e.id === entry.id)) return current;
    const next = [...current, entry].slice(-500);
    // Senza retry ne' avviso: il riepilogo e' ricostruibile e una riprova scriverebbe un registro vecchio dopo clearTreasureLedger.
    setItemNoRetry(ledgerKey(code), JSON.stringify(next)); // quota: il riepilogo resta valido solo per questa visita
    return next;
}

/** Le voci del livello scelto; senza livello, tutte (le voci vecchie senza livello contano solo nel totale generale). */
const ofLevel = (ledger: readonly TreasureLedgerEntry[], level?: number) => (level === undefined ? ledger : ledger.filter(e => e.level === level));

export function ledgerTotalCp(ledger: readonly TreasureLedgerEntry[], level?: number): number {
    return ofLevel(ledger, level).reduce((sum, e) => sum + e.valueCp, 0);
}

export function ledgerUnpriced(ledger: readonly TreasureLedgerEntry[], level?: number): number {
    return ofLevel(ledger, level).filter(e => e.unpriced).length;
}

/** Azzera il registro della sessione (dispositivo del GM). */
export function clearTreasureLedger(code: string): TreasureLedgerEntry[] {
    try { localStorage.removeItem(ledgerKey(code)); } catch { /* storage non disponibile */ }
    return [];
}

/**
 * Consegne di monete in attesa di conferma: un id per OGNI destinatario e importo (`uid|rame`), tenuto nel dispositivo finche' l'invio
 * non e' confermato. Un ritentativo dopo un timeout (anche con il pannello richiuso o un destinatario uscito) riusa gli stessi id,
 * quindi un recapito gia' arrivato non si duplica; confermato l'invio gli id si buttano.
 */
const pendingSlots = new Map<string, SessionStorageSlot>();
function pendingSlot(code: string) {
    let slot = pendingSlots.get(code);
    if (!slot) {
        slot = sessionStorageSlot(treasurePendingKey(code));
        pendingSlots.set(code, slot);
    }
    return slot;
}

function writePending(code: string, pending: Record<string, unknown>) {
    const slot = pendingSlot(code);
    if (Object.keys(pending).length) slot.write(JSON.stringify(pending));
    else slot.remove();
}

function readPending(code: string, raw = pendingSlot(code).read()): Record<string, unknown> {
    try {
        const parsed = JSON.parse(raw || '{}') as unknown;
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {};
    } catch { return {}; }
}

/** Le quote restano quelle originali anche se cambia il gruppo online. */
export interface CoinDelivery {
    shares: CoinShareWithId[];
    entry: TreasureLedgerEntry;
    coins: Record<keyof TreasureCoins, string>;
    mode: CoinDistributionMode;
    failed?: boolean;
    /** Avvisa le altre schede anche se quote e id del ritentativo sono identici. */
    sendingUntil?: number;
    /** The sender could not acquire Web Locks. Even tabs with a working query must wait. */
    leaseOnly?: boolean;
}

function coinDeliveries(pending: Record<string, unknown>): CoinDelivery[] {
    const saved: CoinDelivery[] = Array.isArray(pending.deliveries) ? pending.deliveries.filter((d: CoinDelivery) => d?.coins && d.entry?.kind === 'coin' && Array.isArray(d.entry.recipients)
        && Array.isArray(d.shares) && d.shares.length && d.shares.every(s => typeof s?.uid === 'string'
            && /^[A-Za-z0-9-]{8,64}$/.test(s.saleId) && Number.isInteger(s.copper) && s.copper > 0)) : [];
    // Prima delle consegne complete rimaneva solo uid|rame. Non ci sono dati
    // sul livello o sulla divisione: riuniamo le quote uguali fino al limite di invio.
    const known = new Set(saved.flatMap(d => d.shares.map(s => s.saleId)));
    const groups = new Map<number, CoinShareWithId[]>();
    for (const [key, saleId] of Object.entries(pending)) {
        const match = /^([^/]+)\|([1-9]\d*)$/.exec(key);
        if (!match || key.startsWith('item|') || typeof saleId !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(saleId) || known.has(saleId)) continue;
        const copper = validCoinGiftCopper(Number(match[2]));
        if (!copper) continue;
        const group = groups.get(copper) ?? [];
        group.push({ uid: match[1], copper, saleId });
        groups.set(copper, group);
    }
    for (const [copper, group] of groups) {
        const { pp, gp, sp, cp } = cpToCoins(copper);
        while (group.length) {
            const shares = group.splice(0, 15);
            saved.push({
                shares, mode: 'each', coins: { pp: String(pp || ''), gp: String(gp || ''), sp: String(sp || ''), cp: String(cp || '') },
                entry: { id: shares.map(s => s.saleId).join('+'), at: 0, kind: 'coin', recipients: [], label: '', valueCp: copper * shares.length },
            });
        }
    }
    return saved;
}

export function loadCoinDeliveries(code: string, previous?: string | null): CoinDelivery[] {
    return coinDeliveries(readPending(code, previous));
}

/** Una sola scrittura per consegna e relativi id. Una risposta tardiva non
 * ripristina una consegna chiusa né libera gli id di un invio più recente. */
export function updateCoinDelivery(code: string, delivery: CoinDelivery, action: 'start' | 'pending' | 'failed' | 'close') {
    const pending = readPending(code);
    const current = coinDeliveries(pending);
    const id = delivery.entry.id;
    if (action !== 'start' && !current.some(d => d.entry.id === id)) return false;
    const deliveries = current.filter(d => d.entry.id !== id && !(action === 'start' && d.failed));
    for (const d of current) {
        if (deliveries.includes(d)) continue;
        for (const s of d.shares) {
            const key = `${s.uid}|${s.copper}`;
            if (pending[key] === s.saleId) delete pending[key];
        }
    }
    if (action !== 'close') {
        deliveries.unshift(action === 'failed' ? { ...delivery, failed: true } : delivery);
        for (const s of delivery.shares) pending[`${s.uid}|${s.copper}`] = s.saleId;
    }
    if (deliveries.length) pending.deliveries = deliveries;
    else delete pending.deliveries;
    writePending(code, pending);
    return true;
}

export function pendingCoinGiftIds<T extends { uid: string; copper: number }>(code: string, shares: readonly T[], newId: () => string): Array<T & { saleId: string }> {
    const pending = readPending(code);
    const out = shares.map(share => {
        const key = `${share.uid}|${share.copper}`;
        const saved = pending[key];
        const saleId = typeof saved === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(saved) ? saved : newId();
        pending[key] = saleId;
        return { ...share, saleId };
    });
    // Senza retry: una riprova dell'avviso riscriverebbe id gia' scartati da clearPending*.
    writePending(code, pending);
    return out;
}

/**
 * Id di dono di un OGGETTO (destinatario + oggetto + quantita'), tenuto nello stesso deposito delle monete finche' l'invio non e'
 * confermato: un rinvio dopo un timeout usa lo stesso documento e non duplica l'oggetto. Forma `gm-item-<id>` (nessun vincolo
 * di forma per i doni di oggetti nelle regole; non inizia con `coin_`).
 */
export function pendingItemGiftId(code: string, uid: string, itemKey: string, quantity: number, newId: () => string): string {
    const pending = readPending(code);
    const key = `item|${uid}|${itemKey}|${quantity}`;
    const saved = pending[key];
    const id = typeof saved === 'string' && /^gm-item-[A-Za-z0-9-]{8,64}$/.test(saved) ? saved : `gm-item-${newId()}`;
    pending[key] = id;
    writePending(code, pending);
    return id;
}

export function clearPendingItemGiftId(code: string, uid: string, itemKey: string, quantity: number): void {
    const pending = readPending(code);
    delete pending[`item|${uid}|${itemKey}|${quantity}`];
    writePending(code, pending);
}

export function clearPendingCoinGiftIds(code: string, shares: readonly { uid: string; copper: number }[]): void {
    const pending = readPending(code);
    for (const share of shares) delete pending[`${share.uid}|${share.copper}`];
    writePending(code, pending);
}

export interface TreasureComparison {
    givenGp: number;
    expectedGp: number;
    expectedCurrencyGp: number;
    /** Dato / previsto, 0..n (previsto 0 → 0) */
    ratio: number;
    status: 'under' | 'onTrack' | 'over';
}

/**
 * Confronto con la tabella del GM Core per UN livello: totale per 4 PG, piu' (o meno) la valuta per ogni PG oltre il quarto.
 * Gli oggetti e consumabili extra per PG aggiuntivo non sono stimati: e' un ordine di grandezza, non un conto esatto.
 */
export function compareWithTreasureTable(givenCp: number, partyLevel: number, players: number): TreasureComparison {
    const row = treasureRowForLevel(partyLevel);
    const pcs = Math.max(1, Math.floor(players) || 1);
    const delta = (pcs - 4) * row.perExtraPcGp;
    const expectedGp = Math.max(0, row.totalGp + delta);
    const expectedCurrencyGp = Math.max(0, row.currencyGp + delta);
    const givenGp = givenCp / 100;
    const ratio = expectedGp > 0 ? givenGp / expectedGp : 0;
    return { givenGp, expectedGp, expectedCurrencyGp, ratio, status: ratio < 0.9 ? 'under' : ratio > 1.1 ? 'over' : 'onTrack' };
}

/** Prezzo in mo → rame (arrotondato). */
export function priceGpToCp(priceGp: number): number {
    return Number.isFinite(priceGp) && priceGp > 0 ? Math.round(priceGp * 100) : 0;
}
