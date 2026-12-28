/**
 * Generates src/data/deitiesData.json (mechanics; bundled in the game-data blob) from the FoundryVTT pf2e deities pack.
 * The long intro texts are intentionally not extracted (not shown in the app).
 *
 * Usage: node scripts/generate-deities.mjs [deities dir, default src/data/pf2e/deities] [pf2e version]
 * (src/data/pf2e/deities is packs/pf2e/deities of github.com/foundryvtt/pf2e, tag pf2e-8.6.1)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [srcDir = path.join(root, 'src/data/pf2e/deities'), version = '8.6.1'] = process.argv.slice(2);

// Pre-remaster domain names still used by Foundry for non-updated deities -> remaster domain (Divine Mysteries)
const DOMAIN_ALIASES = { void: 'nothingness', delirium: 'disorientation', wyrmkin: 'dragon' };

const walk = (dir, out = []) => {
    for (const f of fs.readdirSync(dir)) {
        const p = path.join(dir, f);
        if (fs.statSync(p).isDirectory()) walk(p, out);
        else if (f.endsWith('.json') && f !== '_folders.json') out.push(p);
    }
    return out;
};
const slugify = s => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Weapon slug -> English name, from the app's bundled equipment data
const weaponNames = {};
for (const f of walk(path.join(root, 'src/data/pf2e/equipment'))) {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (j.type === 'weapon') weaponNames[j.system?.slug || path.basename(f, '.json')] = j.name;
}
const weaponName = slug => weaponNames[slug] || slug.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join(' ');

const folders = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(srcDir, '_folders.json'), 'utf8')).map(f => [f._id, f.name]));

const text = html => html
    .replace(/@\w+\[[^\]]*\]\{([^}]*)\}/g, '$1')
    .replace(/@\w+\[[^\]]*?([^.\]]+)\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();

const deities = [];
for (const file of walk(srcDir)) {
    const j = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (j.type !== 'deity') continue;
    const s = j.system;
    const id = `deity-${slugify(j.name)}`;
    const paragraphs = [...s.description.value.matchAll(/<p>([\s\S]*?)<\/p>/g)].map(m => m[1]);
    const fields = {};
    for (const p of paragraphs) {
        const m = p.match(/^<strong>([^<]+)<\/strong>([\s\S]*)$/);
        if (m) fields[m[1].trim().toLowerCase()] = text(m[2]);
    }
    const fontArr = s.font || [];
    const domain = d => DOMAIN_ALIASES[d] || d;
    const d = {
        id,
        rawId: j._id,
        name: j.name,
        category: s.category,
        group: folders[j.folder] || 'Other Gods',
        source: s.publication?.title || '',
        remaster: !!s.publication?.remaster,
        font: fontArr.length === 2 ? 'both' : fontArr[0] || 'none',
        domains: [...new Set((s.domains?.primary || []).map(domain))],
        alternateDomains: [...new Set((s.domains?.alternate || []).map(domain))],
        sanctification: s.sanctification?.what?.length ? { modal: s.sanctification.modal, what: s.sanctification.what } : undefined,
        weapons: (s.weapons || []).map(w => ({ id: w, name: weaponName(w) })),
        skills: s.skill || [],
        attributes: s.attribute || [],
        spells: Object.entries(s.spells || {}).map(([rank, uuid]) => ({ rank: Number(rank), name: uuid.split('.').pop() })),
        title: fields['title'],
        areasOfConcern: fields['areas of concern'],
        edicts: fields['edicts'],
        anathema: fields['anathema'],
        symbol: fields['religious symbol'],
        sacredAnimal: fields['sacred animal'],
        sacredColors: fields['sacred colors'] || fields['sacred color'],
        members: fields['pantheon members'] || fields['covenant members'],
    };
    for (const k of Object.keys(d)) {
        if (d[k] === undefined || d[k] === '' || (Array.isArray(d[k]) && d[k].length === 0)) delete d[k];
    }
    deities.push(d);
}
deities.sort((a, b) => a.name.localeCompare(b.name));

const ids = new Set();
for (const d of deities) {
    if (ids.has(d.id)) throw new Error(`Duplicate deity id ${d.id}`);
    ids.add(d.id);
}

// JSON (not a TS module): scripts/generate-pf2e-data.mjs puts it in the game-data blob, so the 440 KB array stays out of the startup chunk.
// Generated from FoundryVTT pf2e ${version}; corrections and Italian names go in deities.ts. Domains are already mapped to remaster domain ids.
const body = deities.map(d => `  ${JSON.stringify(d)}`).join(',\n');
fs.writeFileSync(path.join(root, 'src/data/deitiesData.json'), `[\n${body}\n]\n`);
console.log(`${deities.length} deities`);
