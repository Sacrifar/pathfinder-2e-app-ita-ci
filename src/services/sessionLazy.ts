// Sessione remota caricata su richiesta (avvio leggero, passo 2): `gmSession.ts` porta con se' Firebase (auth + firestore, ~600 KB) e
// non deve stare nel chunk di avvio. I moduli dell'avvio (tiri dei dadi, barra della sessione, link alla sessione) passano da qui:
// finche' non c'e' una sessione salvata in questo browser Firebase non si scarica; con una sessione salvata si scarica subito,
// dopo il primo render, e il modulo annuncia il suo arrivo con l'evento `pf2e-session` (gli ascoltatori rileggono `activeSession()`).
// Modulo foglia: solo import di tipo di gmSession e dello slot di storage (nessun SDK Firebase).
import type * as GmSessionModule from './gmSession';
import type { ActiveSession } from './gmSession';
import { activeSessionSlot } from '../utils/sessionMemberStorage';
import { readAuthHint, readAuthUid } from './authHint';

type GmSession = typeof GmSessionModule;

let loaded: GmSession | null = null;
let loading: Promise<GmSession> | null = null;

/** True se questo browser ha una sessione salvata (anche di un altro account: lo decide `gmSession.activeSession()`, che confronta l'uid). */
export function hasStoredSession(): boolean {
    try {
        return !!activeSessionSlot().read();
    } catch {
        return false;
    }
}

/**
 * Carica `gmSession` (una volta). Aspetta che Firebase Auth abbia ripristinato l'utente salvato, cosi' `activeSession()` (che confronta l'uid
 * della sessione con quello dell'utente) risponde in modo corretto appena il modulo e' pronto; poi annuncia `pf2e-session`.
 */
export function loadGmSession(): Promise<GmSession> {
    if (loaded) return Promise.resolve(loaded);
    loading ??= import('./gmSession')
        .then(async (module) => {
            try {
                const { auth } = await import('./firebase');
                await auth.authStateReady?.();
            } catch (err) {
                console.error('Firebase auth not ready', err);
            }
            loaded = module;
            if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') window.dispatchEvent(new Event('pf2e-session'));
            return module;
        })
        .catch((err) => {
            loading = null;
            throw err;
        });
    return loading;
}

/** Come `loadGmSession`, ma riprova (rete lenta o caduta) prima di arrendersi: `attempts` tentativi, `delayMs` * n di pausa. */
export async function loadGmSessionRetrying(attempts = 3, delayMs = 2000): Promise<GmSession> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
            return await loadGmSession();
        } catch (err) {
            lastError = err;
            if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
        }
    }
    throw lastError;
}

/** Stessa chiave di `OUTBOX` in gmSession.ts (copiata: gmSession non deve stare nell'avvio). */
const OUTBOX_KEY = 'pf2e-session-roll-outbox';

/**
 * True se la coda ha tiri PUBBLICABILI: quelli dell'utente collegato l'ultima volta (`flushSessionRolls` salta i tiri di un altro uid).
 * Con l'utente scollegato, o con tiri di un altro account, niente da svuotare e Firebase non si scarica.
 */
export function hasPendingSessionRolls(): boolean {
    try {
        const uid = readAuthUid();
        if (!uid || readAuthHint() !== '1') return false;
        const raw = localStorage.getItem(OUTBOX_KEY);
        if (!raw) return false;
        const queue: unknown = JSON.parse(raw);
        return Array.isArray(queue) && queue.some((item) => (item as { roll?: { uid?: unknown } } | null)?.roll?.uid === uid);
    } catch {
        return false;
    }
}

/** Modulo gia' caricato, altrimenti `null` (sincrono). */
export function peekGmSession(): GmSession | null {
    return loaded;
}

/**
 * La sessione attiva, in modo sincrono: `null` finche' il modulo non e' caricato (come prima, quando l'auth non aveva ancora risposto).
 * Se c'e' una sessione salvata avvia il caricamento; all'arrivo parte `pf2e-session` e chi ascolta rilegge.
 */
export function activeSessionLazy(): ActiveSession | null {
    if (loaded) return loaded.activeSession();
    if (hasStoredSession()) void loadGmSessionRetrying().catch((err) => console.error('Session module failed to load', err));
    return null;
}

/** Pubblica un tiro nella sessione attiva; senza sessione salvata non scarica nulla. Gli argomenti sono quelli di `shareSessionRoll`. */
export function shareSessionRollLazy(...args: Parameters<GmSession['shareSessionRoll']>): void {
    if (loaded) { loaded.shareSessionRoll(...args); return; }
    if (!hasStoredSession()) return;
    void loadGmSessionRetrying()
        .then((module) => module.shareSessionRoll(...args))
        .catch((e) => { console.error('Session roll queue failed', e); window.dispatchEvent(new Event('pf2e-session-error')); });
}

/** Test: dimentica il modulo caricato. */
export function _resetSessionLazyForTests(): void {
    loaded = null;
    loading = null;
}
