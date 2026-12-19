// Menu "Custom: incrementi / slot": incrementi di caratteristica e di abilità extra, round trip di livello.
import { launch, ready, sheet, firstId, shot, done, setLevel, chars, openCustomSlots, modal, closeTop } from '../lib.mjs';
const { ctx, page, logs } = await launch({ profile: 'p1' });
await ready(page);
await sheet(page, await firstId(page));
const abil = () => page.evaluate(() => document.body.innerText.slice(0,500).split('\n').join(' ').match(/FOR .*?CAR \d+ \S+/)?.[0]);
const athl = () => page.evaluate(() => document.body.innerText.match(/Atletica\s*\n\s*\w\s*\n\s*([+\-−]\d+)/)?.[1]);
console.log('base', await abil(), 'atl', await athl());
await openCustomSlots(page);
const m = modal(page);
console.log(await page.evaluate(() => [...document.querySelectorAll('.modal-overlay select')].slice(0,6).map(s=>s.getAttribute('aria-label')+'='+s.value).join(' ; ')));
await m.locator('select[aria-label="Forza 2"]').selectOption('2');
await m.locator('select[aria-label="Costituzione 3"]').selectOption('1');
await page.waitForTimeout(800);
await shot(page, 'a10-abil-modal');
await m.getByRole('tab', { name: 'Incrementi abilità' }).click();
await m.locator('label', { hasText: 'Livello 3' }).locator('select').selectOption('2');
await page.waitForTimeout(500);
await closeTop(page); await page.waitForTimeout(2500);
const c = (await chars(page))[0];
console.log(JSON.stringify(c.extraAbilityIncreases), JSON.stringify(c.extraSkillIncreases));
console.log('L3', await abil(), 'atl', await athl(), 'PF', await page.evaluate(() => document.body.innerText.match(/(\d+)\s*\n?\s*\/\s*\n?\s*(\d+)\s*\n\s*PF/i)?.slice(1).join('/')));
await shot(page, 'a11-abil-sheet');
for (const l of [2, 1, 3]) { await setLevel(page, l); await page.waitForTimeout(1500); console.log('L'+l, await abil(), await page.evaluate(() => document.body.innerText.match(/(\d+)\s*\n?\s*\/\s*\n?\s*(\d+)\s*\n\s*PF/i)?.slice(1).join('/'))); }
console.log(await page.evaluate(() => [...document.querySelectorAll('.choice-label')].map(e => e.innerText).filter(x => /AUMENTO|INCREMENT/i.test(x)).join(' | ')));
await done(ctx, logs, 'slot-caratteristica-abilita');
