import { deriveParty, MAX_HAZARD_LEVEL, MAX_PARTY_LEVEL, MIN_HAZARD_LEVEL, MIN_PARTY_LEVEL, type PartyOverride } from '../utils/encounterBudget';
import { hazardsStorageKey } from '../utils/sessionLocalKeys';

/**
 * Livello e numero dei PG del gruppo che il GM vede (F6 L10), condivisi fra la tabella dell'incontro e l'archivio creature
 * (due schede diverse, mai aperte insieme): la tabella scrive l'ultimo livello derivato dai PG collegati e la correzione
 * a mano; l'archivio li legge per colorare i livelli. Solo su questo dispositivo, nessuna scrittura su Firestore.
 */
const KEY = 'pf2e-gm-party';

export interface StoredParty {
    /** Correzione a mano (vince sul valore derivato). */
    override: PartyOverride;
    /** Ultimo livello derivato dai PG collegati (per l'archivio, che non ha la sessione sotto mano). */
    derivedLevel?: number;
}

function validLevel(value: unknown): number | undefined {
    return typeof value === 'number' && Number.isInteger(value) && value >= MIN_PARTY_LEVEL && value <= MAX_PARTY_LEVEL ? value : undefined;
}
function validSize(value: unknown): number | undefined {
    return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 12 ? value : undefined;
}

/** Legge il testo salvato: ogni campo non valido si scarta, mai un errore. */
export function parseStoredParty(raw: string | null): StoredParty {
    if (!raw) return { override: {} };
    try {
        const data = JSON.parse(raw) as { override?: { level?: unknown; size?: unknown }; derivedLevel?: unknown } | null;
        const level = validLevel(data?.override?.level);
        const size = validSize(data?.override?.size);
        const derivedLevel = validLevel(data?.derivedLevel);
        return {
            override: { ...(level !== undefined ? { level } : {}), ...(size !== undefined ? { size } : {}) },
            ...(derivedLevel !== undefined ? { derivedLevel } : {}),
        };
    } catch {
        return { override: {} };
    }
}

export function loadStoredParty(): StoredParty {
    try { return parseStoredParty(localStorage.getItem(KEY)); } catch { return { override: {} }; }
}

export function saveStoredParty(party: StoredParty): void {
    try { localStorage.setItem(KEY, JSON.stringify(party)); } catch { /* storage non disponibile: i valori restano solo nella schermata */ }
}

/**
 * Pericoli dell'incontro in corso (F6 L10): inseriti a mano nel riquadro della difficolta', salvati per codice sessione su questo
 * dispositivo (come la correzione del gruppo): non c'e' un documento d'incontro su Firestore, quindi nessuna regola da cambiare.
 */
export interface StoredHazard { id: string; level: number; complex: boolean; name?: string }

export const MAX_STORED_HAZARDS = 30;
const hazardsKey = hazardsStorageKey;

/** Legge il testo salvato: ogni voce non valida si scarta, mai un errore. */
export function parseStoredHazards(raw: string | null): StoredHazard[] {
    if (!raw) return [];
    try {
        const data = JSON.parse(raw) as unknown;
        if (!Array.isArray(data)) return [];
        const hazards: StoredHazard[] = [];
        for (const item of data) {
            const entry = item as { id?: unknown; level?: unknown; complex?: unknown; name?: unknown } | null;
            if (!entry || typeof entry.id !== 'string' || entry.id === '') continue;
            if (typeof entry.level !== 'number' || !Number.isInteger(entry.level) || entry.level < MIN_HAZARD_LEVEL || entry.level > MAX_HAZARD_LEVEL) continue;
            if (typeof entry.complex !== 'boolean') continue;
            const name = typeof entry.name === 'string' ? entry.name.trim().slice(0, 60) : '';
            hazards.push({ id: entry.id, level: entry.level, complex: entry.complex, ...(name ? { name } : {}) });
            if (hazards.length >= MAX_STORED_HAZARDS) break;
        }
        return hazards;
    } catch {
        return [];
    }
}

export function loadHazards(sessionCode: string): StoredHazard[] {
    try { return parseStoredHazards(localStorage.getItem(hazardsKey(sessionCode))); } catch { return []; }
}

export function saveHazards(sessionCode: string, hazards: readonly StoredHazard[]): void {
    try {
        if (hazards.length === 0) localStorage.removeItem(hazardsKey(sessionCode));
        else localStorage.setItem(hazardsKey(sessionCode), JSON.stringify(hazards));
    } catch { /* storage non disponibile: i pericoli restano solo nella schermata */ }
}

/** Livello del gruppo per l'archivio: la correzione a mano, altrimenti l'ultimo derivato; `null` se non si sa. */
export function storedPartyLevel(stored: StoredParty = loadStoredParty()): number | null {
    return deriveParty(stored.derivedLevel !== undefined ? [stored.derivedLevel] : [], stored.override).level;
}
