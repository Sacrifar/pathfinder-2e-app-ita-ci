// Riempie gli slot talento "Custom" extra (generale, classe, stirpe, abilità) con il primo risultato di ricerca.
import { launch, ready, sheet, firstId, shot, done, pickFirst, chars, setLevel } from '../lib.mjs';
const { ctx, page, logs } = await launch({ profile: 'p1' });
await ready(page);
await sheet(page, await firstId(page));
const picks = {};
picks.gen = await pickFirst(page, 'Talento generale .Custom.', 'Toughness');
picks.cls = await pickFirst(page, 'Talento di classe .Custom.', 'Power Attack');
picks.anc = await pickFirst(page, 'Talento di stirpe .Custom.', 'Natural Ambition');
picks.skl = await pickFirst(page, 'Talento di abilità .Custom.', 'Experienced Professional');
console.log(JSON.stringify(picks));
await page.waitForTimeout(2500);
const c = (await chars(page))[0];
console.log(JSON.stringify(c.feats.map(f => [f.featId, f.level, f.slotType ?? f.source ?? f.type, f.extraSlot ?? ''])));
console.log(Object.keys(c.feats.at(-1)).join(','));
await shot(page, 'a6-slots-filled');
console.log('HP', await page.evaluate(() => document.body.innerText.match(/(\d+\s*\/\s*\d+)\s*\n?\s*PF/i)?.[0]));
await done(ctx, logs, 'slot-talento-extra');
