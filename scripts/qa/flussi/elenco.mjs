// L'elenco noto di `qa:flussi` (docs/audit/flussi-noti.json): confronto, --aggiorna e --abbassa. Funzioni pure.
//
// Una voce ha `n` = casi che violano l'attesa. Nei percorsi uguali nei due modi `n` è un numero. Nei percorsi `perModo` (quelli
// che con AUDIT_FULL=1 provano più cose) i casi cambiano col modo, e `n` è `{ normale, completa }`, come KNOWN_CASES di K9: un
// modo mancante vuol dire «non registrato in quel modo», cioè atteso zero. Ogni operazione tocca solo il modo del giro, così
// --aggiorna e --abbassa in un modo non cambiano quello che l'elenco dice dell'altro.
// Le attese valutate (`attese`) devono essere le stesse nei due modi: un solo numero per percorso@larghezza.

export const MODI = ['normale', 'completa'];

const flussoDi = (chiave) => chiave.slice(0, chiave.indexOf('@'));
const percorsoDi = (chiave) => chiave.slice(0, chiave.indexOf('|'));

/** Le voci scritte in una forma che non va col percorso (un numero dove serve il modo, o il contrario). */
export function vociMalformate(voci, perModo) {
  const intero = (x) => Number.isInteger(x) && x > 0;
  return Object.entries(voci).filter(([k, v]) => {
    if (!perModo.has(flussoDi(k))) return !intero(v.n);
    const chiavi = v.n && typeof v.n === 'object' ? Object.keys(v.n) : [];
    return !chiavi.length || !chiavi.every((m) => MODI.includes(m) && intero(v.n[m]));
  }).map(([k]) => k);
}

/**
 * Un percorso diventato `perModo`, o che non lo è più: le sue voci prendono la forma giusta (lo fa solo --aggiorna).
 * Numero -> { normale: n, completa: n }. Il contrario: il numero del modo del giro, o quello che c'è (se il percorso gira, poi
 * --aggiorna scrive ciò che vede). Ciò che non è né l'una né l'altra forma resta com'è, e `vociMalformate` lo segnala.
 * Ritorna `{ voci, convertite }` (le chiavi cambiate).
 */
export function converti(voci, modo, perModo) {
  const convertite = [];
  const nuove = Object.fromEntries(Object.entries(voci).map(([k, v]) => {
    if (!vociMalformate({ [k]: v }, perModo).length) return [k, v];
    const dovevaEssere = perModo.has(flussoDi(k));
    // la forma «dell'altro tipo di percorso» è l'unica che si sa convertire
    if (vociMalformate({ [k]: v }, dovevaEssere ? new Set() : new Set([flussoDi(k)])).length) return [k, v];
    convertite.push(k);
    const n = dovevaEssere ? Object.fromEntries(MODI.map((m) => [m, v.n])) : v.n[modo] ?? v.n[MODI.find((m) => m !== modo)];
    return [k, { ...v, n }];
  }));
  return { voci: nuove, convertite };
}

/** Quanti casi l'elenco si aspetta in questo modo; `undefined` = in questo modo la voce non c'è. */
export const casiAttesi = (voce, chiave, modo, perModo) => (!voce ? undefined : perModo.has(flussoDi(chiave)) ? voce.n[modo] : voce.n);

/**
 * `interi`: [{ nome: 'percorso@larghezza', attese, rilievi: Map(chiave -> { n, es }) }] dei percorsi arrivati in fondo.
 * `diInterrotti`: [[chiave, { n, es }]] dei percorsi interrotti: contano per il rosso, mai per l'elenco.
 */
export function confronta({ noti, interi, diInterrotti = [], modo, perModo }) {
  const attuali = Object.fromEntries(interi.flatMap((r) => [...r.rilievi]));
  const nuove = [], aumentate = [], ridotte = [], risolte = [], atteseDiverse = [];
  for (const [k, v] of [...Object.entries(attuali), ...diInterrotti]) {
    const n = casiAttesi(noti.voci[k], k, modo, perModo);
    if (n === undefined) nuove.push([k, v]); else if (v.n > n) aumentate.push([k, v, n]); else if (v.n < n) ridotte.push([k, v, n]);
  }
  const completi = new Set(interi.map((r) => r.nome));
  for (const [k, voce] of Object.entries(noti.voci)) {
    if (completi.has(percorsoDi(k)) && !attuali[k] && casiAttesi(voce, k, modo, perModo) !== undefined) risolte.push(k);
  }
  for (const r of interi) if (r.attese !== noti.attese?.[r.nome]) atteseDiverse.push(`${r.nome}: ${r.attese} attese valutate, in elenco ${noti.attese?.[r.nome] ?? 'nessuna (percorso nuovo)'}`);
  return { attuali, completi, nuove, aumentate, ridotte, risolte, atteseDiverse };
}

/** La voce con i casi di questo modo cambiati in `n` (`undefined` = tolti); `null` se non resta nessun modo. */
function conCasi(voce, chiave, modo, perModo, n) {
  if (!perModo.has(flussoDi(chiave))) return n === undefined ? null : { ...voce, n };
  const perModi = Object.fromEntries(MODI.map((m) => [m, m === modo ? n : voce.n?.[m]]).filter(([, x]) => x !== undefined));
  return Object.keys(perModi).length ? { ...voce, n: perModi } : null;
}

/** --aggiorna: per i percorsi arrivati in fondo l'elenco, in questo modo, diventa ciò che si è visto. Le note restano. */
export function aggiorna({ noti, interi, modo, perModo }) {
  const { attuali, completi } = confronta({ noti, interi, modo, perModo });
  const voci = {};
  for (const [k, voce] of Object.entries(noti.voci)) {
    const nuova = completi.has(percorsoDi(k)) ? conCasi(voce, k, modo, perModo, attuali[k]?.n) : voce;
    if (nuova) voci[k] = nuova;
  }
  for (const [k, v] of Object.entries(attuali)) {
    const prima = noti.voci[k];
    const base = voci[k] ?? conCasi({ n: {}, es: v.es }, k, modo, perModo, v.n);
    // «es» è un esempio: nei percorsi per modo il testo del giro normale non sovrascrive quello del completo (non rimbalza)
    const tieniEs = perModo.has(flussoDi(k)) && modo === 'normale' && prima?.n?.completa !== undefined;
    voci[k] = { n: base.n, es: tieniEs ? prima.es : v.es, ...(prima?.nota ? { nota: prima.nota } : {}) };
  }
  return { voci, attese: { ...noti.attese, ...Object.fromEntries(interi.map((r) => [r.nome, r.attese])) } };
}

/** --abbassa: toglie o riduce, solo in questo modo, ciò che nei percorsi arrivati in fondo non si vede più (non aggiunge mai). */
export function abbassa({ noti, interi, modo, perModo }) {
  const { attuali, completi } = confronta({ noti, interi, modo, perModo });
  const voci = {};
  for (const [k, voce] of Object.entries(noti.voci)) {
    const n = casiAttesi(voce, k, modo, perModo);
    if (!completi.has(percorsoDi(k)) || n === undefined) { voci[k] = voce; continue; }
    const visti = Math.min(n, attuali[k]?.n ?? 0);
    const nuova = conCasi(voce, k, modo, perModo, visti || undefined);
    if (nuova) voci[k] = nuova;
  }
  return { voci, attese: noti.attese || {} };
}
