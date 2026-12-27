/** Chiavi di localStorage che decidono il ruolo (vedi `gmSession.ts`): sessione attiva, membro locale, ultimo codice. Qui (modulo foglia) e non in sessionCharacter, per non chiudere il ciclo gmSession <-> sessionCharacter <-> sessionMemberStorage. */
export const ACTIVE_SESSION_KEY = 'pf2e-active-session';
export const SESSION_MEMBER_KEY = 'pf2e-session-member';
export const LAST_SESSION_CODE_KEY = 'pf2e-last-session-code';

/**
 * Chiave di sessione (sessione attiva, membro locale, ultimo codice) con copia in memoria: `write` non lancia mai (quota piena,
 * archivio bloccato). Se la scrittura riesce la copia in memoria sparisce e vale lo storage (altre schede comprese); se fallisce il
 * valore resta in memoria e `read` lo restituisce al posto di quello (vecchio o assente) dello storage, cosi' la sessione continua a
 * funzionare finche' la pagina resta aperta. Sono dati ricostruibili (si rientra in sessione): niente avviso di errore di salvataggio,
 * a differenza della coda dei tiri (gmSession, OUTBOX), che passa da `safeSetItem`.
 */
export interface SessionStorageSlot {
    read(): string | null;
    /** True se il valore e' nello storage, false se e' rimasto solo in memoria. */
    write(value: string): boolean;
    remove(): void;
}

/** Slot vivi: serve a `refreshSessionSlotsFromStorage` (vedi sotto). Un solo oggetto per slot, mai tolto (gli slot vivono quanto il modulo). */
const liveSlots = new Set<{ key: string; reset: () => void }>();

/**
 * Un'altra scheda ha cambiato `key` (o svuotato lo storage: `null`): le copie in memoria di questa scheda per quella chiave sono vecchie e
 * si buttano. Lo fa gia' il listener `storage` di ogni slot, ma chi ascolta lo stesso evento per rileggere lo slot (useSessionCharacterRole)
 * potrebbe scattare PRIMA di quel listener e leggere ancora la copia vecchia: chiama questa funzione prima di leggere, cosi' il risultato non
 * dipende dall'ordine di registrazione dei listener. E' idempotente.
 */
export function refreshSessionSlotsFromStorage(key: string | null): void {
    liveSlots.forEach((slot) => { if (key === null || slot.key === key) slot.reset(); });
}

/** Slot di una chiave di sessione in localStorage (condiviso fra le schede del browser, con copia in memoria). */
export function sessionStorageSlot(key: string): SessionStorageSlot {
    return makeSlot(key, () => localStorage, true);
}

/**
 * Slot di una chiave PER SCHEDA (sessionStorage): sopravvive alla ricarica della scheda ma non e' visto dalle altre schede dello stesso browser.
 * Stesso comportamento di `sessionStorageSlot` (non lancia mai, copia in memoria con la quota piena), senza l'ascolto dell'evento `storage`
 * (sessionStorage non lo manda alle altre schede). Per i dati che appartengono a una scheda sola (tiri in attesa dei dadi 3D).
 */
export function tabStorageSlot(key: string): SessionStorageSlot {
    return makeSlot(key, () => sessionStorage, false);
}

function makeSlot(key: string, area: () => Storage, sharedAcrossTabs: boolean): SessionStorageSlot {
    let memory: string | null = null;
    liveSlots.add({ key, reset: () => { memory = null; } });
    // Un'altra scheda ha cambiato la chiave (o svuotato lo storage: key null): vale il suo valore, non la copia in memoria di questa scheda
    // (altrimenti un'uscita dalla sessione fatta altrove resterebbe nascosta).
    if (sharedAcrossTabs && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('storage', (event: StorageEvent) => { if (event.key === null || event.key === key) memory = null; });
    }
    return {
        read() {
            if (memory !== null) return memory;
            try { return area().getItem(key); } catch { return null; }
        },
        write(value) {
            try {
                area().setItem(key, value);
                memory = null;
                return true;
            } catch (error) {
                memory = value;
                try { console.warn(`Failed to persist "${key}" (storage full or unavailable): kept in memory`, error); } catch { /* niente altro da fare */ }
                return false;
            }
        },
        remove() {
            memory = null;
            try { area().removeItem(key); } catch { /* niente altro da fare */ }
        },
    };
}

