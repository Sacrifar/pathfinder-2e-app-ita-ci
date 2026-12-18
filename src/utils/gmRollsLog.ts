/**
 * F6 L16-5. Logica pura del registro «Tiri della sessione» del pannello GM: quanti tiri mostrare (i piu' recenti, con «Mostra altri»)
 * e la fisarmonica aperta/chiusa ricordata. Il registro resta contenuto perche' l'elenco ha un'altezza massima con scorrimento proprio
 * e mostra solo una finestra di tiri: con 200 tiri la colonna non cresce.
 */

import { multipliedBreakdown } from './diceFormula';

/** Tiri mostrati subito, e quanti se ne aggiungono a ogni «Mostra altri». */
export const ROLLS_PAGE_SIZE = 30;

/** Chiave in `localStorage`: '1' = registro aperto (default), '0' = chiuso. */
export const ROLLS_OPEN_KEY = 'pf2e-gm-rolls-open';

export interface RollsWindow<T> {
    /** I tiri da mostrare, dal piu' recente al piu' vecchio */
    shown: T[];
    /** Quanti tiri piu' vecchi restano nascosti (0 = nessun «Mostra altri») */
    hidden: number;
}

/** Il limite ricevuto puo' essere sporco (NaN, negativo, decimale): si riporta a un intero tra 1 e il totale. */
export function clampRollsLimit(limit: number, total: number): number {
    const whole = Number.isFinite(limit) ? Math.floor(limit) : ROLLS_PAGE_SIZE;
    return Math.max(1, Math.min(whole, Math.max(1, total)));
}

/** `createdAt` come arriva da Firestore (`Timestamp`), o un numero in millisecondi; `null` finche' la scrittura non e' confermata dal server. */
type ServerTime = { toMillis?: () => number; seconds?: number; nanoseconds?: number } | number | null;

/**
 * L'istante di un tiro: l'ora del server (`createdAt`, uguale per tutti i dispositivi) quando c'e'; altrimenti il `timestamp` del
 * dispositivo che ha tirato (orologio sfasato possibile), e in mancanza anche di quello 0 (il tiro resta tra i piu' vecchi).
 */
export function rollMoment(roll: { createdAt?: ServerTime; timestamp?: number }): number {
    const created = roll.createdAt;
    if (typeof created === 'number' && Number.isFinite(created)) return created;
    if (created && typeof created === 'object') {
        if (typeof created.toMillis === 'function') {
            const ms = created.toMillis();
            if (Number.isFinite(ms)) return ms;
        }
        if (typeof created.seconds === 'number') return created.seconds * 1000 + Math.floor((created.nanoseconds ?? 0) / 1e6);
    }
    return roll.timestamp ?? 0;
}

/**
 * Il GM riceve i tiri pubblici e quelli segreti da due flussi, messi uno dopo l'altro: per sapere quali sono i piu' recenti si
 * ordina per ora del server (`createdAt`, vedi `rollMoment`) con `timestamp` come ripiego (stabile: a parita' resta l'ordine di arrivo).
 */
export function sortRollsByTime<T extends { createdAt?: ServerTime; timestamp?: number }>(rolls: readonly T[]): T[] {
    return [...rolls].sort((a, b) => rollMoment(a) - rollMoment(b));
}

/** `rolls` e' in ordine cronologico (l'ultimo e' il piu' recente); il risultato e' dal piu' recente, limitato a `limit`. */
export function rollsWindow<T>(rolls: readonly T[], limit: number = ROLLS_PAGE_SIZE): RollsWindow<T> {
    if (rolls.length === 0) return { shown: [], hidden: 0 };
    const count = clampRollsLimit(limit, rolls.length);
    return { shown: rolls.slice(rolls.length - count).reverse(), hidden: rolls.length - count };
}

/** Il limite dopo un clic su «Mostra altri». */
export function nextRollsLimit(limit: number, total: number): number {
    return clampRollsLimit(clampRollsLimit(limit, total) + ROLLS_PAGE_SIZE, total);
}

/** Quanti tiri aggiunge il prossimo clic su «Mostra altri» (il numero scritto sul pulsante). */
export function nextRollsStep(hidden: number): number {
    return Math.max(0, Math.min(hidden, ROLLS_PAGE_SIZE));
}

/** La formula e i dadi usciti come testo unico («6d6+4d8+12 [3, 5, 2]»): si mostra in poche righe, per intero nel `title`. */
export function rollDiceText(roll: { formula: string; total?: number; doubled?: boolean; damageFactor?: number; undoubledText?: string; typedExtras?: ReadonlyArray<{ damageType: string; value: number }>; rolls?: ReadonlyArray<{ results?: readonly number[]; discarded?: readonly number[] }> }): string {
    // «Tira due volte»: la formula dice 2d20, i dadi usciti sono due (il tenuto, poi lo scartato)
    const results = (roll.rolls ?? []).flatMap(group => [...(group.results ?? []), ...(group.discarded ?? [])]);
    // Critico (×2) o «triplo» (×3): lo stesso dettaglio del giocatore, «(2d10+7) ×2 + 1d10 = 45», al posto della formula grezza
    const head = roll.doubled && typeof roll.total === 'number' ? multipliedBreakdown({ doubled: true, formula: roll.formula, total: roll.total, damageFactor: roll.damageFactor, undoubledText: roll.undoubledText }) : roll.formula;
    const dice = results.length > 0 ? `${head} [${results.join(', ')}]` : head;
    // Flat damage of another type (Oath of the Slayer): not in the total, written after the dice as its own term, «7d6 vitality [..] + 3 spirit»
    const extras = (roll.typedExtras ?? []).map(e => ` + ${e.value} ${e.damageType}`).join('');
    return `${dice}${extras}`;
}

type RollsStorage = Pick<Storage, 'getItem' | 'setItem'>;

/** `localStorage` puo' mancare o lanciare (dati del sito bloccati, finestra privata): in quel caso nulla si ricorda. */
function defaultStorage(): RollsStorage | null {
    try {
        return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
        return null;
    }
}

/** Aperto di base; chiuso solo se l'ultima volta e' stato chiuso. */
export function readRollsOpen(storage: RollsStorage | null = defaultStorage()): boolean {
    if (!storage) return true;
    try {
        return storage.getItem(ROLLS_OPEN_KEY) !== '0';
    } catch {
        return true;
    }
}

export function writeRollsOpen(open: boolean, storage: RollsStorage | null = defaultStorage()): void {
    if (!storage) return;
    try {
        storage.setItem(ROLLS_OPEN_KEY, open ? '1' : '0');
    } catch {
        /* memoria piena o bloccata: la scelta vale solo per questa visita */
    }
}
