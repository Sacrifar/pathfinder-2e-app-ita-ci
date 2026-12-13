/**
 * Difetti noti dell'audit K10 (da correggere tutti insieme dopo gli audit). Una cella per chiave `riga|colonna`, con la differenza OSSERVATA:
 * una cella nuova che non torna fa fallire il test; una cella corretta (o che sbaglia in un altro modo) chiede di aggiornare la lista.
 */
export interface KnownBug {
    id: string;
    severity: 'alta' | 'media' | 'bassa';
    title: string;
    file: string;
    /** `riga|colonna` → differenza osservata oggi */
    cells: Record<string, number>;
}

/** Vuoto: K10-01 e K10-02 corretti nel lotto 2A (docs/report/fix-2a-dadi-tiri.md) */
export const KNOWN_BUGS: KnownBug[] = [];

/** Celle note per modalita' (confronto con `!==`): una cella in piu' o in meno si vede anche se qualcuno aggiorna solo `cells` */
export const KNOWN_CASES = { normale: 0, completa: 0 };
