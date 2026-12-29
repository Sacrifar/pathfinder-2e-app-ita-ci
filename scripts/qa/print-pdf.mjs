// Prova della stampa della scheda (Menu → «Stampa / Salva come PDF» = window.print()).
// Per ogni PG seminato e per ogni tab visibile apre la scheda, passa a media `print` e genera un PDF A4 con
// margini 1 cm e con margini 0 (come il dialogo di stampa), poi controlla:
//   - almeno 1 pagina;
//   - nessuna pagina vuota (ogni pagina ha del testo);
//   - il testo atteso c'è: nome del PG (se ne ha uno), CA e PF, e le prime righe del contenuto della tab (arma, talento…);
//   - la scheda NON passa al layout mobile in stampa (nessun .mobile-sheet-host) e il piano livelli/barra tab/topbar non compaiono.
// Esce con codice 1 se un controllo fallisce. Il testo del PDF si legge con PyMuPDF (`pip install pymupdf`, vedi print-pdf-text.py).
//
// Uso (da una cartella di lavoro NELLO SCRATCHPAD, non dal repo: profili e PDF finiscono nella cartella corrente):
//   QA_PORT=5261 QA_PLAYWRIGHT_DIR=<cartella con node_modules/playwright> [QA_CHROMIUM_EXE=…] node <repo>/scripts/qa/print-pdf.mjs
// Opzioni (variabili d'ambiente, tutte facoltative):
//   PRINT_MODE   `route` = prova la vista di stampa /sheet/:id/print (vedi sotto); default: stampa della scheda viva (Ctrl+P)
//   PRINT_PAGES  (solo route) numero di pagine attese per tutti i PG; default: 3, o 4 per i PG con incantesimi (elenco WITH_SPELLS sotto)
//   PRINT_CHARS  elenco di fixture separate da virgola (nomi di file in scripts/qa/fixtures/); default: 4 PG (investigatore, chierico, guerriero, cineta) + `stampa-molte-righe-L5` (13 Colpi e 4 Sapienze: deve mostrare «+N altri» e non uscire dalla pagina) + `stampa-biografia-azioni-L5` (biografia, divinita', note lunghe, 20 oggetti, 11 azioni: prova P2 e P3 piene) + `stampa-incantesimi-L9` (chierico L9 preparato con focus, innati, rituale, Fonte divina: P4 piena) + bardo spontaneo e strega preparata (P4)
//   PRINT_TABS   id delle tab da provare, separati da virgola (weapons,defense,gear,feats…); default: tutte quelle visibili
//   PRINT_OUT    cartella dei PDF (default ./print-out)
//   PRINT_REUSE  se impostata, non rigenera i PDF: rianalizza quelli già in PRINT_OUT
//   PRINT_MARGINS margini da provare, separati da virgola (default "1cm,0")
//   PRINT_LANG   `en` = interfaccia in inglese (default italiano); i valori noti del Chierico L5 si cercano solo in italiano
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { launch, ready, seed, sheet, done, BASE } from './lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = path.join(HERE, 'fixtures');
const OUT = path.resolve(process.env.PRINT_OUT || 'print-out');
const CHARS = (process.env.PRINT_CHARS || 'utente-test1-investigator-L5.json,G-chierico-L5.json,A-guerriero-hardlight-buckler-L6.json,G-cineta-scudi-frantumati-L12.json,stampa-molte-righe-L5.json,stampa-biografia-azioni-L5.json,stampa-incantesimi-L9.json,G-bardo-composizioni-L5.json,D-strega-famiglio-L5.json').split(',').map(s => s.trim()).filter(Boolean);
const TAB_FILTER = (process.env.PRINT_TABS || '').split(',').map(s => s.trim()).filter(Boolean);
const LANG = process.env.PRINT_LANG === 'en' ? 'en' : 'it';
const MARGINS = (process.env.PRINT_MARGINS || '1cm,0').split(',').map(s => s.trim());

