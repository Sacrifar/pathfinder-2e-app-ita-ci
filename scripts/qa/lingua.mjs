// Controllo di lingua nel DOM (K1a, lotto L3). Vedi docs/QA-PLAYBOOK.md, sezione "Lingua nel DOM".
//
//   node scripts/qa/lingua.mjs [controlla] [--solo difesa,modale-evocatore] [--vp desktop|mobile]
//   node scripts/qa/lingua.mjs aggiorna-baseline [--solo ...] [--vp ...]
//
// Apre in italiano le schermate di scatti.mjs (la lista è DUPLICATA qui: scatti.mjs esegue codice al caricamento e non si può
// importare) più i modali di classe Convocatore, Necromante, Cineticista, Fattucchiere; raccoglie testo visibile e attributi
// (title, aria-label, placeholder, alt, option) e applica le regole di lingua-regole.mjs. Confronta con
// docs/audit/lingua-baseline.json (ratchet): una violazione nuova fa uscire con codice 1.
//
// Variabili: QA_PORT (default 5181), QA_PLAYWRIGHT_DIR, QA_CHROMIUM_EXE, QA_OUT_DIR (default <tmp>/pf2e-lingua, fuori dal repo).
// Uscita: 0 = nessuna violazione nuova; 1 = violazioni nuove o schermata non aperta; 2 = uso errato.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { preparaTelefono, SCHERMATE_TELEFONO } from './layout-schermate.mjs';
import { voce } from './testi-app.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..');
const FIX = (f) => path.join(HERE, 'fixtures', f);
const BASELINE_DEFAULT = path.join(ROOT, 'docs', 'audit', 'lingua-baseline.json');

// ---- Schermate (stesse di scatti.mjs: tenere allineate a mano) ----
const FIX_GUERRIERO = 'A-guerriero-rune-incorporate-L5.json';
const FIX_MAGO = 'Cbis-goblin-dokkaebi-mago-innato.json';
const SCHERMATE = [
  { nome: 'home',            url: '/' },
  { nome: 'personaggi',      url: '/characters' },
  { nome: 'difesa',          fix: FIX_GUERRIERO, tab: { d: /^Difesa$/i, m: /^Difesa$/i } },
  { nome: 'attacchi',        fix: FIX_GUERRIERO, tab: { d: /^Armi$/i, m: /^Attacco$/i } },
  { nome: 'incantesimi',     fix: FIX_MAGO,      tab: { d: /^Incantesimi$/i, m: /^Incantesimi$/i } },
  { nome: 'talenti',         fix: FIX_GUERRIERO, tab: { d: /^Talenti$/i, m: /^Talenti$/i } },
  { nome: 'equipaggiamento', fix: FIX_GUERRIERO, tab: { d: /^Equipaggiamento$/i, m: /^Equipaggiamento$/i } },
  { nome: 'selettore-talenti', fix: FIX_GUERRIERO, apri: 'selettoreTalenti', radice: '.modal-overlay' },
  { nome: 'dettaglio-oggetto', fix: FIX_GUERRIERO, tab: { d: /^Equipaggiamento$/i, m: /^Equipaggiamento$/i }, apri: 'dettaglioOggetto', radice: '.modal-overlay, .detail-modal' },
  { nome: 'riposo',          fix: FIX_GUERRIERO, tab: { d: null, m: /^Difesa$/i }, apri: 'riposo', radice: '.rest-modal-container' },
  { nome: 'browse-equip',    url: '/browse/equipment' },
  // Modali di classe (si aprono dal nome della classe nell'intestazione; si scorrono tutte le tab del modale).
  { nome: 'modale-evocatore',  fix: 'D-evocatore-eidolon-L5.json',      apri: 'modaleClasse', classe: 'Convocatore', radice: '.modal-overlay' },
  { nome: 'modale-necromante', fix: 'H-necromante-L5.json',             apri: 'modaleClasse', classe: 'Necromante', radice: '.modal-overlay' },
  { nome: 'modale-cineticista', fix: 'E-cineta-weapon-infusion-L5.json', apri: 'modaleClasse', classe: 'Cineticista', radice: '.modal-overlay' },
  { nome: 'modale-strega',     fix: 'D-strega-famiglio-L5.json',        apri: 'modaleClasse', classe: 'Fattucchiere', radice: '.modal-overlay' },
];
const VIEWPORTS = { desktop: { w: 1440, h: 900, mobile: false }, mobile: { w: 375, h: 812, mobile: true } };

