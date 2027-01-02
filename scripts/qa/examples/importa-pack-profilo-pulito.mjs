// Richiede dl/custom-pack.json (prodotto da esporta-pack.mjs) nella cartella di lavoro.
import { launch, ready, openPack, done, shot, tab } from '../lib.mjs';
import fs from 'fs';
const { ctx, page, logs } = await launch({ profile: 'p2', fresh: true, tieni: true }); // lo riusa importa-personaggio-json.mjs
await ready(page); await openPack(page);
console.log('prima', (await page.evaluate(() => document.querySelector('.custom-pack-modal').innerText)).split('\n').filter(l => /\(\d+\)/.test(l)).join(' | '));
await page.locator('.custom-pack-modal input[type=file]').setInputFiles('dl/custom-pack.json'); await page.waitForTimeout(1500);
console.log('dialogs/log', logs.slice(-3));
console.log('dopo', (await page.evaluate(() => document.querySelector('.custom-pack-modal').innerText)).split('\n').filter(l => /\(\d+\)|Pet|Compagni|Famigli/.test(l)).join(' | '));
await shot(page, 'b-import-pack');
for (const t of [/Talenti/, /Stirpi/, /Classi/, /Materiali/, /Incantesimi/]) { await tab(page, t); console.log(String(t), (await page.evaluate(() => document.querySelector('.custom-pack-modal').innerText)).split('\n').slice(17, 21).join(' | ')); }
await tab(page, /^(Pet|Compagni)/); console.log('pet', (await page.evaluate(() => document.querySelector('.custom-pack-modal').innerText)).split('\n').slice(15, 28).join(' | '));
// Importa due volte (merge/duplicati?)
await page.locator('.custom-pack-modal input[type=file]').setInputFiles('dl/custom-pack.json'); await page.waitForTimeout(1500);
console.log('reimport', (await page.evaluate(() => document.querySelector('.custom-pack-modal').innerText)).split('\n').filter(l => /\(\d+\)/.test(l)).join(' | '));
await done(ctx, logs, 'importa-pack-profilo-pulito');
