// Unisce nei `names` dei lotti del bestiario (src/data/i18n/creatures-bestiary-texts/lotto-N.it.json) un file di
// traduzioni di nomi di capacità prodotto da un subagente (o a mano), senza riscrivere gli altri file.
//
// Uso (node semplice, nessun vite-node):
//   node scripts/merge-bestiary-names.mjs <file-traduzioni.json>            # prova a secco: controlla e stampa
//   node scripts/merge-bestiary-names.mjs <file-traduzioni.json> --write    # scrive nei lotti
//   node scripts/merge-bestiary-names.mjs --pending [N]                      # stampa i primi N nomi ancora vuoti (default tutti)
//   node scripts/merge-bestiary-names.mjs --pending 330 --skip 330 --out <file>  # blocco da 330 dopo i primi 330, su file
//
// Il file di input è un oggetto JSON {"Nome inglese": "Nome italiano"} oppure un array di coppie [en, it].
// Rifiuta (e non scrive NULLA se c'è anche un solo rifiuto):
//   - chiavi duplicate nell'input (anche in un oggetto JSON, dove JSON.parse le fonderebbe in silenzio);
//   - chiavi che non sono nei `names` dei lotti (assenti dal bestiario);
//   - chiavi già tradotte nei lotti (si sovrascrive solo con --force);
//   - traduzioni vuote o non stringa (una resa uguale all'originale è accettata ma resta vuota: «non tradotto»);
//   - traduzioni con termini vietati (regole di src/i18n/glossario-vietati.json, più «ft», «piedi», «Negromanzia»);
//   - rese uguali a quelle di un altro nome inglese dei lotti (nomiDuplicati), salvo --allow-dup.
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve('src/data/i18n/creatures-bestiary-texts');
const lottoFiles = fs.readdirSync(dir).filter(f => /^lotto-\d+\.it\.json$/.test(f)).sort().map(f => path.join(dir, f));
const args = process.argv.slice(2);
const flag = name => args.includes(name);
const value = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

// stato corrente
const state = lottoFiles.map(file => {
    const text = fs.readFileSync(file, 'utf8');
    return { file, text, json: JSON.parse(text) };
});
const current = new Map(); // en -> { lotto, it }
for (const s of state) for (const [en, it] of Object.entries(s.json.names ?? {})) current.set(en, { lotto: s, it });

if (flag('--pending')) {
    const n = Number(args[args.indexOf('--pending') + 1]);
    const skip = Number(value('--skip') ?? 0);
    const pending = [...current.entries()].filter(([, v]) => !v.it).map(([en]) => en).sort((a, b) => a.localeCompare(b));
    const slice = pending.slice(skip, Number.isFinite(n) ? skip + n : undefined);
    const out = value('--out');
    const body = JSON.stringify(slice, null, 1);
    if (out) fs.writeFileSync(out, body);
    else console.log(body);
    console.error(`da tradurre in tutto: ${pending.length}; stampati: ${slice.length}`);
    process.exit(0);
}

const inputPath = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--patch' && /\.json$/i.test(a));
// --check: sola verifica di TUTTE le rese già nei lotti (stesse regole dell'unione, niente scrittura)
const checkAll = flag('--check');
if (!inputPath && !checkAll) { console.error('Uso: node scripts/merge-bestiary-names.mjs <file.json> [--write] [--force] [--allow-dup]  |  --check  |  --pending N'); process.exit(2); }
const raw = checkAll ? '[]' : fs.readFileSync(inputPath, 'utf8');
const parsed = JSON.parse(raw);
const pairs = checkAll ? [...current].filter(([, v]) => v.it).map(([en, v]) => [en, v.it]) : Array.isArray(parsed) ? parsed : Object.entries(parsed);
if (checkAll) args.push('--force');
const errors = [];

// chiavi duplicate: in un oggetto JSON le righe `"chiave":` ripetute vengono fuse da JSON.parse
if (!Array.isArray(parsed)) {
    const seen = new Set();
    for (const m of raw.matchAll(/^\s*("(?:[^"\\]|\\.)*")\s*:/gm)) {
        const key = JSON.parse(m[1]);
        if (seen.has(key)) errors.push(`chiave duplicata nell'input: «${key}»`);
        seen.add(key);
    }
}
// --patch <file.json>: oggetto {en: it} che SOVRASCRIVE le rese dell'input (correzioni dopo i rifiuti)
const patchPath = value('--patch');
if (patchPath) {
    const patch = JSON.parse(fs.readFileSync(patchPath, 'utf8'));
    for (const p of pairs) if (p[0] in patch) p[1] = patch[p[0]];
    // le chiavi del patch che stanno in un altro blocco si ignorano qui (un solo file di patch serve a tutti i blocchi)
}
const keys = new Set();
for (const [en] of pairs) { if (keys.has(en)) errors.push(`chiave duplicata nell'input: «${en}»`); keys.add(en); }

