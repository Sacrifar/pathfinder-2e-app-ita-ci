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

/** Celle note per modalità. Anche il −1 all'attacco del Pugnale è previsto dalla regola 2 in GRID, quindi zero eccezioni. */
export const KNOWN_CASES = { normale: 0, completa: 0 };
