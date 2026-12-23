// Scatti prima/dopo per le modifiche di aspetto (CSS/layout). Vedi docs/QA-PLAYBOOK.md, sezione "Scatti prima/dopo".
//
//   node scripts/qa/scatti.mjs salva --nome prima [--solo difesa,riposo] [--vp desktop,mobile|1024,1280,360,768|tutti] [--tutte-classi]
//   node scripts/qa/scatti.mjs confronta --da prima --a dopo [--solo ...] [--vp ...]
//
// Viewport: desktop (1440), 1280, 1024, 768 (layout desktop, tablet touch), mobile (375), 360. Senza --vp, `salva` scatta
// desktop e mobile; `confronta` guarda tutti quelli presenti nelle due cartelle. Schermate: pagine, tab della scheda, selettori e
// modali di classe (elenco in layout-schermate.mjs, condiviso con layout.mjs; --tutte-classi aggiunge i modali delle altre classi).
// Variabili: QA_PORT (default 5181), QA_PLAYWRIGHT_DIR (cartella con node_modules/playwright e pngjs),
// QA_OUT_DIR (cartella degli scatti; default <tmp>/pf2e-scatti, fuori dal repo), QA_CHROMIUM_EXE, QA_CSS_EXTRA (CSS iniettato).
// Playwright e pngjs NON sono nel repo: `npm i playwright@1.64.1 pngjs@7.0.0` in una cartella esterna (pngjs serve solo a `confronta`).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { VIEWPORTS, VP_TUTTI, VP_BASE, risolviViewport, selezionaSchermate, nomiSchermate, eseguiGiro, misuraOverflow } from './layout-schermate.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// ---- Argomenti ----
const [cmd, ...rest] = process.argv.slice(2);
const arg = (k) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : undefined; };
const OUT = path.resolve(process.env.QA_OUT_DIR || path.join(os.tmpdir(), 'pf2e-scatti'));
const solo = arg('solo')?.split(',').map(s => s.trim()).filter(Boolean);
const usage = (msg) => { if (msg) console.error(msg + '\n'); console.error('Uso:\n  node scripts/qa/scatti.mjs salva --nome <nome> [--solo a,b] [--vp desktop,mobile|1024,1280,360,768|tutti] [--tutte-classi]\n  node scripts/qa/scatti.mjs confronta --da <nome> --a <nome> [--solo a,b] [--vp ...]\nSchermate: ' + nomiSchermate()); process.exit(2); };
if (!['salva', 'confronta'].includes(cmd)) usage();
let selezionate, vps;
try {
  selezionate = selezionaSchermate({ solo, tutteClassi: rest.includes('--tutte-classi') });
  vps = risolviViewport(arg('vp'), cmd === 'salva' ? VP_BASE : VP_TUTTI);
} catch (e) { usage(e.message); }

// ---- pngjs dalla cartella esterna (solo per `confronta`) ----
function loadPng() {
  const dirs = [process.env.QA_PLAYWRIGHT_DIR, HERE].filter(Boolean);
  for (const d of dirs) { try { return createRequire(path.join(path.resolve(d), 'noop.js'))('pngjs').PNG; } catch {} }
  console.error('pngjs non trovato: `npm i pngjs@7.0.0` nella cartella indicata da QA_PLAYWRIGHT_DIR (insieme a playwright).'); process.exit(2);
}

function readJson(f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } }

