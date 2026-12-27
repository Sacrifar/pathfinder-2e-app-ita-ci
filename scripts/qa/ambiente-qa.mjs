// Ambiente comune di `qa:lingua-layout` e `qa:flussi`: Playwright fuori dal repo, codice di uscita e segnali, build di QA con la
// sessione finta (cartella temporanea, mai `dist/`), `vite preview` su porta libera e opzioni di Chromium senza cloud. Sta in un
// posto solo perché la parte sull'uscita è delicata: un giro interrotto non deve MAI uscire con 0.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { costruisci, avviaAnteprima } from './vite-effimero.mjs';
import { MODULI, pluginSessioneFinta } from './sessione-finta.mjs';
import { improntaBuild } from './impronta-build.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, '..', '..');
// Una cartella per albero di lavoro: due worktree non si pestano la build
export const TMP = path.join(os.tmpdir(), 'pf2e-lingua-layout', crypto.createHash('sha1').update(REPO).digest('hex').slice(0, 10));
export const BUILD = path.join(TMP, 'build');
// Impronta dei sorgenti della build in BUILD (per --riusa-build): c'è solo se la build è finita bene. Fuori da BUILD, che la
// build svuota
const IMPRONTA = path.join(TMP, 'build-impronta.txt');

/** Playwright (fuori dal repo): da controllare prima della build, per fallire subito. Esce con 2 se manca. */
export function richiediPlaywright() {
  const casa = path.join(os.homedir(), '.pf2e-qa');
  if (!process.env.QA_PLAYWRIGHT_DIR && fs.existsSync(path.join(casa, 'node_modules', 'playwright'))) process.env.QA_PLAYWRIGHT_DIR = casa;
  for (const base of [path.join(HERE, 'noop.js'), process.env.QA_PLAYWRIGHT_DIR && path.join(path.resolve(process.env.QA_PLAYWRIGHT_DIR), 'noop.js')]) {
    if (base) try { createRequire(base).resolve('playwright'); return; } catch { /* prova la prossima */ }
  }
  console.error(`Playwright non trovato. Installalo una volta FUORI dal repo:\n  npm install --prefix "${casa}" playwright@1.64.1\n(se manca anche Chromium: npx --yes playwright@1.64.1 install chromium)\nOppure imposta QA_PLAYWRIGHT_DIR sulla cartella che ha node_modules/playwright.`);
  process.exit(2);
}

// ---- Uscita ----
// Il codice di uscita parte da 1: verde (0) lo dice solo la fine del giro. Un'uscita da un'altra parte (per esempio il
// `process.exit()` senza codice di `vite preview`, o il processo che resta senza niente da fare) non deve sembrare verde.
// Interruzione (Ctrl+C, SIGTERM): si chiudono Chromium e server prima di uscire. Chiusure che il sistema non lascia
// intercettare (taskkill /F e, su Windows, un kill dall'esterno) restano fuori.
const SEGNALI = [['SIGINT', 130], ['SIGTERM', 143], ['SIGHUP', 129], ['SIGBREAK', 149]];
export const stato = { server: null, contesti: new Set(), interrotto: false }; // contesti: i Chromium aperti (più di uno in parallelo)

/** Mette i gestori del comando al posto di tutti gli altri: `vite preview` ne aggiunge di suoi su SIGTERM e sulla fine di stdin. */
export function ascoltaSegnali() {
  process.stdin.removeAllListeners('end');
  for (const [segnale, codice] of SEGNALI) {
    process.removeAllListeners(segnale);
    process.on(segnale, async () => {
      if (stato.interrotto) return;
      stato.interrotto = true;
      process.exitCode = codice;
      console.error(`\n${segnale}: giro interrotto, chiudo Chromium e server...`);
      const limite = setTimeout(() => process.exit(codice), 10000); // una chiusura che si blocca non deve tenere vivo il processo
      await Promise.all([...stato.contesti].map((c) => c.close().catch(() => {})));
      await stato.server?.chiudi().catch(() => {});
      clearTimeout(limite);
      console.error('Chromium e server chiusi.');
      process.exit(codice);
    });
  }
}

/** Da chiamare all'inizio di ogni comando: codice di uscita a 1 e gestori già durante la build. */
export function preparaUscita() {
  process.exitCode = 1;
  ascoltaSegnali();
}

/** Se il giro è stato interrotto non si prosegue (niente altro Chromium) mentre il gestore chiude ed esce. */
export const fermaSeInterrotto = async () => { if (stato.interrotto) await new Promise(() => {}); };