let memberSlot: SessionStorageSlot | null = null;
let activeSlot: SessionStorageSlot | null = null;
let lastCodeSlot: SessionStorageSlot | null = null;
/** Il membro locale della sessione (`pf2e-session-member`). Creato alla prima chiamata: i moduli di sessione si importano a vicenda. */
export function sessionMemberSlot(): SessionStorageSlot {
    memberSlot ??= sessionStorageSlot(SESSION_MEMBER_KEY);
    return memberSlot;
}
/** La sessione attiva (`pf2e-active-session`). Un solo slot per chiave: tutti i lettori passano da qui, mai da `localStorage` direttamente. */
export function activeSessionSlot(): SessionStorageSlot {
    activeSlot ??= sessionStorageSlot(ACTIVE_SESSION_KEY);
    return activeSlot;
}
/**
 * I tiri che aspettano i dadi 3D, salvati per sopravvivere a una ricarica della pagina (`pf2e-pending-rolls`, vedi `createPendingRollTracker`): dati di
 * breve durata (scadono in pochi minuti) e di UNA scheda: sessionStorage (per scheda, sopravvive alla ricarica), cosi' due schede dello stesso browser
 * non si pubblicano a vicenda i tiri e non si cancellano la lista.
 */
export const PENDING_ROLLS_KEY = 'pf2e-pending-rolls';
let pendingRollsSlotValue: SessionStorageSlot | null = null;
export function pendingRollsSlot(): SessionStorageSlot {
    pendingRollsSlotValue ??= tabStorageSlot(PENDING_ROLLS_KEY);
    return pendingRollsSlotValue;
}
/** Codice e uid della sessione attiva salvata in questo browser (senza caricare Firebase), `null` senza sessione: per sapere a chi appartiene un tiro in attesa. */
export function readActiveSessionOwner(): { code: string; uid: string } | null {
    try {
        const session = JSON.parse(activeSessionSlot().read() || 'null') as { code?: unknown; uid?: unknown } | null;
        return typeof session?.code === 'string' && session.code && typeof session?.uid === 'string' && session.uid ? { code: session.code, uid: session.uid } : null;
    } catch {
        return null;
    }
}
/** Only suggest the last GM table to its owner. Older versions saved the bare code without a role or uid. */
export function lastSessionCodeSlot(uid?: string): SessionStorageSlot {
    lastCodeSlot ??= sessionStorageSlot(LAST_SESSION_CODE_KEY);
    const slot = lastCodeSlot;
    return {
        read() {
            const raw = slot.read();
            if (!raw || /^[A-F0-9]{8}$/.test(raw)) return raw;
            try {
                const saved = JSON.parse(raw);
                return (!uid || saved.uid === uid) && typeof saved.code === 'string' ? saved.code : null;
            } catch { return null; }
        },
        write: code => slot.write(uid ? JSON.stringify({ code, uid }) : code),
        remove: slot.remove,
    };
}

/**
 * Salva il membro locale della sessione (`pf2e-session-member`) PRIMA di entrare (la pubblicazione del personaggio parte appena la sessione
 * si attiva e lo legge) e, se l'ingresso fallisce, rimette quello di prima: altrimenti resterebbe il personaggio nuovo con la sessione vecchia.
 * Con la quota piena il membro resta in memoria (vedi `sessionStorageSlot`): l'ingresso non fallisce per questo.
 */
export async function joinWithSessionMember<T>(member: unknown, join: () => Promise<T>): Promise<T> {
    const slot = sessionMemberSlot();
    const previous = slot.read();
    slot.write(JSON.stringify(member));
    try {
        return await join();
    } catch (error) {
        if (previous === null) slot.remove();
        else slot.write(previous);
        throw error;
    }
}
