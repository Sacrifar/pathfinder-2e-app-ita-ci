// Parte browser del bench di avvio (`npm run bench:avvio -- --browser`): build di produzione servita da `vite preview` su una porta
// libera, un solo Chromium (Playwright fuori dal repo: QA_PLAYWRIGHT_DIR, vedi docs/QA-PLAYBOOK.md), server fermato in `finally`.
// Misura per scenario e per profilo (desktop 1440x900, mobile 375x812 con CPU 4x): FCP, tempo fino alla scheda visibile (testo del
// personaggio presente e niente "Caricamento"), long task. Mediana di `runs` corse a contesto nuovo (la prima e' scartata).
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const round = (n) => Math.round(n);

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
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`il server di preview non risponde su ${url}`);
}

function killTree(child) {
  if (!child || child.exitCode !== null) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else child.kill('SIGTERM');
}

// Iniettato nella pagina prima di ogni script: raccoglie FCP, long task e il momento in cui compare il testo atteso.
const initScript = () => {
  window.__m = { fcp: null, ready: null, longtasks: [], longtaskStarts: [] };
  try {
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__m.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__m.longtasks.push(e.duration); window.__m.longtaskStarts.push(e.startTime); } }).observe({ type: 'longtask', buffered: true });
  } catch { /* osservatori non disponibili */ }
  window.__stamp = (needle) => {
    const check = () => {
      if (window.__m.ready !== null) return;
      const t = document.body ? document.body.innerText : '';
      const ok = needle ? (t.includes(needle) && !/Caricamento|Loading/.test(t)) : t.trim().length > 40;
      if (ok) window.__m.ready = performance.now();
    };
    new MutationObserver(check).observe(document, { subtree: true, childList: true, characterData: true });
    const iv = setInterval(() => { check(); if (window.__m.ready !== null) clearInterval(iv); }, 25);
  };
};

/**
 * @param {{root: string, runs?: number, skipBuild?: boolean, log?: (m: string) => void}} opts
 * @returns {Promise<Array<Record<string, unknown>>>} una riga per profilo x scenario
 */
