// Testi dell'interfaccia presi dai dizionari dell'app: una sonda che cerca `voce('builder.heritage')` segue da sola il cambio da
// «Retaggio» a «Lignaggio». Una chiave tolta dai dizionari fa fallire subito chi la usa (src/utils/qaTestiSonde.test.ts la trova
// prima del giro). Node 24 legge i .ts da solo, come già in certificazione.mjs. È l'unico punto da cui gli strumenti caricano i
// dizionari: chi li vuole passa da qui (scripts/caricamento.test.mjs). `await import` e non `import`, perché ts-senza-estensione.mjs
// deve partire prima che Node risolva gli import dei dizionari.
import '../ts-senza-estensione.mjs';

const { it } = await import('../../src/i18n/it.ts');
const { en } = await import('../../src/i18n/en.ts');

const DIZIONARI = { it, en };

/** Il testo di una chiave. */
export function testo(chiave, lingua = 'it') {
  const valore = DIZIONARI[lingua][chiave];
  if (!valore) throw new Error(`testo dell'app non trovato: ${chiave} (${lingua})`);
  return valore.trim();
}

/**
 * RegExp (senza maiuscole) che riconosce una o più chiavi, in italiano e in inglese. `inizio`: il testo comincia così;
 * `intero`: non c'è altro. I segnaposto {n} valgono qualunque testo.
 */
export function voce(chiavi, { inizio = false, intero = false } = {}) {
  const testi = [chiavi].flat().flatMap((c) => [testo(c), testo(c, 'en')])
    .map((s) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\w+\}/g, '.+'));
  return new RegExp(`${inizio || intero ? '^\\s*' : ''}(?:${[...new Set(testi)].join('|')})${intero ? '\\s*$' : ''}`, 'i');
}
