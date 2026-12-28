import { setItemNoRetry } from './safeStorage';

/**
 * SF2-UX L8 (S09, D4). Tab della scheda mobile ricordato per personaggio, cosi' la scheda si riapre dove si era (anche dopo la
 * ricarica). Una sola chiave con l'elenco delle coppie [id personaggio, tab], dalla piu' vecchia alla piu' recente, limitato a
 * `MOBILE_SHEET_TAB_MAX_ENTRIES` voci: niente crescita senza fine e niente pulizia degli id di personaggi cancellati (escono da soli).
 * E' una comodita': tutto in try/catch (storage bloccato, quota piena, JSON rovinato = nessun tab ricordato, mai un'eccezione) e la
 * scrittura passa da `setItemNoRetry` (nessun avviso di salvataggio fallito, la preferenza non e' un dato dell'utente).
 */
export const MOBILE_SHEET_TAB_STORAGE_KEY = 'pf2e-mobile-sheet-tabs';
export const MOBILE_SHEET_TAB_MAX_ENTRIES = 30;

type Entry = [string, string];

function readEntries(storageKey: string): Entry[] {
    try {
        const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(storageKey);
        if (!raw) return [];
        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        return parsed.filter((entry): entry is Entry => Array.isArray(entry) && entry.length === 2 && typeof entry[0] === 'string' && typeof entry[1] === 'string');
    } catch {
        return [];
    }
}

/** Tab ricordato per il personaggio, `null` se manca, non e' tra quelli ammessi o lo storage non si legge. */
export function readRememberedTab<T extends string>(characterId: string | undefined, allowed: readonly T[], storageKey = MOBILE_SHEET_TAB_STORAGE_KEY): T | null {
    if (!characterId) return null;
    const found = readEntries(storageKey).find(([id]) => id === characterId);
    return found && (allowed as readonly string[]).includes(found[1]) ? found[1] as T : null;
}

/** Ricorda il tab del personaggio (la voce passa in fondo; oltre il limite si perdono le piu' vecchie). Ritorna false se non scritto. */
export function rememberTab(characterId: string | undefined, tab: string, storageKey = MOBILE_SHEET_TAB_STORAGE_KEY): boolean {
    if (!characterId) return false;
    const entries = readEntries(storageKey).filter(([id]) => id !== characterId);
    entries.push([characterId, tab]);
    return setItemNoRetry(storageKey, JSON.stringify(entries.slice(-MOBILE_SHEET_TAB_MAX_ENTRIES)));
}

/**
 * Tab con cui si apre la scheda: quello ricordato, altrimenti `fallback` (Creazione). Un personaggio senza classe (nuovo, ancora da
 * costruire) parte sempre dal ripiego: lo scopo e' guidare la creazione.
 */
export function initialSheetTab<T extends string>(character: { id?: string; classId?: string }, allowed: readonly T[], fallback: T): T {
    if (!character.classId) return fallback;
    return readRememberedTab(character.id, allowed) ?? fallback;
}