fs.mkdirSync(OUT, { recursive: true });
const norm = s => s.replace(/\s+/g, ' ').trim().toLowerCase();

/** Righe «utili» del contenuto: testo di almeno 4 caratteri con una lettera, senza numeri soli, uniche; ne tiene n. */
function pickExpected(text, n) {
  const seen = new Set();
  const out = [];
  for (const raw of text.split('\n')) {
    const line = norm(raw);
    if (line.length < 4 || line.length > 40 || !/[a-zà-ú]{3}/i.test(line) || seen.has(line)) continue;
    seen.add(line);
    out.push(line);
    if (out.length >= n) break;
  }
  return out;
}

let results = [];
const RESULTS_FILE = path.join(OUT, 'print-pdf-results.json');

async function generate() {
const { ctx, page, logs } = await launch({ profile: `print-profile-${process.pid}`, fresh: true, lang: LANG });
try {
  await ready(page);
  for (const fx of CHARS) {
    const file = path.join(FIXTURES, fx);
    const ids = await seed(page, [file], { replace: true });
    const fixture = JSON.parse(fs.readFileSync(file, 'utf8'));
    const pg = Array.isArray(fixture) ? fixture[0] : fixture;
    const tag = fx.replace(/\.json$/, '');
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ media: 'screen' });
    await sheet(page, ids[0]);
    const tabs = await page.$$eval('.character-tabs .character-tab', els => els.map((e, i) => ({ i, label: e.textContent.trim() })));
    for (const tb of tabs) {
      await page.emulateMedia({ media: 'screen' });
      await page.locator('.character-tabs .character-tab').nth(tb.i).click();
      await page.waitForTimeout(900);
      if (TAB_FILTER.length && !TAB_FILTER.some(f => tb.label.toLowerCase().includes(f.toLowerCase()))) continue;
      // testo atteso, letto a schermo prima di passare a stampa
      // (niente testo di pulsanti, campi e select: il blocco di stampa nasconde i pulsanti di proposito)
      const content = await page.evaluate(() => {
        const root = document.querySelector('.tab-content');
        if (!root) return '';
        const lines = [];
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const el = n.parentElement;
          if (!el || el.closest('button, select, input, textarea, [role=tab], [hidden], .empty-state, details:not([open]) > :not(summary)')) continue;
          if (getComputedStyle(el).display === 'none' || getComputedStyle(el).visibility === 'hidden') continue;
          lines.push(n.textContent);
        }
        return lines.join('\n');
      });
      const expected = [...pickExpected(content, 3)];
      if (pg.name && pg.name.trim()) expected.push(norm(pg.name));
      // «menu»: come dal pulsante Menu → «Stampa / Salva come PDF»: window.print() parte con il menu ANCORA aperto
      // (onPrintPDF() viene prima di onClose()), quindi il documento stampato contiene overlay e menu laterale.
      const states = tb.i === 0 ? ['', 'menu'] : [''];
      for (const margin of MARGINS) {
        for (const state of states) {
          const base = `${tag}__${tb.label.replace(/[^a-z0-9]+/gi, '-')}__m${margin}${state ? '__' + state : ''}`;
          const pdf = path.join(OUT, base + '.pdf');
          if (state === 'menu') {
            await page.locator('.topbar-menu-btn').first().click();
            await page.locator('.main-menu-sidebar').waitFor();
            await page.waitForTimeout(300);
          }
          await page.emulateMedia({ media: 'print' });
          await page.waitForTimeout(500);
          const dom = await page.evaluate(() => {
            const shown = sel => { const e = document.querySelector(sel); return !!e && getComputedStyle(e).display !== 'none'; };
            return {
              mobileHost: !!document.querySelector('.mobile-sheet-host'),
              planVisible: shown('.level-sidebar-new'),
              // l'intestazione (nome, classe, caratteristiche) resta; i comandi della topbar no
              topbarVisible: shown('.topbar-left') || shown('.topbar-right') || shown('.topbar-menu-btn'),
              tabsVisible: shown('.character-tabs'),
              menuVisible: shown('.main-menu-sidebar') || shown('.main-menu-overlay'),
              bg: getComputedStyle(document.body).backgroundColor,
              color: getComputedStyle(document.body).color,
            };
          });
          await page.pdf({ path: pdf, format: 'A4', printBackground: true, margin: { top: margin, bottom: margin, left: margin, right: margin } });
          await page.emulateMedia({ media: 'screen' });
          if (state === 'menu') {
            // il menu laterale copre l'angolo in alto a sinistra: si chiude cliccando l'overlay sul lato destro
            await page.mouse.click(1400, 450);
            await page.locator('.main-menu-sidebar').waitFor({ state: 'detached' });
          }
          results.push({ tag, tab: tb.label + (state ? ' (menu aperto)' : ''), margin, pdf, expected, dom });
        }
      }
    }
  }
} finally {
  await done(ctx, logs, 'print-pdf');
}
fs.writeFileSync(RESULTS_FILE, JSON.stringify(results, null, 2));
}

