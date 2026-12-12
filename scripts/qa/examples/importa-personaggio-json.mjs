// Richiede dl/char-custom.json, dl/char-mago.json, dl/char-ranger.json (export "Esporta come JSON" dei PG) nella cartella di lavoro.
import { launch, ready, done, chars, shot, body, newChar } from '../lib.mjs';
const { ctx, page, logs } = await launch({ profile: 'p2' });
await ready(page);
await newChar(page);
await page.getByText(/^Menu$/).first().click(); await page.waitForTimeout(500);
console.log('files', await page.locator('input[type=file]').count());
for (const k of ['custom', 'mago', 'ranger']) {
  const n0 = (await chars(page)).length;
  const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 8000 }), page.getByText('Importa da JSON').first().click()]);
  await fc.setFiles(`dl/char-${k}.json`); await page.waitForTimeout(2500);
  console.log(k, 'chars', n0, '->', (await chars(page)).length, logs.filter(l => /dialog|error|pageerror/.test(l)).slice(-2));
  if (!(await page.getByText('Importa da JSON').count())) await page.getByText(/^Menu$/).first().click().catch(()=>{});
  await page.waitForTimeout(500);
}
await shot(page, 'b-import-chars');
const all = await chars(page); console.log(all.map(c => c.name + '|' + c.ancestryId + '|' + c.classId + '|' + c.level + '|' + c.id).join('\n'));
await done(ctx, logs, 'importa-personaggio-json');
