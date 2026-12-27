import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Resolve from this script so generation also works outside the repository cwd.
const dataRoot = fileURLToPath(new URL('../src/data/', import.meta.url));
const outputPath = join(dataRoot, 'generated/pf2e-data.generated.js');

// Matches the former pf2e-loader.ts globs exactly: only conditions and ancestries
// are shallow. Class-features and all other packs remain outside this bundle.
const categories = [
    ['equipment', true],
    ['actions', true],
    ['spells', true],
    ['feats', true],
    ['conditions', false],
    ['ancestries', false],
    ['heritages', true],
    ['classes', true],
    ['backgrounds', true],
    // Class features: read raw by several utils through data/classFeatureFiles.ts (the former eager globs pulled 1.9 MB into the startup chunk).
    // Third value: keep the JSON as it is (no `slim`): those readers use fields the loader categories do not.
    ['class-features', true, true],
    // Familiar and master abilities (data/familiarCatalog.ts). Not recursive: the subfolder holds the abilities of the specific familiars.
    ['familiar-abilities', false],
    // Critical Hit / Fumble Deck cards (journal entries, read by utils/criticalDeck.ts)
    ['criticaldeck', false],
];

/** File names in `src/data/pf2e/adventure-specific-actions/` that a feat or a background grants (see the loop below) */
const ADVENTURE_ACTIONS_GRANTED = [
    // feats
    'exhale-poison.json', 'protectors-interdiction.json',
    // Season of Ghosts backgrounds (Seasonal Boons)
    'seasonal-boon-close-ties.json', 'seasonal-boon-folklore-enthusiast.json', 'seasonal-boon-northridge-scholar.json',
    'seasonal-boon-outskirt-dweller.json', 'seasonal-boon-southbank-traditionalist.json', 'seasonal-boon-willowshore-urchin.json',
];

function collectPaths(directory, recursive, prefix) {
    const paths = [];
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
        // Vite's default glob excludes dotfiles/directories and node_modules.
        if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
        const absolutePath = join(directory, entry.name);
        const relativePath = `${prefix}/${entry.name}`;
        const info = entry.isSymbolicLink() ? statSync(absolutePath) : entry;
        if (info.isDirectory()) {
            if (recursive) paths.push(...collectPaths(absolutePath, true, relativePath));
        } else if (info.isFile() && entry.name.endsWith('.json') && entry.name !== '_folders.json') {
            paths.push(relativePath);
        }
    }
    return paths;
}

function slim(item) {
    // Keep identical to vite-plugins/pf2e-json-slim.ts. Do not remove rules,
    // descriptions, or other fields consumed by runtime transforms/errata.
    delete item.img;
    delete item.folder;
    if (item.system) {
        // Wands with a fixed spell (lotto I3, utils/namedWands.ts): only the spell name and rank stay
        const sp = item.system.category === 'wand' ? item.system.spell : undefined;
        delete item.system.spell;
        if (sp?.name) item.system.spell = { name: sp.name, rank: sp.system?.location?.heightenedLevel ?? sp.system?.level?.value ?? 1 };
        delete item.system.overlays;
        if (item.system.description) delete item.system.description.gm;
    }
    return item;
}

const data = {};
let total = 0;
for (const [category, recursive, keepRaw] of categories) {
    const paths = collectPaths(join(dataRoot, 'pf2e', category), recursive, `./pf2e/${category}`).sort();
    // Hand-written items (src/data/custom-items/<category>/) are merged into the same category map.
    try {
        paths.push(...collectPaths(join(dataRoot, 'custom-items', category), true, `./custom-items/${category}`).sort());
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
    }
    // Actions of the adventure pack that a feat grants through a GrantItem (Iron Lung -> Exhale Poison, Protective Spirit Mask -> Protector's Interdiction): the feat text does not
    // have them, so the sheet shows them with the other granted actions. Only the ones named here are bundled, never the whole pack (lotto H4, L15). The list is guarded by
    // src/utils/featGrantedActions.adventure.test.ts: every GrantItem of that pack in the feats must be here.
    if (category === 'actions') {
        for (const file of ADVENTURE_ACTIONS_GRANTED)paths.push(`./pf2e/adventure-specific-actions/${file}`);
    }
    const modules = {};
    for (const path of paths) {
        // readFileSync opens and closes this file before the next iteration.
        // Fail on unreadable/invalid JSON instead of publishing partial data.
        try {
            const parsed = JSON.parse(readFileSync(join(dataRoot, path), 'utf8'));
            modules[path] = { default: keepRaw ? parsed : slim(parsed) };
        } catch (error) {
            throw new Error(`Cannot generate PF2e data from ${path}`, { cause: error });
        }
    }
    data[category] = modules;
    total += paths.length;
    console.log(`${category}: ${paths.length}`);
}

// Deities (src/data/deitiesData.json, written by scripts/generate-deities.mjs): one entry with the whole array, read by data/deities.ts.
{
    const modules = { './deitiesData.json': { default: JSON.parse(readFileSync(join(dataRoot, 'deitiesData.json'), 'utf8')) } };
    data.deities = modules;
    total += 1;
    console.log(`deities: ${modules['./deitiesData.json'].default.length}`);
}

