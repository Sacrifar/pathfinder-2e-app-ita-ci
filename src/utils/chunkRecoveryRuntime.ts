// L'istanza vera del recupero dei chunk mancanti (lotto H9): sessionStorage, ricaricamento della pagina, attesa del service worker nuovo. La logica è in chunkRecovery.ts (testata con
// le dipendenze finte); qui solo il collegamento al browser. Nessuna modifica a `workbox`: il precache e l'avvio offline restano com'erano.
import { createChunkRecovery, isChunkLoadError, type ChunkOutcome } from './chunkRecovery';

/** Tetto dell'attesa del service worker nuovo: dopo si ricarica comunque (la prova di un secondo errore dà l'avviso) */
const NEW_VERSION_WAIT_MS = 8 * 1000;

/**
 * Chiede al service worker di cercare la build nuova e, se la trova, aspetta che prenda il controllo della pagina (skipWaiting + clientsClaim: `controllerchange`): ricaricare prima
 * restituirebbe la stessa shell dal precache vecchio. Senza service worker (dev) o senza una build nuova si ricarica subito.
 */
async function waitForNewServiceWorker(): Promise<void> {
    const container = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
    if (!container) return;
    const wait = new Promise<void>(resolve => {
        const timer = setTimeout(resolve, NEW_VERSION_WAIT_MS);
        container.addEventListener('controllerchange', () => { clearTimeout(timer); resolve(); }, { once: true });
        void container.getRegistration().then(async registration => {
            if (!registration) { clearTimeout(timer); resolve(); return; }
            try { await registration.update(); } catch { /* rete assente: si ricarica comunque */ }
            // Nessuna build nuova in arrivo: niente da aspettare
            if (!registration.installing && !registration.waiting) { clearTimeout(timer); resolve(); }
        }, () => { clearTimeout(timer); resolve(); });
    });
    await wait;
}

export const chunkRecovery = createChunkRecovery({
    getStorage: () => window.sessionStorage,
    now: () => Date.now(),
    reload: () => window.location.reload(),
    isOnline: () => navigator.onLine !== false,
    pageStartedAt: Date.now(),
    waitForNewVersion: waitForNewServiceWorker,
});

/**
 * Da chiamare una volta all'avvio: un import dinamico (o un preload) che fallisce emette `vite:preloadError`. NON si chiama `preventDefault()`: l'import deve continuare a lanciare,
 * altrimenti il suo `.then` cancellerebbe i segni e nascerebbe un ciclo.
 */
export function installChunkRecovery(): void {
    window.addEventListener('vite:preloadError', () => { chunkRecovery.report(); });
}

/** Un chunk che si carica con `import()` è fallito (traduzioni, dati di gioco): stessa decisione per tutti i percorsi. `reloading` = non scaricare altro, la pagina sta per ricaricarsi */
export function reportChunkFailure(error?: unknown): ChunkOutcome {
    // Without the error (the caller knows it is a chunk: the event, the boundary) it is a chunk; with it, only an error that looks like a missing chunk reloads
    return chunkRecovery.report({ chunk: error === undefined || isChunkLoadError(error) });
}
