/**
 * Note di Foundry che parlano della sua interfaccia e nell'app non hanno senso (QA n241, FL13): «trascina l'incantesimo dal
 * compendio nell'inventario di un PG…» delle pergamene e delle bacchette. Il ramo «Select the apex attribute on the details tab»
 * oggi non trova niente (revisione #487, B2): negli oggetti eroici quella nota sta solo in `system.description.gm`, che
 * pf2e-json-slim toglie già; resta come difesa se un aggiornamento dei dati la spostasse nel testo. Le toglie dal testo inglese
 * e dalle traduzioni, con la linea `<hr>` che le
 * precede, in tutte le rese (testo semplice del loader, `cleanAndParseDescription`, vista ricca `parseDescriptionBlocks`).
 * Restano le altre note («Paizo non ha fornito un prezzo…», «Nota PFS»): dicono qualcosa sull'oggetto, non sull'interfaccia.
 */
const FOUNDRY_UI_NOTE = /(?:<hr\s*\/?>\s*)?<p>\s*<em>\s*(?:Note|Nota)\s*:\s*(?:(?:(?!<\/em>)[\s\S])*?\b(?:drag|trascina)\b(?:(?!<\/em>)[\s\S])*?\b(?:compendium|compendio|compendi)\b|Select the apex attribute on the details tab|Seleziona l'attributo (?:dell'apice|apice))(?:(?!<\/em>)[\s\S])*<\/em>\s*<\/p>/gi;

export function stripFoundryUiNotes(html: string): string {
    if (!html || !/<em>\s*Not[ea]\s*:/i.test(html)) return html;
    return html.replace(FOUNDRY_UI_NOTE, '');
}