// ---- Argomenti ----
const argv = process.argv.slice(2);
const cmd = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'controlla';
const rest = argv[0] && !argv[0].startsWith('--') ? argv.slice(1) : argv;
const arg = (k) => { const i = rest.indexOf('--' + k); return i >= 0 ? rest[i + 1] : undefined; };
const OUT = path.resolve(process.env.QA_OUT_DIR || path.join(os.tmpdir(), 'pf2e-lingua'));
const BASELINE = path.resolve(arg('baseline') || BASELINE_DEFAULT);
const solo = arg('solo')?.split(',').map((s) => s.trim()).filter(Boolean);
const soloVp = arg('vp') || 'desktop';
if (soloVp === 'mobile') SCHERMATE.push(...SCHERMATE_TELEFONO);
const usage = () => {
  console.error('Uso:\n  node scripts/qa/lingua.mjs [controlla] [--solo a,b] [--vp desktop|mobile] [--baseline file]\n  node scripts/qa/lingua.mjs aggiorna-baseline [--solo a,b] [--vp desktop|mobile]\nSchermate: ' + SCHERMATE.map((s) => s.nome).join(', '));
  process.exit(2);
};
if (!['controlla', 'aggiorna-baseline'].includes(cmd)) usage();
if (!VIEWPORTS[soloVp]) usage();
if (solo) { const ignote = solo.filter((n) => !SCHERMATE.some((s) => s.nome === n)); if (ignote.length) { console.error('Schermate sconosciute: ' + ignote.join(', ')); usage(); } }
const selezionate = SCHERMATE.filter((s) => !solo || solo.includes(s.nome));

const work = path.join(OUT, '_work'); fs.mkdirSync(work, { recursive: true });
process.chdir(work); // lib.mjs mette profili e console.log nella cartella corrente
const { launch, ready, seed, sheet, done, PORT } = await import(pathToFileURL(path.join(HERE, 'lib.mjs')).href);
const { analizza, caricaWhitelist } = await import(pathToFileURL(path.join(HERE, 'lingua-regole.mjs')).href);
const BASE = `http://localhost:${PORT}`;
const wl = caricaWhitelist();

// ---- Raccolta nel DOM: lingua-raccolta.mjs (condivisa con lingua-layout.mjs) ----
const { raccogli } = await import(pathToFileURL(path.join(HERE, 'lingua-raccolta.mjs')).href);

const clickTab = async (page, re) => { await page.locator('button', { hasText: re }).first().click({ timeout: 8000 }); await page.waitForTimeout(700); };

// Aperture (portano la schermata nello stato da analizzare). `scheda` = funzione che raccoglie anche gli stati interni (tab dei modali).
const APRI = {
  async selettoreTalenti(page) {
    await page.locator('.choice-content, button.mobile-build-choice').filter({ hasText: voce(['builder.classFeat', 'builder.generalFeat']) }).first().click({ timeout: 8000 });
    await page.locator('.modal-overlay .browser-item').first().waitFor({ timeout: 8000 });
    await page.waitForTimeout(600);
  },
  async dettaglioOggetto(page) {
    await page.evaluate(() => { const s = [...document.querySelectorAll('span')].find((x) => /^Scudo di Drago$|^Giacca del Posatoio$/i.test(x.innerText || '') && x.children.length === 0); if (!s) throw new Error('nessun oggetto'); s.click(); });
    await page.locator('.modal-overlay, .detail-modal').first().waitFor({ timeout: 8000 });
    await page.waitForTimeout(600);
  },
  async riposo(page) {
    await page.getByRole('button', { name: /Riposo/i }).first().click({ timeout: 8000 });
    await page.locator('.rest-modal-container').waitFor({ timeout: 8000 });
    await page.waitForTimeout(600);
  },
  async modaleClasse(page, s, V) {
    if (V.mobile) await page.locator('.mobile-primary-button').first().click({ timeout: 8000 });
    else await page.locator('.character-class[role=button]').first().click({ timeout: 8000 });
    await page.locator('.modal-overlay').first().waitFor({ timeout: 8000 });
    await page.waitForTimeout(800);
    // Se la scheda ha più modali di classe compare l'elenco: sceglie quello della classe.
    const scelta = page.locator('.modal-overlay .modal-content button.btn-primary', { hasText: s.classe });
    if (await scelta.count()) { await scelta.first().click(); await page.waitForTimeout(800); }
  },
};

