// Lingue e dimensioni del passo «avvisi» di qa:lingua-layout (avvisi.mjs). Qui, senza dipendenze, perché il comando conosce i nomi
// prima di avere il server (avvisi.mjs importa lib.mjs, che legge la porta quando viene caricato).
const LINGUE = ['it', 'en'];
const DIMENSIONI = [{ w: 375, h: 812, mobile: true }, { w: 375, h: 667, mobile: true }, { w: 768, h: 1024 }, { w: 1440, h: 900 }];

/** Un blocco per lingua e dimensione. Con una sola larghezza chiesta (`--vp`) solo le sue; con tutte e due anche il 768. */
export function blocchiAvvisi(larghezze) {
  const scelte = DIMENSIONI.filter((d) => larghezze.length > 1 || larghezze.includes(d.w));
  return LINGUE.flatMap((lang) => scelte.map((d) => ({ lang, ...d, nome: `avvisi-${lang}-h${d.h}@${d.w}` })));
}
