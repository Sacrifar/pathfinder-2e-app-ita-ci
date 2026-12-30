#!/usr/bin/env node
/**
 * Extract untranslated game content into batch files for translation.
 *
 *   node scripts/i18n/extract.mjs <category> <names|desc> <outDir> [--core] [--batch N] [--only id1,id2]
 *
 * category: feat | spell | equipment | action | condition | background
 * names: batches of { "English name": "" } (names not yet in translations.ts or src/data/i18n)
 * desc:  batches of { "<_id>": { "name": "...", "html": "..." } } (descriptions not yet in src/data/i18n)
 * --core: only Player Core, Player Core 2 and GM Core content.
 */
import fs from 'node:fs';
import path from 'node:path';

const DIRS = {
    feat: 'feats', spell: 'spells', equipment: 'equipment', action: 'actions',
    condition: 'conditions', background: 'backgrounds',
};
const CORE = new Set(['Pathfinder Player Core', 'Pathfinder Player Core 2', 'Pathfinder GM Core']);

const [category, mode, outDir, ...rest] = process.argv.slice(2);
if (!DIRS[category] || !['names', 'desc'].includes(mode) || !outDir) {
    console.error('usage: extract.mjs <category> <names|desc> <outDir> [--core] [--batch N] [--only ids]');
    process.exit(1);
}
const core = rest.includes('--core');
const batchIdx = rest.indexOf('--batch');
const batchSize = batchIdx >= 0 ? Number(rest[batchIdx + 1]) : (mode === 'names' ? 300 : 25);
const onlyIdx = rest.indexOf('--only');
const only = onlyIdx >= 0 ? new Set(rest[onlyIdx + 1].split(',')) : null;

const root = process.cwd();
const i18nFile = path.join(root, 'src/data/i18n', `${DIRS[category]}.it.json`);
const i18n = JSON.parse(fs.readFileSync(i18nFile, 'utf8'));

// Names already curated in translations.ts (keys of `'Name': { nameIt` entries and action map pairs)
const curated = new Set();
const tsSrc = fs.readFileSync(path.join(root, 'src/data/translations.ts'), 'utf8');
for (const m of tsSrc.matchAll(/'((?:[^'\\]|\\.)+)':\s*(?:\{\s*nameIt|'|")/g)) curated.add(m[1].replace(/\\'/g, "'"));

function walk(dir, out) {
    for (const f of fs.readdirSync(dir)) {
        const p = path.join(dir, f);
        if (fs.statSync(p).isDirectory()) walk(p, out);
        else if (f.endsWith('.json') && !f.startsWith('_')) out.push(p);
    }
    return out;
}

const entries = [];
for (const file of walk(path.join(root, 'src/data/pf2e', DIRS[category]), [])) {
    let j;
    try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { continue; }
    if (!j || !j._id || !j.name) continue;
    if (core && !CORE.has(j.system?.publication?.title)) continue;
    if (only && !only.has(j._id) && !only.has(j.name)) continue;
    entries.push({ id: j._id, name: j.name, html: j.system?.description?.value || '' });
}

const todo = {};
if (mode === 'names') {
    for (const e of entries) {
        if (curated.has(e.name) || i18n.names[e.name]) continue;
        todo[e.name] = '';
    }
} else {
    for (const e of entries) {
        if (i18n.descriptions[e.id] || !e.html.trim()) continue;
        todo[e.id] = { name: e.name, html: e.html };
    }
}

fs.mkdirSync(outDir, { recursive: true });
const keys = Object.keys(todo).sort();
let n = 0;
for (let i = 0; i < keys.length; i += batchSize) {
    const batch = {};
    for (const k of keys.slice(i, i + batchSize)) batch[k] = todo[k];
    const file = path.join(outDir, `${category}-${mode}-${String(++n).padStart(3, '0')}.json`);
    fs.writeFileSync(file, JSON.stringify(batch, null, 2) + '\n');
}
console.log(`${keys.length} ${mode} to translate -> ${n} batch file(s) in ${outDir}`);
