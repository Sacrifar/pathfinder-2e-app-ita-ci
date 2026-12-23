// Legge lo stato (livello, CA, PF, TS, percezione...) di alcuni PG in un profilo e lo scrive in dl/state-<profilo>.json,
// per confrontare due versioni dell'app (es. prima/dopo un cambio dati).
// Uso: QA_IDS='{"custom":"<id>","mago":"<id>","ranger":"<id>"}' node stato-personaggi-confronto.mjs <profilo>
// (le chiavi "custom", "mago", "ranger" attivano controlli extra: armi custom, incantesimi, compagni; altre chiavi leggono solo lo stato).
import { launch, ready, sheet, done, chars, readState, sheetTab, shot } from '../lib.mjs';
import fs from 'fs';
const prof = process.argv[2] || 'p1';
const ids = JSON.parse(process.env.QA_IDS || '{}');
if (!Object.keys(ids).length) { console.error('Imposta QA_IDS con una mappa chiave->id personaggio (vedi intestazione).'); process.exit(1); }
const { ctx, page, logs } = await launch({ profile: prof });
await ready(page);
const out = {};
for (const [k, id] of Object.entries(ids)) {
  await sheet(page, id); await page.waitForTimeout(1500);
  const st = await readState(page);
  const plan = await page.evaluate(() => [...document.querySelectorAll('.choice-content')].slice(0, 14).map(e => e.innerText.replace(/\n/g, ':')).join(' | '));
  const weapons = (k === 'custom') ? (await sheetTab(page, 'Armi'), await page.evaluate(() => document.body.innerText.match(/Test.*Spada.*/)?.[0])) : '';
  let extra = '';
  if (k === 'ranger') { await sheetTab(page, 'Compagni'); extra = await page.evaluate(() => document.body.innerText.split('COMPAGNI').pop().slice(0, 300).split('\n').join(' | ')); }
  if (k === 'mago') { await sheetTab(page, 'Incantesimi'); extra = String((await page.evaluate(() => document.body.innerText)).includes('Fuoco di Prova')); }
  out[k] = { st, plan, weapons, extra };
}
fs.mkdirSync('dl', { recursive: true });
fs.writeFileSync(`dl/state-${prof}.json`, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out).slice(0, 2500));
await done(ctx, logs, 'stato-personaggi-confronto-' + prof);