// termini vietati
const glossary = JSON.parse(fs.readFileSync('src/i18n/glossario-vietati.json', 'utf8')).terms
    .filter(r => (r.scope ?? 'all') !== 'it.ts')
    .map(r => ({ id: r.id, re: new RegExp(r.pattern, r.flags ?? ''), ignore: new Set((r.ignoreMatches ?? []).map(s => s.toLowerCase())), fileRe: r.fileFilter ? new RegExp(r.fileFilter) : undefined }));
const extra = [
    { id: 'ft', re: /\b\d+[-\s]?(ft\.?|feet|foot)\b/i },
    { id: 'piedi', re: /\d+[-\s]?piedi\b/i },
    { id: 'miglio', re: /\b1,6\s?km\b/ }, // 1 miglio = 1,5 km (come 5 ft = 1,5 m)
    { id: 'negromanzia', re: /negromanz/i },
    { id: 'gelo-per-cold', re: /\b(danno|dardo|raggio|tocco|resistenza) (da )?gelo\b/i },
];
// `file` = percorso del file di destinazione: le regole con `fileFilter` (solo certi file, es. i testi delle creature) valgono solo se lo soddisfa
const forbidden = (it, file = '') => [...glossary, ...extra].filter(r => { if (r.fileRe && !r.fileRe.test(file)) return false; r.re.lastIndex = 0; const m = r.re.exec(it); return m && !(r.ignore?.has(m[0].toLowerCase())); }).map(r => r.id);