// Il passo «avvisi» di qa:lingua-layout (avvisi.mjs) alza gli avvisi in basso: nella build non può importare i sorgenti, quindi
// la sola build di QA mette in window le tre funzioni che li fanno comparire
const AGGANCIO_AVVISI = `
import { showActionNotice as qaAzione } from './utils/actionNotice';
import { chunkRecovery as qaContenuti } from './utils/chunkRecoveryRuntime';
import { saveCharacters as qaSalva } from './utils/characterStorage';
window.__qaAvvisi = { showActionNotice: qaAzione, chunkRecovery: qaContenuti, saveCharacters: qaSalva };
`;
function pluginAvvisi(repo, fatto) {
  const barre = (f) => f.replace(/\\/g, '/').toLowerCase();
  const main = barre(path.join(repo, 'src', 'main.tsx'));
  return {
    name: 'qa-avvisi',
    enforce: 'pre',
    transform(code, id) {
      if (barre(id) !== main) return null;
      fatto.add(main);
      return { code: code + AGGANCIO_AVVISI, map: null };
    },
  };
}

/**
 * Build di QA (salvo `senzaBuild`, o `riusaBuild` con gli stessi sorgenti) e anteprima su porta libera; mette QA_PORT PRIMA che
 * qualcuno importi pw.mjs (il suo default è 5181, la sessione QA con login). Ritorna `{ server, secondiBuild }`; esce con 2 se un
 * modulo cloud resta vero.
 */
export async function avviaQa({ senzaBuild = false, riusaBuild = false } = {}) {
  const da = Date.now();
  const buildPresente = fs.existsSync(path.join(BUILD, 'index.html'));
  if (senzaBuild) {
    if (!buildPresente) { console.error('--senza-build: nessuna build in ' + BUILD); process.exit(2); }
    console.log('ATTENZIONE: --senza-build riusa la build vecchia, le modifiche al codice non si vedono.');
  } else if (riusaBuild && buildPresente && fs.existsSync(IMPRONTA) && fs.readFileSync(IMPRONTA, 'utf8') === improntaBuild(REPO)) {
    console.log('--riusa-build: stessi sorgenti dell\'ultima build di QA, si riusa quella.');
  } else {
    if (riusaBuild) console.log('--riusa-build: nessuna build di QA fatta con questi sorgenti, si ricostruisce.');
    console.log('Build di QA (con la sessione finta)...');
    fs.rmSync(IMPRONTA, { force: true });
    const prima = improntaBuild(REPO);
    const sostituiti = new Set();
    const agganciati = new Set();
    await costruisci(REPO, BUILD, [pluginSessioneFinta(REPO, sostituiti), pluginAvvisi(REPO, agganciati)]);
    if (!agganciati.size) { console.error('src/main.tsx non trovato nella build: il passo «avvisi» non potrebbe alzare gli avvisi (aggiorna pluginAvvisi).'); process.exit(2); }
    const rimasti = Object.keys(MODULI).filter((f) => !sostituiti.has(f));
    if (rimasti.length) { console.error('Moduli cloud NON sostituiti nella build (il giro userebbe quelli veri): ' + rimasti.join(', ')); process.exit(2); }
    console.log(`Build pronta in ${Math.round((Date.now() - da) / 1000)} s: ${sostituiti.size} moduli cloud sostituiti.`);
    // Un sorgente cambiato mentre si costruiva: non si sa quale versione è finita nella build, che non si riusa
    if (improntaBuild(REPO) === prima) fs.writeFileSync(IMPRONTA, prima);
    else console.log('I sorgenti sono cambiati durante la build: --riusa-build non la userà.');
  }
  const secondiBuild = Math.round((Date.now() - da) / 1000);
  stato.server = await avviaAnteprima(REPO, BUILD);
  ascoltaSegnali(); // di nuovo, dopo i gestori di Vite
  process.env.QA_PORT = String(stato.server.port);
  return { server: stato.server, secondiBuild };
}

/**
 * Opzioni del contesto Chromium: niente cloud (ogni nome fuori da localhost non si risolve, restano i Google Fonts che decidono
 * le misure; senza `route`, che spegnerebbe la cache), service worker bloccato, segnali gestiti dal comando.
 */
export const OPZIONI_BROWSER = {
  serviceWorkers: 'block', reducedMotion: 'reduce',
  handleSIGINT: false, handleSIGTERM: false, handleSIGHUP: false,
  args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE fonts.googleapis.com, EXCLUDE fonts.gstatic.com'],
};
