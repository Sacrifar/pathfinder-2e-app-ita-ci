/** Scala dell'anteprima di stampa su schermo stretto: la pagina A4 (210 mm = 794 px CSS) si rimpicciolisce per stare intera. */

/** Larghezza di una pagina A4 in px CSS */
export const PRINT_PAGE_WIDTH_PX = 794;
/** Margine laterale lasciato libero sullo schermo stretto (8 px per lato) */
export const PRINT_SCREEN_GUTTER_PX = 16;

/** 1 se la larghezza basta (mai oltre 1); altrimenti il rapporto, con un minimo di 0,2 per non ridurre a puntini. */
export function printPageScaleFor(viewportWidth: number): number {
    if (!Number.isFinite(viewportWidth) || viewportWidth <= 0) return 1;
    return Math.min(1, Math.max(0.2, (viewportWidth - PRINT_SCREEN_GUTTER_PX) / PRINT_PAGE_WIDTH_PX));
}
