// Prepara i file di un sotto-lotto di testi di creatura (docs/report/lotti-testi-creature.md), con `it` vuoto, per chi traduce:
//   - descrizioni: src/data/i18n/creatures-descriptions/n<lotto><sotto>-NN.it.json  ({ _nota, lotto, entries: [{ id, name, en, it }] })
//   - testi di capacità: src/data/i18n/creatures-tranche-texts/n<lotto><sotto>-01.it.json  ({ _nota, lotto, names, entries: [{ name, creatures, en, it }] })
// Un file per ~55.000 caratteri inglesi (la misura di una tranche di traduzione); i file di uno stesso sotto-lotto si numerano 01, 02, ...
//
// Uso (serve vite-node; in un worktree nuovo prima `npm run generate:pf2e-data`; scandisce tutto il bestiario, ~45 s):
//   npx vite-node scripts/extract-creature-lot.mjs -- --lotto 1a            crea (o completa) i file del sotto-lotto 1a
//   npx vite-node scripts/extract-creature-lot.mjs -- --lotto 1a --dry      solo statistiche, niente file
//   npx vite-node scripts/extract-creature-lot.mjs -- --lotto 1a --max-chars 40000
//
// Idempotente: le voci già nei file del sotto-lotto restano dove sono (con la loro traduzione); le descrizioni e i testi già tradotti, o già in un
// ALTRO file, non si ripetono; quelle sparite dai dati sono solo segnalate (mai cancellate). Un file illeggibile FERMA lo script.
import fs from 'node:fs';
import path from 'node:path';
import { loadContentTranslations } from '../src/data/i18n';
import { normalizeSummonText } from '../src/utils/creatureTextKey';
import { CREATURE_TEXT_LOT_FILE_RE } from '../src/utils/creatureTextLots';
import { collectCreatureTextLots } from '../src/utils/creatureTextLotsExtract';
import { loadSummonTexts } from '../src/utils/summonTexts';

const args = process.argv.slice(2);
const value = flag => { const i = args.indexOf(flag); return i < 0 ? undefined : args[i + 1]; };
const key = value('--lotto');
const match = key && /^([1-6])([abc])$/.exec(key);
if (!match) { console.error('Errore: --lotto richiede un sotto-lotto come 1a, 3b, 6c.'); process.exit(1); }
const [, lot, sub] = match;
const dry = args.includes('--dry');
const maxChars = Number(value('--max-chars') ?? 55000);
if (!Number.isFinite(maxChars) || maxChars < 1000) { console.error('Errore: --max-chars richiede un numero (almeno 1000).'); process.exit(1); }

const i18n = path.resolve('src/data/i18n');
const descDir = path.join(i18n, 'creatures-descriptions');
const textDir = path.join(i18n, 'creatures-tranche-texts');
const nameOf = (n, ext = '') => `n${lot}${sub}-${String(n).padStart(2, '0')}${ext}.it.json`;
const NOTE_D = `Descrizioni italiane (non ufficiali) delle creature, sotto-lotto ${key} (docs/report/lotti-testi-creature.md). Chiave = «en» (testo inglese come esce dal convertitore). Compila SOLO «it» (vuoto = resta inglese); non cambiare «id», «name», «en». Regole: docs/report/lotti-testi-creature.md e docs/GLOSSARIO-IT.md; distanze in metri (5 ft = 1,5 m), pesi in chili (1 lb = 0,5 kg). Rigenera con scripts/extract-creature-lot.mjs.`;
const NOTE_T = `Testi di capacità delle creature (non ufficiali), sotto-lotto ${key} (docs/report/lotti-testi-creature.md). Chiave = «en». Compila SOLO «it» e, per le capacità senza nome italiano, «names» (nome inglese -> italiano); non cambiare «en», «name», «creatures». Regole: docs/report/lotti-testi-creature.md e docs/GLOSSARIO-IT.md. Rigenera con scripts/extract-creature-lot.mjs.`;

