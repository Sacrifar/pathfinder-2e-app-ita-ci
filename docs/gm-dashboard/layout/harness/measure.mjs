import fs from 'node:fs';
import { launch, gotoGM, shot, OUT } from './h.mjs';
import { seedBestiary, seedSession } from './scen.mjs';

const VPS = { d1440: [1440, 900, false], d1920: [1920, 1080, false], m375: [375, 812, true] };
const which = process.argv[2];
const [w, h, mobile] = VPS[which];

// ---- eseguito nella pagina: audit testi
const AUDIT = () => {
  const parse = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; } const s = c.match(/color\(srgb ([^)]+)\)/); if (s) { const p = s[1].split(/[ \/]+/).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]; } return [0, 0, 0, 1]; };
  const over = (fg, bg) => { const a = fg[3]; return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1]; };
  const bgOf = el => { const stack = []; let e = el; let img = false; while (e) { const cs = getComputedStyle(e); if (cs.backgroundImage !== 'none') img = true; const b = parse(cs.backgroundColor); if (b[3] > 0) { stack.push(b); if (b[3] >= 1) break; } e = e.parentElement; } let base = [0, 0, 0, 1]; if (!stack.length || stack[stack.length - 1][3] < 1) base = parse(getComputedStyle(document.body).backgroundColor); if (base[3] < 1) base = [13, 13, 13, 1]; for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base); return { bg: base, img }; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const label = el => { const cls = [...el.classList].slice(0, 2).map(c => '.' + c).join(''); let anc = el.parentElement; let hint = ''; while (anc && !hint) { const c = [...anc.classList].find(x => x.startsWith('gm-')); if (c) hint = '.' + c; anc = anc.parentElement; } return el.tagName.toLowerCase() + cls + (hint && !cls.includes(hint) ? ' in ' + hint : ''); };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const agg = {}; let n;
  while ((n = walker.nextNode())) {
    const t = n.textContent.trim(); if (!t) continue;
    const el = n.parentElement; if (!el || ['SCRIPT', 'STYLE', 'OPTION'].includes(el.tagName)) continue;
    const r = el.getBoundingClientRect(); if (r.width === 0 || r.height === 0) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    if (el.closest('[hidden]') || el.closest('canvas')) continue;
    const size = parseFloat(cs.fontSize); const weight = +cs.fontWeight;
    const fg0 = parse(cs.color); const { bg, img } = bgOf(el); const fg = over([fg0[0], fg0[1], fg0[2], fg0[3] * (+cs.opacity)], bg);
    const cr = ratio(fg, bg); const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const need = large ? 3 : 4.5;
    const trunc = (cs.textOverflow === 'ellipsis' || cs.overflow === 'hidden') && el.scrollWidth > el.clientWidth + 1;
    const k = label(el); const a = (agg[k] ||= { sel: k, n: 0, minSize: 99, minCr: 99, lowCr: 0, small: 0, trunc: 0, img: false, sample: t.slice(0, 40), crSample: '', fg: '', bg: '' });
    a.n++; if (img) a.img = true;
    if (size < a.minSize) a.minSize = size;
    if (size < 13) { a.small++; }
    if (cr < need && !img) { a.lowCr++; if (cr < a.minCr) { a.minCr = cr; a.crSample = t.slice(0, 40); a.fg = cs.color; a.bg = `rgb(${bg.slice(0, 3).map(Math.round)})`; } }
    if (trunc) a.trunc++;
  }
  return Object.values(agg);
};

