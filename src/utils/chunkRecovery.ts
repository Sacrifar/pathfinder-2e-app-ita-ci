// Recupero quando un chunk dinamico non si carica (lotto H9). Dopo un deploy i file con hash della build vecchia non esistono più: il rewrite SPA di firebase.json risponde index.html
// («Failed to load module script … MIME type of "text/html"», «Failed to fetch dynamically imported module …/feats.it-<hash>.js»). Una pagina della build vecchia che chiede un chunk
// (traduzioni italiane, pagina lazy, dati di gioco) resta con pezzi mancanti, o in inglese, finché non ricarica.
//
// Un solo coordinatore per tutti i percorsi (evento `vite:preloadError`, traduzioni, dati di gioco, ErrorBoundary): più errori insieme sono UNA sola richiesta.
//  - all'avvio della pagina (primi secondi), online: attende che la build nuova abbia preso il controllo (service worker), poi ricarica UNA volta (segno in sessionStorage, finestra di 30 s);
//  - scheda già in uso (un ricaricamento perderebbe lo stato in memoria: spunte armate, finestra dei dadi), offline (la build nuova non si può scaricare), secondo errore dopo il
//    ricaricamento, o storage bloccato: nessun ricaricamento da soli, un avviso con «Ricarica».
// Puro e con le dipendenze iniettate, come bootstrapRetry.ts.

export const CHUNK_RELOAD_KEY = 'pf2e-chunk-reload';
export const CHUNK_RELOAD_WINDOW_MS = 30 * 1000;
/** Oltre questo tempo dall'apertura la scheda è «in uso»: niente ricaricamento da soli */
export const STARTUP_WINDOW_MS = 20 * 1000;

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export type ChunkNotice = 'offline' | 'repeated' | 'in-use' | 'storage' | 'failed';
/** `reloading`: ricarica in arrivo (non scaricare altro); `notice`: avviso mostrato adesso; `pending`: un recupero è già in corso o l'avviso c'è già */
export type ChunkOutcome = 'reloading' | 'notice' | 'pending';

export interface ChunkRecoveryDeps {
    /** Può lanciare (siti bloccati): si risolve dentro try/catch */
    getStorage: () => StorageLike;
    now: () => number;
    reload: () => void;
    isOnline: () => boolean;
    /** Quando la pagina si è aperta (stesso orologio di `now`) */
    pageStartedAt: number;
    /** Si risolve quando la build nuova ha preso il controllo, o dopo un tetto di attesa: non deve mai restare appesa */
    waitForNewVersion: () => Promise<void>;
}

/** Gli errori di un import dinamico che non trova il file (messaggi di Chrome, Firefox, Safari e quello di Vite sul preload) */
export function isChunkLoadError(error: unknown): boolean {
    const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
    return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Failed to load module script|Unable to preload CSS|MIME type of "text\/html"/i.test(message);
}

export function createChunkRecovery(deps: ChunkRecoveryDeps) {
    let busy = false;
    let notice: ChunkNotice | null = null;
    const listeners = new Set<() => void>();
    const showNotice = (reason: ChunkNotice): ChunkOutcome => {
        busy = true;
        notice = reason;
        listeners.forEach(listener => listener());
        return 'notice';
    };

    return {
        /** Un chunk non si è caricato: decide cosa fare, una volta sola per tutti gli errori contemporanei */
        report(opts: { chunk?: boolean } = {}): ChunkOutcome {
            // Already recovering: while the page is about to reload the answer stays «reloading» (a second report of the same failure must not download the old build's data); once a notice is up, «pending»
            if (busy) return notice ? 'pending' : 'reloading';
            // A failure that is not a missing chunk (network, a bug): reloading would not help and «the app was updated» would be false; the generic notice says it
            if (opts.chunk === false) return showNotice('failed');
            if (!deps.isOnline()) return showNotice('offline');
            const now = deps.now();
            if (now - deps.pageStartedAt > STARTUP_WINDOW_MS) return showNotice('in-use');
            try {
                const storage = deps.getStorage();
                const last = Number(storage.getItem(CHUNK_RELOAD_KEY));
                // The mark of the reload that opened THIS page is compared with when this page opened, not with now: a slow start (up to the startup window) must never push the
                // mark out of the window and reload again, so the loop is impossible by construction
                if (Number.isFinite(last) && last > 0 && deps.pageStartedAt - last < CHUNK_RELOAD_WINDOW_MS) return showNotice('repeated');
                storage.setItem(CHUNK_RELOAD_KEY, String(now));
            } catch {
                return showNotice('storage');
            }
            busy = true;
            void deps.waitForNewVersion().catch(() => undefined).then(() => deps.reload());
            return 'reloading';
        },
        getNotice: (): ChunkNotice | null => notice,
        subscribe: (listener: () => void) => {
            listeners.add(listener);
            return () => { listeners.delete(listener); };
        },
    };
}
