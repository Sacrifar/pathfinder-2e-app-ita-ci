// Smoke del build di produzione (audit L8 / K3, bug B263: schermata bianca in produzione per un ciclo di import che i test non vedono).
// Fa `vite build`, avvia `vite preview` su una porta libera, apre con Chromium (Playwright) `/`, `/characters`, `/browse` e una scheda
// seminata in localStorage, ed esce con codice 1 se una pagina resta bianca, lancia un pageerror, scrive errori in console, o se
// compare un warning di React "same key" / "Maximum update depth" (e simili).
//
// Uso (dalla radice del repo):
//   QA_PLAYWRIGHT_DIR=<cartella con node_modules/playwright> npm run smoke:build
// Playwright NON e' nel repo: vedi docs/QA-PLAYBOOK.md ("Smoke del build") per l'installazione fuori dal repo.
// Opzioni:
//   --skip-build   riusa dist/ gia' costruito (salta anche generate:pf2e-data)
//   --react-dev    costruisce con NODE_ENV=development in <tmp>/pf2e-smoke-dev (stesso chunking, ma React in modalita' sviluppo):
//                  solo cosi' compaiono i warning di React sulle chiavi duplicate, che il build di produzione non emette
//   --port N       porta di preview (default: una libera)
// Variabili: QA_PLAYWRIGHT_DIR, QA_CHROMIUM_EXE (vedi scripts/qa/pw.mjs).
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const SKIP_BUILD = flag('--skip-build');
const REACT_DEV = flag('--react-dev');
// La variante --react-dev esce in una cartella temporanea fuori dal repo (dist-smoke-dev non e' in .gitignore).
const OUT_DIR = REACT_DEV ? path.join(os.tmpdir(), 'pf2e-smoke-dev') : 'dist';
const SEED_FIXTURE = path.join(ROOT, 'scripts', 'qa', 'fixtures', 'A-guerriero-hardlight-buckler-L6.json');
const VITE_BIN = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');

// Warning di React che indicano un difetto vero (chiavi duplicate, rerender infinito, setState durante il render).
const FATAL_WARNING = /same key|two children with the same key|Maximum update depth|Cannot update a component .* while rendering|Each child in a list should have a unique/i;
// Errori di console attesi e innocui (rete esterna non raggiungibile in un ambiente isolato). Ogni voce deve avere un motivo.
const IGNORED_CONSOLE = [
  { re: /Failed to load resource.*(fonts\.g|firebase|googleapis|gstatic)/i, why: 'risorse esterne (font, Firebase) non raggiungibili offline' },
];

const t0 = Date.now();
const log = (msg) => console.log(`[smoke ${((Date.now() - t0) / 1000).toFixed(0)}s] ${msg}`);

function run(label, cmdArgs, env = {}) {
  log(`${label}...`);
  const r = spawnSync(process.execPath, cmdArgs, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) throw new Error(`${label} fallito (codice ${r.status})`);
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => { const { port } = srv.address(); srv.close(() => resolve(port)); });
  });
}

async function waitForHttp(url, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { const res = await fetch(url); if (res.ok) return; } catch { /* non ancora su */ }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error(`il server di preview non risponde su ${url}`);
}

function killTree(child) {
  if (!child || child.exitCode !== null) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else child.kill('SIGTERM');
}

async function checkPage(context, base, route) {
  const page = await context.newPage();
  const problems = [];
  const notes = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${String(e).slice(0, 300)}`));
  page.on('console', (m) => {
    const text = m.text().slice(0, 300);
    if (m.type() === 'error') {
      const ignored = IGNORED_CONSOLE.find(({ re }) => re.test(text));
      if (ignored) notes.push(`ignorato (${ignored.why}): ${text}`);
      else problems.push(`console.error: ${text}`);
    } else if (m.type() === 'warning') {
      if (FATAL_WARNING.test(text)) problems.push(`console.warning: ${text}`);
      else notes.push(`warning: ${text}`);
    }
  });
  page.on('response', (res) => {
    if (res.url().startsWith(base) && res.status() >= 400) problems.push(`HTTP ${res.status()} su ${res.url().replace(base, '')}`);
  });
  try {
    await page.goto(`${base}${route}`, { waitUntil: 'load', timeout: 120000 });
    try {
      await page.waitForFunction(() => {
        const t = document.body.innerText;
        return t.trim().length > 40 && !/Caricamento|Loading/.test(t);
      }, null, { timeout: 40000 });
    } catch {
      // resta il controllo "pagina bianca" qui sotto
    }
    await page.waitForTimeout(2500); // lascia scattare gli effetti e i lazy chunk
    const state = await page.evaluate(() => ({
      textLength: document.body.innerText.trim().length,
      rootChildren: document.getElementById('root')?.childElementCount ?? -1,
      sample: document.body.innerText.trim().slice(0, 80).replace(/\s+/g, ' '),
    }));
    if (state.rootChildren <= 0 || state.textLength < 40) problems.push(`pagina bianca: #root con ${state.rootChildren} figli, ${state.textLength} caratteri di testo`);
    return { route, problems: [...new Set(problems)], notes: [...new Set(notes)], sample: state.sample };
  } finally {
    await page.close();
  }
}

