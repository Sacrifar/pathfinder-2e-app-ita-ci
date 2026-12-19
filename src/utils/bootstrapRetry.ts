// Recovery when the dynamic import of ./bootstrap fails (typically a phone with a stale cached main that points to a chunk
// hash no longer published after a deploy): reload the page ONCE by itself, then fall back to the error message.
// Pure/injectable so it can be tested without a browser.

export const BOOTSTRAP_RELOAD_KEY = 'pf2e-bootstrap-reload';
/** Segno di ricarica del dizionario UI mancante (separato: `main.tsx` cancella quello del bootstrap appena l'avvio riesce, prima del dizionario). */
export const DICTIONARY_RELOAD_KEY = 'pf2e-dictionary-reload';
export const BOOTSTRAP_RELOAD_WINDOW_MS = 30 * 1000;
const SW_UPDATE_TIMEOUT_MS = 2000;

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface BootstrapRetryDeps {
    /** Accessing sessionStorage can throw (blocked site data): resolved inside try/catch. */
    getStorage: () => StorageLike;
    now: () => number;
    reload: () => void;
    showMessage: () => void;
    /** Chiave del segno di ricarica (default: quella del bootstrap). Chi ricarica per un altro motivo (dizionario UI) ne usa una sua: `main.tsx` cancella quella del bootstrap appena l'avvio riesce. */
    reloadKey?: string;
    /** Optional: ask the service worker to look for an update before reloading (errors and slowness are ignored). */
    requestUpdate?: () => Promise<unknown> | undefined;
}

/** Returns true when a reload was triggered, false when the message was shown. */
export function handleBootstrapFailure(deps: BootstrapRetryDeps): boolean {
    try {
        const storage = deps.getStorage();
        const now = deps.now();
        const key = deps.reloadKey ?? BOOTSTRAP_RELOAD_KEY;
        const last = Number(storage.getItem(key));
        const recent = Number.isFinite(last) && last > 0 && now - last < BOOTSTRAP_RELOAD_WINDOW_MS;
        if (recent) {
            deps.showMessage();
            return false;
        }
        storage.setItem(key, String(now));
    } catch {
        deps.showMessage();
        return false;
    }
    let update: Promise<unknown> | undefined;
    try {
        update = deps.requestUpdate?.();
    } catch {
        update = undefined;
    }
    if (update) {
        let done = false;
        const go = () => {
            if (done) return;
            done = true;
            deps.reload();
        };
        update.then(go, go);
        setTimeout(go, SW_UPDATE_TIMEOUT_MS);
    } else {
        deps.reload();
    }
    return true;
}

/** Call after a successful bootstrap so a later failure can reload again. */
export function clearBootstrapReloadMark(getStorage: () => StorageLike, reloadKey: string = BOOTSTRAP_RELOAD_KEY): void {
    try {
        getStorage().removeItem(reloadKey);
    } catch {
        // storage unavailable: nothing to clear
    }
}
