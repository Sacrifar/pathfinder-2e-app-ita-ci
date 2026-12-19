/**
 * Spazio sotto la home pari all'altezza vera degli avvisi in basso (lotto H9c). Lo stack `.pwa-notice-stack` (App.tsx) è fisso in basso a destra e copre la fine della home: il CSS
 * (`pwa-update-notice.css`) lascia sotto di essa `--pwa-notice-clearance` (un avviso) o `--pwa-notice-clearance-two` (due). I rem scritti nel CSS sono solo un ripiego: a 375 px lo stack
 * con due avvisi è alto 317 px e 17rem (272 px) non bastavano. Qui un ResizeObserver misura lo stack e scrive su `document.documentElement` altezza + `bottom` calcolato (1rem + area
 * sicura, già dentro `getComputedStyle`: non si somma `env()` due volte) + un respiro, in TUTTE e due le variabili (la regola dei due avvisi legge `-two`). Stack vuoto (altezza 0), smontaggio
 * o niente ResizeObserver: la proprietà è tolta / non scritta e valgono i rem. Scrive anche `--pwa-notice-h` (la sola altezza dello stack): la usa `bottom-notices.css` per far finire
 * finestre e pannelli sopra l'avviso, qualunque sia il suo `bottom`.
 */
import { useEffect } from 'react';

/** Respiro fra l'ultimo pulsante della home e lo stack, in px (1rem) */
export const NOTICE_CLEARANCE_GAP_PX = 16;
const PROPERTIES = ['--pwa-notice-clearance', '--pwa-notice-clearance-two'] as const;
const HEIGHT_PROPERTY = '--pwa-notice-h';

interface InstallOptions {
    root?: HTMLElement;
    /** Per i test: di default quello del browser (assente → nessuna misura, valgono i rem) */
    ResizeObserverCtor?: typeof ResizeObserver;
}

/** Misura lo stack e tiene allineate le variabili sull'elemento radice; restituisce la funzione che smette e toglie le variabili */
export function installNoticeClearance(stack: HTMLElement, options: InstallOptions = {}): () => void {
    const root = options.root ?? document.documentElement;
    const Observer = 'ResizeObserverCtor' in options ? options.ResizeObserverCtor : globalThis.ResizeObserver;
    const clear = () => [...PROPERTIES, HEIGHT_PROPERTY].forEach(property => root.style.removeProperty(property));
    if (!Observer) return clear;
    const update = () => {
        const height = stack.getBoundingClientRect().height;
        if (!(height > 0)) { clear(); return; }
        const bottom = parseFloat(getComputedStyle(stack).bottom) || 0;
        const value = `${Math.ceil(height + bottom + NOTICE_CLEARANCE_GAP_PX)}px`;
        PROPERTIES.forEach(property => root.style.setProperty(property, value));
        root.style.setProperty(HEIGHT_PROPERTY, `${Math.ceil(height)}px`);
    };
    const observer = new Observer(update);
    observer.observe(stack);
    update();
    return () => { observer.disconnect(); clear(); };
}

/** Senza uscita: trova `.pwa-notice-stack` dopo il montaggio (sta subito prima, in App.tsx) e lo misura */
export function NoticeClearance(): null {
    useEffect(() => {
        const stack = document.querySelector<HTMLElement>('.pwa-notice-stack');
        return stack ? installNoticeClearance(stack) : undefined;
    }, []);
    return null;
}
