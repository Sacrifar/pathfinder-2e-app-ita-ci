// B556: l'avviso di salvataggio fallito non deve coprire l'ultimo elemento interattivo di nessuna tab della scheda,
// e lo spazio in fondo (::after alto --storage-notice-h) deve stare UNA sola volta lungo la catena degli antenati.
//
// Per ogni PG, viewport (desktop 1440x900 con piano nascosto e visibile, mobile 375x812), stato dell'avviso (ridotto / espanso)
// e tab: (a) porta in fondo TUTTI gli antenati scorrevoli dell'ultimo elemento interattivo visibile della tab;
// (b) elementFromPoint al suo centro deve essere l'elemento (o un suo discendente);
// (c) lungo la catena degli antenati al massimo UN ::after con altezza > 0.
//
// Uso (da una cartella nello scratchpad, mai dal repo; dev server gia' acceso):
//   QA_PORT=5231 QA_PLAYWRIGHT_DIR=<cartella con node_modules/playwright> node <repo>/scripts/qa/b556-check.mjs [--chars a,b] [--only desktop|mobile]
// Esce con codice 1 se una riga e' KO. Tabella in console e in ./b556-risultati.md (cartella di lavoro corrente).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { launch, ready, seed, done, BASE, DIR } from './lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FX = n => path.join(HERE, 'fixtures', n + '.json');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
// PG con tab lunghe: shadow-L18 (tutte le tab), chierico L9 (Incantesimi lunga), cinetista L5 (Impulsi)
const CHARS = (arg('--chars', 'shadow-L18,stampa-incantesimi-L9,utente-taren-voss-kineticist-L5')).split(',');
const ONLY = arg('--only', '');

// Fa fallire il salvataggio dei personaggi quando window.__failSave e' vero (come una quota piena).
const FAIL_SCRIPT = () => {
  const orig = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (window.__failSave && k === 'pf2e-characters') throw new DOMException('quota', 'QuotaExceededError');
    return orig.call(this, k, v);
  };
};

// Eseguito nella pagina: ultimo elemento interattivo visibile dentro root, scroll di tutti gli antenati, misure.
const CHECK_FN = (rootSel) => {
  const root = document.querySelector(rootSel);
  if (!root) return { error: 'root non trovato ' + rootSel };
  const vis = el => {
    if (el.closest('[aria-hidden="true"], [inert]')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    return el.checkVisibility ? el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true }) : true;
  };
  const isScroller = a => {
    const o = getComputedStyle(a).overflowY;
    return (o === 'auto' || o === 'scroll' || o === 'overlay') && a.scrollHeight > a.clientHeight + 1;
  };
  const chainOf = el => { const c = []; for (let a = el.parentElement; a; a = a.parentElement) c.push(a); return c; };
  // Area (o pannello che scorre dentro di lei) piu' bassa dell'avviso: a fine corsa la finestra mostra solo lo spazio riservato,
  // nessun elemento puo' stare sopra l'avviso. Non e' un difetto dello spazio: si riporta N/D (l'utente riduce l'avviso).
  const noticeH = document.querySelector('.storage-error-notice')?.getBoundingClientRect().height ?? 0;
  const inner = [root, ...root.querySelectorAll('.impulse-panel, .spells-tab-content')].filter(a => a.scrollHeight > a.clientHeight + 1);
  const minH = Math.min(...(inner.length ? inner : [root]).map(a => a.clientHeight));
  if (minH < noticeH + 48) return { na: `area ${Math.round(minH)}px < avviso ${Math.round(noticeH)}px + 48`, areaH: Math.round(minH), noticeTop: Math.round(document.querySelector('.storage-error-notice')?.getBoundingClientRect().top ?? 0) };
  const all = [...root.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=checkbox], [role=tab]')].filter(vis);
  if (!all.length) return { error: 'nessun elemento interattivo' };
  // 1) porta in fondo TUTTI gli scorrevoli: gli antenati della radice e ogni scorrevole che essa contiene
  const scrollers = [...new Set([...chainOf(root), root, ...root.querySelectorAll('*')].filter(isScroller))];
  for (let pass = 0; pass < 3; pass++) {
    for (const a of scrollers) a.scrollTop = a.scrollHeight;
    document.scrollingElement.scrollTop = document.scrollingElement.scrollHeight;
  }
  // 2) ultimo elemento interattivo visibile = quello piu' in basso fra quelli il cui centro sta dentro il riquadro di ogni suo antenato
  //    scorrevole (gli altri sono scrollati fuori o tagliati) e dentro la finestra
  // Posizione dell'elemento a fine corsa: 'in' = dentro la finestra visibile; 'sopra' = scrollato sopra il bordo alto di uno scorrevole
  // o della finestra (non puo' stare sotto l'avviso); 'sotto' = tagliato sotto (irraggiungibile: escluso dai candidati, sarebbe un KO a parte).
  const pos = el => {
    const r = el.getBoundingClientRect(); const cy = r.top + r.height / 2, cx = r.left + r.width / 2;
    if (cx < 0 || cx > innerWidth || cy > innerHeight) return 'sotto';
    let above = cy < 0;
    for (const a of chainOf(el)) {
      if (a === document.documentElement || a === document.body) continue;
      if (getComputedStyle(a).overflowY === 'visible') continue;
      const ar = a.getBoundingClientRect();
      if (cy > ar.bottom + 1) return 'sotto';
      if (cy < ar.top - 1) above = true;
    }
    return above ? 'sopra' : 'in';
  };
  const cand = all.filter(e => pos(e) !== 'sotto');
  if (!cand.length) return { error: 'nessun elemento raggiungibile dopo lo scroll (' + all.length + ' interattivi) scorrevoli: ' + scrollers.map(a => `${a.className?.toString().slice(0, 30) || a.tagName}@${a.scrollTop}/${a.scrollHeight}/${a.clientHeight}`).join(' ; ') };
  const target = cand.reduce((m, e) => (e.getBoundingClientRect().bottom > m.getBoundingClientRect().bottom ? e : m));
  const above = pos(target) === 'sopra';
  const chain = chainOf(target);
  const scrollable = chain.filter(isScroller);
  const r = target.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const inViewport = !above && cx >= 0 && cy >= 0 && cx <= innerWidth && cy <= innerHeight;
  const top = inViewport ? document.elementFromPoint(cx, cy) : null;
  const hit = above || (!!top && (top === target || target.contains(top)));
  const notice = document.querySelector('.storage-error-notice');
  const nr = notice?.getBoundingClientRect();
  // l'elemento deve stare dentro il rettangolo visibile di ogni antenato scorrevole (non tagliato)
  const clipped = !above && scrollable.some(a => { const ar = a.getBoundingClientRect(); return cy < ar.top - 1 || cy > ar.bottom + 1; });
  const spacers = chain.concat([document.documentElement]).map(a => {
    const cs = getComputedStyle(a, '::after');
    return cs.content !== 'none' && cs.content !== 'normal' && parseFloat(cs.height) > 0 ? `${a.className || a.tagName}:${Math.round(parseFloat(cs.height))}` : null;
  }).filter(Boolean);
  const label = (target.innerText || target.getAttribute('aria-label') || target.title || target.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
  return {
    label, tag: target.tagName.toLowerCase(), bottom: Math.round(r.bottom), noticeTop: nr ? Math.round(nr.top) : null,
    hit, above, topEl: top ? (top.className?.toString().slice(0, 40) || top.tagName) : (inViewport ? 'null' : 'fuori viewport'),
    clipped, spacers, scrollers: scrollable.length,
  };
};

