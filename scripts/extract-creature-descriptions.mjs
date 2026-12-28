// Prepara il file di un lotto di descrizioni delle creature (src/data/i18n/creatures-descriptions/<nome>.it.json), con `it` vuoto, per un traduttore.
// Formato: { _nota, lotto, entries: [{ id, name, en, it }] }; la chiave di ricerca e' `en` normalizzato (la resa lo cerca al momento di disegnare).
//
// Uso (serve vite-node; in un worktree nuovo prima `npm run generate:pf2e-data`):
//   npx vite-node scripts/extract-creature-descriptions.mjs -- --out d01 --names "Giant Rat,Eagle,Electric Eel"
//   npx vite-node scripts/extract-creature-descriptions.mjs -- --out d02 --min-level -1 --max-level 3 --source "Pathfinder Monster Core" --max-chars 55000
//   npx vite-node scripts/extract-creature-descriptions.mjs -- --out d03 --names "Adept" --dry     (solo statistiche)
//
// Idempotente: le voci gia' nel file `--out` restano dove sono (con la loro traduzione); le descrizioni gia' in un ALTRO file di
// `creatures-descriptions/` o gia' tradotte non si ripetono; quelle sparite dai dati sono solo segnalate (mai cancellate). Un file illeggibile
// FERMA lo script. Si ferma a `--max-chars` caratteri inglesi per lotto (circa la misura di una sessione: 55000 se non detto).
import fs from 'node:fs';
import path from 'node:path';
import { collectCreatureDescriptions } from '../src/utils/creatureDescriptionsExtract';
import { normalizeSummonText } from '../src/utils/creatureTextKey';
import { creatureDescriptionIt } from '../src/utils/creatureDescriptions';
import { loadSummonTexts } from '../src/utils/summonTexts';

const args = process.argv.slice(2);
const value = flag => { const i = args.indexOf(flag); return i < 0 ? undefined : args[i + 1]; };
const numeric = (flag, fallback) => {
    const raw = value(flag);
    if (raw === undefined) return fallback;
    const n = Number(raw);
    if (!Number.isFinite(n)) { console.error(`Errore: ${flag} richiede un numero, ricevuto «${raw}».`); process.exit(1); }
    return n;
};
const out = value('--out');
if (!out || !/^d\d{2}$/.test(out)) { console.error('Errore: --out richiede un nome come d01, d02, ... (un file per sessione di traduzione).'); process.exit(1); }
const dry = args.includes('--dry');
const maxChars = numeric('--max-chars', 55000);
const filter = {
    names: value('--names')?.split(',').map(s => s.trim()).filter(Boolean),
    minLevel: value('--min-level') === undefined ? undefined : numeric('--min-level'),
    maxLevel: value('--max-level') === undefined ? undefined : numeric('--max-level'),
    source: value('--source'),
    summonAnimals: args.includes('--animals'),
};
const dir = path.resolve('src/data/i18n/creatures-descriptions');
const fileOf = name => path.join(dir, `${name}.it.json`);
const NOTE = "Descrizioni italiane (non ufficiali) delle creature. Chiave = «en» (testo inglese come esce dal convertitore). Compila SOLO «it» (vuoto = resta inglese); non cambiare «id», «name», «en». Regole: docs/report/trad-evocati.md e docs/GLOSSARIO-IT.md; distanze in metri (5 ft = 1,5 m), pesi in chili (1 lb = 0,5 kg). Rigenera con scripts/extract-creature-descriptions.mjs.";

function readFile(file) {
    let raw;
    try { raw = fs.readFileSync(file, 'utf8'); } catch (error) {
        if (error && error.code === 'ENOENT') return { entries: [] };
        throw new Error(`Impossibile leggere ${file}: ${error.message}`);
    }
    try { return JSON.parse(raw); } catch (error) { throw new Error(`${file} non e' JSON valido, lo script si ferma senza scrivere nulla: ${error.message}`); }
}

await loadSummonTexts();
const others = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => /^(?:d\d{2}|n[1-6][abc]-\d{2})\.it\.json$/.test(f) && f !== `${out}.it.json`) : [];
const elsewhere = new Set(others.flatMap(f => readFile(path.join(dir, f)).entries.map(e => normalizeSummonText(e.en))));
const existing = readFile(fileOf(out)).entries;
const placed = new Set(existing.map(e => normalizeSummonText(e.en)));
const { descriptions, creatureCount } = await collectCreatureDescriptions(filter);
const gone = [...placed].filter(key => !descriptions.has(key));

const fresh = [];
let chars = existing.reduce((sum, e) => sum + e.en.length, 0);
for (const stat of descriptions.values()) {
    const key = normalizeSummonText(stat.en);
    if (placed.has(key) || elsewhere.has(key) || creatureDescriptionIt(stat.en) !== undefined) continue;
    if (chars + stat.en.length > maxChars && fresh.length + existing.length > 0) break;
    fresh.push({ id: stat.id, name: stat.name, en: stat.en, it: '' });
    chars += stat.en.length;
}
const entries = [...existing, ...fresh];
console.log(`creature lette: ${creatureCount}; descrizioni distinte che passano il filtro: ${descriptions.size}; gia' nel file: ${existing.length}; nuove: ${fresh.length}; caratteri inglesi: ${chars}`);
if (gone.length) console.log(`ATTENZIONE: ${gone.length} voci del file non compaiono piu' nei dati con questo filtro (lasciate dove sono).`);
if (!dry) {
    fs.mkdirSync(dir, { recursive: true });
    const lines = entries.map(e => '    ' + JSON.stringify(e)).join(',\n');
    fs.writeFileSync(fileOf(out), `{\n  "_nota": ${JSON.stringify(NOTE)},\n  "lotto": ${Number(out.slice(1))},\n  "entries": [\n${lines}\n  ]\n}\n`);
    console.log('file scritto:', fileOf(out));
}