/** Raccoglie le voci della schermata; per i modali con tab scorre tutte le tab e unisce le voci. */
async function raccogliSchermata(page, s) {
  const tutte = new Map();
  const aggiungi = (voci) => { for (const v of voci) tutte.set(`${v.k}|${v.t}|${v.s}`, v); };
  aggiungi(await raccogli(page, s.radice));
  if (s.apri === 'modaleClasse') {
    const tabSel = '.modal-overlay [class$="-tabs"] button, .modal-overlay [role=tab]';
    const n = await page.locator(tabSel).count();
    for (let i = 0; i < n; i++) {
      try { await page.locator(tabSel).nth(i).click({ timeout: 5000 }); await page.waitForTimeout(500); } catch { continue; }
      aggiungi(await raccogli(page, s.radice));
    }
  }
  return [...tutte.values()];
}

// ---- Esecuzione ----
const V = VIEWPORTS[soloVp];
const risultato = { vp: soloVp, larghezza: V.w, schermate: {} };
const errori = [];
const { ctx, page, logs } = await launch({ mobile: V.mobile, profile: `lingua-${soloVp}`, fresh: true });
try {
  await page.setViewportSize({ width: V.w, height: V.h });
  await ready(page, BASE);
  const ids = {};
  for (const f of [...new Set(selezionate.map((s) => s.fix).filter(Boolean))]) ids[f] = (await seed(page, FIX(f)))[0];
  for (const s of selezionate) {
    const nome = `${s.nome}@${V.w}`;
    try {
      if (V.mobile && s.fix) await preparaTelefono(page, s.nuova);
      if (s.fix) await sheet(page, ids[s.fix]); else await ready(page, BASE + s.url);
      if (s.tab?.[V.mobile ? 'm' : 'd']) await clickTab(page, s.tab[V.mobile ? 'm' : 'd']);
      if (s.nuova) {
        await s.apri(page);
        await page.locator(s.attendi).first().waitFor({ timeout: 20000 });
      } else if (s.apri) await APRI[s.apri](page, s, V);
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(500);
      const voci = await raccogliSchermata(page, s);
      risultato.schermate[nome] = { voci };
    } catch (e) {
      errori.push(`${nome}: ${String(e.message).split('\n')[0].slice(0, 140)}`);
      try { await page.keyboard.press('Escape'); } catch {}
    }
  }
} finally { await done(ctx, logs, 'lingua-' + soloVp); }

// ---- Analisi ----
const ordina = (a, b) => (a.t < b.t ? -1 : a.t > b.t ? 1 : a.k < b.k ? -1 : a.k > b.k ? 1 : a.s < b.s ? -1 : a.s > b.s ? 1 : 0);
const trovate = {}; // schermata -> Map(chiave -> voce di baseline)
for (const [nome, sc] of Object.entries(risultato.schermate)) {
  sc.voci.sort(ordina);
  sc.conteggio = sc.voci.length;
  sc.uniche = new Set(sc.voci.map((v) => v.t)).size;
  const m = new Map();
  for (const v of sc.voci) {
    for (const r of analizza(v.t, wl)) {
      const chiave = `${r.regola}|${v.t}`;
      if (!m.has(chiave)) m.set(chiave, { regola: r.regola, testo: v.t, dettaglio: r.dettaglio, attributo: v.k, selettore: v.s });
    }
  }
  trovate[nome] = m;
  sc.violazioni = [...m.values()];
}
fs.mkdirSync(path.join(OUT, 'lingua'), { recursive: true });
const fileOut = path.join(OUT, 'lingua', `${soloVp}.json`);
fs.writeFileSync(fileOut, JSON.stringify(risultato, null, 1));

