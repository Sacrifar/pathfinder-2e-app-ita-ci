/** Chiavi di localStorage legate al codice di una sessione: chi le scrive e «Elimina sessione» (gmSession.ts) usano queste. */
export const TREASURE_LEDGER_PREFIX = 'pf2e-gm-treasure-';
export const treasureLedgerKey = (code: string) => `${TREASURE_LEDGER_PREFIX}${code}`;
/** Consegne del Tesoro non ancora confermate. */
export const treasurePendingKey = (code: string) => `${TREASURE_LEDGER_PREFIX}pending-${code}`;
export const hazardsStorageKey = (code: string) => `pf2e-gm-hazards:${code}`;
export const sessionScopedKeys = (code: string) => [treasureLedgerKey(code), treasurePendingKey(code), hazardsStorageKey(code)];
