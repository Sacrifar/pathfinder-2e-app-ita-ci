// Richiede un PG (l'ultimo) con un'arma e il materiale custom "Test-Alloy" nel pack.
import { launch, ready, sheet, lastId, shot, done, chars, sheetTab, modal } from '../lib.mjs';
const { ctx, page, logs } = await launch({ profile: 'p1' });
await ready(page);
await sheet(page, await lastId(page));
await sheetTab(page, 'Armi');
console.log('opzioni', await page.locator('[title="Opzioni arma"]').count());
await page.locator('[title="Opzioni arma"]').first().click(); await page.waitForTimeout(700);
const m = modal(page);
await m.locator('select').filter({ hasText: 'Test-Alloy' }).first().selectOption({ label: 'Test-Alloy (Standard)' }); await page.waitForTimeout(500);
await m.locator('select').filter({ hasText: 'Grado alto' }).first().selectOption({ label: 'Grado alto (Liv. 0, 0 gp)' }); await page.waitForTimeout(300);
await m.getByRole('button', { name: 'Regala' }).click(); await page.waitForTimeout(1500);
await page.waitForTimeout(2000);
const c = (await chars(page)).at(-1);
console.log(JSON.stringify(c.equipment?.filter(e => /Spada/.test(e.name || e.itemId || '')).map(e => ({ n: e.name, k: Object.keys(e).join(',') , m: e.material, g: e.materialGrade }))).slice(0, 600));
await shot(page, 'b-arma-mat-done');
await done(ctx, logs, 'materiale-su-arma');