async function main() {
  if (!SKIP_BUILD) {
    run('generate:pf2e-data', [path.join(ROOT, 'scripts', 'generate-pf2e-data.mjs')]);
    run('generate:creature-index', [path.join(ROOT, 'scripts', 'generate-creature-index.mjs')]);
    run(`vite build -> ${OUT_DIR}`, [VITE_BIN, 'build', '--outDir', OUT_DIR, '--emptyOutDir'], REACT_DEV ? { NODE_ENV: 'development' } : {});
  } else if (!fs.existsSync(path.join(ROOT, OUT_DIR, 'index.html'))) {
    throw new Error(`--skip-build ma ${path.join(OUT_DIR, 'index.html')} non esiste`);
  }
  // Asset duplicati / ammo / temi dice-box in OUT_DIR (stesso controllo della CI), anche con --skip-build e --react-dev.
  run(`check-dist-assets ${OUT_DIR}`, [path.join(ROOT, 'scripts', 'check-dist-assets.mjs'), OUT_DIR]);

  const portArg = args.indexOf('--port');
  const port = portArg >= 0 ? Number(args[portArg + 1]) : await freePort();
  process.env.QA_PORT = String(port); // pw.mjs lo legge all'import
  const { chromium, CHROMIUM_EXE, BASE } = await import('./qa/pw.mjs');

  const seed = JSON.parse(fs.readFileSync(SEED_FIXTURE, 'utf8'));
  const routes = [
    { route: '/' },
    { route: '/characters' },
    { route: '/browse' },
    { route: `/sheet/${seed.id}` },
  ];

  let preview;
  let browser;
  const results = [];
  try {
    log(`vite preview su ${BASE}`);
    preview = spawn(process.execPath, [VITE_BIN, 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1', '--outDir', OUT_DIR], { cwd: ROOT, stdio: 'ignore' });
    await waitForHttp(`${BASE}/`, 60000);
    browser = await chromium.launch({ ...(CHROMIUM_EXE ? { executablePath: CHROMIUM_EXE } : {}), headless: true });
    const context = await browser.newContext({ locale: 'it-IT', viewport: { width: 1280, height: 800 } });
    // Lingua italiana e personaggio seminato prima di ogni pagina (cosi' anche /characters mostra una scheda).
    await context.addInitScript((character) => {
      try {
        if (!localStorage.getItem('pf2e-language')) localStorage.setItem('pf2e-language', 'it');
        if (!localStorage.getItem('pf2e-characters')) localStorage.setItem('pf2e-characters', JSON.stringify([character]));
      } catch { /* storage non disponibile */ }
    }, seed);
    for (const r of routes) {
      log(`apro ${r.route}`);
      results.push(await checkPage(context, BASE, r.route, r));
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    killTree(preview);
  }

  let failed = 0;
  console.log('\n=== Smoke del build ===');
  for (const r of results) {
    const ok = r.problems.length === 0;
    if (!ok) failed++;
    console.log(`${ok ? 'OK  ' : 'ROSSO'} ${r.route}  [${r.sample}]`);
    for (const p of r.problems) console.log(`      - ${p}`);
    // Note (non fatali): raggruppate per forma (numeri -> N) e limitate, perche' con React in sviluppo i validatori dati ne scrivono centinaia.
    const groups = new Map();
    for (const n of r.notes) { const k = n.replace(/\d+/g, 'N').slice(0, 90); groups.set(k, (groups.get(k) ?? 0) + 1); }
    const top = [...groups.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    for (const [k, count] of top) console.log(`      . (${count}x) ${k}`);
    if (groups.size > top.length) console.log(`      . ... altre ${groups.size - top.length} forme di note non fatali`);
  }
  console.log(`\n${failed === 0 ? 'VERDE' : 'ROSSO'}: ${results.length - failed}/${results.length} pagine pulite, ${((Date.now() - t0) / 1000).toFixed(0)} s${REACT_DEV ? ' (React in modalita sviluppo)' : ''}`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main().catch((err) => {
  console.error(`\nROSSO: smoke interrotto: ${err.message}`);
  process.exitCode = 1;
});