function readJson(file) {
    let raw;
    try { raw = fs.readFileSync(file, 'utf8'); } catch (error) {
        if (error && error.code === 'ENOENT') return null;
        throw new Error(`Impossibile leggere ${file}: ${error.message}`);
    }
    try { return JSON.parse(raw); } catch (error) { throw new Error(`${file} non e' JSON valido, lo script si ferma senza scrivere nulla: ${error.message}`); }
}
const filesOf = (dir, own) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => CREATURE_TEXT_LOT_FILE_RE.test(f) && (f.startsWith(`n${lot}${sub}-`) === own)).sort() : []);

await loadContentTranslations();
await loadSummonTexts();
const { descriptions, texts, creatureCount } = await collectCreatureTextLots();

// ---- descrizioni ----
const ownDescFiles = filesOf(descDir, true);
const elsewhere = new Set(filesOf(descDir, false).flatMap(f => (readJson(path.join(descDir, f))?.entries ?? []).map(e => normalizeSummonText(e.en))));
const placed = new Set(ownDescFiles.flatMap(f => (readJson(path.join(descDir, f))?.entries ?? []).map(e => normalizeSummonText(e.en))));
const wanted = descriptions.filter(d => d.lot === Number(lot) && d.sub === sub);
const gone = [...placed].filter(k => !wanted.some(d => normalizeSummonText(d.en) === k));
const fresh = wanted.filter(d => !d.translated && !placed.has(normalizeSummonText(d.en)) && !elsewhere.has(normalizeSummonText(d.en)));
const groups = [];
let current = [], chars = 0;
for (const d of fresh) {
    if (chars + d.en.length > maxChars && current.length) { groups.push(current); current = []; chars = 0; }
    current.push(d); chars += d.en.length;
}
if (current.length) groups.push(current);
console.log(`creature lette: ${creatureCount}; descrizioni del sotto-lotto ${key}: ${wanted.length}; gia' tradotte: ${wanted.filter(d => d.translated).length}; gia' nei file: ${placed.size}; nuove: ${fresh.length} (${fresh.reduce((n, d) => n + d.words, 0)} parole) in ${groups.length} file nuovi`);
if (gone.length) console.log(`ATTENZIONE: ${gone.length} voci dei file non compaiono piu' nei dati (lasciate dove sono).`);

// ---- testi di capacità ----
const ownTextFiles = filesOf(textDir, true);
const textsPlaced = new Set(ownTextFiles.flatMap(f => (readJson(path.join(textDir, f))?.entries ?? []).map(e => normalizeSummonText(e.en))));
const freshTexts = texts.filter(t => t.lot === Number(lot) && t.sub === sub && !t.translated && !textsPlaced.has(normalizeSummonText(t.en)));
console.log(`testi di capacità del sotto-lotto ${key}: ${texts.filter(t => t.lot === Number(lot) && t.sub === sub).length}; nuovi: ${freshTexts.length}; nomi di capacità senza resa: ${[...new Set(freshTexts.filter(t => !t.nameIt).map(t => t.name))].join(', ') || 'nessuno'}`);

if (!dry) {
    const nextNumber = ownDescFiles.length + 1;
    fs.mkdirSync(descDir, { recursive: true });
    groups.forEach((group, i) => {
        const lines = group.map(d => '    ' + JSON.stringify({ id: d.id, name: d.name, en: d.en, it: '' })).join(',\n');
        const file = path.join(descDir, nameOf(nextNumber + i));
        fs.writeFileSync(file, `{\n  "_nota": ${JSON.stringify(NOTE_D)},\n  "lotto": ${lot},\n  "entries": [\n${lines}\n  ]\n}\n`);
        console.log('file scritto:', file);
    });
    if (freshTexts.length) {
        fs.mkdirSync(textDir, { recursive: true });
        const number = ownTextFiles.length + 1;
        const lines = freshTexts.map(t => '    ' + JSON.stringify({ name: t.name, creatures: t.creatureNames, en: t.en, it: '' })).join(',\n');
        const file = path.join(textDir, nameOf(number));
        fs.writeFileSync(file, `{\n  "_nota": ${JSON.stringify(NOTE_T)},\n  "lotto": ${lot},\n  "names": {},\n  "entries": [\n${lines}\n  ]\n}\n`);
        console.log('file scritto:', file);
    }
}
