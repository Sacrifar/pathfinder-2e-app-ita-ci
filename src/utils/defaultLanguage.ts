import { setItemNoRetry } from './safeStorage';

/**
 * Lingua dell'interfaccia al caricamento (D7): quella salvata in `pf2e-language` vince sempre. Senza scelta salvata,
 * SOLO per i nuovi utenti (nessun personaggio in `pf2e-characters`) si usa la lingua del browser (`navigator.language`
 * che inizia per «it» -> italiano, altrimenti inglese) e la si salva, cosi' chi legge la chiave (loader dei dati di gioco
 * che carica le traduzioni `it`, etichette fuori da React) vede lo stesso valore del `LanguageProvider`.
 * Chi ha gia' personaggi ma nessuna scelta salvata (installazione precedente a D7) resta in inglese come prima e
 * NON viene salvato nulla: non gli cambia la lingua sotto i piedi. Se `pf2e-characters` non si legge o non e' un JSON
 * valido lo si tratta come «ha dati»: nel dubbio si conserva il comportamento di prima.
 * Modulo con la sola dipendenza leggera `safeStorage` (nessun import): lo importano sia `useLanguage` sia `gameDataLoader`.
 */
export type InitialLanguage = 'en' | 'it';

const STORAGE_KEY = 'pf2e-language';
/** Stessa chiave di `CHARACTERS_STORAGE_KEY` (characterStorage.ts): copiata qui per non importare quel modulo pesante, solo lettura. */
const CHARACTERS_KEY = 'pf2e-characters';

function isLanguage(value: unknown): value is InitialLanguage {
    return value === 'en' || value === 'it';
}

function browserLanguage(): InitialLanguage {
    try {
        const language = typeof navigator !== 'undefined' ? navigator.language : undefined;
        return typeof language === 'string' && language.toLowerCase().startsWith('it') ? 'it' : 'en';
    } catch {
        return 'en';
    }
}

/** true se `pf2e-characters` contiene almeno un personaggio; illeggibile o JSON non valido = true (conservativo). */
function hasStoredCharacters(): boolean {
    try {
        const raw = localStorage.getItem(CHARACTERS_KEY);
        if (raw === null || raw.trim() === '') return false;
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.length > 0;
        if (parsed && typeof parsed === 'object') return Object.keys(parsed).length > 0;
        return false;
    } catch {
        return true;
    }
}

/**
 * Lingua che il `LanguageProvider` sta mostrando adesso, registrata dal provider (render iniziale, cambio lingua, smontaggio).
 * Serve alle utility fuori da React (`getStoredLanguage` in sourceNameLabel.ts): quando il salvataggio di `pf2e-language` fallisce
 * (storage pieno o negato) lo storage non dice la lingua dell'interfaccia, il provider si'. `null` = nessun provider montato.
 */
let activeLanguage: InitialLanguage | null = null;

export function setActiveLanguage(language: InitialLanguage | null): void {
    activeLanguage = language;
}

export function getActiveLanguage(): InitialLanguage | null {
    return activeLanguage;
}

export function resolveInitialLanguage(): InitialLanguage {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (isLanguage(saved)) return saved;
    } catch {
        // Storage non disponibile (privato, negato): inglese come prima, senza salvare nulla
        return 'en';
    }
    // Chi ha gia' personaggi e nessuna scelta salvata: comportamento di prima (inglese), niente scrittura
    if (hasStoredCharacters()) return 'en';
    const detected = browserLanguage();
    // Scrittura che non lancia e non apre l'avviso di salvataggio: e' una comodita', vale comunque per la sessione
    setItemNoRetry(STORAGE_KEY, detected);
    return detected;
}
