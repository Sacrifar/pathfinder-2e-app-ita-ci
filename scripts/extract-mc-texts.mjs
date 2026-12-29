// Prepara il file di un lotto T dei testi di capacità dei Monster Core 1 e 2 (src/data/i18n/creatures-mc-texts/tNN.it.json), con `it` vuoto,
// oppure, con `--set evocazioni`, di un lotto E delle altre creature evocabili (src/data/i18n/creatures-evoc-texts/eNN.it.json).
// Stesso formato dei lotti del bestiario: { _nota, lotto, names, entries: [{ name, creatures, en, it }] }.
//
// Uso (serve vite-node; in un worktree nuovo prima `npm run generate:pf2e-data`):
//   npx vite-node scripts/extract-mc-texts.mjs -- --min-level -1 --max-level 3 --first 1 --parts 3 --part 1          # scrive t01
//   npx vite-node scripts/extract-mc-texts.mjs -- --min-level -1 --max-level 3 --first 1 --parts 3 --part 2 --dry    # solo statistiche (t02)
//   npx vite-node scripts/extract-mc-texts.mjs -- --min-level 4 --max-level 7 --first 4 --parts 3 --part 1           # t04
//   ... --part 2 --expect-first jinkin    # esce con errore se t02 non inizia da quella creatura (id dell'indice)
//   npx vite-node scripts/extract-mc-texts.mjs -- --set evocazioni --min-level -1 --max-level 15 --first 1 --parts 10 --part 1   # scrive e01
//   ... --elenco docs/report/x.md         # scrive anche l'elenco dell'insieme (creatura, livello, fonte, incantesimi, lotto, testi, caratteri)
//
// Criterio (deterministico, non dipende da quanto è già tradotto nei file della fascia):
// 1. Creature dei pack `pathfinder-monster-core` e `pathfinder-monster-core-2` con livello nella fascia (`--set mc`, il valore di partenza),
//    oppure (`--set evocazioni`) le creature che il selettore delle evocazioni offre al rango 10 con almeno uno dei 15 incantesimi
//    (`filterSummonCandidates`), tolti gli animali di Summon Animal e le creature dei due Monster Core; ordinate per livello, poi nome
//    inglese (localeCompare), poi id.
// 2. Per ogni creatura, nell'ordine, i testi delle azioni (`foundryCreatureToGMMonster().actions[].text`, normalizzati): restano fuori i
//    testi coperti da una famiglia a regola (`actionTextFamilyIt`), quelli già presenti in un file di un'ALTRA cartella `creatures-*-texts`
//    o in un file della cartella dell'insieme fuori dalla fascia (`tFIRST … tFIRST+PARTS-1`, `eFIRST …`), e quelli già visti in una creatura
//    precedente.
//    Ogni testo appartiene alla prima creatura che lo usa.
// 3. Divisione in PARTS parti per caratteri inglesi, a confine di creatura: una creatura va nella parte floor(car. prima di lei / (totale/PARTS)) + 1.
// Idempotente: le traduzioni già nel file `--out` restano; le voci sparite dai dati sono solo segnalate (mai cancellate).
import fs from 'node:fs';
import path from 'node:path';
import { getCreatureIndex, loadCreature } from '../src/data/creatureIndex';
import { filterSummonCandidates, SUMMON_SPELL_RULES } from '../src/utils/summonRules';
import { foundryCreatureToGMMonster } from '../src/utils/foundryCreatureToGMMonster';
import { actionTextFamilyIt, abilityNameIt } from '../src/utils/summonLocalization';
import { loadSummonTexts, normalizeSummonText } from '../src/utils/summonTexts';
import { loadContentTranslations } from '../src/data/i18n';

