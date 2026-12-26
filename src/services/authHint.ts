// Promemoria locale dello stato di accesso (avvio leggero, passo 2): Firebase (auth + firestore) non e' piu' nel chunk di avvio.
// `AuthProvider` lo scarica all'avvio solo se qui c'e' '1' (utente collegato l'ultima volta) o nulla (primo avvio dopo l'aggiornamento:
// non si sa ancora, si scarica una volta e si salva la risposta). Con '0' la home e la scheda locale partono senza Firebase; l'accesso
// (`login`) lo scarica al momento. L'avvio usa anche la coppia 1 + uid per riconoscere l'archivio delle versioni precedenti.
// Modulo foglia, nessuna dipendenza.
export const AUTH_HINT_KEY = 'pf2e-auth-hint';

export type AuthHint = '1' | '0' | null;

export function readAuthHint(): AuthHint {
    try {
        const value = localStorage.getItem(AUTH_HINT_KEY);
        return value === '1' || value === '0' ? value : null;
    } catch {
        return null;
    }
}

/** Uid dell'ultimo utente collegato: serve a sapere se i tiri in coda sono pubblicabili senza scaricare Firebase. */
export const AUTH_UID_KEY = 'pf2e-auth-uid';

export function readAuthUid(): string | null {
    try {
        return localStorage.getItem(AUTH_UID_KEY) || null;
    } catch {
        return null;
    }
}

export function writeAuthHint(loggedIn: boolean, uid?: string): void {
    try {
        localStorage.setItem(AUTH_HINT_KEY, loggedIn ? '1' : '0');
        if (loggedIn && uid) localStorage.setItem(AUTH_UID_KEY, uid); else localStorage.removeItem(AUTH_UID_KEY);
    } catch {
        // Archivio pieno o negato: un '0' rimasto da prima non deve restare (con l'utente collegato salterebbe il ripristino della sessione):
        // senza promemoria si scarica Firebase a ogni avvio, come prima
        try { localStorage.removeItem(AUTH_HINT_KEY); } catch { /* archivio negato: nessun promemoria leggibile */ }
    }
}
