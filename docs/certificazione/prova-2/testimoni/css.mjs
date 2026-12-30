// Prova 2: riproduzioni delle voci W (solo CSS). Apre la scheda vera nel dev server, misura il sintomo con i fogli di oggi, poi
// sostituisce nella pagina i due fogli con quelli della patch e rimisura: i sorgenti non si toccano.
//   QA_PORT=<porta> QA_PLAYWRIGHT_DIR=<cartella> node <repo>/docs/certificazione/prova-2/testimoni/css.mjs [Bxxx...]
// Si lancia da una cartella di lavoro fuori dal repo (profili di Chromium); esce con 1 se una voce non cambia.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { REPO, addFeat, done, openClassModal, openFixture, pagineTelefono, sheetTab } from '../../../../scripts/qa/lib.mjs';

const FOGLI = ['src/styles/mobile-character-sheet.css', 'src/styles/desktop.css'];
const PROVA = path.join(REPO, 'docs/certificazione/prova-2');

function fogliConPatch(id) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prova2-css-'));
  try {
    for (const f of FOGLI) {
      fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
      fs.writeFileSync(path.join(dir, f), fs.readFileSync(path.join(REPO, f), 'utf8').replace(/\r\n/g, '\n'));
    }
    const file = path.join(dir, 'p.patch');
    fs.writeFileSync(file, fs.readFileSync(path.join(process.env.PATCH_DIR || PROVA, `${id}.patch`), 'utf8').replace(/\r\n/g, '\n'));
    const r = spawnSync('git', ['-c', 'core.autocrlf=false', 'apply', file], { cwd: dir, encoding: 'utf8', env: { ...process.env, GIT_CEILING_DIRECTORIES: path.dirname(dir) } });
    if (r.status) throw new Error(r.stderr);
    return FOGLI.map(f => fs.readFileSync(path.join(dir, f), 'utf8'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
const metti = (page, testi) => page.evaluate(([fogli, testi]) => fogli.map((f, i) => {
  const s = [...document.querySelectorAll('style[data-vite-dev-id]')].find(e => e.dataset.viteDevId.replace(/\\/g, '/').endsWith(f));
  if (!s) return `manca ${f}`;
  s.textContent = testi[i].replace(/^\uFEFF/, ''); // con il BOM il primo blocco @media andrebbe perso
  return 'ok';
}), [FOGLI, testi]);

/** Va alla pagina del telefono (e, negli incantesimi, alla linguetta) che contiene `sel` visibile. */
async function vaiA(page, sel) {
  const visibile = attesa => page.locator(`${sel} >> visible=true`).first().waitFor({ timeout: attesa }).then(() => true, () => false);
  const viste = [];
  for await (const nome of pagineTelefono(page)) {
    viste.push(nome);
    const incantesimi = /magia|incantesimi/i.test(nome);
    if (incantesimi) await page.locator('.spells-panel, .spell-subtabs').first().waitFor({ timeout: 30000 }).catch(() => {});
    if (await visibile(incantesimi ? 2500 : 700)) return;
    if (!incantesimi) continue;
    for (const linguetta of await page.locator('.spell-subtabs .subtab-btn').all()) {
      await linguetta.click();
      if (await visibile(1500)) return;
    }
  }
  throw new Error(`nessuna pagina con ${sel} (viste: ${viste.join(', ')})`);
}
/** Righe a colonne: quanti figli si sovrappongono o tagliano il testo. */
const striscia = sel => page => page.evaluate(sel => {
  let sovrapposti = 0, tagliati = 0;
  for (const riga of document.querySelectorAll(sel)) {
    if (!riga.getClientRects().length) continue;
    if (riga.scrollWidth > riga.clientWidth + 1) tagliati++;
    const testi = [...riga.children].map(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }).filter(r => r.width);
    testi.forEach((a, i) => testi.slice(i + 1).forEach(b => {
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) sovrapposti++;
    }));
  }
  return { sovrapposti, tagliati };
}, sel);
const apriTalenti = async (page, dettaglio) => {
  await vaiA(page, '.mobile-level-section');
  const riga = page.locator('button.mobile-build-choice').filter({ hasText: /Talento di classe/i }).first();
  await riga.scrollIntoViewIfNeeded();
  await riga.click();
  await page.locator('.feat-browser-modal .browser-item').first().waitFor({ timeout: 15000 });
  if (dettaglio) { await page.locator('.feat-browser-modal .browser-item').first().click(); await page.waitForTimeout(500); }
};
const lista = page => page.evaluate(() => {
  const m = document.querySelector('.feat-browser-modal');
  const h = s => Math.round(m.querySelector(s)?.getBoundingClientRect().height ?? 0);
  // scorre .browser-content e il dettaglio può coprire la lista: conta solo ciò che si vede davvero
  const c = m.querySelector('.browser-content').getBoundingClientRect();
  const l = m.querySelector('.browser-list').getBoundingClientRect();
  const d = m.querySelector('.browser-detail').getBoundingClientRect();
  const alto = Math.max(c.top, l.top), basso = Math.min(c.bottom, l.bottom, d.height ? d.top : Infinity);
  const righe = [...m.querySelectorAll('.browser-item')].filter(e => { const r = e.getBoundingClientRect(); return r.top >= alto - 1 && r.bottom <= basso + 1; }).length;
  return { listaVisibile: Math.max(0, Math.round(basso - alto)), righeIntere: righe, dettaglio: h('.browser-detail'), filtri: h('.browser-filters') };
});

const VOCI = {
  B359: { fixture: 'Q31-mago-poligrafo-esoterico-L4', apri: p => vaiA(p, '.archetype-spellcasting-section'), misura: striscia('.archetype-spellcasting-section > .stat-breakdown'), male: (a, b) => b.sovrapposti + b.tagliati > a.sovrapposti + a.tagliati },
  B163: { fixture: 'Q23b-guerriero-innati-focus-L14', apri: p => vaiA(p, '.innate-stats-strip'), misura: striscia('.innate-stats-strip'), male: (a, b) => b.sovrapposti + b.tagliati > a.sovrapposti + a.tagliati },
  B368: { fixture: 'QLV-05-ladro-L9', apri: p => apriTalenti(p, true), misura: lista, male: (a, b) => b.listaVisibile < a.listaVisibile - 20 && b.righeIntere < a.righeIntere },
  B268: { fixture: 'QLV-05-ladro-L9', apri: async p => { await apriTalenti(p, true); await p.evaluate(() => document.querySelector('.feat-browser-modal .browser-filters-check').click()); await p.waitForTimeout(400); }, misura: lista, male: (a, b) => b.listaVisibile < a.listaVisibile - 20 && b.righeIntere < a.righeIntere },
  B685: {
    // fuori dalla riga azioni oggi solo la riga del secondo incantesimo (Slot Diviso) è flessibile: altrove il pulsante non si allarga
    fixture: 'Q10o-mago-oggetti-incantesimi-L10', mutate: c => addFeat(c, 'Split Slot'), relevel: true, apri: p => vaiA(p, '.second-spell-row .spell-action-btn'),
    misura: p => p.evaluate(() => ({ larghezze: [...document.querySelectorAll('.second-spell-row .spell-action-btn')].filter(e => e.getClientRects().length).map(e => e.offsetWidth) })),
    male: (a, b) => a.larghezze.length > 0 && b.larghezze.every((w, i) => w > a.larghezze[i] + 20),
  },
  B295: {
    fixture: 'QLV-05-ladro-L9', apri: async p => { if (!await openClassModal(p, { mobile: true })) throw new Error('modale di classe non aperto'); await p.locator('.rogue-tabs').waitFor(); },
    misura: p => p.evaluate(() => { const s = document.querySelector('.rogue-tabs'); const r = s.getBoundingClientRect(); return { fuori: [...s.children].filter(e => e.getBoundingClientRect().right > r.right + 1).length, larghezza: s.scrollWidth - s.clientWidth }; }),
    male: (a, b) => b.fuori > a.fuori,
  },
  B351: {
    fixture: 'QLV-05-ladro-L9', width: 768, height: 1024, apri: p => sheetTab(p, 'Attacchi').catch(() => sheetTab(p, 'Armi')),
    misura: p => p.evaluate(() => {
      const visibili = [...document.querySelectorAll('.desktop-layout *')].filter(e => e.getClientRects().length);
      const conTesto = visibili.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
      return {
        testoPiccolo: conTesto.filter(e => parseFloat(getComputedStyle(e).fontSize) < 11).length,
        bersagliPiccoli: visibili.filter(e => e.matches('button') && (e.offsetWidth < 24 || e.offsetHeight < 24)).length,
      };
    }),
    male: (a, b) => b.testoPiccolo > a.testoPiccolo && b.bersagliPiccoli >= a.bersagliPiccoli,
  },
};

let falliti = 0;
async function prova(id) {
  const v = VOCI[id];
  let ctx, logs;
  try {
    const oggi = FOGLI.map(f => fs.readFileSync(path.join(REPO, f), 'utf8'));
    const aperto = await openFixture(v.fixture, { mobile: !v.width, width: v.width, height: v.height, mutate: v.mutate, profile: `prova2-${id}`, replace: true, relevel: !!v.relevel });
    ({ ctx, logs } = aperto);
    const { page } = aperto;
    page.setDefaultTimeout(15000);
    await v.apri(page);
    const messi = await metti(page, oggi); await page.waitForTimeout(400);
    const scatto = nome => process.env.SCATTI && page.screenshot({ path: path.join(process.env.SCATTI, `${id}-${nome}.png`) });
    const a = await v.misura(page);
    await scatto('oggi');
    await metti(page, fogliConPatch(id)); await page.waitForTimeout(400);
    const b = await v.misura(page);
    await scatto('patch');
    const rosso = v.male(a, b);
    if (!rosso) falliti++;
    console.log(`${id} ${rosso ? 'SINTOMO PRESENTE' : 'NESSUN SINTOMO'} | oggi ${JSON.stringify(a)} | patch ${JSON.stringify(b)} | fogli ${messi.join(',')}`);
  } catch (err) { falliti++; console.log(`${id} ERRORE ${String(err).slice(0, 400)}`); }
  finally { if (ctx) await done(ctx, logs, id); }
}
// voci indipendenti, ognuna nel suo profilo: tre alla volta
const coda = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(VOCI);
await Promise.all([1, 2, 3].map(async () => { while (coda.length) await prova(coda.shift()); }));
process.exit(falliti ? 1 : 0);
