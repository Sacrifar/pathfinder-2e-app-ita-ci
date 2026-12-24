// Rilevazione pura (nessun I/O) di `@import` remoti nei CSS: bloccano il rendering.
// Testata in src/utils/remoteCssImport.test.ts.

/** Sostituisce i commenti /* ... *\/ con spazi, conservando gli a capo (le righe restano allineate). */
export function blankCssComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
}

const REMOTE_IMPORT = /@import\s+(?:url\(\s*)?["']?\s*https?:/gi;

/** Segnalazioni `{ line, text }` (riga 1-based) per ogni `@import` di un URL http(s). Gli import locali e quelli nei commenti sono ignorati. */
export function findRemoteCssImports(css) {
  const clean = blankCssComments(css);
  const rows = clean.split(/\r?\n/);
  const out = [];
  rows.forEach((row, i) => {
    REMOTE_IMPORT.lastIndex = 0;
    if (REMOTE_IMPORT.test(row)) out.push({ line: i + 1, text: row.trim() });
  });
  return out;
}

/** Messaggi pronti per il report di check:delegato. */
export function remoteCssImportMessages(path, css) {
  return findRemoteCssImports(css).map(
    f => `${path}:${f.line} @import remoto (${f.text}): blocca il rendering. Rimedio: <link rel="stylesheet" media="print" onload="this.media='all'"> non bloccante in index.html, come per i Google Fonts.`,
  );
}