// ---- Baseline e ratchet ----
const leggiBaseline = () => { try { return JSON.parse(fs.readFileSync(BASELINE, 'utf8')); } catch { return { descrizione: '', voci: {} }; } };
const ordinaVoci = (arr) => arr.sort((a, b) => (a.regola + a.testo < b.regola + b.testo ? -1 : 1));
const base = leggiBaseline();
let nuove = 0, risolte = 0;
const righe = [];
for (const nome of Object.keys(risultato.schermate).sort()) {
  const sc = risultato.schermate[nome];
  const inBase = new Map((base.voci?.[nome] || []).map((v) => [`${v.regola}|${v.testo}`, v]));
  const chiavi = trovate[nome];
  const nuoveQui = [...chiavi.entries()].filter(([k]) => !inBase.has(k)).map(([, v]) => v);
  const risolteQui = [...inBase.keys()].filter((k) => !chiavi.has(k));
  nuove += nuoveQui.length; risolte += risolteQui.length;
  righe.push(`${nome.padEnd(28)} ${String(sc.conteggio).padStart(5)} stringhe (${sc.uniche} uniche), ${chiavi.size} violazioni (${nuoveQui.length} nuove, ${risolteQui.length} risolte)`);
  for (const v of nuoveQui) righe.push(`  NUOVA [${v.regola}] "${v.testo}" (${v.dettaglio}) in ${v.attributo} @ ${v.selettore}`);
}
for (const e of errori) righe.push(`NON APERTA: ${e}`);

if (cmd === 'aggiorna-baseline') {
  const voci = { ...(base.voci || {}) };
  // Le schermate selezionate si riscrivono per intero (anche quelle non aperte restano come erano).
  for (const nome of Object.keys(risultato.schermate)) voci[nome] = ordinaVoci([...trovate[nome].values()].map((v) => ({ regola: v.regola, testo: v.testo, dettaglio: v.dettaglio, selettore: `${v.attributo} @ ${v.selettore}` })));
  const ordinato = Object.fromEntries(Object.keys(voci).sort().map((k) => [k, voci[k]]));
  const out = {
    descrizione: 'Baseline del controllo di lingua nel DOM (scripts/qa/lingua.mjs). Ogni voce è una stringa inglese o grezza oggi presente a schermo in italiano (bug candidato, non ancora corretto). Il controllo fallisce se compare una voce non elencata qui; quando una voce viene corretta, riesegui `npm run qa:lingua -- aggiorna-baseline` per toglierla.',
    voci: ordinato,
  };
  fs.mkdirSync(path.dirname(BASELINE), { recursive: true });
  fs.writeFileSync(BASELINE, JSON.stringify(out, null, 1) + '\n');
  console.log(righe.join('\n'));
  console.log(`\nBaseline scritta: ${BASELINE} (${Object.values(ordinato).reduce((n, a) => n + a.length, 0)} voci in ${Object.keys(ordinato).length} schermate).`);
  process.exit(errori.length ? 1 : 0);
}

console.log(righe.join('\n'));
console.log(`\n${Object.keys(risultato.schermate).length} schermate analizzate, ${nuove} violazioni nuove, ${risolte} risolte rispetto alla baseline (${path.relative(ROOT, BASELINE)}). Dettaglio: ${fileOut}`);
if (risolte > 0 && nuove === 0) console.log('Alcune voci della baseline non compaiono più: `aggiorna-baseline` le toglie.');
process.exit(nuove > 0 || errori.length > 0 ? 1 : 0);
