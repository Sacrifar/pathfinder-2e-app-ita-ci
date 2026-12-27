// Frasi condivise fra le descrizioni delle creature (T22): allinea un sotto-lotto alle rese già presenti nei file uniti, o ne pre-riempie le voci vuote.
// Regola (docs/report/lotti-testi-creature.md, «Frasi condivise»): la stessa frase inglese ha la stessa resa italiana in tutti i file; vince sempre
// il file già unito / il lotto più basso (d01… poi n1a-01… n6c-04, vedi `fileOrder` in src/utils/creatureSentences.ts).
//
// Uso (con vite-node, come extract-creature-lot.mjs):
//   npx vite-node scripts/allinea-creature-lot.mjs -- --lotto 3b [--dry]
//       riscrive nei file n3b-NN le frasi condivise con la resa dei file di ordine più basso (d*, n1a…n3a…); --dry = solo il resoconto
//   npx vite-node scripts/allinea-creature-lot.mjs -- --file n3b-02 [--dry]
//       come sopra, per un solo file
//   npx vite-node scripts/allinea-creature-lot.mjs -- --tutti [--dry]
//       riallinea TUTTI i file presenti nell'ordine di priorità (d*, n1a…n6c): vince sempre il primo; serve dopo un'unione fuori ordine
//       (il coordinatore lo lancia dopo ogni unione su lavoro/migliorie-6, seguito da --verifica)
//   npx vite-node scripts/allinea-creature-lot.mjs -- --lotto 3b --prefill <uscita.json> [--scrivi]
//       PRIMA di tradurre: per ogni voce ancora vuota le frasi inglesi già rese altrove (null = da tradurre) in <uscita.json> (fuori dal repo);
//       con --scrivi le voci con TUTTE le frasi già rese si scrivono nel file così come sono
//   npx vite-node scripts/allinea-creature-lot.mjs -- --verifica
//       elenca i conflitti (stessa frase inglese, rese diverse) in tutti i file e le voci non allineabili; esce con 1 se ci sono conflitti
// Passo obbligatorio prima della PR di ogni sotto-lotto: `git merge origin/lavoro/migliorie-6`, poi `--lotto <NX>`, poi `--verifica`.
import fs from 'node:fs';
import path from 'node:path';
import { MIN_SHARED_FOR_CAP, alignEntries, fileOrder, prefillEntries, sharedSentenceConflicts, unalignedByLot, unalignedEntries, unalignedWithSharedSentences } from '../src/utils/creatureSentences';

const args = process.argv.slice(2).filter(a => a !== '--');
const value = flag => { const i = args.indexOf(flag); return i < 0 ? undefined : args[i + 1]; };
// --dir <cartella>: legge e scrive un'altra cartella di descrizioni (prove fuori dal repo); di default quella del repo
const dir = path.resolve(value('--dir') ?? 'src/data/i18n/creatures-descriptions');
const dry = args.includes('--dry');

const names = fs.readdirSync(dir).filter(f => /^(?:d\d{2}|n[1-6][abc]-\d{2})\.it\.json$/.test(f)).map(f => f.slice(0, -'.it.json'.length));
const batches = new Map(names.map(name => [name, JSON.parse(fs.readFileSync(path.join(dir, `${name}.it.json`), 'utf8'))]));
const files = () => [...batches].map(([name, batch]) => ({ name, entries: batch.entries }));

/** Scrive il file come merge-creature-lot.mjs (una voce per riga) */
function write(name) {
    const batch = batches.get(name);
    const lines = batch.entries.map(entry => '    ' + JSON.stringify(entry)).join(',\n');
    const head = Object.fromEntries(Object.entries(batch).filter(([key]) => key !== 'entries'));
    const headText = Object.entries(head).map(([key, val]) => `  ${JSON.stringify(key)}: ${JSON.stringify(val)}`).join(',\n');
    fs.writeFileSync(path.join(dir, `${name}.it.json`), `{\n${headText},\n  "entries": [\n${lines}\n  ]\n}\n`);
}