async function openSheet(page, id) {
  await page.goto(`${BASE}/sheet/${id}`);
  await page.waitForFunction(() => { const t = document.body.innerText; return t.trim().length > 40 && !/Caricamento|Loading/.test(t); }, null, { timeout: 150000 });
  await page.waitForTimeout(1500);
}

// Provoca il salvataggio fallito: prova qualche controllo che modifica il PG finche' compare l'avviso.
async function forceNotice(page) {
  await page.evaluate(() => { window.__failSave = true; });
  const tries = [
    () => page.locator('.level-controls .level-btn').last().click({ timeout: 1500 }),
    () => page.locator('.hero-points-display .hero-point, .hero-points-display button').first().click({ timeout: 1500 }),
  ];
  // mobile: un pulsante «Aumenta: …» (numero modificabile) di una qualunque tab
  const nTabs = await page.locator('.mobile-sheet-tabs [role=tab]').count();
  for (let i = 0; i < nTabs; i++) tries.push(async () => {
    await page.evaluate(n => document.querySelectorAll('.mobile-sheet-tabs [role=tab]')[n].click(), i);
    await page.waitForTimeout(400);
    await page.evaluate(() => [...document.querySelectorAll('.mobile-sheet-content[role=tabpanel] button[aria-label^="Aumenta"]')].find(b => !b.disabled)?.click());
  });
  for (const t of tries) {
    if (await page.locator('.storage-error-notice').count()) return true;
    try { await t(); } catch { /* prossimo */ }
    await page.waitForTimeout(700);
  }
  return (await page.locator('.storage-error-notice').count()) > 0;
}

async function setNoticeState(page, state) {
  const collapsed = await page.locator('.storage-error-notice--compact').count() > 0;
  if (state === 'ridotto' && !collapsed) await page.locator('.storage-error-notice__collapse').click();
  if (state === 'espanso' && collapsed) await page.locator('.storage-error-notice--compact button[aria-expanded="false"]').click();
  await page.waitForTimeout(400);
}

const rows = [];
function record(r) {
  const na = !!r.res?.na;
  const ok = na || (r.res && !r.res.error && r.res.hit && !r.res.clipped && r.res.spacers.length <= 1);
  rows.push({ ...r, ok, na });
  const x = r.res || {};
  console.log(`${na ? 'N/D' : ok ? 'OK ' : 'KO '} ${r.char} | ${r.vp} | ${r.plan} | ${r.notice} | ${r.tab} | ${na ? x.na : x.error ?? `${x.tag}[${x.label}] bottom ${x.bottom} avviso ${x.noticeTop} hit ${x.hit}${x.above ? ' (scrollato sopra)' : x.hit ? '' : ' (' + x.topEl + ')'} clip ${x.clipped} spacer ${x.spacers.join(',') || '-'}`}`);
}