const args = process.argv.slice(2);
const value = flag => { const i = args.indexOf(flag); return i < 0 ? undefined : args[i + 1]; };
const numeric = (flag, fallback) => {
    const raw = value(flag);
    if (raw === undefined) {
        if (fallback === undefined) { console.error(`Errore: manca ${flag}.`); process.exit(1); }
        return fallback;
    }
    const n = Number(raw);
    if (!Number.isInteger(n)) { console.error(`Errore: ${flag} richiede un numero intero, ricevuto «${raw}».`); process.exit(1); }
    return n;
};
const SETS = {
    mc: { prefix: 't', folder: 'creatures-mc-texts', what: 'delle creature dei Monster Core 1 e 2, per fascia di livello' },
    evocazioni: { prefix: 'e', folder: 'creatures-evoc-texts', what: 'delle creature evocabili che non sono animali di Evoca Animale né dei Monster Core, per livello' },
};
const set = value('--set') ?? 'mc';
if (!(set in SETS)) { console.error(`Errore: --set deve essere ${Object.keys(SETS).join(' o ')}, ricevuto «${set}».`); process.exit(1); }
const { prefix, folder, what } = SETS[set];
const minLevel = numeric('--min-level');
const maxLevel = numeric('--max-level');
const first = numeric('--first');
const parts = numeric('--parts', 3);
const part = numeric('--part');
if (part < 1 || part > parts) { console.error(`Errore: --part deve stare fra 1 e ${parts}.`); process.exit(1); }
const dry = args.includes('--dry');
// id della creatura da cui la parte deve iniziare (confine scritto nel report del lotto precedente): se non torna, lo script si ferma
const expectFirst = value('--expect-first');
// file in cui scrivere anche l'elenco dell'insieme (tabella Markdown), facoltativo
const elenco = value('--elenco');
const tag = n => `${prefix}${String(n).padStart(2, '0')}`;
const out = tag(first + part - 1);
const fascia = new Set(Array.from({ length: parts }, (_, i) => `${tag(first + i)}.it.json`));

const i18nDir = path.resolve('src/data/i18n');
const mcDir = path.join(i18nDir, folder);
const outFile = path.join(mcDir, `${out}.it.json`);
const MC_PACKS = new Set(['pathfinder-monster-core', 'pathfinder-monster-core-2']);
const NOTE = `Traduzioni italiane (non ufficiali) dei testi di capacità ${what}. Chiave = «en» (testo inglese esatto, già con le annotazioni Foundry appiattite). Compila SOLO «it» (vuoto = resta inglese) e «names» (nome inglese della capacità → italiano); non cambiare «en», «name», «creatures». Regole di stile: docs/report/trad-evocati.md; distanze in metri (5 ft = 1,5 m), pesi in chili (1 lb = 0,5 kg). Rigenera con scripts/extract-mc-texts.mjs${set === 'mc' ? '' : ` --set ${set}`}.`;

function readBatch(file) {
    let raw;
    try { raw = fs.readFileSync(file, 'utf8'); } catch (error) {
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

// testi già in un altro file (altre cartelle, o lotti mc fuori dalla fascia)
const elsewhere = new Set();
for (const entry of fs.readdirSync(i18nDir, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^creatures-[a-z]+-texts$/.test(entry.name)) continue;
    const dir = path.join(i18nDir, entry.name);
    for (const f of fs.readdirSync(dir).filter(f => /\.it\.json$/.test(f))) {
        if (dir === mcDir && fascia.has(f)) continue;
        for (const e of readBatch(path.join(dir, f)).entries) elsewhere.add(normalizeSummonText(e.en));
    }
}

const index = await getCreatureIndex();
// incantesimi che offrono la creatura al rango 10 (id -> slug senza «summon-»), per l'insieme delle evocazioni e per l'elenco
const spellsOf = new Map();
for (const slug of Object.keys(SUMMON_SPELL_RULES)) {
    for (const e of filterSummonCandidates(index, slug, 10)) spellsOf.set(e.id, [...(spellsOf.get(e.id) ?? []), slug.replace(/^summon-/, '')]);
}
const inSet = set === 'mc'
    ? e => MC_PACKS.has(e.pack)
    : e => spellsOf.has(e.id) && !spellsOf.get(e.id).includes('animal') && !MC_PACKS.has(e.pack);
const creatures = index
    .filter(e => inSet(e) && e.level >= minLevel && e.level <= maxLevel)
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'en') || a.id.localeCompare(b.id, 'en'));

const texts = new Map(); // en -> { owner, name, creatures:Set, en }
const perCreature = []; // { entry, chars, texts: [en], names: [abilityName] }
for (const entry of creatures) {
    const creature = await loadCreature(entry.id);
    if (!creature) continue;
    const monster = foundryCreatureToGMMonster(creature, { id: `db:${entry.id}` });
    const own = { entry, chars: 0, texts: [], names: [] };
    for (const action of monster.actions) {
        const en = normalizeSummonText(action.text ?? '');
        if (!en || elsewhere.has(en) || actionTextFamilyIt({ name: action.name, text: en }) !== undefined) continue;
        const known = texts.get(en);
        if (known) { if (known.creatures.size < 6) known.creatures.add(entry.name); continue; }
        texts.set(en, { name: action.name, creatures: new Set([entry.name]), en });
        own.texts.push(en);
        own.names.push(action.name);
        own.chars += en.length;
    }
    perCreature.push(own);
}