// Effect library (src/data/effect-library.json): only the curated Foundry effect items (spell-effects, equipment-effects,
// feat-effects, other-effects) are bundled, keyed by "<folder>/<file>.json".
{
    const library = JSON.parse(readFileSync(join(dataRoot, 'effect-library.json'), 'utf8'));
    const modules = {};
    for (const { path } of library) {
        try {
            modules[`./pf2e/${path}`] = { default: slim(JSON.parse(readFileSync(join(dataRoot, 'pf2e', path), 'utf8'))) };
        } catch (error) {
            throw new Error(`Cannot generate effect library entry ${path}`, { cause: error });
        }
    }
    data.effects = modules;
    total += library.length;
    console.log(`effects: ${library.length}`);
}

// Battle forms (src/data/battle-form-library.json): the effect items with a `BattleForm` rule. Kept apart from the effect
// library because that one excludes Strike/TempHP effects by criterion; the Forma tab reads these as data (battleForms.ts).
{
    const library = JSON.parse(readFileSync(join(dataRoot, 'battle-form-library.json'), 'utf8'));
    const modules = {};
    for (const { path } of library) {
        try {
            modules[`./pf2e/${path}`] = { default: slim(JSON.parse(readFileSync(join(dataRoot, 'pf2e', path), 'utf8'))) };
        } catch (error) {
            throw new Error(`Cannot generate battle form entry ${path}`, { cause: error });
        }
    }
    data.battleForms = modules;
    total += library.length;
    console.log(`battleForms: ${library.length}`);
}

// Aura effects: the Foundry effect items that a `key: "Aura"` rule (feats, class features, ancestry features, heritages, equipment,
// backgrounds, ancestries) references by uuid ("Compendium.pf2e.feat-effects.Item.Effect: Aura of Life"). The sheet applies the
// ones that include the aura's own creature (src/utils/auraSelfEffects.ts), so they are bundled although they are not in the
// effect library. Keyed by "<pack>/<item name>" (the tail of the uuid).
{
    const AURA_SOURCE_DIRS = ['class-features', 'ancestry-features', 'feats', 'heritages', 'equipment', 'backgrounds', 'ancestries'];
    const EFFECT_PACKS = ['feat-effects', 'spell-effects', 'equipment-effects', 'other-effects'];
    const wanted = new Set();
    const scan = (directory) => {
        for (const entry of readdirSync(directory, { withFileTypes: true })) {
            if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
            const absolutePath = join(directory, entry.name);
            if (entry.isDirectory()) { scan(absolutePath); continue; }
            if (!entry.name.endsWith('.json') || entry.name === '_folders.json') continue;
            const text = readFileSync(absolutePath, 'utf8');
            if (!text.includes('"Aura"')) continue;
            for (const rule of JSON.parse(text).system?.rules ?? []) {
                if (rule?.key !== 'Aura') continue;
                for (const effect of rule.effects ?? []) {
                    const m = /^Compendium\.pf2e\.([\w-]+)\.Item\.(.+)$/.exec(effect?.uuid ?? '');
                    if (m && EFFECT_PACKS.includes(m[1])) wanted.add(`${m[1]}/${m[2]}`);
                }
            }
        }
    };
    for (const dir of AURA_SOURCE_DIRS) scan(join(dataRoot, 'pf2e', dir));
    const modules = {};
    for (const pack of EFFECT_PACKS) {
        const directory = join(dataRoot, 'pf2e', pack);
        for (const entry of readdirSync(directory, { withFileTypes: true })) {
            if (!entry.isFile() || !entry.name.endsWith('.json') || entry.name === '_folders.json') continue;
            const item = JSON.parse(readFileSync(join(directory, entry.name), 'utf8'));
            const key = `${pack}/${item.name}`;
            if (wanted.has(key)) modules[key] = { default: slim(item) };
        }
    }
    data.auraEffects = modules;
    total += Object.keys(modules).length;
    console.log(`auraEffects: ${Object.keys(modules).length} (referenced: ${wanted.size})`);
}

// A JSON string keeps the generated module's AST small for Vite/esbuild and
// preserves JSON semantics (including keys such as __proto__). No runtime I/O.
const source = '// Generated by scripts/generate-pf2e-data.mjs. Do not edit.\n'
    + `export const data = JSON.parse(${JSON.stringify(JSON.stringify(data))});\n`;
mkdirSync(dirname(outputPath), { recursive: true });
let existing;
try {
    existing = readFileSync(outputPath, 'utf8');
} catch (error) {
    if (error.code !== 'ENOENT') throw error;
}
if (source !== existing) {
    // Publish only a complete bundle; leave the previous output intact on error.
    const temporaryPath = `${outputPath}.${process.pid}.tmp`;
    try {
        writeFileSync(temporaryPath, source, 'utf8');
        renameSync(temporaryPath, outputPath);
    } finally {
        rmSync(temporaryPath, { force: true });
    }
}
console.log(`Total: ${total} JSON files -> src/data/generated/pf2e-data.generated.js (${source === existing ? 'unchanged' : 'written'})`);
