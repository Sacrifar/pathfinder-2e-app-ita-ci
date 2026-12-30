#!/usr/bin/env node
/**
 * Validate translated batch files and merge them into src/data/i18n/<category>.it.json.
 *
 *   node scripts/i18n/merge.mjs <category> <names|desc> <file...> [--dry]
 *
 * names files: { "English name": "Nome italiano" }
 * desc files:  { "<_id>": "<Italian HTML>" }  (or { "<_id>": { "html": "..." } })
 * Descriptions are rejected when their Foundry annotations (@UUID[...], @Check[...], @Damage[...], [[/r ...]], ...)
 * or their HTML tag counts differ from the English source. Empty values are skipped.
 */
import fs from 'node:fs';
import path from 'node:path';

const DIRS = {
    feat: 'feats', spell: 'spells', equipment: 'equipment', action: 'actions',
    condition: 'conditions', background: 'backgrounds',
};
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const [category, mode, ...files] = args.filter(a => a !== '--dry');
if (!DIRS[category] || !['names', 'desc'].includes(mode) || files.length === 0) {
    console.error('usage: merge.mjs <category> <names|desc> <file...> [--dry]');
    process.exit(1);
}

const root = process.cwd();
const i18nFile = path.join(root, 'src/data/i18n', `${DIRS[category]}.it.json`);
const i18n = JSON.parse(fs.readFileSync(i18nFile, 'utf8'));

function walk(dir, out) {
    for (const f of fs.readdirSync(dir)) {
        const p = path.join(dir, f);
        if (fs.statSync(p).isDirectory()) walk(p, out);
        else if (f.endsWith('.json') && !f.startsWith('_')) out.push(p);
    }
    return out;
}

const sourceById = new Map();
const sourceNames = new Set();
for (const file of walk(path.join(root, 'src/data/pf2e', DIRS[category]), [])) {
    let j;
    try { j = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { continue; }
    if (!j || !j._id || !j.name) continue;
    sourceById.set(j._id, j.system?.description?.value || '');
    sourceNames.add(j.name);
}

const annotations = html => [
    ...[...html.matchAll(/@\w+\[[^\]]*\]/g)].map(m => m[0]),
    ...[...html.matchAll(/\[\[[^\]]*\]\]/g)].map(m => m[0]),
].sort();
const tagCounts = html => {
    const c = {};
    for (const m of html.matchAll(/<\s*(\w+)/g)) c[m[1].toLowerCase()] = (c[m[1].toLowerCase()] || 0) + 1;
    return JSON.stringify(Object.entries(c).sort());
};

let added = 0, skipped = 0;
const errors = [];
for (const file of files) {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const [key, raw] of Object.entries(data)) {
        const value = typeof raw === 'string' ? raw : raw?.html ?? raw?.it ?? '';
        if (!value || !value.trim()) { skipped++; continue; }
        if (mode === 'names') {
            if (!sourceNames.has(key)) { errors.push(`${path.basename(file)}: unknown name "${key}"`); continue; }
            i18n.names[key] = value.trim();
        } else {
            const src = sourceById.get(key);
            if (src === undefined) { errors.push(`${path.basename(file)}: unknown _id ${key}`); continue; }
            const a = annotations(src), b = annotations(value);
            if (JSON.stringify(a) !== JSON.stringify(b)) {
                const missing = a.filter(x => !b.includes(x)).slice(0, 2);
                const extra = b.filter(x => !a.includes(x)).slice(0, 2);
                errors.push(`${path.basename(file)}: ${key} annotations differ (missing ${JSON.stringify(missing)}, extra ${JSON.stringify(extra)})`);
                continue;
            }
            if (tagCounts(src) !== tagCounts(value)) {
                errors.push(`${path.basename(file)}: ${key} HTML tags differ`);
                continue;
            }
            i18n.descriptions[key] = value;
        }
        added++;
    }
}

const sortObj = o => Object.fromEntries(Object.entries(o).sort(([x], [y]) => x.localeCompare(y)));
if (!dry) {
    fs.writeFileSync(i18nFile, JSON.stringify({ names: sortObj(i18n.names), descriptions: sortObj(i18n.descriptions) }, null, 2) + '\n');
}
console.log(`${dry ? '[dry] ' : ''}merged ${added}, skipped ${skipped} empty, ${errors.length} rejected`);
for (const e of errors) console.log('  ' + e);
process.exit(errors.length ? 2 : 0);
