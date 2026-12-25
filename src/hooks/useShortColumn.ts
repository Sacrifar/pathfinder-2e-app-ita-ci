import { useCallback, useLayoutEffect, useState } from 'react';

/** Altezza minima utile del corpo delle linguette: sotto, la lista degli incantesimi scende sotto i ~200 px */
export const SHORT_COLUMN_MIN_TAB_HEIGHT = 300;

const outerHeight = (element: HTMLElement) => {
    const style = getComputedStyle(element);
    return element.offsetHeight + (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0);
};

/**
 * La colonna destra della scheda è «bassa» quando i blocchi sopra le linguette (CA e PF, condizioni, effetti situazionali, linguette) le lasciano
 * meno di SHORT_COLUMN_MIN_TAB_HEIGHT px. Quei blocchi cambiano altezza col personaggio e coi clic, quindi una media query sull'altezza della
 * finestra non basta. Si misurano i blocchi e non il corpo delle linguette, così la risposta non dipende dalla classe che produce.
 *
 * Il terzo valore riporta la colonna all'inizio del contenuto quando si cambia linguetta.
 */
export function useShortColumn(): [(column: HTMLElement | null) => void, boolean, () => void] {
    const [column, setColumn] = useState<HTMLElement | null>(null);
    const [short, setShort] = useState(false);

    useLayoutEffect(() => {
        if (!column) return;
        const update = () => {
            if (!column.clientHeight) return; // non disegnata
            let above = 0;
            for (const child of Array.from(column.children) as HTMLElement[]) {
                if (!child.classList.contains('tab-content')) above += outerHeight(child);
            }
            setShort(column.clientHeight - above < SHORT_COLUMN_MIN_TAB_HEIGHT);
        };
        const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
        const observe = () => {
            resize?.disconnect();
            resize?.observe(column);
            Array.from(column.children).forEach(child => resize?.observe(child));
            update();
        };
        // un blocco che compare o sparisce (condizioni, effetti) va osservato anche lui
        const mutation = new MutationObserver(observe);
        mutation.observe(column, { childList: true });
        observe();
        return () => { resize?.disconnect(); mutation.disconnect(); };
    }, [column]);

    // Va chiamata al clic, prima di cambiare linguetta: col pannello nuovo in caricamento Chrome taglia lo scorrimento e poi ripristina
    // l'ultimo valore, quindi scritto dopo si tornava a metà della lista nuova
    const backToTabStart = useCallback(() => {
        if (!column) return;
        const children = Array.from(column.children) as HTMLElement[];
        const tabs = children.findIndex(child => child.classList.contains('character-tabs'));
        // la posizione delle linguette si somma dai blocchi sopra: da agganciate in cima il loro offsetTop segue lo scorrimento
        const top = children.slice(0, Math.max(tabs, 0)).reduce((sum, child) => sum + outerHeight(child), 0);
        if (column.scrollTop > top) column.scrollTop = top;
    }, [column]);

    return [setColumn, short, backToTabStart];
}
