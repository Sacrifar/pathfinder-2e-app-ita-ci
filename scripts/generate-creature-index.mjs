import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

// Archivio creature (fase 6, L6): indice compatto + creature Foundry complete in "shard" caricabili a richiesta.
// Legge src/data/pf2e/**/<pack>/**.json (type "npc"; i pericoli restano fuori dal primo giro) senza mai scriverci.
// Output (non versionato, vedi .gitignore):
//   src/data/generated/creature-index.generated.js   un solo file con l'indice (colonne in tabella, righe come tuple)
//   src/data/generated/creatures/shard-NNN.js        { [id]: JSON Foundry alleggerito }, ~SHARD_BYTES ciascuno
// Il lettore e' src/data/creatureIndex.ts.

const dataRoot = fileURLToPath(new URL('../src/data/', import.meta.url));
const pf2eRoot = join(dataRoot, 'pf2e');
const generatedDir = join(dataRoot, 'generated');
const indexPath = join(generatedDir, 'creature-index.generated.js');
const shardDir = join(generatedDir, 'creatures');

// Budget per shard (byte di JSON minificato): caricare una creatura scarica un solo shard, non un intero pack.
const SHARD_BYTES = 600_000;

// Tipi di creatura del Remaster (tratto): il primo presente tra i tratti diventa `creatureType`.
const CREATURE_TYPES = new Set([
    'aberration', 'animal', 'astral', 'beast', 'celestial', 'construct', 'dragon', 'dream', 'elemental', 'fey',
    'fiend', 'fungus', 'giant', 'humanoid', 'monitor', 'ooze', 'petitioner', 'plant', 'spirit', 'undead',
]);

// Pack noti che non contengono creature (~22 000 dei ~29 000 JSON): leggerli costa ~15 s su Windows.
// Un pack nuovo non in elenco viene letto comunque, quindi nessuna creatura si perde in silenzio.
const NON_CREATURE_PACKS = new Set([
    'equipment', 'feats', 'spells', 'actions', 'classes', 'class-features', 'ancestries', 'ancestry-features', 'heritages',
    'backgrounds', 'deities', 'conditions', 'spell-effects', 'equipment-effects', 'feat-effects', 'other-effects',
    'campaign-effects', 'bestiary-effects', 'journals', 'macros', 'rollable-tables', 'boons-and-curses',
    'familiar-abilities', 'action-macros', 'adventure-specific-actions', 'kingmaker-features', 'pathfinder-society-boons',
    'criticaldeck', 'bestiary-ability-glossary-srd', 'bestiary-family-ability-glossary', 'iconics', 'paizo-pregens',
    'vehicles', 'hazards',
]);

function collectJson(directory, files = [], top = true) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
        if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
        if (top && NON_CREATURE_PACKS.has(entry.name)) continue;
        const absolutePath = join(directory, entry.name);
        const info = entry.isSymbolicLink() ? statSync(absolutePath) : entry;
        if (info.isDirectory()) collectJson(absolutePath, files, false);
        else if (info.isFile() && entry.name.endsWith('.json') && entry.name !== '_folders.json') files.push(absolutePath);
    }
    return files;
}

// Stessa idea di vite-plugins/pf2e-json-slim.ts, estesa ai campi che nessun codice legge sulle creature.
function slim(creature) {
    delete creature.img;
    delete creature.folder;
    delete creature._stats;
    if (creature.system?.details) delete creature.system.details.privateNotes;
    if (Array.isArray(creature.items)) {
        for (const item of creature.items) {
            delete item.img;
            delete item._stats;
            delete item.sort;
            if (item.system) {
                delete item.system.overlays;
                if (item.system.description) delete item.system.description.gm;
            }
        }
    }
    return creature;
}

// 0. Impronta dei file in ingresso (percorso, dimensione, data) + dello script: se non e' cambiata e l'output c'e' gia',
//    si esce subito (la lettura di ~6 500 JSON costa ~10 s, la stat poco).
// Percorsi sempre relativi a pf2e/ e con "/" (l'assoluto e il separatore cambiano tra Windows e Linux): l'ordine, e quindi gli id, no.
const posixRel = (file) => relative(pf2eRoot, file).replace(/\\/g, '/');
const shardName = (position) => `shard-${String(position).padStart(3, '0')}.js`;
const inputFiles = collectJson(pf2eRoot)
    .map((file) => ({ file, rel: posixRel(file) }))
    .sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
const stamp = createHash('sha1');
stamp.update(readFileSync(fileURLToPath(import.meta.url)));
for (const { file, rel } of inputFiles) {
    const info = statSync(file);
    stamp.update(`${rel}|${info.size}|${info.mtimeMs}\n`);
}
const stampValue = stamp.digest('hex');
const stampPath = join(generatedDir, '.creature-index.stamp');
try {
    // Il file dell'impronta contiene "<hash>:<numero di shard>": si salta solo se indice e TUTTI gli shard attesi esistono.
    const [savedHash, savedShards] = readFileSync(stampPath, 'utf8').split(':');
    if (savedHash === stampValue && statSync(indexPath).isFile()) {
        let complete = Number(savedShards) > 0;
        for (let position = 0; complete && position < Number(savedShards); position++) {
            complete = statSync(join(shardDir, shardName(position)), { throwIfNoEntry: false })?.isFile() === true;
        }
        if (complete) {
            console.log('creatures: unchanged (input stamp)');
            process.exit(0);
        }
    }
} catch (error) {
    if (error.code !== 'ENOENT') throw error;
}

