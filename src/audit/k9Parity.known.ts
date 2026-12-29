/**
 * Difetti trovati dall'audit K9 (parita' mostrato ↔ tirato), una riga per difetto. Cricchetto: un finding non coperto fa diventare rosso l'audit
 * (difetto nuovo), una riga che non copre piu' nulla pure (difetto corretto: togliere la riga). `matches` deve riconoscere SOLO quel difetto.
 * In fondo le differenze volute, ognuna col motivo.
 */
import type { ExceptionEntry, KnownCases, KnownEntry } from './k9ParityLib';

export const KNOWN_BUGS: KnownEntry[] = [];

/**
 * Quanti casi copre ogni riga, nelle due modalita'. Un numero diverso (in piu' O in meno) e' rosso: vedi `changedCases`.
 * Il campione della modalita' normale e' scritto per nome e non cambia con le fixture nuove.
 */
export const KNOWN_CASES: KnownCases = {};

export const K9_EXCEPTIONS: ExceptionEntry[] = [];