// ---- CONFRONTA ----
if (cmd === 'confronta') {
  const PNG = loadPng();
  const da = arg('da'), a = arg('a');
  if (!da || !a) usage();
  const dirDa = path.join(OUT, da), dirA = path.join(OUT, a), dirDiff = path.join(OUT, `diff_${da}_${a}`);
  for (const d of [dirDa, dirA]) if (!fs.existsSync(d)) { console.error('Cartella non trovata: ' + d); process.exit(2); }
  fs.rmSync(dirDiff, { recursive: true, force: true }); fs.mkdirSync(dirDiff, { recursive: true });
  const ovDa = readJson(path.join(dirDa, 'overflow.json')), ovA = readJson(path.join(dirA, 'overflow.json'));
  let problemi = 0, confrontati = 0;
  for (const s of selezionate) for (const vp of vps) {
    const nome = `${s.nome}@${VIEWPORTS[vp].w}`;
    const fDa = path.join(dirDa, nome + '.png'), fA = path.join(dirA, nome + '.png');
    if (!fs.existsSync(fDa) && !fs.existsSync(fA)) continue;
    if (!fs.existsSync(fDa) || !fs.existsSync(fA)) { console.log(`${nome.padEnd(32)} MANCANTE in ${fs.existsSync(fDa) ? a : da}`); problemi++; continue; }
    confrontati++;
    const p1 = PNG.sync.read(fs.readFileSync(fDa)), p2 = PNG.sync.read(fs.readFileSync(fA));
    let esito;
    if (p1.width !== p2.width || p1.height !== p2.height) { esito = `DIVERSA (dimensioni ${p1.width}x${p1.height} -> ${p2.width}x${p2.height})`; problemi++; }
    else {
      const diff = new PNG({ width: p1.width, height: p1.height });
      let n = 0;
      for (let i = 0; i < p1.data.length; i += 4) {
        const d = Math.abs(p1.data[i] - p2.data[i]) + Math.abs(p1.data[i + 1] - p2.data[i + 1]) + Math.abs(p1.data[i + 2] - p2.data[i + 2]);
        if (d > 24) { n++; diff.data[i] = 255; diff.data[i + 1] = 0; diff.data[i + 2] = 0; diff.data[i + 3] = 255; }
        else { const g = 255 - Math.round((255 - (p2.data[i] + p2.data[i + 1] + p2.data[i + 2]) / 3) * 0.25); diff.data[i] = diff.data[i + 1] = diff.data[i + 2] = g; diff.data[i + 3] = 255; }
      }
      if (n === 0) esito = 'uguale';
      else { const pct = (100 * n / (p1.width * p1.height)); esito = `DIVERSA ${pct.toFixed(3)}% pixel (${n})`; fs.writeFileSync(path.join(dirDiff, nome + '.png'), PNG.sync.write(diff)); problemi++; }
    }
    const o1 = ovDa?.[nome], o2 = ovA?.[nome];
    let ov = '';
    if (o2?.overflow) { ov = ` | OVERFLOW ORIZZONTALE: ${o2.dettaglio}`; if (!o1?.overflow) problemi++; if (o1?.overflow) ov += ' (già presente prima)'; }
    else if (o1?.overflow) ov = ' | overflow risolto';
    console.log(`${nome.padEnd(32)} ${esito}${ov}`);
  }
  console.log(`\n${confrontati} scatti confrontati, ${problemi} con differenze/problemi. Immagini delle differenze: ${dirDiff}`);
  process.exit(problemi ? 1 : 0);
}

// ---- SALVA ----
const nomeCartella = arg('nome') || (usage(), '');
const dirOut = path.join(OUT, nomeCartella);
fs.mkdirSync(dirOut, { recursive: true });
const risultati = readJson(path.join(dirOut, 'overflow.json')) || {};
const t0 = Date.now();
const esiti = await eseguiGiro({
  work: path.join(OUT, '_work'), vps, schermate: selezionate,
  async perSchermata({ page, nome, ms }) {
    // Scatta finché due scatti consecutivi coincidono (assorbe font/immagini in ritardo); max 5 tentativi.
    const opz = { animations: 'disabled', caret: 'hide' };
    let buf = await page.screenshot(opz);
    for (let i = 0; i < 4; i++) { await page.waitForTimeout(500); const b2 = await page.screenshot(opz); if (b2.equals(buf)) break; buf = b2; }
    fs.writeFileSync(path.join(dirOut, nome + '.png'), buf);
    risultati[nome] = await misuraOverflow(page);
    return `${nome.padEnd(32)} ok ${ms()}s ${risultati[nome].overflow ? '| OVERFLOW: ' + risultati[nome].dettaglio : ''}`;
  },
});
fs.writeFileSync(path.join(dirOut, 'overflow.json'), JSON.stringify(risultati, null, 1));
console.log(`\nSalvato in ${dirOut} in ${((Date.now() - t0) / 1000).toFixed(0)}s: ${esiti.ok.length} scatti, ${esiti.na.length} non applicabili, ${esiti.errori.length} errori`);
process.exit(esiti.errori.length ? 1 : 0);
