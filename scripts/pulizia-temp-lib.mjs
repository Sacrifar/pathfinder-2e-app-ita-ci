// Riconoscimento ed eliminazione di ciò che i giri di QA e di prove lasciano in Temp (comando: pulizia-temp.mjs).
// Due sole cose, riconosciute dal contenuto e mai dal solo nome: i profili di Chromium sotto Temp/claude e le cache di vitest in Temp.
// Nel dubbio si lascia: un nome sconosciuto, un collegamento, una cartella illeggibile o un processo che potrebbe usarla bastano.
import fs from 'node:fs';
import path from 'node:path';

const ORA = 3600_000;
export const ORE_PROFILO = 6;
export const ORE_CACHE = 24;

// Il primo livello di un profilo vero. Un file messo lì da una persona o da uno script (un report, uno scatto, un segnaposto) non è
// in elenco, e quel profilo resta: è anche il modo per conservarne uno. Un nome nuovo di Chromium va aggiunto qui.
const NOMI_PROFILO = new Set([
  'Default', 'Local State', 'Last Version', 'Last Browser', 'First Run', 'Variations', 'lockfile', 'DevToolsActivePort',
  'BrowserMetrics', 'BrowserMetrics-spare.pma', 'CrashpadMetrics.pma', 'CrashpadMetrics-active.pma', 'Crashpad', 'chrome_debug.log',
  'GPUPersistentCache', 'GrShaderCache', 'GraphiteDawnCache', 'ShaderCache', 'Safe Browsing', 'segmentation_platform',
  'OptimizationGuideModelsManifest', 'optimization_guide_model_store', 'component_crx_cache', 'extensions_crx_cache',
  'first_party_sets.db', 'first_party_sets.db-journal',
]);

const leggi = (dir) => fs.readdirSync(dir, { withFileTypes: true });

/** Profilo di Chromium: file «Local State» e cartella «Default». */
const ePerProfilo = (voci) => voci.some((v) => v.name === 'Local State' && v.isFile()) && voci.some((v) => v.name === 'Default' && v.isDirectory());

/** Cache di vitest: nome casuale di 21 caratteri, dentro solo `ssr` e `web`, e lì solo file col nome in sha1. */
function eCacheVitest(dir, voci) {
  if (!/^[\w-]{21}$/.test(path.basename(dir)) || !voci.length) return false;
  if (!voci.every((v) => v.isDirectory() && (v.name === 'ssr' || v.name === 'web'))) return false;
  return voci.every((v) => leggi(path.join(dir, v.name)).every((f) => f.isFile() && /^[0-9a-f]{40}$/.test(f.name)));
}

/** Peso e ultima modifica di tutto l'albero, senza seguire collegamenti. Lancia se qualcosa non si legge. */
function misura(dir) {
  const m = { byte: 0, ultima: fs.lstatSync(dir).mtimeMs, collegamenti: false };
  for (const v of leggi(dir)) {
    const p = path.join(dir, v.name);
    if (v.isDirectory()) {
      const s = misura(p);
      m.byte += s.byte; m.ultima = Math.max(m.ultima, s.ultima); m.collegamenti ||= s.collegamenti;
    } else if (v.isFile()) {
      const s = fs.lstatSync(p);
      m.byte += s.size; m.ultima = Math.max(m.ultima, s.mtimeMs);
    } else m.collegamenti = true;
  }
  return m;
}

const uniforme = (s) => s.replace(/\\/g, '/').toLowerCase();

/**
 * Perché una cartella riconosciuta va lasciata, o null. `processi`: [{ comando, avvio }] di tutti i processi vivi.
 * @returns {{ motivo: string | null, byte: number, ultima: number }}
 */
