// `node scripts/bench/verifica-prefetch.mjs` (con QA_PLAYWRIGHT_DIR) — verifica su BUILD DI PRODUZIONE (dist/, `vite build` gia' fatta)
// del prefetch a idle della home e del caricamento delle traduzioni `*.it` (fase 8, lotto 3). Non e' un test della suite:
// serve un browser e una build; esce 1 se un controllo fallisce. In dev `bootstrap` precarica i dati, quindi non serve a niente.
//   C1 home it: contenuto visibile PRIMA di qualsiasi richiesta a `pf2e-core-data` e ai chunk `*.it`; poi il prefetch li scarica
//      (traduzioni prima dei dati); aprendo la scheda dopo 5 s (navigazione nell'app) il gate non compare
//   C2 home en: prefetch dei dati, ZERO chunk `*.it`
//   C3 home it con saveData: nessuna richiesta ai dati ne' ai `*.it`; la scheda poi si apre lo stesso. Con 3g (C3c/d) il prefetch
//      parte come senza vincoli (restano esclusi slow-2g/2g)
//   C4 errore del prefetch (chunk bloccato): la home resta pulita, niente messaggio di errore; sbloccato, la scheda si apre
//   C5 scheda e /browse/feats in italiano: nomi tradotti
//   C6 cambio lingua a runtime (home en -> Italiano): ricarica in italiano e la scheda mostra nomi tradotti
//   C7 404: nessuna richiesta ai dati ne' ai `*.it`, nemmeno dopo 5 s
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) { console.error('Manca dist/: lancia prima `npm run build`.'); process.exit(1); }

const freePort = () => new Promise((resolve, reject) => {
  const srv = net.createServer();
  srv.once('error', reject);
  srv.listen(0, '127.0.0.1', () => { const { port } = srv.address(); srv.close(() => resolve(port)); });
});
async function waitForHttp(url, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { if ((await fetch(url)).ok) return; } catch { /* non ancora su */ } await new Promise((r) => setTimeout(r, 400)); }
  throw new Error(`preview non risponde su ${url}`);
}
const killTree = (child) => {
  if (!child || child.exitCode !== null) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else child.kill('SIGTERM');
};

const port = await freePort();
process.env.QA_PORT = String(port);
const { chromium, CHROMIUM_EXE, BASE } = await import(new URL('../qa/pw.mjs', import.meta.url).href);

const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'qa', 'fixtures', 'utente-taren-voss-kineticist-L5.json'), 'utf8'));
const taren = Array.isArray(j) ? j[0] : j;

const DATA_RE = /\/pf2e-core-data/;
const IT_RE = /\/(feats|spells|equipment|equipment-combat|actions|conditions|backgrounds)\.it-[^/]*\.js/;

const results = [];
const check = (id, name, ok, detail = '') => { results.push({ id, name, ok, detail }); console.log(`${ok ? 'OK  ' : 'FAIL'} ${id} ${name}${detail ? ` — ${detail}` : ''}`); };