// 1. Lettura: solo le creature (type "npc"). Ordine deterministico (percorso relativo).
const creatures = [];
for (const { file, rel } of inputFiles) {
    let json;
    try {
        const text = readFileSync(file, 'utf8');
        // Filtro economico: ~29 000 JSON, solo ~6 000 sono creature; il tipo vero si controlla dopo il parse.
        if (!text.includes('"npc"')) continue;
        json = JSON.parse(text);
    } catch (error) {
        throw new Error(`Cannot generate creature index from ${rel}`, { cause: error });
    }
    if (json.type !== 'npc') continue;
    creatures.push({ rel, pack: rel.split('/')[0], baseSlug: basename(file, '.json'), json });
}

// 2. Id unico e stabile: lo slug del file. Gli omonimi di pack diversi sono creature diverse (es. "almiraj" livello 1 e 4):
//    vince la versione Remaster (poi il percorso), gli altri prendono il suffisso del pack.
const bySlug = new Map();
for (const creature of creatures) {
    if (!bySlug.has(creature.baseSlug)) bySlug.set(creature.baseSlug, []);
    bySlug.get(creature.baseSlug).push(creature);
}
// Gli slug base sono riservati TUTTI prima: un "slug-pack" non puo' rubare l'id base di un altro file.
const used = new Set(bySlug.keys());
const groups = [...bySlug].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
for (const [slug, group] of groups) {
    group.sort((a, b) => {
        const remaster = Number(Boolean(b.json.system?.details?.publication?.remaster)) - Number(Boolean(a.json.system?.details?.publication?.remaster));
        return remaster || (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0);
    });
    group.forEach((creature, position) => {
        if (position === 0) {
            creature.id = slug;
            return;
        }
        const suffixed = `${slug}-${creature.pack.replace(/-bestiary$/, '')}`;
        let id = suffixed;
        for (let n = 2; used.has(id); n++) id = `${suffixed}-${n}`;
        used.add(id);
        creature.id = id;
    });
}
creatures.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

// 3. Shard: creature consecutive (ordine per id) fino al budget di byte.
const shards = [];
let current = null;
for (const creature of creatures) {
    const text = JSON.stringify(slim(creature.json));
    if (!current || (current.bytes > 0 && current.bytes + text.length > SHARD_BYTES)) {
        current = { bytes: 0, parts: [] };
        shards.push(current);
    }
    // Il JSON dello shard si compone da stringhe gia' minificate: niente secondo parse/stringify di 100 MB.
    current.parts.push(`${JSON.stringify(creature.id)}:${text}`);
    current.bytes += text.length;
    creature.shard = shards.length - 1;
}

// 4. Indice: tabelle per fonti e pack (stringhe lunghe ripetute), righe come tuple.
const sources = [];
const packs = [];
const intern = (list, value) => {
    let position = list.indexOf(value);
    if (position < 0) position = list.push(value) - 1;
    return position;
};
const rows = creatures.map(({ id, pack, json, shard }) => {
    const traits = json.system?.traits?.value ?? [];
    const details = json.system?.details ?? {};
    return [
        id,
        json.name,
        details.level?.value ?? 0,
        traits,
        json.system?.traits?.rarity ?? 'common',
        json.system?.traits?.size?.value ?? 'med',
        intern(sources, details.publication?.title ?? ''),
        intern(packs, pack),
        traits.find((trait) => CREATURE_TYPES.has(trait)) ?? '',
        json.system?.perception?.mod ?? 0,
        details.publication?.remaster ? 1 : 0,
        shard,
    ];
});
const indexData = { sources, packs, rows };

// 5. Scrittura atomica e solo se cambiata (stesso criterio di generate-pf2e-data.mjs).
function writeIfChanged(path, source) {
    let existing;
    try {
        existing = readFileSync(path, 'utf8');
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
    }
    if (existing === source) return false;
    mkdirSync(dirname(path), { recursive: true });
    const temporaryPath = `${path}.${process.pid}.tmp`;
    try {
        writeFileSync(temporaryPath, source, 'utf8');
        renameSync(temporaryPath, path);
    } finally {
        rmSync(temporaryPath, { force: true });
    }
    return true;
}

const header = '// Generated by scripts/generate-creature-index.mjs. Do not edit.\n';
// Una stringa JSON nel modulo mantiene piccolo l'AST per Vite/esbuild e conserva la semantica JSON.
const moduleSource = (jsonText) => `${header}export default JSON.parse(${JSON.stringify(jsonText)});\n`;

const indexSource = moduleSource(JSON.stringify(indexData));
let written = writeIfChanged(indexPath, indexSource) ? 1 : 0;
const wanted = new Set();
shards.forEach((shard, position) => {
    const name = shardName(position);
    wanted.add(name);
    if (writeIfChanged(join(shardDir, name), moduleSource(`{${shard.parts.join(',')}}`))) written++;
});
// Shard rimasti da una generazione precedente (piu' numerosi di adesso).
try {
    for (const name of readdirSync(shardDir)) {
        if (name.startsWith('shard-') && !wanted.has(name)) rmSync(join(shardDir, name), { force: true });
    }
} catch (error) {
    if (error.code !== 'ENOENT') throw error;
}

writeIfChanged(stampPath, `${stampValue}:${shards.length}`);
const indexBytes = Buffer.byteLength(indexSource);
console.log(`creatures: ${creatures.length} npc -> ${shards.length} shard, indice ${(indexBytes / 1024).toFixed(0)} KB (${written} file scritti)`);
