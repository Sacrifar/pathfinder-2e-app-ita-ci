/**
 * Prefetch a idle dei dati di gioco (fase 8, lotto 3): la home non scarica ne' valuta il blob dati (~24 MB) per mostrarsi, ma chi
 * arriva li' di solito apre poi una scheda o il browser dei contenuti. Dopo il primo render (e una breve attesa), quando il browser e' libero, si avvia
 * `loadGameData()` (traduzioni `it` prima dei dati, come sempre): la rotta successiva trova il gate gia' risolto.
 *
 * Non si fa con connessione che lo sconsiglia (`saveData`, slow-2g/2g; il 3g invece parte: decisione utente 2026-11-18). Un errore del prefetch non mostra niente: il gate della rotta
 * riprova all'apertura (`loadGameData()` azzera la promessa condivisa sul rifiuto).
 */
import { loadGameData } from './gameDataLoader';

/** Piu' tardi di cosi' il callback a idle parte comunque (un tab sempre occupato non lo farebbe mai partire). */
export const PREFETCH_IDLE_TIMEOUT_MS = 8000;
/** Attesa dopo il render prima di chiedere l'idle: lascia finire il primo paint della home. */
export const PREFETCH_START_DELAY_MS = 1000;
/** Dove manca `requestIdleCallback` (Safari): attesa fissa prima di partire. */
export const PREFETCH_FALLBACK_DELAY_MS = 1500;

interface ConnectionInfo {
    saveData?: boolean;
    effectiveType?: string;
}

const SLOW_TYPES = new Set(['slow-2g', '2g']);

/** `false` con risparmio dati attivo o connessione molto lenta, slow-2g/2g (il 3g no); `navigator.connection`, dove esiste. */
export function shouldPrefetchGameData(): boolean {
    const nav = (typeof navigator !== 'undefined' ? navigator : undefined) as (Navigator & { connection?: ConnectionInfo }) | undefined;
    const connection = nav?.connection;
    if (!connection) return true;
    if (connection.saveData) return false;
    if (connection.effectiveType && SLOW_TYPES.has(connection.effectiveType)) return false;
    return true;
}

/**
 * Programma il prefetch a idle. Restituisce la funzione che lo annulla (se non e' ancora partito; una volta partito il caricamento
 * non si interrompe: e' la promessa condivisa che userebbe comunque il gate).
 */
export function scheduleGameDataPrefetch(): () => void {
    if (!shouldPrefetchGameData()) return () => {};
    const run = () => {
        // Rivalutata qui: la connessione puo' essere cambiata mentre si aspettava
        if (!shouldPrefetchGameData()) return;
        loadGameData().catch(() => { /* il gate riprovera' all'apertura della rotta */ });
    };
    const g = globalThis as typeof globalThis & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
    };
    if (typeof g.requestIdleCallback !== 'function') {
        const timer = setTimeout(run, PREFETCH_FALLBACK_DELAY_MS);
        return () => clearTimeout(timer);
    }
    // Prima una breve attesa: un idle subito dopo il render (14 ms) fa partire il parsing mentre la home sta ancora dipingendo,
    // e su mobile con CPU lenta ritarda il primo paint (misurato: FCP home +10%)
    let idleId: number | null = null;
    const start = setTimeout(() => { idleId = g.requestIdleCallback!(run, { timeout: PREFETCH_IDLE_TIMEOUT_MS }); }, PREFETCH_START_DELAY_MS);
    return () => {
        clearTimeout(start);
        if (idleId !== null) g.cancelIdleCallback?.(idleId);
    };
}