// ---------------------------------------------------------------------------------------------------------------------
// Modalità `route` (PRINT_MODE=route): la vista di stampa dedicata /sheet/:id/print (pagine A4 della scheda stampabile).
// Per ogni PG: PDF con le misure della pagina (preferCSSPageSize, margini 0), numero di pagine uguale a quello delle <section
// class="ps-page"> (PRINT_PAGES, default 1), nessuna pagina vuota, angoli bianchi, nessun contenuto tagliato (overflow) nelle
// pagine, e il testo atteso della pagina 1: nome, CA, PF massimi, ogni abilità col suo totale, ogni Strike (nome, attacco, danni).
// Il testo atteso si legge dal DOM della rotta e si cerca nel PDF; per il Chierico L5 ci sono anche i valori noti della scheda
// viva (CA 17, Tempra +9, Riflessi +7, Volontà +10, Percezione +10, «Pugno +7/+3/-1», 1d4). Scatto dell'anteprima a 1440 px in
// PRINT_OUT/route-<pg>-1440.png (confronto visivo con la carta di riferimento).
// ---------------------------------------------------------------------------------------------------------------------
const KNOWN = {
  'G-chierico-L5.json': ['17', 'tempra', '+9', 'riflessi', '+7', 'volontà', '+10', 'percezione', 'pugno', '+7/+3/-1', '1d4 contundente'],
};

// Le fixture predefinite con incantesimi entrano ancora in una facciata. PRINT_PAGES conta le facciate fisiche per altri PG.
const WITH_SPELLS = new Set(['G-chierico-L5.json', 'utente-test1-investigator-L5.json', 'stampa-incantesimi-L9.json', 'G-bardo-composizioni-L5.json', 'D-strega-famiglio-L5.json',
  // la cineticista non incanta, ma indossa oggetti che concedono incantesimi (Vischio Primordiale, Attenuatore del Portale): pagina 4 solo con la sezione oggetti
  'G-cineta-scudi-frantumati-L12.json', 'stampa-biografia-azioni-L5.json', 'stampa-molte-righe-L5.json']);

/** I titoli delle sezioni nella lingua dell'interfaccia (`print.inventory` e `print.actions` in src/i18n) */
const TITLES = LANG === 'en' ? { inventory: 'Inventory', actions: 'Actions and activities' } : { inventory: 'Inventario', actions: 'Azioni e attività' };

// PG con compagni (animale, famiglio, eidolon, costrutto, evocazioni): una pagina in piu', la 5 (utils/printCompanions.ts)
const WITH_COMPANIONS = new Set(['D-strega-famiglio-L5.json']);

