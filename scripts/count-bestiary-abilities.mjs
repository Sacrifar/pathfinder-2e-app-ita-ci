// Conta nel bestiario completo (tutte le creature dei pack Foundry) i nomi e i testi di capacità più frequenti
// che l'app NON sa ancora rendere in italiano (né a regola, né dai lotti degli evocati). Sola lettura: non scrive nulla nel repo.
//
// Uso (vite-node per import.meta.glob; in un worktree nuovo prima `npm run generate:pf2e-data`):
//   npx vite-node scripts/count-bestiary-abilities.mjs                  # stampa le prime 60 voci per nomi e testi
//   npx vite-node scripts/count-bestiary-abilities.mjs -- --top 200     # più voci
//   npx vite-node scripts/count-bestiary-abilities.mjs -- --out <file>  # scrive il JSON completo (fuori dal repo)
import fs from 'node:fs';
import { getCreatureIndex, loadCreature } from '../src/data/creatureIndex';
import { foundryCreatureToGMMonster } from '../src/utils/foundryCreatureToGMMonster';
import { actionTextFamilyIt, abilityNameIt } from '../src/utils/summonLocalization';
import { loadSummonTexts, normalizeSummonText, summonTextIt } from '../src/utils/summonTexts';
import { loadContentTranslations } from '../src/data/i18n';

const args = process.argv.slice(2);
const argValue = flag => { const i = args.indexOf(flag); return i >= 0 ? args[i + 1] : undefined; };
const top = Number(argValue('--top') ?? 60);
const outFile = argValue('--out');

await loadContentTranslations();
await loadSummonTexts();

const index = await getCreatureIndex();
const names = new Map(); // nome inglese -> { count, sample }
const texts = new Map(); // testo normalizzato -> { name, count, sample }
let creatureCount = 0;
let abilityTotal = 0;
let nameTranslated = 0;
let textTranslated = 0;
const creaturesWithAllNames = { full: 0 };

for (const entry of index) {
    const creature = await loadCreature(entry.id);
    if (!creature) continue;
    const monster = foundryCreatureToGMMonster(creature, { id: `db:${entry.id}` });
    creatureCount++;
    let allNames = true;
    for (const action of monster.actions) {
        abilityTotal++;
        const nameKnown = abilityNameIt(action.name) !== action.name;
        if (nameKnown) nameTranslated++; else {
            allNames = false;
            const known = names.get(action.name) ?? { count: 0, sample: entry.name };
            known.count++;
            names.set(action.name, known);
        }
        const en = normalizeSummonText(action.text ?? '');
        if (!en) continue;
        const textKnown = actionTextFamilyIt({ name: action.name, text: en }) !== undefined || summonTextIt(en) !== undefined;
        if (textKnown) { textTranslated++; continue; }
        const known = texts.get(en) ?? { name: action.name, count: 0, sample: entry.name };
        known.count++;
        texts.set(en, known);
    }
    if (allNames) creaturesWithAllNames.full++;
}

const rank = map => [...map.entries()].sort((a, b) => b[1].count - a[1].count);
const rankedNames = rank(names);
const rankedTexts = rank(texts);
const sum = list => list.reduce((s, [, v]) => s + v.count, 0);

console.log(`creature: ${creatureCount}; capacità totali: ${abilityTotal}`);
console.log(`nomi già tradotti: ${nameTranslated} (${((nameTranslated / abilityTotal) * 100).toFixed(1)}%); nomi distinti da tradurre: ${rankedNames.length} (${sum(rankedNames)} occorrenze)`);
console.log(`testi già tradotti: ${textTranslated}; testi distinti da tradurre: ${rankedTexts.length} (${sum(rankedTexts)} occorrenze)`);
console.log(`creature con TUTTI i nomi di capacità tradotti: ${creaturesWithAllNames.full}`);
let acc = 0;
console.log('\n== NOMI più frequenti (occorrenze, % cumulata sulle occorrenze mancanti) ==');
rankedNames.slice(0, top).forEach(([name, v]) => { acc += v.count; console.log(`${String(v.count).padStart(5)}  ${(acc / sum(rankedNames) * 100).toFixed(1).padStart(5)}%  ${name}  [${v.sample}]`); });
acc = 0;
console.log('\n== TESTI più frequenti ==');
rankedTexts.slice(0, top).forEach(([en, v]) => { acc += v.count; console.log(`${String(v.count).padStart(5)}  ${(acc / sum(rankedTexts) * 100).toFixed(1).padStart(5)}%  ${v.name}: ${en.slice(0, 110)}`); });

if (outFile) {
    fs.writeFileSync(outFile, JSON.stringify({
        creatureCount, abilityTotal, nameTranslated, textTranslated,
        names: rankedNames.map(([name, v]) => ({ name, count: v.count, sample: v.sample })),
        texts: rankedTexts.map(([en, v]) => ({ name: v.name, en, count: v.count, sample: v.sample })),
    }, null, 1));
    console.log('\nJSON completo scritto in', outFile);
}
