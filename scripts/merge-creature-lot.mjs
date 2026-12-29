// Unisce le traduzioni scritte da chi traduce in un file di appoggio (fuori dal repo, es. nello scratchpad) nel file di un sotto-lotto, SENZA
// ripetere il testo inglese: il file di appoggio e' un JSON `{ "<id della creatura>": "<descrizione italiana>" }`.
//
// Uso:  node scripts/merge-creature-lot.mjs --file n1a-01 --from C:/percorso/scratchpad/1a-01.json [--force] [--dry]
//   --file   nome del file senza `.it.json`, in src/data/i18n/creatures-descriptions/ (voci { id, name, en, it })
//   --from   JSON di appoggio: id -> italiano. Un id che non e' nel file ferma lo script (niente scritto). Una voce gia' tradotta non si
//            sovrascrive senza --force. Il testo inglese (`en`), `id` e `name` non cambiano mai.
//   --dry    solo il resoconto.
// A fine corsa stampa quante voci del file sono ancora vuote. Gli altri campi del file (`_nota`, `lotto`) restano com'e'.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const value = flag => { const i = args.indexOf(flag); return i < 0 ? undefined : args[i + 1]; };
const name = value('--file');
const from = value('--from');
if (!name || !/^(?:d\d{2}|n[1-6][abc]-\d{2})$/.test(name) || !from) {
    console.error('Uso: node scripts/merge-creature-lot.mjs --file n1a-01 --from <appoggio.json> [--force] [--dry]');
    process.exit(1);
}
const force = args.includes('--force');
const dry = args.includes('--dry');
const file = path.resolve('src/data/i18n/creatures-descriptions', `${name}.it.json`);
const batch = JSON.parse(fs.readFileSync(file, 'utf8'));
const incoming = JSON.parse(fs.readFileSync(path.resolve(from), 'utf8'));

const byId = new Map(batch.entries.map(entry => [entry.id, entry]));
const unknown = Object.keys(incoming).filter(id => !byId.has(id));
if (unknown.length) { console.error(`Errore: id non presenti in ${name}: ${unknown.join(', ')}. Non scritto nulla.`); process.exit(1); }
const bad = Object.entries(incoming).filter(([, it]) => typeof it !== 'string' || !it.trim()).map(([id]) => id);
if (bad.length) { console.error(`Errore: traduzione vuota o non testuale per: ${bad.join(', ')}. Non scritto nulla.`); process.exit(1); }

let added = 0, skipped = 0;
for (const [id, it] of Object.entries(incoming)) {
    const entry = byId.get(id);
    if (entry.it.trim() && !force) { skipped++; continue; }
    entry.it = it.trim();
    added++;
}
const empty = batch.entries.filter(entry => !entry.it.trim());
console.log(`${name}: ${batch.entries.length} voci; scritte ${added}; gia' tradotte e lasciate ${skipped}; ancora vuote ${empty.length}${empty.length ? ` (${empty.map(entry => entry.id).slice(0, 8).join(', ')}${empty.length > 8 ? ', ...' : ''})` : ''}`);
if (!dry && added) {
    const lines = batch.entries.map(entry => '    ' + JSON.stringify(entry)).join(',\n');
    const head = Object.fromEntries(Object.entries(batch).filter(([key]) => key !== 'entries'));
    const headText = Object.entries(head).map(([key, val]) => `  ${JSON.stringify(key)}: ${JSON.stringify(val)}`).join(',\n');
    fs.writeFileSync(file, `{\n${headText},\n  "entries": [\n${lines}\n  ]\n}\n`);
    console.log('file scritto:', file);
}