async function runRouteMode() {
  const pagesFor = fx => (process.env.PRINT_PAGES ? Number(process.env.PRINT_PAGES) : (WITH_SPELLS.has(fx) ? 4 : 3) + (WITH_COMPANIONS.has(fx) ? 1 : 0));
  const { ctx, page, logs } = await launch({ profile: `print-route-profile-${process.pid}`, fresh: true, lang: LANG });
  const rows = [];
  try {
    await ready(page);
    for (const fx of CHARS) {
      const file = path.join(FIXTURES, fx);
      const ids = await seed(page, [file], { replace: true });
      const tag = fx.replace(/\.json$/, '');
      const problems = [];
      const expectedPages = pagesFor(fx);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.emulateMedia({ media: 'screen' });
      await page.goto(`${BASE}/sheet/${ids[0]}/print`);
      await page.locator('.ps-page').first().waitFor({ timeout: 150000 });
      await page.waitForTimeout(800);
      await page.screenshot({ path: path.join(OUT, `route-${tag}-1440.png`), fullPage: true });

      // testo atteso e controlli sul DOM (a schermo, prima di passare a stampa)
      const dom = await page.evaluate(() => {
        const text = sel => [...document.querySelectorAll(sel)].map(e => e.textContent.trim());
        const pages = [...document.querySelectorAll('.ps-page')];
        const overflow = pages.map((p, i) => {
          const pr = p.getBoundingClientRect();
          const cs = getComputedStyle(p);
          const limit = pr.bottom - parseFloat(cs.paddingBottom);
          let worst = 0; let worstEl = '';
          for (const el of p.querySelectorAll('*')) {
            const r = el.getBoundingClientRect();
            if (r.height === 0) continue;
            if (r.bottom - limit > worst) { worst = r.bottom - limit; worstEl = el.className || el.tagName; }
          }
          return { page: i + 1, clientHeight: p.clientHeight, scrollHeight: p.scrollHeight, overBottom: Math.round(worst * 10) / 10, el: String(worstEl) };
        });
        return {
          nPages: pages.length,
          name: text('.ps-header-row:first-child .ps-field-value')[0] || '',
          ac: text('.ps-ac-total')[0] || '',
          hp: text('.ps-hp-value')[0] || '',
          skills: [...document.querySelectorAll('.ps-skill-row')].map(r => ({ name: r.querySelector('.ps-skill-name').textContent.trim(), total: r.querySelector('.ps-skill-total').textContent.trim() })),
          strikes: [...document.querySelectorAll('.ps-strike-row:not(.ps-strike-blank)')].map(r => ({
            name: r.querySelector('.ps-strike-name').textContent.trim(),
            attack: r.querySelector('.ps-strike-attack').textContent.trim(),
            damage: r.querySelector('.ps-strike-damage').textContent.trim(),
          })),
          overflow,
          // «+N altri»: le voci che il riquadro non contiene (al posto del taglio silenzioso)
          more: [...document.querySelectorAll('.ps-more')].map(e => ({ box: e.dataset.more, text: e.textContent.trim() })),
          // pagine 2 e 3: i testi si cercano nel PDF solo se non sono accorciati da «…» del CSS (riga a capo unica, `nowrap`)
          levelRows: document.querySelectorAll('.ps-level-row').length,
          slots: [...document.querySelectorAll('.ps-slot-name')].filter(e => e.textContent.trim() && e.scrollWidth <= e.clientWidth).map(e => ({ level: Number(e.closest('.ps-level-row').dataset.level), name: e.textContent.trim() })),
          slotsTruncated: [...document.querySelectorAll('.ps-slot-name, .ps-features, .ps-inv-name, .ps-act-name')].filter(e => e.scrollWidth > e.clientWidth).length,
          invItems: [...document.querySelectorAll('.ps-inv-name')].filter(e => e.scrollWidth <= e.clientWidth).map(e => e.textContent.trim()),
          invCount: document.querySelectorAll('.ps-inv-item').length,
          bulkTotal: text('.ps-bulk-total')[0] || '',
          wealth: text('.ps-wealth')[0] || '',
          actions: [...document.querySelectorAll('.ps-act-name')].filter(e => e.scrollWidth <= e.clientWidth).map(e => e.textContent.trim()),
          actionCount: document.querySelectorAll('.ps-act').length,
          bio: [...document.querySelectorAll('.ps-text-box .ps-clamp')].map(e => e.textContent.trim().slice(0, 30)).filter(Boolean),
          // testo che esce dal suo riquadro a righe fisse (la stima di printLayoutPages.ts non basta)
          clampOverflow: [...document.querySelectorAll('.ps-clamp')].filter(e => e.scrollHeight > e.clientHeight + 1).map(e => `${e.className}: ${e.scrollHeight}>${e.clientHeight}`),
          // Ogni riga non accorciata deve essere sulla sua facciata fisica, anche dopo la quarta.
          spellPages: pages.flatMap((p, i) => p.matches('.ps-page-4') ? [{
            number: i + 1,
            spells: [...p.querySelectorAll('.ps-sp-name')].filter(e => e.textContent.trim() && e.scrollWidth <= e.clientWidth).map(e => e.textContent.trim()),
            // di un titolo accorciato con «…» sulla carta c'e' solo l'inizio: si cerca quello
            entries: [...p.querySelectorAll('.ps-sp-entry-title')].map(e => (e.scrollWidth <= e.clientWidth ? e.textContent.trim() : e.textContent.trim().slice(0, 20))),
            attack: [...p.querySelectorAll('.ps-sp-stats, .ps-sp-entry-stats')].some(e => /attacco|attack/i.test(e.textContent)),
          }] : []),
          spellCount: document.querySelectorAll('.ps-sp-spell:not(.ps-sp-empty)').length,
          spellSlotsEmpty: document.querySelectorAll('.ps-sp-spell.ps-sp-empty').length,
          spellTruncated: [...document.querySelectorAll('.ps-sp-name, .ps-sp-entry-title, .ps-sp-entry-stats, .ps-sp-stats')].filter(e => e.scrollWidth > e.clientWidth).length,
          spellColOverflow: [...document.querySelectorAll('.ps-sp-col')].filter(e => e.scrollHeight > e.clientHeight + 1).length,
          spellColBottom: [...document.querySelectorAll('.ps-sp-col')].map(c => Math.max(0, ...[...c.children].map(e => e.getBoundingClientRect().bottom)) - c.getBoundingClientRect().bottom),
        };
      });
      if (dom.nPages !== expectedPages) problems.push(`sezioni pagina ${dom.nPages}, attese ${expectedPages}`);
      if (expectedPages >= 2 && dom.levelRows !== 20) problems.push(`tabella livelli di ${dom.levelRows} righe, attese 20`);
      for (const c of dom.clampOverflow) problems.push(`testo oltre il riquadro (${c})`);
      if (dom.spellColOverflow) problems.push(`pagina 4: ${dom.spellColOverflow} colonne non contengono le loro righe`);
      if (dom.spellColBottom.some(b => b > 0.5)) problems.push(`pagina 4: righe oltre il fondo della colonna (${dom.spellColBottom.map(b => Math.round(b * 10) / 10).join(', ')} px)`);
      if (dom.spellTruncated) console.log(`${tag}: ${dom.spellTruncated} righe della pagina 4 accorciate con «…» dal CSS (non cercate nel PDF)`);
      if (dom.slotsTruncated) console.log(`${tag}: ${dom.slotsTruncated} voci accorciate con «…» dal CSS (non cercate nel PDF)`);
      // il PG a molte righe deve avere almeno un «+N altri» (altrimenti la fixture non prova piu' il limite di capienza)
      if (fx.startsWith('stampa-molte-righe') && dom.more.length === 0) problems.push('PG a molte righe senza nessun «+N altri»');
      if (dom.more.length) console.log(`${tag}: «+N altri» in ${dom.more.map(m => `${m.box} ${m.text}`).join('; ')}`);
      for (const o of dom.overflow) {
        if (o.scrollHeight > o.clientHeight + 1) problems.push(`pagina ${o.page}: contenuto tagliato (scrollHeight ${o.scrollHeight} > ${o.clientHeight})`);
        if (o.overBottom > 0.5) problems.push(`pagina ${o.page}: un elemento esce di ${o.overBottom} px dal bordo inferiore (${o.el})`);
      }

      await page.emulateMedia({ media: 'print' });
      await page.waitForTimeout(400);
      const printDom = await page.evaluate(() => ({
        toolbar: !!document.querySelector('.ps-toolbar') && getComputedStyle(document.querySelector('.ps-toolbar')).display !== 'none',
        bg: getComputedStyle(document.querySelector('.ps-page')).backgroundColor,
        color: getComputedStyle(document.querySelector('.ps-page')).color,
      }));
      if (printDom.toolbar) problems.push('barra comandi visibile in stampa');
      const pdf = path.join(OUT, `route-${tag}.pdf`);
      await page.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
      await page.emulateMedia({ media: 'screen' });
      rows.push({ tag, fx, pdf, dom, problems, printDom });

      // `?print=1` apre da sola il dialogo di stampa (window.print sostituito da una sonda: in headless il dialogo non esiste)
      const probe = await ctx.newPage();
      await probe.addInitScript(() => { window.__printCalls = 0; window.print = () => { window.__printCalls++; }; });
      await probe.goto(`${BASE}/sheet/${ids[0]}/print?print=1`);
      await probe.locator('.ps-page').first().waitFor({ timeout: 150000 });
      await probe.waitForFunction(() => window.__printCalls >= 1, null, { timeout: 8000 }).catch(() => {});
      const calls = await probe.evaluate(() => window.__printCalls);
      if (calls !== 1) problems.push(`?print=1: window.print() chiamata ${calls} volte (attesa 1)`);
      // dopo la stampa il parametro esce dall'indirizzo (un ricaricamento non riapre il dialogo) e la stampa non riparte
      await probe.waitForTimeout(1200);
      const after = await probe.evaluate(() => ({ url: location.href, calls: window.__printCalls }));
      if (/[?&]print=1/.test(after.url)) problems.push(`?print=1 resta nell'indirizzo dopo la stampa: ${after.url}`);
      if (after.calls !== 1) problems.push(`?print=1: window.print() richiamata dopo la prima volta (${after.calls})`);
      await probe.close();

      // Menu della scheda → «Stampa / Salva come PDF»: apre la rotta di stampa in una scheda nuova (solo sul primo PG)
      if (rows.length === 1) {
        await page.goto(`${BASE}/sheet/${ids[0]}`);
        await page.waitForFunction(() => { const t = document.body.innerText; return t.trim().length > 40 && !/Caricamento/.test(t); }, null, { timeout: 150000 });
        await page.waitForTimeout(1200);
        await page.locator('.topbar-menu-btn').first().click();
        await page.locator('.main-menu-sidebar').waitFor();
        const popupPromise = ctx.waitForEvent('page', { timeout: 15000 }).catch(() => null);
        await page.getByRole('button', { name: /Stampa|Print/ }).first().click();
        const popup = await popupPromise;
        if (!popup) problems.push('Menu → Stampa: nessuna scheda aperta');
        else {
          await popup.waitForLoadState('domcontentloaded').catch(() => {});
          const url = popup.url();
          if (!/\/sheet\/[^/]+\/print\?print=1$/.test(url)) problems.push(`Menu → Stampa: URL inatteso ${url}`);
          await popup.close().catch(() => {});
        }
      }
    }
  } finally {
    await done(ctx, logs, 'print-pdf-route');
  }

  let textByPdf = {};
  try {
    const raw = execFileSync('python', [path.join(HERE, 'print-pdf-text.py'), ...rows.map(r => r.pdf)], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
    textByPdf = JSON.parse(raw);
  } catch (e) {
    console.error('Impossibile leggere i PDF con PyMuPDF (`pip install pymupdf`):', String(e.message).slice(0, 300));
    process.exit(2);
  }
  let failures = 0;
  for (const r of rows) {
    const pages = (textByPdf[r.pdf] || {}).text || [];
    const corners = (textByPdf[r.pdf] || {}).corners || [];
    const problems = r.problems;
    if (pages.length !== r.dom.nPages) problems.push(`PDF di ${pages.length} pagine, attese ${r.dom.nPages}`);
    pages.forEach((t, i) => { if (t.trim().length < 5) problems.push(`pagina ${i + 1} vuota`); });
    corners.forEach((cs, i) => { if (cs.some(c => Math.min(...c) < 240)) problems.push(`pagina ${i + 1}: angolo non bianco ${JSON.stringify(cs.find(c => Math.min(...c) < 240))}`); });
    const all = norm(pages.join('\n'));
    // pagine 2 e 3: nome di ogni talento non accorciato, ogni oggetto, Ingombro totale, ricchezza, ogni azione, inizio dei testi di biografia
    const page = n => norm(pages[n - 1] || '');
    if (r.dom.nPages >= 2) {
      if (!page(2).includes(norm(TITLES.inventory))) problems.push(`pagina 2 senza «${TITLES.inventory}»`);
      for (const s of r.dom.slots) if (!page(2).includes(norm(s.name))) problems.push(`pagina 2: talento «${s.name}» (livello ${s.level}) assente`);
      for (const n of r.dom.invItems) if (!page(2).includes(norm(n))) problems.push(`pagina 2: oggetto «${n}» assente`);
      for (const n of [r.dom.bulkTotal, r.dom.wealth]) if (n && !page(2).includes(norm(n))) problems.push(`pagina 2: «${n}» assente`);
    }
    if (r.dom.nPages >= 3) {
      if (!page(3).includes(norm(TITLES.actions))) problems.push(`pagina 3 senza «${TITLES.actions}»`);
      for (const n of r.dom.actions) if (!page(3).includes(norm(n))) problems.push(`pagina 3: azione «${n}» assente`);
      for (const n of r.dom.bio) if (!page(3).includes(norm(n))) problems.push(`pagina 3: testo «${n}» assente`);
    }
    if (WITH_SPELLS.has(r.fx) && !r.dom.spellPages.length) problems.push('sezione incantesimi assente');
    for (const { number, entries, spells, attack } of r.dom.spellPages) {
      const printed = page(number);
      for (const n of entries) if (!printed.includes(norm(n))) problems.push(`pagina ${number}: voce «${n}» assente`);
      for (const n of spells) if (!printed.includes(norm(n))) problems.push(`pagina ${number}: incantesimo «${n}» assente`);
      if (attack && !/(attacco|attack) [+-]\d+/.test(printed)) problems.push(`pagina ${number} senza attacco incantesimo`);
    }
    if (r.dom.spellPages.length && r.dom.spellCount + r.dom.spellSlotsEmpty === 0) problems.push('sezione incantesimi senza righe');
    const expected = [r.dom.name, r.dom.ac, r.dom.hp, ...r.dom.skills.flatMap(s => [s.name, s.total]), ...r.dom.strikes.flatMap(s => [s.name, s.attack, s.damage]), ...((LANG === 'it' && KNOWN[r.fx]) || [])]
      .map(norm).filter(Boolean);
    const missing = [...new Set(expected.filter(e => !all.includes(e)))];
    if (missing.length) problems.push('testo atteso assente: ' + missing.map(m => `«${m}»`).join(', '));
    // il blocco globale di stampa rende gli sfondi trasparenti (carta bianca): l'angolo del PDF controlla il bianco vero
    if (!/^rgba?\(255, 255, 255|^rgba\(0, 0, 0, 0\)/.test(r.printDom.bg)) problems.push('pagina non bianca: ' + r.printDom.bg);
    if (!/^rgb\(0, 0, 0\)/.test(r.printDom.color)) problems.push('testo non nero: ' + r.printDom.color);
    if (problems.length) failures++;
    r.nPages = pages.length;
  }
  console.log('\nPG | pagine | abilità | Strikes | esito');
  for (const r of rows) {
    console.log(`${r.tag} | ${r.nPages} | ${r.dom.skills.length} | ${r.dom.strikes.length} | oggetti ${r.dom.invCount} | azioni ${r.dom.actionCount} | incantesimi ${r.dom.spellCount}+${r.dom.spellSlotsEmpty} slot vuoti | ${r.problems.length ? 'KO: ' + r.problems.join('; ') : 'ok'}`);
  }
  fs.writeFileSync(path.join(OUT, 'print-pdf-route-report.json'), JSON.stringify(rows, null, 2));
  console.log(`\n${rows.length - failures}/${rows.length} PG ok; PDF e scatti in ${OUT}`);
  process.exit(failures ? 1 : 0);
}

if (process.env.PRINT_MODE === 'route') await runRouteMode();

// PRINT_REUSE=1: salta la generazione e rianalizza i PDF già in PRINT_OUT (utile per rivedere i controlli)
if (process.env.PRINT_REUSE) results = JSON.parse(fs.readFileSync(RESULTS_FILE, 'utf8'));
else await generate();

// testo per pagina (PyMuPDF)
const pdfs = results.map(r => r.pdf);
let textByPdf = {};
try {
  const raw = execFileSync('python', [path.join(HERE, 'print-pdf-text.py'), ...pdfs], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  textByPdf = JSON.parse(raw);
} catch (e) {
  console.error('Impossibile leggere i PDF con PyMuPDF (`pip install pymupdf`):', String(e.message).slice(0, 300));
  process.exit(2);
}

let failures = 0;
const rows = [];
for (const r of results) {
  const pages = (textByPdf[r.pdf] || {}).text || [];
  const corners = (textByPdf[r.pdf] || {}).corners || [];
  const problems = [];
  // angoli della pagina bianchi (un fondo pagina scuro, es. color-scheme: dark su <html>, uscirebbe (18,18,18))
  corners.forEach((cs, i) => { if (cs.some(c => Math.min(...c) < 240)) problems.push(`pagina ${i + 1}: angolo non bianco ${JSON.stringify(cs.find(c => Math.min(...c) < 240))}`); });
  if (pages.length < 1) problems.push('nessuna pagina');
  pages.forEach((t, i) => { if (t.trim().length < 5) problems.push(`pagina ${i + 1} vuota`); });
  const all = norm(pages.join('\n'));
  const missing = r.expected.filter(e => !all.includes(e));
  if (missing.length) problems.push('testo atteso assente: ' + missing.map(m => `«${m}»`).join(', '));
  if (!/\b(ac|ca)\b/i.test(pages.join(' '))) problems.push('manca la CA');
  if (r.dom.mobileHost) problems.push('layout mobile in stampa');
  if (r.dom.planVisible) problems.push('piano livelli visibile');
  if (r.dom.topbarVisible) problems.push('topbar visibile');
  if (r.dom.tabsVisible) problems.push('barra tab visibile');
  if (r.dom.menuVisible) problems.push('menu/overlay visibili');
  if (!/^rgba?\(255, 255, 255|rgba\(0, 0, 0, 0\)/.test(r.dom.bg)) problems.push('sfondo non bianco: ' + r.dom.bg);
  if (!/^rgb\(0, 0, 0\)/.test(r.dom.color)) problems.push('testo non nero: ' + r.dom.color);
  if (problems.length) failures++;
  rows.push({ ...r, nPages: pages.length, problems });
}

console.log('\nPG | tab | margini | pagine | esito');
for (const r of rows) {
  console.log(`${r.tag} | ${r.tab} | ${r.margin} | ${r.nPages} | ${r.problems.length ? 'KO: ' + r.problems.join('; ') : 'ok'}`);
}
fs.writeFileSync(path.join(OUT, 'print-pdf-report.json'), JSON.stringify(rows, null, 2));
console.log(`\n${rows.length - failures}/${rows.length} combinazioni ok; PDF in ${OUT}`);
process.exit(failures ? 1 : 0);