// ---- misure di layout
const LAYOUT = () => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: Math.round(b.top + scrollY), left: Math.round(b.left), w: Math.round(b.width), h: Math.round(b.height), vis: b.width > 0 && b.height > 0 }; };
  const byText = (sel, re, scope = document) => [...scope.querySelectorAll(sel)].find(e => re.test(e.innerText || e.textContent || '') && e.getBoundingClientRect().width > 0);
  const cur = document.querySelector('.gm-combatant-current');
  const stat = document.querySelector('.gm-sticky-statblock');
  const out = {
    doc: { h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth, vw: innerWidth, vh: innerHeight },
    sidebar: r(document.querySelector('.main-sidebar')),
    mainContent: r(document.querySelector('.main-content')),
    mobileHeader: r(document.querySelector('.mobile-header')), mobileNav: r(document.querySelector('.mobile-nav')),
    page: r(document.querySelector('.gm-page')),
    modeTabs: r(document.querySelector('.gm-mode-tabs')),
    subTabs: r(document.querySelector('.gm-tab-header')),
    sessionCard: r(document.querySelector('.gm-combat-manager .gm-card-compact')),
    players: r(byText('h3', /Giocatori/)),
    notes: r(document.querySelector('.gm-encounter-notes, [class*=encounter-notes]') || byText('h3,h4,div', /^Note dell'incontro/)),
    tracker: r(document.querySelector('.gm-session-tracker-panel')),
    round: r(document.querySelector('.gm-round-banner')),
    nextTurn: r(byText('button', /Passa al successivo/)),
    prevTurn: r(byText('button', /Turno precedente/)),
    curRow: r(cur),
    curHp: r(cur && cur.querySelector('input[aria-label^="Danno"]')),
    curAddCond: r(cur && byText('button', /Condizione/, cur)),
    quickLookup: r(document.querySelector('.gm-quick-lookup input, input[placeholder*="Incantesimo"], input[placeholder*="incantesimo"]')),
    cheat: r(byText('button', /Cheat sheet/)),
    statblock: r(stat),
    selector: r(document.querySelector('.gm-statblock-selector-card')),
    strike: r(stat && stat.querySelector('.gm-damage-button')),
    strikeDmg: r(stat && byText('button', /Tira danno/, stat)),
    addCopies: r(byText('button', /Aggiungi copie/)),
    quickAdd: r(document.querySelector('.gm-quick-combatant-form')),
    bestiary: r(byText('h3', /Mostri del Bestiario/)),
    combatWorkspace: r(document.querySelector('.gm-combat-workspace')),
    colSession: r(document.querySelector('.gm-combat-session-column')), colStat: r(document.querySelector('.gm-combat-statblock-column')),
  };
  const rows = [...document.querySelectorAll('.gm-combatant-row')].map(r2 => Math.round(r2.getBoundingClientRect().height));
  out.rowHeights = rows;
  return out;
};

const { browser, page, logs } = await launch({ width: w, height: h, mobile });
const res = { vp: which, w, h };
try {
  res.bestiary = await seedBestiary(page);
  await gotoGM(page, 'combat');
  await page.waitForTimeout(1500);
  res.entries = await seedSession(page);
  await page.waitForTimeout(1500);
  res.layout = await page.evaluate(LAYOUT);
  await shot(page, `${which}-combat-top`);
  await shot(page, `${which}-combat-full`, { fullPage: true });

  // posizione di lavoro: "Passa al successivo" a ~80 px dal bordo alto, che cosa resta in vista
  const nt = res.layout.nextTurn;
  if (nt) {
    const y = Math.max(0, nt.top - 80);
    await page.evaluate(y => window.scrollTo(0, y), y);
    await page.waitForTimeout(300);
    res.atNextTurn = await page.evaluate(() => {
      const vis = el => { if (!el) return null; const b = el.getBoundingClientRect(); return b.width > 0 && b.bottom > 0 && b.top < innerHeight; };
      const byText = (sel, re, scope = document) => [...scope.querySelectorAll(sel)].find(e => re.test(e.innerText || '') && e.getBoundingClientRect().width > 0);
      const cur = document.querySelector('.gm-combatant-current'); const stat = document.querySelector('.gm-sticky-statblock');
      const sb = stat?.getBoundingClientRect();
      return {
        scrollY: Math.round(scrollY), maxScroll: document.documentElement.scrollHeight - innerHeight,
        nextTurn: vis(byText('button', /Passa al successivo/)), curHp: vis(cur?.querySelector('input[aria-label^="Danno"]')), addCond: vis(cur && byText('button', /Condizione/, cur)),
        strike: vis(stat?.querySelector('.gm-damage-button')), quickLookup: vis(document.querySelector('input[placeholder*="ncantesimo"]')),
        statblockTop: sb ? Math.round(sb.top) : null, statblockBottom: sb ? Math.round(sb.bottom) : null, statblockH: sb ? Math.round(sb.height) : null,
      };
    });
    await shot(page, `${which}-combat-at-next`);
  }

  // flusso reale: Passa al successivo, poi apertura selettore condizione
  const t0 = await page.evaluate(() => globalThis.__mock.session.currentTurn);
  await page.getByRole('button', { name: /Passa al successivo/ }).first().click();
  await page.waitForTimeout(400);
  res.nextTurnWorked = (await page.evaluate(() => globalThis.__mock.session.currentTurn)) !== t0;
  const cb = page.locator('.gm-combatant-current').getByRole('button', { name: /Condizione/ }).first();
  await cb.scrollIntoViewIfNeeded();
  await cb.click();
  await page.waitForTimeout(600);
  res.condPicker = await page.evaluate(() => {
    const dlg = document.querySelector('[role=dialog], .modal-overlay, .condition-browser, .gm-condition-picker');
    const b = dlg?.getBoundingClientRect();
    return dlg ? { cls: dlg.className, top: Math.round(b.top), h: Math.round(b.height), w: Math.round(b.width), fixed: getComputedStyle(dlg).position } : null;
  });
  await shot(page, `${which}-cond-picker`);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  // audit testi delle tre tab (combat/session + library + encounters), editor, archivio
  const audits = {};
  await page.evaluate(() => window.scrollTo(0, 0));
  audits.combat_session = await page.evaluate(AUDIT);
  for (const [id, key] of [['gm-tab-library', 'combat_library'], ['gm-tab-encounters', 'combat_encounters']]) {
    await page.locator('#' + id).click(); await page.waitForTimeout(700);
    audits[key] = await page.evaluate(AUDIT);
    await shot(page, `${which}-${key}`, { fullPage: true });
  }
  await page.locator('#gm-tab-session').click();
  await page.locator('.gm-mode-tab').nth(1).click(); await page.waitForTimeout(900);
  audits.editor = await page.evaluate(AUDIT);
  res.editorLayout = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth }));
  await shot(page, `${which}-editor`, { fullPage: true });
  await page.locator('.gm-mode-tab').nth(2).click(); await page.waitForTimeout(2500);
  audits.archive = await page.evaluate(AUDIT);
  await page.locator('.gm-creature-row').first().click().catch(() => {}); await page.waitForTimeout(800);
  audits.archive_detail = await page.evaluate(AUDIT);
  await shot(page, `${which}-archive`, { fullPage: true });
  res.audits = audits;
} catch (e) { res.error = String(e).slice(0, 400); await shot(page, `${which}-error`).catch(() => {}); }
finally {
  res.logs = logs.filter(l => !/\[proficiency\]/.test(l)).slice(0, 15);
  fs.writeFileSync(`${OUT}/${which}.json`, JSON.stringify(res, null, 1));
  await browser.close();
}
console.log(which, res.error || 'ok');
