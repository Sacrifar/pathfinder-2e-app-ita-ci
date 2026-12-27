/**
 * Caricamento asincrono dei dati di gioco (fase 8, lotto 1): il blob `generated/pf2e-data.generated.js` (~24 MB) e' raggiunto
 * solo da questo `import()` dinamico, quindi non sta nella chiusura statica del chunk dell'avvio. `main.tsx` attende
 * `loadGameData()` prima di importare `bootstrap`: per l'utente il comportamento e' quello di prima (i getter restano sincroni).
 *
 * Ordine: prima le traduzioni di contenuto `it` (le cache del loader "cuociono" nameIt/descriptionIt alla prima chiamata dei
 * getter), poi i dati, poi `setGameData`.
 */
import { isGameDataReady, setGameData } from './gameDataStore';
import { loadContentTranslations, loadFeatNamesForBackgrounds } from './i18n';
import { resolveInitialLanguage } from '../utils/defaultLanguage';
import { reportChunkFailure } from '../utils/chunkRecoveryRuntime';

let loading: Promise<void> | null = null;

/** Stessa regola del LanguageProvider (D7): scelta salvata, altrimenti lingua del browser (e viene salvata). */
function savedLanguage(): string {
    return resolveInitialLanguage();
}

/**
 * Caricamento delle traduzioni all'avvio (lotto H9). Un chunk che non si carica (build vecchia dopo un deploy) passa dal coordinatore del recupero: `reloading` = la pagina sta per
 * ricaricarsi (non si scarica altro), `notice` = l'avviso con «Ricarica» c'e' e si prosegue (in inglese, ma lo si dice). Mai in silenzio.
 */
export async function loadTranslationsAtStart(load: () => Promise<void>, report: (error: unknown) => 'reloading' | 'notice' | 'pending'): Promise<'ok' | 'reloading' | 'notice'> {
    try {
        await load();
        return 'ok';
    } catch (err) {
        console.error('Italian translations failed to load', err);
        return report(err) === 'reloading' ? 'reloading' : 'notice';
    }
}

/** Startup hint only. The pack itself is validated later by customArchive, outside the startup chunk. */
export function hasSavedBackgroundFeat(): boolean {
    try {
        const raw = localStorage.getItem('pf2e-custom-pack');
        if (!raw) return false;
        const backgrounds = JSON.parse(raw)?.backgrounds;
        return Array.isArray(backgrounds) && backgrounds.some(b => typeof b?.featId === 'string' && b.featId.trim());
    } catch { return false; }
}

/** Carica (una sola volta: la promessa e' condivisa) traduzioni `it` se la lingua salvata e' l'italiano e i dati di gioco. */
export function loadGameData(): Promise<void> {
    if (isGameDataReady()) return Promise.resolve();
    if (!loading) {
        loading = (async () => {
            const italian = savedLanguage() === 'it';
            if (italian || hasSavedBackgroundFeat()) {
                const outcome = await loadTranslationsAtStart(italian ? () => loadContentTranslations() : loadFeatNamesForBackgrounds, reportChunkFailure);
                // The page is about to reload on the new build: do not download the 24 MB blob of the old one (the promise stays pending until the reload)
                if (outcome === 'reloading') await new Promise<never>(() => undefined);
            }
            const mod = await import('./generated/pf2e-data.generated.js');
            setGameData(mod.data);
        })();
        // Un errore (rete caduta sul chunk) non deve bloccare per sempre: il tentativo successivo riparte da capo
        loading.catch(() => { loading = null; });
    }
    return loading;
}
