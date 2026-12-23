// Percorso della vista di stampa: modulo senza dipendenze, cosi' il menu della scheda non porta nel suo chunk
// printSheet.ts (dati di gioco, i18n, calcoli) che resta nel chunk lazy della rotta /sheet/:id/print.

/** Percorso della vista di stampa di un personaggio; con `autoPrint` la pagina apre da sola il dialogo di stampa. */
export function getPrintRoutePath(characterId: string, opts: { autoPrint?: boolean } = {}): string {
    return `/sheet/${encodeURIComponent(characterId)}/print${opts.autoPrint ? '?print=1' : ''}`;
}