if (args.includes('--verifica')) {
    const conflicts = sharedSentenceConflicts(files());
    for (const c of conflicts) {
        console.log(`CONFLITTO: ${c.en.slice(0, 100)}`);
        const seen = new Set();
        for (const r of c.renditions) if (!seen.has(r.it)) { seen.add(r.it); console.log(`   ${r.file}/${r.id}: ${r.it.slice(0, 110)}`); }
    }
    const un = unalignedEntries(files());
    const shared = unalignedWithSharedSentences(files());
    const fmt = counts => Object.entries(counts).map(([lot, n]) => `${lot} ${n}`).join(', ') || 'nessuna';
    console.log(`${conflicts.length} frasi in conflitto; ${un.length} voci tradotte non allineabili (numero di frasi diverso, non confrontate; per sotto-lotto: ${fmt(unalignedByLot(files()))})`);
    console.log(`di cui ${shared.length} con almeno ${MIN_SHARED_FOR_CAP} frasi inglesi in comune con un'altra voce (contano nel tetto di ${25} per sotto-lotto; per sotto-lotto: ${fmt(unalignedByLot(files(), true))})`);
    process.exit(conflicts.length ? 1 : 0);
}

const lotto = value('--lotto');
const single = value('--file');
// --tutti: riallinea ogni file presente nell'ordine di priorità (fileOrder); vince sempre il primo, quindi un'unione fuori ordine si ripara con un solo passaggio
const sortedNames = [...names].sort((a, b) => fileOrder(a) - fileOrder(b) || a.localeCompare(b));
const targets = args.includes('--tutti') ? sortedNames : single ? [single] : lotto ? names.filter(n => n.startsWith(`n${lotto}-`)) : [];
if (!targets.length || targets.some(t => !batches.has(t))) {
    console.error('Uso: npx vite-node scripts/allinea-creature-lot.mjs -- (--lotto 3b | --file n3b-02 | --tutti | --verifica) [--dry] [--prefill <uscita.json> [--scrivi]]');
    process.exit(1);
}

const prefillOut = value('--prefill');
if (prefillOut) {
    const out = {};
    let complete = 0, partial = 0, none = 0, written = 0;
    for (const name of targets) {
        const target = { name, entries: batches.get(name).entries };
        for (const p of prefillEntries(target, files())) {
            const got = p.sentences.filter(s => s.it !== null).length;
            if (p.complete) complete++; else if (got) partial++; else none++;
            if (got) out[`${name}/${p.id}`] = p.sentences;
            if (p.complete && args.includes('--scrivi') && !dry) {
                batches.get(name).entries.find(e => e.id === p.id).it = p.sentences.map(s => s.it).join(' ');
                written++;
            }
        }
        if (written) write(name);
    }
    fs.writeFileSync(path.resolve(prefillOut), JSON.stringify(out, null, 1));
    console.log(`voci vuote: ${complete + partial + none}; tutte le frasi già rese: ${complete}; in parte: ${partial}; nessuna: ${none}; scritte nei file: ${written}; dettaglio in ${prefillOut}`);
    process.exit(0);
}

let total = 0;
for (const name of targets) {
    const { changed, sentences } = alignEntries({ name, entries: batches.get(name).entries }, files());
    const ids = Object.keys(changed);
    console.log(`${name}: ${ids.length} voci con frasi da allineare (${sentences} frasi)${ids.length ? `: ${ids.slice(0, 6).join(', ')}${ids.length > 6 ? ', ...' : ''}` : ''}`);
    if (ids.length && !dry) {
        for (const id of ids) batches.get(name).entries.find(e => e.id === id).it = changed[id];
        write(name);
    }
    total += ids.length;
}
console.log(dry ? `(--dry) voci da riscrivere: ${total}` : `voci riscritte: ${total}`);