const { ctx, page, logs } = await launch({ profile: 'b556-profile', fresh: true });
try {
  await ctx.addInitScript(FAIL_SCRIPT);
  await ready(page);
  const ids = await seed(page, CHARS.map(FX));
  for (let ci = 0; ci < CHARS.length; ci++) {
    const char = CHARS[ci], id = ids[ci];
    // ---- desktop
    if (ONLY !== 'mobile') for (const plan of ['nascosto', 'visibile']) {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.evaluate(() => { window.__failSave = false; localStorage.setItem('pf2e-plan-visible', 'true'); });
      await openSheet(page, id);
      // il salvataggio si forza con il piano visibile (pulsante livello); poi il piano si nasconde col suo toggle
      // (clic via DOM: il toggle sta in basso a sinistra, sotto l'avviso)
      if (!(await forceNotice(page))) { console.log(`!! avviso non comparso (${char} desktop ${plan})`); continue; }
      if (plan === 'nascosto') {
        await page.evaluate(() => [...document.querySelectorAll('button')].find(b => /Nascondi piano|Hide plan/i.test(b.textContent || ''))?.click());
        await page.waitForTimeout(500);
      }
      const planNow = (await page.locator('.level-sections-container').count()) > 0 ? 'visibile' : 'nascosto';
      if (planNow !== plan) console.log(`!! piano ${planNow} invece di ${plan} (${char})`);
      const tabs = await page.locator('.character-tab').allInnerTexts();
      // 900 = viewport del brief; 1200 = stesso schermo piu' alto, dove l'area e' abbastanza alta anche con l'avviso espanso
      for (const h of [900, 1200]) {
        await page.setViewportSize({ width: 1440, height: h });
        await page.waitForTimeout(400);
        for (const notice of ['espanso', 'ridotto']) {
          await setNoticeState(page, notice);
          for (const [i, name] of tabs.entries()) {
            // clic via DOM: dopo lo scroll in fondo la barra delle tab puo' stare sotto l'avviso
            await page.evaluate(n => document.querySelectorAll('.character-tab')[n].click(), i);
            await page.waitForTimeout(500);
            const res = await page.evaluate(CHECK_FN, '.main-content-area');
            record({ char, vp: `1440x${h}`, plan, notice, tab: name.trim(), res });
          }
        }
      }
    }
    // ---- mobile
    if (ONLY !== 'desktop') {
      await page.setViewportSize({ width: 375, height: 812 });
      // B556 misura lo scorrimento dei tabpanel della classica.
      await page.evaluate(() => localStorage.setItem('pf2e-mobile-ui', 'attuale'));
      await page.evaluate(() => { window.__failSave = false; });
      await openSheet(page, id);
      if (!(await forceNotice(page))) { console.log(`!! avviso non comparso (${char} mobile)`); continue; }
      const tabs = await page.locator('.mobile-sheet-tabs [role=tab]').allInnerTexts();
      for (const notice of ['espanso', 'ridotto']) {
        await setNoticeState(page, notice);
        for (const [i, name] of tabs.entries()) {
          await page.evaluate(n => document.querySelectorAll('.mobile-sheet-tabs [role=tab]')[n].click(), i);
          await page.waitForTimeout(1200); // fine dell'animazione di scorrimento tra le tab
          const res = await page.evaluate(CHECK_FN, '.mobile-sheet-content[role=tabpanel]');
          record({ char, vp: '375x812', plan: '-', notice, tab: name.trim(), res });
        }
      }
    }
  }
} finally {
  await done(ctx, logs, 'b556-check');
}
const ko = rows.filter(r => !r.ok).length;
const md = ['| PG | viewport | piano | avviso | tab | ultimo elemento | bottom / avviso | elementFromPoint | ::after > 0 | esito |', '|---|---|---|---|---|---|---|---|---|---|',
  ...rows.map(r => { const x = r.res || {}; return `| ${r.char} | ${r.vp} | ${r.plan} | ${r.notice} | ${r.tab} | ${r.na ? x.na : x.error ?? `${x.tag} «${x.label}»`} | ${x.bottom ?? ''} / ${x.noticeTop ?? ''} | ${r.na ? '-' : x.above ? 'sopra la finestra' : x.hit ? 'ok' : (x.topEl ?? '')}${x.clipped ? ' (tagliato)' : ''} | ${(x.spacers || []).join(', ') || '-'} | ${r.na ? 'N/D' : r.ok ? 'OK' : 'KO'} |`; })];
fs.writeFileSync(path.join(DIR, 'b556-risultati.md'), md.join('\n') + '\n');
console.log(`\n${rows.length} controlli, ${rows.filter(r => r.na).length} N/D, ${ko} KO`);
process.exit(ko ? 1 : 0);