function esamina(tipo, dir, { adesso, processi }) {
  let voci, m;
  try { voci = leggi(dir); m = misura(dir); } catch { return { motivo: 'non leggibile o in uso', byte: 0, ultima: 0 }; }
  const ore = tipo === 'profilo' ? ORE_PROFILO : ORE_CACHE;
  const esito = (motivo) => ({ motivo, byte: m.byte, ultima: m.ultima });
  if (m.collegamenti) return esito('contiene collegamenti');
  if (tipo === 'profilo') {
    if (voci.some((v) => !NOMI_PROFILO.has(v.name))) return esito('contiene altro oltre al profilo');
    // Chromium tiene `lockfile` solo finché è aperto. La riga di comando vale anche per chi ha aperto una cartella che lo contiene
    const cartella = uniforme(dir);
    if (voci.some((v) => v.name === 'lockfile') || processi.some((p) => {
      const c = uniforme(p.comando);
      for (let i = c.indexOf(cartella); i >= 0; i = c.indexOf(cartella, i + 1)) if (!/[\w.-]/.test(c[i + cartella.length] ?? '')) return true;
      return false;
    })) return esito('in uso');
  } else if (processi.some((p) => /vitest/i.test(p.comando) && p.avvio <= m.ultima)) {
    // La cartella non dice di chi è: può essere di qualunque vitest vivo partito prima dell'ultima scrittura
    return esito('forse di un vitest ancora aperto');
  }
  if (adesso - m.ultima < ore * ORA) return esito(`usato da meno di ${ore} ore`);
  return esito(null);
}

function trovaProfili(dir, trovati = []) {
  let voci;
  try { voci = leggi(dir); } catch { return trovati; }
  if (ePerProfilo(voci)) { trovati.push(dir); return trovati; }
  // isDirectory() è falso per collegamenti e giunzioni: non si seguono
  for (const v of voci) if (v.isDirectory() && v.name !== 'node_modules' && v.name !== '.git') trovaProfili(path.join(dir, v.name), trovati);
  return trovati;
}

/** Cartella vera (non un collegamento). */
const eCartella = (dir) => { try { return fs.lstatSync(dir).isDirectory(); } catch { return false; } };

/** Tutto ciò che si riconosce sotto `temp`: [{ tipo, dir, byte, ultima, motivo }], `motivo` null = da togliere. */
export function trova(temp, contesto) {
  const claude = path.join(temp, 'claude');
  // La radice Temp/claude non è mai un candidato, nemmeno se sembra un profilo
  const profili = eCartella(claude) ? leggi(claude).filter((v) => v.isDirectory()).flatMap((v) => trovaProfili(path.join(claude, v.name))) : [];
  const cache = eCartella(temp) ? leggi(temp).filter((v) => v.isDirectory()).map((v) => path.join(temp, v.name)).filter((dir) => {
    try { return eCacheVitest(dir, leggi(dir)); } catch { return false; }
  }) : [];
  return [...profili.map((dir) => ['profilo', dir]), ...cache.map((dir) => ['cache', dir])]
    .map(([tipo, dir]) => ({ tipo, dir, ...esamina(tipo, dir, contesto) }))
    .filter((v) => eCartella(v.dir)); // tolta da qualcun altro durante la misura
}

/** Elimina una voce di `trova`, ricontrollandola da capo un attimo prima. Ritorna null, o perché non l'ha tolta. */
export function elimina(temp, { tipo, dir }, contesto) {
  const base = tipo === 'profilo' ? path.join(temp, 'claude') : temp;
  const dentro = path.relative(base, dir);
  if (!dentro || dentro.split(path.sep)[0] === '..' || path.isAbsolute(dentro)) return 'fuori dalla cartella ammessa';
  try {
    // Un collegamento comparso nel percorso porterebbe altrove
    if (fs.realpathSync.native(dir) !== path.join(fs.realpathSync.native(temp), path.relative(temp, dir))) return 'il percorso passa da un collegamento';
    const voci = leggi(dir);
    if (!(tipo === 'profilo' ? ePerProfilo(voci) : eCacheVitest(dir, voci))) return 'non è più riconoscibile';
    const { motivo } = esamina(tipo, dir, contesto);
    if (motivo) return motivo;
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    return fs.existsSync(dir) ? 'eliminazione incompleta' : null;
  } catch (e) { return `eliminazione non riuscita: ${e.code ?? e.message}`; }
}