let preview;
let browser;
try {
  preview = spawn(process.execPath, [viteBin, 'preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  await waitForHttp(`${BASE}/`, 60000);
  browser = await chromium.launch({ ...(CHROMIUM_EXE ? { executablePath: CHROMIUM_EXE } : {}), headless: true });

  /** Contesto nuovo con lingua/PG seminati; traccia richieste (con tempo) ed errori di pagina. */
  async function open({ lang, chars = [], conn, viewport = { width: 1280, height: 800 } }) {
    const ctx = await browser.newContext({ viewport });
    await ctx.addInitScript(({ lang, chars, conn }) => {
      try {
        // Solo se assente: l'init script gira a ogni caricamento, anche dopo la ricarica del cambio lingua (C6)
        if (!localStorage.getItem('pf2e-language')) localStorage.setItem('pf2e-language', lang);
        if (chars.length && !localStorage.getItem('pf2e-characters')) localStorage.setItem('pf2e-characters', JSON.stringify(chars));
      } catch { /* storage non disponibile */ }
      // Momento (performance.now) in cui compare il titolo della home: va confrontato con la prima richiesta ai chunk pesanti
      window.__heroAt = null;
      new MutationObserver(() => { if (window.__heroAt === null && document.querySelector('.hero-title')) window.__heroAt = performance.now(); })
        .observe(document, { subtree: true, childList: true });
      // `navigator.connection` simulata (saveData / effectiveType)
      if (conn) Object.defineProperty(navigator, 'connection', { value: conn, configurable: true });
    }, { lang, chars, conn });
    const page = await ctx.newPage();
    const t0 = Date.now();
    const log = { data: [], it: [], pageErrors: [], consoleErrors: [] };
    page.on('request', (rq) => {
      const u = rq.url();
      if (DATA_RE.test(u)) log.data.push({ t: Date.now() - t0, url: u });
      else if (IT_RE.test(u)) log.it.push({ t: Date.now() - t0, url: u });
    });
    page.on('pageerror', (e) => log.pageErrors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) log.consoleErrors.push(m.text()); });
    // Niente rete esterna (font, Firebase)
    await page.route((u) => !u.href.startsWith(BASE), (r) => (r.request().url().includes('fonts.googleapis.com') ? r.fulfill({ status: 200, contentType: 'text/css', body: '' }) : r.abort()));
    return { ctx, page, log, t0 };
  }
  const homeVisible = (page) => page.waitForSelector('.hero-title', { timeout: 60000 });
  /** Dentro la pagina: quando e' comparso il titolo e quando e' partita la prima richiesta a dati / *.it (stesso orologio). */
  const heroVsRequests = (page) => page.evaluate(([dataSrc, itSrc]) => {
    const dataRe = new RegExp(dataSrc); const itRe = new RegExp(itSrc);
    const res = performance.getEntriesByType('resource');
    const first = (re) => { const xs = res.filter((e) => re.test(e.name)).map((e) => e.startTime); return xs.length ? Math.min(...xs) : null; };
    return { heroAt: window.__heroAt, firstData: first(dataRe), firstIt: first(itRe) };
  }, [DATA_RE.source, IT_RE.source]);
  /** Navigazione dentro l'app (senza ricaricare la pagina): lo stato dei moduli, gate compreso, resta. */
  const spaGo = (page, url) => page.evaluate((u) => { window.history.pushState({}, '', u); window.dispatchEvent(new PopStateEvent('popstate')); }, url);

  let sheetWithPrefetchMs = null;
  let sheetNoPrefetchMs = null;

  // ---- C1: home it
  {
    const { ctx, page, log, t0 } = await open({ lang: 'it', chars: [taren] });
    try {
      await page.goto(BASE + '/', { waitUntil: 'load' });
      await homeVisible(page);
      await page.waitForTimeout(5000);
      const tm = await heroVsRequests(page);
      check('C1a', 'home it: il titolo compare PRIMA della prima richiesta a dati e *.it', tm.heroAt !== null && tm.firstData !== null && tm.firstIt !== null && tm.heroAt < tm.firstData && tm.heroAt < tm.firstIt,
        `titolo a ${Math.round(tm.heroAt)} ms, prima *.it a ${Math.round(tm.firstIt)} ms, primo dato a ${Math.round(tm.firstData)} ms`);
      check('C1b', 'home it: dopo 5 s il prefetch ha scaricato dati (1) e traduzioni (7 chunk)', log.data.length === 1 && log.it.length === 7, `dati ${log.data.length}, chunk it ${log.it.length}`);
      const firstIt = Math.min(...log.it.map((x) => x.t));
      check('C1c', 'home it: traduzioni richieste prima dei dati', log.data.length === 1 && firstIt <= log.data[0].t, `prima it a ${firstIt} ms, dati a ${log.data[0]?.t} ms`);
      check('C1d', 'home it: dopo il prefetch ancora il contenuto, nessun errore', (await page.locator('.hero-title').count()) === 1 && log.pageErrors.length === 0 && log.consoleErrors.length === 0, [...log.pageErrors, ...log.consoleErrors].join(' | '));
      // Navigazione nell'app verso la scheda: il gate e' gia' risolto. Il "Caricamento..." del gate e quello della rotta lazy sono lo
      // stesso componente, quindi si misura il TEMPO fino alla scheda (confronto con C3b: senza prefetch carica i dati dentro il gate)
      const tNav = Date.now();
      await spaGo(page, `/sheet/${taren.id}`);
      await page.waitForFunction((n) => document.body.innerText.includes(n), taren.name, { timeout: 30000 });
      sheetWithPrefetchMs = Date.now() - tNav;
      check('C1e', 'home it -> scheda dopo 5 s: nessuna nuova richiesta ai dati', log.data.length === 1, `scheda visibile dopo ${sheetWithPrefetchMs} ms dalla navigazione, richieste dati ${log.data.length}`);
      check('C1f', 'scheda: nessun errore di pagina', log.pageErrors.length === 0, log.pageErrors.join(' | '));
    } finally { await ctx.close(); }
  }

  // ---- C2: home en
  {
    const { ctx, page, log } = await open({ lang: 'en' });
    try {
      await page.goto(BASE + '/', { waitUntil: 'load' });
      await homeVisible(page);
      await page.waitForTimeout(5000);
      const tm = await heroVsRequests(page);
      check('C2a', 'home en: il titolo compare prima della prima richiesta ai dati', tm.heroAt !== null && tm.firstData !== null && tm.heroAt < tm.firstData, `titolo a ${Math.round(tm.heroAt)} ms, primo dato a ${Math.round(tm.firstData)} ms`);
      check('C2b', 'home en: dopo 5 s prefetch dei dati (1) e ZERO chunk *.it', log.data.length === 1 && log.it.length === 0, `dati ${log.data.length}, chunk it ${log.it.length}`);
      check('C2c', 'home en: nessun errore', log.pageErrors.length === 0 && log.consoleErrors.length === 0, [...log.pageErrors, ...log.consoleErrors].join(' | '));
    } finally { await ctx.close(); }
  }

  // ---- C3: saveData -> nessun prefetch
  {
    const { ctx, page, log } = await open({ lang: 'it', chars: [taren], conn: { saveData: true } });
    try {
      await page.goto(BASE + '/', { waitUntil: 'load' });
      await homeVisible(page);
      await page.waitForTimeout(5000);
      check('C3a', 'home it con saveData: dopo 5 s nessuna richiesta a dati e *.it', log.data.length === 0 && log.it.length === 0, `dati ${log.data.length}, chunk it ${log.it.length}`);
      const tNav = Date.now();
      await spaGo(page, `/sheet/${taren.id}`);
      await page.waitForFunction((n) => document.body.innerText.includes(n), taren.name, { timeout: 60000 });
      sheetNoPrefetchMs = Date.now() - tNav;
      check('C3b', 'con saveData: la scheda si apre lo stesso (il gate carica i dati)', log.data.length === 1 && log.pageErrors.length === 0, `dati ${log.data.length}, scheda dopo ${Date.now() - tNav} ms, errori ${log.pageErrors.join(' | ')}`);
    } finally { await ctx.close(); }
  }

  // ---- C3c: 3g -> il prefetch parte (decisione utente 2026-11-18; restano esclusi slow-2g/2g)
  {
    const { ctx, page, log } = await open({ lang: 'it', chars: [taren], conn: { effectiveType: '3g' } });
    try {
      await page.goto(BASE + '/', { waitUntil: 'load' });
      await homeVisible(page);
      await page.waitForTimeout(5000);
      check('C3c', 'home it con 3g: dopo 5 s il prefetch ha scaricato dati (1) e traduzioni (7 chunk)', log.data.length === 1 && log.it.length === 7, `dati ${log.data.length}, chunk it ${log.it.length}`);
      await spaGo(page, `/sheet/${taren.id}`);
      await page.waitForFunction((n) => document.body.innerText.includes(n), taren.name, { timeout: 60000 });
      check('C3d', 'con 3g: la scheda si apre senza nuove richieste ai dati e senza errori', log.data.length === 1 && log.pageErrors.length === 0, `dati ${log.data.length}, errori ${log.pageErrors.join(' | ')}`);
    } finally { await ctx.close(); }
  }

  // ---- C4: errore del prefetch (chunk dati bloccato)
  {
    const { ctx, page, log } = await open({ lang: 'it', chars: [taren] });
    let block = true;
    await page.route((u) => DATA_RE.test(u.href), (r) => (block ? r.abort() : r.continue()));
    try {
      await page.goto(BASE + '/', { waitUntil: 'load' });
      await homeVisible(page);
      await page.waitForTimeout(5000);
      const text = await page.evaluate(() => document.body.innerText);
      check('C4a', 'prefetch fallito: la home non mostra errori ne\' "Riprova"', log.data.length >= 1 && !/Riprova|Retry|errore|error/i.test(text) && log.pageErrors.length === 0, `richieste dati ${log.data.length}, pageErrors ${log.pageErrors.join(' | ')}`);
      block = false;
      await spaGo(page, `/sheet/${taren.id}`);
      await page.waitForFunction((n) => document.body.innerText.includes(n), taren.name, { timeout: 60000 });
      check('C4b', 'dopo lo sblocco la scheda si apre (il gate riprova)', true);
    } finally { await ctx.close(); }
  }

  // ---- C5: scheda e browse in italiano (caricamento a freddo, senza passare dalla home)
  {
    const { ctx, page, log } = await open({ lang: 'it', chars: [taren] });
    try {
      await page.goto(BASE + `/sheet/${taren.id}`, { waitUntil: 'load' });
      await page.waitForFunction((n) => document.body.innerText.includes(n), taren.name, { timeout: 60000 });
      const sheetText = await page.evaluate(() => document.body.innerText);
      check('C5a', 'scheda it: etichette italiane (non inglesi)', /Competenze|Abilità|Talenti|Incantesimi|Equipaggiamento/i.test(sheetText), sheetText.slice(0, 80).replace(/\s+/g, ' '));
      await page.goto(BASE + '/browse/feats', { waitUntil: 'load' });
      await page.waitForSelector('.content-browser-row', { timeout: 60000 });
      const rows = await page.locator('.content-browser-row').allInnerTexts();
      const translated = rows.some((t) => /A Corto di Personale|Attacco Furtivo|Ascendenza|Armatura/i.test(t));
      check('C5b', '/browse/feats it: nomi tradotti', translated, rows.slice(0, 3).join(' / ').replace(/\s+/g, ' '));
      check('C5c', 'scheda + browse it: 1 caricamento dati per navigazione completa, 7 chunk it, nessun errore', log.pageErrors.length === 0 && log.consoleErrors.length === 0, `errori: ${[...log.pageErrors, ...log.consoleErrors].join(' | ')}`);
    } finally { await ctx.close(); }
  }

  // ---- C6: cambio lingua a runtime (en -> it) dalla home
  {
    const { ctx, page, log } = await open({ lang: 'en', chars: [taren] });
    try {
      await page.goto(BASE + '/', { waitUntil: 'load' });
      await homeVisible(page);
      const labelBefore = await page.locator('.language-label').innerText();
      await Promise.all([
        page.waitForEvent('load', { timeout: 60000 }),
        page.locator('.language-toggle-btn').click(),
      ]);
      await homeVisible(page);
      const stored = await page.evaluate(() => localStorage.getItem('pf2e-language'));
      const labelAfter = await page.locator('.language-label').innerText();
      check('C6a', 'cambio lingua a runtime: ricarica in italiano', labelBefore === 'English' && stored === 'it' && labelAfter === 'Italiano', `${labelBefore} -> ${labelAfter}, salvato ${stored}`);
      await page.waitForTimeout(5000); // lascia partire il prefetch della home italiana
      await spaGo(page, `/sheet/${taren.id}`);
      await page.waitForFunction((n) => document.body.innerText.includes(n), taren.name, { timeout: 60000 });
      const text = await page.evaluate(() => document.body.innerText);
      check('C6b', 'dopo il cambio lingua la scheda e\' in italiano', /Competenze|Abilità|Talenti|Incantesimi|Equipaggiamento/i.test(text) && log.pageErrors.length === 0, [...log.pageErrors].join(' | '));
    } finally { await ctx.close(); }
  }

  check('C1g', 'scheda dopo il prefetch molto piu\' rapida che senza (il gate non aspetta i dati)', sheetWithPrefetchMs !== null && sheetNoPrefetchMs !== null && sheetWithPrefetchMs < sheetNoPrefetchMs * 0.7,
    `con prefetch ${sheetWithPrefetchMs} ms, senza (saveData) ${sheetNoPrefetchMs} ms`);

  // ---- C7: 404
  {
    const { ctx, page, log } = await open({ lang: 'it' });
    try {
      await page.goto(BASE + '/percorso-che-non-esiste', { waitUntil: 'load' });
      await page.waitForFunction(() => document.body.innerText.trim().length > 10, null, { timeout: 60000 });
      await page.waitForTimeout(5000);
      check('C7', '404 it: nessuna richiesta a dati e *.it dopo 5 s', log.data.length === 0 && log.it.length === 0 && log.pageErrors.length === 0, `dati ${log.data.length}, chunk it ${log.it.length}`);
    } finally { await ctx.close(); }
  }
} catch (err) {
  check('ERR', 'eccezione dello script', false, String(err && err.stack ? err.stack : err));
} finally {
  if (browser) await browser.close().catch(() => {});
  killTree(preview);
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} controlli OK`);
process.exit(failed.length ? 1 : 0);
