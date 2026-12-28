// Riproduzione: retaggio custom versatile duplicato nel picker retaggi (chiave React duplicata).
import { launch, ready, openPack, tab, newBtn, save, fillIn, newChar, selectRow, clickRow, modal, modalText, done, shot } from '../lib.mjs';
import { testo, voce } from '../testi-app.mjs';
const { ctx, page, logs } = await launch({ profile: 'p5', fresh: true });
await ready(page); await openPack(page);
await tab(page, voce('customPackUi.tab.heritages')); await newBtn(page); await fillIn(page, 'Nome', 'Test Retaggio'); await save(page);
await page.getByRole('button', { name: /^Chiudi$/ }).first().click(); await page.waitForTimeout(500);
await newChar(page); await selectRow(page, 'Stirpe', 'Umano');
const before = logs.length;
await clickRow(page, testo('builder.heritage')); await page.waitForTimeout(800);
const t = await modalText(page, 4000);
console.log('voci Test Retaggio nel picker (Umano):', (t.match(/Test Retaggio/g) || []).length);
console.log('errori dopo apertura picker:', logs.slice(before).filter(l => /same key/.test(l)).length);
await shot(page, 'd1-picker');
await done(ctx, logs, 'repro-D1-retaggio-doppio');
