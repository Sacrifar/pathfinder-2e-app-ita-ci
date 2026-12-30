/**
 * F6 L16-9. Logica pura del pannello GM su telefono (< 768 px): una sola vista a schermo alla volta, scelta da una barra
 * Iniziativa / Mostro / Cerca / Sessione. Nessun accesso a React o al DOM: i componenti passano i dati e applicano il risultato.
 */

export type GMMobileView = 'initiative' | 'monster' | 'search' | 'session';

/** Ordine della barra. */
export const GM_MOBILE_VIEWS: readonly GMMobileView[] = ['initiative', 'monster', 'search', 'session'];

export const GM_MOBILE_VIEW_STORAGE_KEY = 'pf2e-gm-mobile-view';

export function isGMMobileView(value: unknown): value is GMMobileView {
    return typeof value === 'string' && (GM_MOBILE_VIEWS as readonly string[]).includes(value);
}

/**
 * Rotte dove la barra delle viste prende il posto della navigazione in basso globale (`mobile-nav`) e l'intestazione
 * si riduce a una riga. Solo il pannello dei mostri: tutte le altre pagine restano come sono.
 */
export function usesGMMobileChrome(pathname: string): boolean {
    return pathname === '/gm/monsters' || pathname.startsWith('/gm/monsters/');
}

/**
 * Vista scelta con cui si apre il pannello: l'ultima ricordata, altrimenti Iniziativa. NON dipende dalla sessione: al montaggio la
 * sessione attiva può non essere ancora nota (autenticazione in corso), quindi il ripiego «senza sessione» sta nella vista
 * mostrata (`shownMobileView`) e si risolve da solo quando la sessione arriva.
 */
export function initialMobileView(saved: unknown): GMMobileView {
    return isGMMobileView(saved) ? saved : 'initiative';
}

/**
 * Vista davvero mostrata (e marcata nella barra): l'Iniziativa senza sessione attiva mostra la vista Sessione, dove si crea o si
 * riprende una sessione (il tracker esiste solo in sessione): stesso contenuto, nessuna pagina vuota. Mostro e Cerca valgono anche
 * senza sessione.
 */
export function shownMobileView(view: GMMobileView, hasSession: boolean): GMMobileView {
    return view === 'initiative' && !hasSession ? 'session' : view;
}

/** Vista ricordata nel browser; `null` se manca, se non è valida o se lo storage non è leggibile. Mai un'eccezione. */
export function readMobileView(storage?: Pick<Storage, 'getItem'>): GMMobileView | null {
    try {
        const store = storage ?? (typeof localStorage === 'undefined' ? undefined : localStorage);
        const value = store?.getItem(GM_MOBILE_VIEW_STORAGE_KEY);
        return isGMMobileView(value) ? value : null;
    } catch {
        return null;
    }
}

export function writeMobileView(view: GMMobileView, storage?: Pick<Storage, 'setItem'>): void {
    try {
        const store = storage ?? (typeof localStorage === 'undefined' ? undefined : localStorage);
        store?.setItem(GM_MOBILE_VIEW_STORAGE_KEY, view);
    } catch {
        // storage non disponibile (navigazione privata, quota piena): la scelta vale solo per questa visita
    }
}
