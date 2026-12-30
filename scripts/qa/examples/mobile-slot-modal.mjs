// Uso: QA_SHEET_ID=<id di un PG esistente nel profilo p1> node mobile-slot-modal.mjs
import { launch, ready, sheet, shot, done, body, modal } from '../lib.mjs';
import { testo } from '../testi-app.mjs';
const sheetId = process.env.QA_SHEET_ID;
if (!sheetId) { console.error('Imposta QA_SHEET_ID con l\'id di un personaggio del profilo p1.'); process.exit(1); }
const { ctx, page, logs } = await launch({ profile: 'p1', mobile: true });
await ready(page);
const ov = (l) => page.evaluate(l => { const de = document.documentElement; const m = [...document.querySelectorAll('.modal-overlay')].pop(); const sm = m?.querySelector('.selection-modal, [class*=modal]'); const r = sm?.getBoundingClientRect(); const wide = m ? [...m.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 2; }).slice(0, 3).map(e => e.tagName + '.' + String(e.className).slice(0, 25)) : []; return `${l}: docW=${de.scrollWidth}/${innerWidth} modal=${r ? Math.round(r.width) + 'x' + Math.round(r.height) + '@' + Math.round(r.left) : 'none'} wide=${wide.join(',')}`; }, l);
await sheet(page, sheetId); await page.waitForTimeout(1500);
await page.locator('header button, .mobile-header button, button').first().click(); await page.waitForTimeout(600);
await shot(page, 'c-menu');
console.log((await page.evaluate(() => document.body.innerText)).split('\n').filter(l => /Custom|Pack|Esporta|slot/i.test(l)).slice(0, 8).join(' | '));
await page.getByText('Custom: incrementi / slot').click(); await page.waitForTimeout(700);
console.log(await ov('slot modal'));
await shot(page, 'c-slots-1');
await modal(page).getByRole('tab', { name: 'Slot talento' }).click(); await page.waitForTimeout(300);
console.log(await ov('slot tab talenti'));
await modal(page).locator('select').nth(0).selectOption({ label: testo('builder.generalFeat') });
await modal(page).locator('select').nth(1).selectOption({ label: 'Livello 3' });
await modal(page).getByRole('button', { name: 'Aggiungi' }).click(); await page.waitForTimeout(300);
await shot(page, 'c-slots-2');
await modal(page).getByRole('tab', { name: testo('customSlots.tab.abilities') }).click(); await page.waitForTimeout(300);
console.log(await ov('slot tab caratteristiche'));
await shot(page, 'c-slots-3');
await modal(page).getByRole('tab', { name: 'Incrementi abilità' }).click(); await page.waitForTimeout(300);
console.log(await ov('slot tab abilita'));
console.log('chiudi visibile:', await modal(page).getByRole('button', { name: /^Chiudi$/ }).last().isVisible(), await modal(page).getByRole('button', { name: /^Chiudi$/ }).last().evaluate(b => { const r = b.getBoundingClientRect(); return Math.round(r.bottom) + '/' + innerHeight; }));
await done(ctx, logs, 'mobile-slot-modal');