export async function runBrowserBench({ root, runs = 3, skipBuild = false, only, log = console.log }) {
  const viteBin = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!skipBuild) {
    for (const [label, args] of [['generate:creature-index', [path.join(root, 'scripts', 'generate-creature-index.mjs')]], ['vite build', [viteBin, 'build']]]) {
      log(`[bench] ${label}...`);
      const r = spawnSync(process.execPath, args, { cwd: root, stdio: 'ignore' });
      if (r.status !== 0) throw new Error(`${label} fallito (codice ${r.status}); lancia prima npm run generate:pf2e-data`);
    }
  } else if (!fs.existsSync(path.join(root, 'dist', 'index.html'))) {
    throw new Error('--skip-build ma dist/index.html non esiste');
  }

  const port = await freePort();
  process.env.QA_PORT = String(port); // pw.mjs lo legge all'import
  const { chromium, CHROMIUM_EXE, BASE } = await import(new URL('../qa/pw.mjs', import.meta.url).href);

  const fixDir = path.join(root, 'scripts', 'qa', 'fixtures');
  const j = JSON.parse(fs.readFileSync(path.join(fixDir, 'utente-taren-voss-kineticist-L5.json'), 'utf8'));
  const taren = Array.isArray(j) ? j[0] : j;
  const taren20 = { ...taren, id: 'taren-l20-bench', level: 20 };
  // `lang`: lingua salvata (`pf2e-language`). Gli scenari storici erano GIA' in italiano (l'init script la impostava a `it` se
  // assente): ora e' esplicita. `home / (nessun PG)` = «home in italiano» (il nome resta per confrontare con le corse vecchie);
  // lotto 3 della fase 8 aggiunge la home in inglese, per vedere quanto costa la lingua.
  const scenarios = [
    { name: 'home / (nessun PG)', url: '/', chars: [], lang: 'it' },
    { name: 'home in inglese (nessun PG)', url: '/', chars: [], lang: 'en' },
    // Controllo nella stessa corsa: con `saveData` la home non fa il prefetch (utile a separare il rumore della macchina)
    { name: 'home it senza prefetch (saveData)', url: '/', chars: [], lang: 'it', saveData: true },
    { name: 'scheda Taren L5', url: `/sheet/${taren.id}`, chars: [taren], wait: taren.name, lang: 'it' },
    { name: 'scheda Taren L20 (livello alzato)', url: `/sheet/${taren20.id}`, chars: [taren20], wait: taren20.name, lang: 'it' },
  ];
  const profiles = [
    { name: 'desktop', viewport: { width: 1440, height: 900 }, mobile: false, cpu: 1 },
    { name: 'mobile CPU 4x', viewport: { width: 375, height: 812 }, mobile: true, cpu: 4 },
  ];

  let preview;
  let browser;
  const rows = [];
  try {
    log(`[bench] vite preview su ${BASE}`);
    preview = spawn(process.execPath, [viteBin, 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
    await waitForHttp(`${BASE}/`, 60000);
    browser = await chromium.launch({ ...(CHROMIUM_EXE ? { executablePath: CHROMIUM_EXE } : {}), headless: true });
    for (const profile of profiles) {
      for (const sc of scenarios.filter((s) => !only || s.name.includes(only))) {
        const per = [];
        for (let run = 0; run < runs + 1; run++) {
          const ctx = await browser.newContext({ viewport: profile.viewport, isMobile: profile.mobile, hasTouch: profile.mobile, locale: 'it-IT' });
          try {
            await ctx.addInitScript(initScript);
            await ctx.addInitScript(({ chars, wait, lang, saveData }) => {
              try {
                localStorage.setItem('pf2e-language', lang);
                if (chars.length) localStorage.setItem('pf2e-characters', JSON.stringify(chars));
              } catch { /* storage non disponibile */ }
              if (saveData) Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true });
              window.__stamp(wait || null);
            }, { chars: sc.chars, wait: sc.wait, lang: sc.lang, saveData: !!sc.saveData });
            const page = await ctx.newPage();
            // Richieste ai chunk pesanti: dati (`pf2e-core-data`) e traduzioni di contenuto (`*.it-*.js`), con i byte (content-length)
            const net = { dataReq: 0, itReq: 0, dataAt: null, itAt: null };
            const t0 = Date.now();
            page.on('request', (rq) => {
              const u = rq.url();
              if (u.includes('/pf2e-core-data')) { net.dataReq++; net.dataAt ??= Date.now() - t0; }
              else if (/\/(feats|spells|equipment|equipment-combat|actions|conditions|backgrounds)\.it-[^/]*\.js/.test(u)) { net.itReq++; net.itAt ??= Date.now() - t0; }
            });
            // Niente rete esterna (font, Firebase): si misura il nostro bundle
            await page.route((u) => !u.href.startsWith(BASE), (r) => (r.request().url().includes('fonts.googleapis.com') ? r.fulfill({ status: 200, contentType: 'text/css', body: '' }) : r.abort()));
            if (profile.cpu > 1) {
              const cdp = await ctx.newCDPSession(page);
              await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
            }
            await page.goto(BASE + sc.url, { waitUntil: 'load', timeout: 180000 });
            await page.waitForFunction(() => window.__m && window.__m.ready !== null, null, { timeout: 180000, polling: 100 });
            await page.waitForTimeout(2000); // lascia scorrere i task differiti
            per.push({
              ...(await page.evaluate(() => ({ fcp: window.__m.fcp, ready: window.__m.ready, lt: window.__m.longtasks, ltStart: window.__m.longtaskStarts }))),
              net,
            });
          } finally {
            await ctx.close();
          }
        }
        const use = per.slice(1); // la prima corsa scalda server e Chromium
        const row = {
          profile: profile.name, scenario: sc.name, runs: use.length,
          fcpMs: round(median(use.map((x) => x.fcp ?? 0))),
          readyMs: round(median(use.map((x) => x.ready))),
          longTaskCount: median(use.map((x) => x.lt.length)),
          longTaskTotalMs: round(median(use.map((x) => x.lt.reduce((a, b) => a + b, 0)))),
          // Long task iniziati PRIMA della «pronta» (il prefetch a idle della home ne aggiunge dopo, non nel percorso dell'utente)
          longTaskBeforeReadyCount: median(use.map((x) => x.lt.filter((_, i) => x.ltStart[i] <= x.ready).length)),
          longTaskBeforeReadyMs: round(median(use.map((x) => x.lt.reduce((a, d, i) => a + (x.ltStart[i] <= x.ready ? d : 0), 0)))),
          // Richieste di rete ai chunk dati e alle traduzioni `*.it` nell'intera corsa (~2 s dopo la «pronta»)
          dataRequests: median(use.map((x) => x.net.dataReq)),
          itChunkRequests: median(use.map((x) => x.net.itReq)),
        };
        rows.push(row);
        log(`[bench] ${profile.name} | ${sc.name}: FCP ${row.fcpMs} ms, pronta ${row.readyMs} ms, long task ${row.longTaskCount} (${row.longTaskTotalMs} ms; prima della pronta ${row.longTaskBeforeReadyCount}, ${row.longTaskBeforeReadyMs} ms), richieste dati ${row.dataRequests}, chunk it ${row.itChunkRequests}`);
      }
    }
  } finally {
    if (browser) await browser.close().catch(() => {});
    killTree(preview);
  }
  return rows;
}
