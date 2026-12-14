// Estrae dal bestiario completo (6121 creature) i nomi e i testi di capacita' piu' frequenti ancora senza resa italiana
// e li distribuisce in 2 lotti (src/data/i18n/creatures-bestiary-texts/lotto-N.it.json), stesso formato di quelli degli evocati.
//
// Uso (serve vite-node; in un worktree nuovo prima `npm run generate:pf2e-data`):
//   npx vite-node scripts/extract-bestiary-texts.mjs -- --dry                      # solo statistiche
//   npx vite-node scripts/extract-bestiary-texts.mjs -- --min-text 5 --min-name 5  # scrive i lotti (soglie = occorrenze minime)
//
// Idempotente: le voci gia' nei lotti restano dove sono (con la loro traduzione); i testi nuovi vanno al lotto piu' piccolo;
// quelli spariti dai dati sono solo segnalati (mai cancellati). Un lotto illeggibile FERMA lo script. Testi gia' nei lotti degli
// evocati o coperti dalle famiglie a regola non vengono ripetuti (nessun testo in due lotti).
import fs from 'node:fs';
import path from 'node:path';
import { collectBestiaryTexts } from '../src/utils/bestiaryTextsExtract';
import { loadSummonTexts, normalizeSummonText, summonTextIt } from '../src/utils/summonTexts';
import { loadContentTranslations } from '../src/data/i18n';
import { abilityNameIt } from '../src/utils/summonLocalization';

const args = process.argv.slice(2);
const argValue = (flag, fallback) => {
    const i = args.indexOf(flag);
    if (i < 0) return fallback;
    const value = Number(args[i + 1]);
    if (args[i + 1] === undefined || !Number.isFinite(value) || value < 1) {
        console.error(`Errore: ${flag} richiede un numero intero >= 1 (occorrenze minime), ricevuto «${args[i + 1] ?? ''}».`);
        process.exit(1);
    }
    return Math.floor(value);
};
const minText = argValue('--min-text', 5);
const minName = argValue('--min-name', 5);
const dry = args.includes('--dry');
const bestiaryDir = path.resolve('src/data/i18n/creatures-bestiary-texts');
// quanti lotti `lotto-N.it.json` ci sono gia' (2 se la cartella e' vuota): il numero non e' piu' scritto nel codice
const BATCHES = Math.max(2, fs.existsSync(bestiaryDir) ? fs.readdirSync(bestiaryDir).filter(f => /^lotto-\d+\.it\.json$/.test(f)).length : 0);
const fileOf = n => path.join(bestiaryDir, `lotto-${n}.it.json`);
const NOTE = "Traduzioni italiane (non ufficiali) dei testi di capacità più frequenti del bestiario del GM. Chiave = «en» (testo inglese esatto, già con le annotazioni Foundry appiattite). Compila SOLO «it» (vuoto = resta inglese) e «names» (nome inglese della capacità → italiano, vuoto = non ancora tradotto); non cambiare «en», «name», «creatures». Regole di stile: docs/report/trad-evocati.md. Rigenera con scripts/extract-bestiary-texts.mjs.";

function readBatch(file) {
    let raw;
    try {
        raw = fs.readFileSync(file, 'utf8');
    } catch (error) {
        if (error && error.code === 'ENOENT') return { entries: [], names: {} };
        throw new Error(`Impossibile leggere ${file}: ${error.message}`);
    }
    try {
        const json = JSON.parse(raw);
        return { entries: json.entries ?? [], names: json.names ?? {} };
    } catch (error) {
        throw new Error(`${file} non è JSON valido, lo script si ferma senza scrivere nulla: ${error.message}`);
    }
}

await loadContentTranslations();
await loadSummonTexts();
const { creatureCount, texts, names } = await collectBestiaryTexts();

const existing = Array.from({ length: BATCHES }, (_, i) => readBatch(fileOf(i + 1)));
const batches = existing.map(b => b.entries);
const nameMaps = existing.map(b => b.names);
const placed = new Set(batches.flatMap(list => list.map(e => normalizeSummonText(e.en))));
// testi gia' nei lotti di OGNI altra cartella (evocati, mc, extra, ...): una cartella nuova entra da sola, niente elenco di lotti a mano
const otherDirs = fs.readdirSync(path.dirname(bestiaryDir), { withFileTypes: true })
    .filter(e => e.isDirectory() && /^creatures-[a-z]+-texts$/.test(e.name) && e.name !== path.basename(bestiaryDir))
    .map(e => path.join(path.dirname(bestiaryDir), e.name));
const summonKeys = new Set(otherDirs.flatMap(otherDir => fs.readdirSync(otherDir).filter(f => /\.it\.json$/.test(f))
    .flatMap(f => readBatch(path.join(otherDir, f)).entries.map(e => normalizeSummonText(e.en)))));
const chars = list => list.reduce((sum, e) => sum + e.en.length, 0);
const order = (a, b) => a.name.localeCompare(b.name) || a.en.localeCompare(b.en);

const fresh = [...texts.values()]
    .filter(s => s.count >= minText && !placed.has(s.en) && !summonKeys.has(s.en) && summonTextIt(s.en) === undefined)
    .map(s => ({ name: s.name, creatures: [...s.creatures].sort(), en: s.en, it: '' }));
const gone = [...placed].filter(en => !texts.has(en));
for (const e of fresh.sort(order)) {
    const smallest = batches.reduce((best, list, i) => (chars(list) < chars(batches[best]) ? i : best), 0);
    batches[smallest].push(e);
}
batches.forEach(list => list.sort(order));

// Nomi di capacita' ancora senza traduzione (placeholder vuoti nei `names`: lo script non li riempie)
const known = new Set(nameMaps.flatMap(m => Object.keys(m)));
const wanted = [...names.entries()]
    .filter(([name, count]) => count >= minName && !known.has(name) && abilityNameIt(name) === name)
    .sort((a, b) => a[0].localeCompare(b[0]));
wanted.forEach(([name], i) => { nameMaps[i % BATCHES][name] = ''; });
nameMaps.forEach(m => {
    const sorted = Object.entries(m).sort((a, b) => a[0].localeCompare(b[0]));
    for (const key of Object.keys(m)) delete m[key];
    for (const [k, v] of sorted) m[k] = v;
});

console.log(`creature: ${creatureCount}; testi distinti non a regola: ${texts.size}; soglie: testi >= ${minText}, nomi >= ${minName}`);
batches.forEach((list, i) => {
    const todo = list.filter(e => !e.it).length;
    const namesTodo = Object.values(nameMaps[i]).filter(v => !v).length;
    console.log(`lotto ${i + 1}: ${list.length} voci, ${chars(list)} caratteri, da tradurre ${todo}; nomi ${Object.keys(nameMaps[i]).length}, da tradurre ${namesTodo}`);
});
if (gone.length) console.log(`ATTENZIONE: ${gone.length} voci dei lotti non compaiono piu' nei dati (lasciate dove sono).`);
if (!dry) {
    fs.mkdirSync(bestiaryDir, { recursive: true });
    batches.forEach((list, i) => {
        const lines = list.map(e => '    ' + JSON.stringify(e)).join(',\n');
        const nameLines = Object.entries(nameMaps[i]).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n');
        fs.writeFileSync(fileOf(i + 1), `{\n  "_nota": ${JSON.stringify(NOTE)},\n  "lotto": ${i + 1},\n  "names": {\n${nameLines}\n  },\n  "entries": [\n${lines}\n  ]\n}\n`);
    });
    console.log('lotti scritti in', bestiaryDir);
}
