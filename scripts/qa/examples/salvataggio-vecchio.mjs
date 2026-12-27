// Simula un salvataggio "vecchio" (senza i campi aggiunti di recente) e verifica che la scheda si apra e migri.
// Richiede dl/char-ranger.json e dl/char-mago.json (export "Esporta come JSON") nella cartella di lavoro.
import { launch, ready, sheet, done, chars, readState, sheetTab, shot } from '../lib.mjs';
import fs from 'fs';
const { ctx, page, logs } = await launch({ profile: 'p4', fresh: true });
await ready(page);
const strip = ['customPack', 'extraAbilityIncreases', 'extraFeatSlots', 'extraSkillIncreases', 'pets', 'buffs', 'variantRules', 'activeConditionalDamage', 'activeCompositions', 'customResources', 'restCooldowns', 'dailyFeatUses', 'tactics', 'archetypeDedications', 'generalStats', 'classDCs', 'senses', 'unassignedLanguageSlots', 'fastHealing', 'kineticistJunctions', 'championData', 'guardianTaunt', 'heritageId'];
const orig = ['ranger', 'mago'].map(k => JSON.parse(fs.readFileSync(`dl/char-${k}.json`, 'utf8')));
const old = orig.map((c, i) => { const o = { ...c, id: 'old-' + i }; strip.forEach(k => delete o[k]); return o; });
await page.evaluate(o => localStorage.setItem('pf2e-characters', JSON.stringify(o)), old);
for (const [i, k] of ['ranger', 'mago'].entries()) {
  await sheet(page, 'old-' + i); await page.waitForTimeout(1500);
  console.log(k, JSON.stringify(await readState(page)), 'body ok', (await page.evaluate(() => document.body.innerText.length)));
  await sheetTab(page, 'Talenti'); await sheetTab(page, 'Dettagli');
}
const after = await chars(page);
console.log('keys regained', after.map(c => ['pets', 'extraFeatSlots', 'buffs', 'variantRules'].filter(k => k in c).join(',')).join(' / '));
console.log('feats kept', after.map(c => c.feats.length).join(','), 'orig', orig.map(c => c.feats.length).join(','));
await shot(page, 'b-old-save');
await done(ctx, logs, 'salvataggio-vecchio');
console.log('LOGS', logs.filter(l => !/apple-mobile/.test(l)).join('\n').slice(0, 800));