// Rese fissate dal glossario (docs/GLOSSARIO-IT.md) e dalla revisione di #150: se il nome inglese contiene `en`,
// la resa deve contenere `it` (salvo che sia lasciata in inglese, cioè uguale all'originale).
const FIXED = [
    { en: /Reactive Strike/i, it: /Colpo Reattivo/, nota: 'Reactive Strike = Colpo Reattivo (parentesi in minuscolo)' },
    { en: /Reactive Strike \(/i, it: /Colpo Reattivo \([a-zà-ù]/, nota: 'Reactive Strike (solo …): parentesi in minuscolo' },
    { en: /Sense Motive/i, it: /Intuire/, nota: 'Sense Motive = Intuire' },
    { en: /Graveknight/i, it: /Cavaliere Tombale|Cavalieri Tombali/, nota: 'Graveknight = Cavaliere Tombale' },
    { en: /\bVines?\b/i, it: /Lian[ae]/i, nota: 'Vine = Liana/Liane' },
    { en: /\bHatchets?\b/i, it: /Accett[ae]/i, nota: 'Hatchet = Accetta' },
    { en: /Morningstar/i, it: /Mazza Chiodata|Mazzafrusto/i, nota: 'Morningstar = Mazza Chiodata (nei nomi di capacità resta Mazzafrusto)' },
    { en: /Thoughtsense/i, it: /Percezione dei Pensieri/i, nota: 'Thoughtsense = Percezione dei Pensieri' },
    { en: /\bRend\b/i, it: /Squarci/i, nota: 'Rend = Squarciare/Squarcio' },
    { en: /\bGrasping\b/i, it: /Aggrappant/i, nota: 'Grasping = Aggrappante (Clutching = Afferrante)' },
    { en: /\bClutching\b/i, it: /Afferrant/i, nota: 'Clutching = Afferrante (Grasping = Aggrappante)' },
    { en: /\bHoly\b/i, it: /Sacr/i, nota: 'Holy = sacro' },
    { en: /\bNegative\b/i, it: /Vuoto/i, nota: 'Negative = vuoto' },
    { en: /Tremorsense/i, it: /Percezione Tellurica/i, nota: 'Tremorsense = Percezione Tellurica' },
    { en: /Soulscent/i, it: /Fiuto delle Anime/i, nota: 'Soulscent = Fiuto delle Anime' },
    // il controllo sulle miglia: «mile» → solo km, mai «miglio/miglia»
    { en: /\bmiles?\b/i, it: /km/i, nota: 'miglio = km (1 miglio = 1,5 km)' },
    // Rigenerazione: «(disattivata da …)» tutto minuscolo e senza articoli (case-sensitive di proposito)
    { en: /Deactivated by/i, it: /\(disattivata da (?!(il|lo|la|i|gli|le|dal|dalla|dai|dalle) )[^A-Z]*$/, nota: 'Rigenerazione: «(disattivata da …)» minuscolo e senza articoli' },
];
const FORBID_IF = [{ en: /\bmiles?\b/i, it: /migli[oa]/i, nota: 'miglio/miglia non vanno nella resa: solo km' }];
const ok = [];
for (const [en, it] of pairs) {
    const cur = current.get(en);
    if (!cur) { errors.push(`chiave assente dal bestiario: «${en}»`); continue; }
    if (typeof it !== 'string' || !it.trim()) { errors.push(`traduzione vuota o non stringa: «${en}»`); continue; }
    if (cur.it && !flag('--force')) { errors.push(`già tradotto («${cur.it}»): «${en}» (usa --force)`); continue; }
    const bad = forbidden(it, String(cur.lotto?.file ?? '').replace(/\\/g, '/'));
    if (bad.length) { errors.push(`termine vietato [${bad.join(',')}]: «${en}» → «${it}»`); continue; }
    if (it.trim() !== it || /\s{2,}/.test(it)) { errors.push(`spazi anomali: «${en}» → «${it}»`); continue; }
    const wrong = it === en ? [] : [
        ...FIXED.filter(f => f.en.test(en) && !f.it.test(it)),
        ...FORBID_IF.filter(f => f.en.test(en) && f.it.test(it)),
    ];
    if (wrong.length) { errors.push(`resa fissata dal glossario (${wrong.map(w => w.nota).join('; ')}): «${en}» → «${it}»`); continue; }
    ok.push([en, it]);
}

// duplicati di resa (stessa resa per nomi inglesi diversi), contando lotti + input
// coppie già in whitelist (nomi-duplicati-whitelist.json): non sono rifiuti
const wl = JSON.parse(fs.readFileSync('src/data/i18n/nomi-duplicati-whitelist.json', 'utf8')).entries;
// Come nomiDuplicati: il duplicato conta solo dentro lo stesso lotto (= categoria)
const lottoId = v => path.basename(v.lotto.file);
const dupKey = (v, it) => `${lottoId(v)}|${it.toLowerCase()}`;
const byIt = new Map();
const overwritten = new Set(ok.map(([en]) => en));
for (const [en, v] of current) if (v.it && !overwritten.has(en)) (byIt.get(dupKey(v, v.it)) ?? byIt.set(dupKey(v, v.it), []).get(dupKey(v, v.it))).push(en);
for (const [en, it] of ok) {
    const key = dupKey(current.get(en), it);
    const list = byIt.get(key) ?? [];
    const others = list.filter(x => x !== en);
    const covered = others.every(o => wl.some(w => w.en.includes(o) && w.en.includes(en)));
    if (others.length && !covered && !flag('--allow-dup') && it !== en) errors.push(`resa duplicata «${it}»: «${en}» e «${others.join('», «')}»`);
    if (!list.includes(en)) { list.push(en); byIt.set(key, list); }
}

console.log(`input: ${pairs.length} voci; accettate: ${ok.length}; rifiuti: ${errors.length}`);
if (errors.length) { errors.forEach(e => console.log('RIFIUTO ' + e)); console.log('Nessun file scritto.'); process.exit(1); }
if (checkAll) { console.log('Verifica completa superata: nessun rifiuto.'); process.exit(0); }
if (!flag('--write')) { console.log('Prova a secco: aggiungi --write per scrivere.'); process.exit(0); }

// scrittura riga per riga (formato dell'estrattore: `    "chiave": "valore"`)
let written = 0;
const outputs = [];
for (const s of state) {
    const mine = ok.filter(([en]) => current.get(en).lotto === s);
    if (!mine.length) continue;
    const map = new Map(mine);
    const lines = s.text.split('\n');
    let inNames = false;
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].startsWith('  "names": {')) { inNames = true; continue; }
        if (inNames && lines[i].startsWith('  }')) break;
        if (!inNames) continue;
        const cr = lines[i].endsWith('\r') ? '\r' : ''; // i lotti hanno fine riga CRLF: si conserva
        const m = lines[i].slice(0, lines[i].length - cr.length).match(/^(\s*)("(?:[^"\\]|\\.)*")\s*:\s*(.*?)(,?)$/);
        if (!m) continue;
        const key = JSON.parse(m[2]);
        if (!map.has(key)) continue;
        const it = map.get(key);
        lines[i] = `${m[1]}${m[2]}: ${JSON.stringify(it === key ? '' : it)}${m[4]}${cr}`;
        written++;
    }
    const next = lines.join('\n');
    JSON.parse(next); // deve restare JSON valido
    outputs.push([s.file, next]);
}
if (written !== ok.length) {
    console.log(`ERRORE: scritte ${written} voci su ${ok.length} accettate (riga non trovata nei lotti). Nessun file scritto.`);
    process.exit(1);
}
for (const [file, next] of outputs) fs.writeFileSync(file, next);
console.log(`scritte ${written} voci.`);