const total = perCreature.reduce((sum, c) => sum + c.chars, 0);
const size = total / parts;
let before = 0;
const partOf = new Map();
const stats = Array.from({ length: parts }, () => ({ creatures: 0, texts: 0, chars: 0, firstName: '', lastName: '' }));
for (const c of perCreature) {
    const p = Math.min(parts, Math.floor(before / size) + 1);
    partOf.set(c, p);
    const s = stats[p - 1];
    s.creatures++; s.texts += c.texts.length; s.chars += c.chars;
    if (!s.firstName) s.firstName = `${c.entry.name} (${c.entry.level}, ${c.entry.id})`;
    s.lastName = `${c.entry.name} (${c.entry.level}, ${c.entry.id})`;
    before += c.chars;
}

const existing = readBatch(outFile);
const oldIt = new Map(existing.entries.map(e => [normalizeSummonText(e.en), e.it]));
const mine = perCreature.filter(c => partOf.get(c) === part);
if (expectFirst !== undefined && mine[0]?.entry.id !== expectFirst) {
    console.error(`Errore: ${out} dovrebbe iniziare da «${expectFirst}», ma inizia da «${mine[0]?.entry.id ?? 'nessuna creatura'}». I dati o le altre cartelle sono cambiati e il confine si è spostato: non scrivo nulla, avvisa il coordinatore.`);
    process.exit(1);
}
const entries = mine.flatMap(c => c.texts.map(en => {
    const t = texts.get(en);
    return { name: t.name, creatures: [...t.creatures], en, it: oldIt.get(en) ?? '' };
}));
const kept = new Set(entries.map(e => e.en));
const gone = [...oldIt.keys()].filter(en => !kept.has(en));

const names = { ...existing.names };
for (const c of mine) for (const n of c.names) if (!(n in names) && abilityNameIt(n) === n) names[n] = '';
const sortedNames = Object.fromEntries(Object.entries(names).sort((a, b) => a[0].localeCompare(b[0])));

console.log(`insieme ${set}: ${index.filter(inSet).length} creature in tutto; fascia ${minLevel}…${maxLevel}: ${perCreature.length} creature, ${texts.size} testi distinti da tradurre, ${total} caratteri; ${parts} parti da ~${Math.round(size)}`);
stats.forEach((s, i) => console.log(`${tag(first + i)}: ${s.creatures} creature, ${s.texts} testi, ${s.chars} caratteri; da «${s.firstName}» a «${s.lastName}»`));
console.log(`${out}: ${entries.length} voci, già tradotte ${entries.filter(e => e.it).length}; nomi di capacità senza resa ${Object.values(sortedNames).filter(v => !v).length}`);
if (gone.length) console.log(`ATTENZIONE: ${gone.length} voci di ${out} non sono più prodotte dai dati (lasciate fuori dal file riscritto: controlla).`);
if (elenco) {
    const cell = s => String(s).replace(/\|/g, '\\|');
    const rows = perCreature.map((c, i) => `| ${i + 1} | ${tag(first + partOf.get(c) - 1)} | ${c.entry.level} | ${cell(c.entry.name)} | \`${c.entry.id}\` | ${cell(c.entry.source)} | ${(spellsOf.get(c.entry.id) ?? []).join(', ')} | ${c.texts.length} | ${c.chars} |`);
    const head = `# Elenco dell'insieme «${set}», livelli ${minLevel}…${maxLevel}\n\nGenerato da \`scripts/extract-mc-texts.mjs -- --set ${set} --min-level ${minLevel} --max-level ${maxLevel} --first ${first} --parts ${parts} --part ${part} --elenco …\`: non modificare a mano. «Testi» e «caratteri» = testi distinti da tradurre che la creatura porta per prima nell'insieme (0 = tutti già tradotti altrove, resi a regola o già visti). «Incantesimi» = incantesimi Summon che la offrono al rango 10.\n\n| # | Lotto | Liv. | Creatura | Id | Fonte | Incantesimi | Testi | Caratteri |\n|---|---|---|---|---|---|---|---|---|\n`;
    fs.writeFileSync(path.resolve(elenco), `${head}${rows.join('\n')}\n`);
    console.log('elenco scritto in', path.resolve(elenco), `(${rows.length} righe)`);
}
if (!dry) {
    if (gone.length) { console.error('Non scrivo: ci sono voci sparite (vedi sopra).'); process.exit(1); }
    fs.mkdirSync(mcDir, { recursive: true });
    const lines = entries.map(e => '    ' + JSON.stringify(e)).join(',\n');
    const nameLines = Object.entries(sortedNames).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n');
    fs.writeFileSync(outFile, `{\n  "_nota": ${JSON.stringify(NOTE)},\n  "lotto": ${first + part - 1},\n  "names": {\n${nameLines}\n  },\n  "entries": [\n${lines}\n  ]\n}\n`);
    console.log('scritto', outFile);
}
