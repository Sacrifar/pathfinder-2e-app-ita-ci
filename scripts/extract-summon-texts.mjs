// Estrae i testi inglesi distinti delle azioni degli animali evocabili che non hanno ancora una resa italiana a regola
// e li distribuisce in 4 lotti (src/data/i18n/creatures-summon-texts/lotto-N.it.json), per 4 traduttori in parallelo.
//
// Uso (serve vite-node per import.meta.glob; in un worktree nuovo prima `npm run generate:pf2e-data`):
//   npx vite-node scripts/extract-summon-texts.mjs            # scrive i lotti
//   npx vite-node scripts/extract-summon-texts.mjs -- --dry   # solo statistiche
//
// Idempotente: le voci gia' nei lotti restano dove sono (con la loro traduzione); i testi nuovi vanno al lotto piu' piccolo;
// quelli spariti dai dati sono solo segnalati (mai cancellati). Un file di lotto illeggibile FERMA lo script (niente traduzioni perse).
// Perimetro: creature comuni dell'incantesimo Summon Animal al rango 10 (src/utils/summonTextsExtract.ts).
import fs from 'node:fs';
import path from 'node:path';
import { collectSummonTexts } from '../src/utils/summonTextsExtract';
import { loadSummonTexts, normalizeSummonText } from '../src/utils/summonTexts';
import { loadContentTranslations } from '../src/data/i18n';
import { abilityNameIt } from '../src/utils/summonLocalization';

const BATCHES = 4;
const dry = process.argv.includes('--dry');
const dir = path.resolve('src/data/i18n/creatures-summon-texts');
const fileOf = n => path.join(dir, `lotto-${n}.it.json`);
const NOTE = "Traduzioni italiane (non ufficiali) dei testi delle azioni degli animali evocabili. Chiave = «en» (testo inglese esatto, già con le annotazioni Foundry appiattite). Compila SOLO «it» (vuoto = resta inglese) e, se serve, «names» (nome inglese della capacità → italiano, per i nomi che l'app non conosce ancora); non cambiare «en», «name», «creatures»; non spostare voci tra lotti. Regole di stile: docs/report/trad-evocati.md. Rigenera con scripts/extract-summon-texts.mjs.";

/** Legge un lotto: file assente (ENOENT) = lotto vuoto; qualsiasi altro errore (JSON rotto, permessi) interrompe con errore. */
function readBatch(n) {
    let raw;
    try {
        raw = fs.readFileSync(fileOf(n), 'utf8');
    } catch (error) {
        if (error && error.code === 'ENOENT') return { entries: [], names: {} };
        throw new Error(`Impossibile leggere ${fileOf(n)}: ${error.message}`);
    }
    try {
        const json = JSON.parse(raw);
        return { entries: json.entries ?? [], names: json.names ?? {} };
    } catch (error) {
        throw new Error(`${fileOf(n)} non è JSON valido, lo script si ferma senza scrivere nulla: ${error.message}`);
    }
}

const { creatureCount, found } = await collectSummonTexts();
const mask = s => s.replace(/\d+(?:d\d+)?/g, '#');
const chars = list => list.reduce((sum, e) => sum + e.en.length, 0);
console.log(`creature animali: ${creatureCount}; testi distinti: ${found.size} (${chars([...found.values()])} caratteri)`);
console.log(`  con i numeri a segnaposto: ${new Set([...found.keys()].map(mask)).size}`);

// Lotti esistenti (tutti letti PRIMA di scrivere qualsiasi file)
const existing = Array.from({ length: BATCHES }, (_, i) => readBatch(i + 1));
const batches = existing.map(b => b.entries);
const placed = new Set();
batches.forEach(list => list.forEach(e => placed.add(normalizeSummonText(e.en))));
const gone = [...placed].filter(en => !found.has(en));
const fresh = [...found.values()].filter(e => !placed.has(e.en));
const entryOf = e => ({ name: e.name, creatures: [...e.creatures].sort().slice(0, 6), en: e.en, it: '' });
const order = (a, b) => a.name.localeCompare(b.name) || a.en.localeCompare(b.en);

if (placed.size === 0) {
    // Prima divisione: ordine per nome e testo, tagli contiguamente sui confini di nome, caratteri bilanciati
    const all = fresh.map(entryOf).sort(order);
    const target = chars(all) / BATCHES;
    let n = 0, acc = 0;
    for (let i = 0; i < all.length; i++) {
        batches[n].push(all[i]);
        acc += all[i].en.length;
        const next = all[i + 1];
        if (n < BATCHES - 1 && acc >= target * (n + 1) && next && next.name !== all[i].name) n++;
    }
} else {
    for (const e of fresh) {
        const smallest = batches.reduce((best, list, i) => (chars(list) < chars(batches[best]) ? i : best), 0);
        batches[smallest].push(entryOf(e));
    }
    batches.forEach(list => list.sort(order));
}

// Nomi di capacità ancora senza traduzione (né in abilityNameIt né nei `names` del lotto)
await loadContentTranslations(); // nomi di azioni/talenti italiani (e i lotti): senza, il conteggio dei nomi mancanti sarebbe falsato
await loadSummonTexts();
batches.forEach((list, i) => {
    const missing = list.filter(e => !e.it).length;
    const namesMissing = [...new Set(list.map(e => e.name))].filter(name => abilityNameIt(name) === name && !existing[i].names[name]);
    console.log(`lotto ${i + 1}: ${list.length} voci, ${chars(list)} caratteri, da tradurre ${missing}; nomi di capacità senza traduzione: ${namesMissing.length}`);
});
if (gone.length) console.log(`ATTENZIONE: ${gone.length} voci dei lotti non compaiono piu' nei dati (lasciate dove sono).`);
if (!dry) {
    fs.mkdirSync(dir, { recursive: true });
    batches.forEach((list, i) => {
        // Una voce per riga: file piu' corti e diff leggibili per chi traduce
        const lines = list.map(e => '    ' + JSON.stringify(e)).join(',\n');
        const names = Object.entries(existing[i].names).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n');
        fs.writeFileSync(fileOf(i + 1), `{\n  "_nota": ${JSON.stringify(NOTE)},\n  "lotto": ${i + 1},\n  "names": {\n${names}\n  },\n  "entries": [\n${lines}\n  ]\n}\n`);
    });
    console.log('lotti scritti in', dir);
}
