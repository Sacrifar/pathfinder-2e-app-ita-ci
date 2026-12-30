// Richiede un PG (l'ultimo) con un'arma e il materiale custom "Test-Alloy" nel pack.
import { launch, ready, sheet, lastId, shot, done, chars, sheetTab, modal } from '../lib.mjs';
const { ctx, page, logs } = await launch({ profile: 'p1' });
await ready(page);
await sheet(page, await lastId(page));
await sheetTab(page, 'Armi');
console.log('opzioni', await page.locator('[title="Opzioni arma"]').count());
await page.locator('[title="Opzioni arma"]').first().click(); await page.waitForTimeout(700);
const m = modal(page);
// per valore: le voci mostrano anche livello e prezzo, che cambiano
await m.locator('select:has(option[value="custom:test-alloy"])').selectOption('custom:test-alloy'); await page.waitForTimeout(500);
await m.locator('select:has(option[value="high"])').selectOption('high'); await page.waitForTimeout(300);
await m.locator('.modal-actions .give-btn').click(); await page.waitForTimeout(1500);
await page.waitForTimeout(2000);
const c = (await chars(page)).at(-1);
const conMateriale = c.equipment?.filter(e => JSON.stringify(e).includes('custom:test-alloy')) ?? [];
console.log('armi con il materiale', conMateriale.length, JSON.stringify(conMateriale).slice(0, 600));
await shot(page, 'b-arma-mat-done');
await done(ctx, logs, 'materiale-su-arma');
