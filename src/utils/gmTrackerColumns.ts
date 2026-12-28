/**
 * F6 L15. Colonne del tracker GM che il GM puo' nascondere (PF, CA, condizioni, commento): la scelta e' una preferenza del dispositivo,
 * salvata in `localStorage`. Un valore mancante, corrotto o di tipo sbagliato vale "visibile" (il default).
 */
export interface TrackerColumns { hp: boolean; ac: boolean; conditions: boolean; note: boolean }

export const TRACKER_COLUMN_KEYS = ['hp', 'ac', 'conditions', 'note'] as const satisfies readonly (keyof TrackerColumns)[];
export const TRACKER_COLUMNS_STORAGE_KEY = 'pf2e-gm-tracker-columns';
export const DEFAULT_TRACKER_COLUMNS: Readonly<TrackerColumns> = { hp: true, ac: true, conditions: true, note: true };

/** Legge le preferenze da un testo JSON (o da un oggetto gia' letto): per ogni colonna conta solo un booleano, il resto torna al default. */
export function parseTrackerColumns(raw: unknown): TrackerColumns {
    let value: unknown = raw;
    if (typeof raw === 'string') {
        try { value = JSON.parse(raw); } catch { return { ...DEFAULT_TRACKER_COLUMNS }; }
    }
    const source = value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
    const columns = { ...DEFAULT_TRACKER_COLUMNS };
    for (const key of TRACKER_COLUMN_KEYS) {
        if (typeof source[key] === 'boolean') columns[key] = source[key] as boolean;
    }
    return columns;
}

/**
 * Le colonne da mostrare. Le preferenze valgono solo dove ci sono gli interruttori per cambiarle (`canToggle`: GM con l'editor delle statistiche);
 * altrove (giocatori, sessione senza GM) tutte le colonne restano visibili, cosi' una scelta salvata non lascia una colonna nascosta senza via d'uscita.
 */
export function effectiveTrackerColumns(prefs: TrackerColumns, canToggle: boolean): TrackerColumns {
    return canToggle ? prefs : { ...DEFAULT_TRACKER_COLUMNS };
}

type StorageLike =Pick<Storage, 'getItem' | 'setItem'>;
const defaultStorage = (): StorageLike | null => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };

/** Le preferenze del dispositivo; se la memoria non c'e' o non risponde, i default. */
export function readTrackerColumns(storage: StorageLike | null = defaultStorage()): TrackerColumns {
    try { return parseTrackerColumns(storage?.getItem(TRACKER_COLUMNS_STORAGE_KEY)); } catch { return { ...DEFAULT_TRACKER_COLUMNS }; }
}

/** Salva le preferenze; true se e' andata a buon fine (memoria piena o bloccata: false, la scelta resta valida fino alla chiusura della pagina). */
export function writeTrackerColumns(columns: TrackerColumns, storage: StorageLike | null = defaultStorage()): boolean {
    try {
        if (!storage) return false;
        storage.setItem(TRACKER_COLUMNS_STORAGE_KEY, JSON.stringify(parseTrackerColumns(columns)));
        return true;
    } catch { return false; }
}
