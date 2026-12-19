// Richiede nel profilo un PG e il materiale custom "Test-Alloy" (vedi crea-materiale.mjs).
import { launch, done, shot, sheet, firstId } from '../lib.mjs';
const { ctx, page, logs } = await launch();
try {
const id = await firstId(page);
await sheet(page, id);
await page.getByRole('button', { name: /^Armi$/ }).click(); await page.waitForTimeout(500);
await page.getByRole('button', { name: /Aggiungi arma/ }).click(); await page.waitForTimeout(800);
await page.getByPlaceholder(/Cerca/).first().fill('Spada lunga'); await page.waitForTimeout(600);
await page.getByText('Spada Lunga', { exact: true }).or(page.getByText('Spada lunga', { exact: true })).last().click(); await page.waitForTimeout(800);
console.log(await page.evaluate(() => [...document.querySelectorAll('.selection-modal button, .modal-overlay button')].map(b => b.innerText.trim()).filter(Boolean).join(' | ')));
await shot(page, 'longsword-detail');
// try to set material in the add dialog if present
const msel = page.locator('select').filter({ has: page.locator('option', { hasText: 'Test-Alloy' }) });
console.log('material select in add dialog:', await msel.count());
await page.getByRole('button', { name: /^Regala$/ }).click(); await page.waitForTimeout(900);
await page.keyboard.press('Escape'); await page.waitForTimeout(500);
await page.getByTitle(/Opzioni arma/i).last().click(); await page.waitForTimeout(800);
await page.locator('select').filter({ has: page.locator('option', { hasText: 'Test-Alloy' }) }).first().selectOption('custom:test-alloy'); await page.waitForTimeout(400);
await page.getByRole('button', { name: /^Regala$/ }).click(); await page.waitForTimeout(900);
await page.keyboard.press('Escape').catch(()=>{});
await shot(page, 'longsword-alloy');
console.log('titles', await page.evaluate(() => [...document.querySelectorAll('.tab-content h3, .tab-content [class*=weapon-name], .tab-content strong')].map(e => e.innerText).slice(0,10).join(' | ')));
await page.getByTitle('Riponi').last().click(); await page.waitForTimeout(600);
await page.getByRole('button', { name: /^Equipaggiamento$/ }).click(); await page.waitForTimeout(600);
await page.getByText(/Spada Lunga|Spada lunga/).first().click(); await page.waitForTimeout(1000);
await shot(page, 'inv-longsword-detail');
console.log(await page.evaluate(() => { const m = document.querySelector('.modal-overlay, [role=dialog]'); return m ? m.innerText.replace(/\n+/g,' | ').slice(0, 1800) : 'no modal'; }));
} catch (e) { console.log('ERR', String(e).slice(0, 800)); await shot(page, 'err'); }
await done(ctx, logs, 'longsword-alloy');
