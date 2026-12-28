// Genera src/data/generated/formerItalianNames.generated.ts dalla storia di git: i nomi italiani che incantesimi, talenti, azioni e condizioni avevano
// prima dei lotti dei nomi ufficiali (docs/report/nomi-lotto1.md … nomi-lotto5.md), per la ricerca col nome vecchio.
// Gli oggetti non passano di qui: la loro tabella e' src/utils/formerItalianItemNames.ts, che serve anche alle schede salvate.
// Uso: npm run generate:former-names   (serve la storia di git completa, quindi non gira in CI)
// Dopo un lotto di nomi: 1. una riga nuova in SNAPSHOTS; 2. il comando; 3. le quattro righe che stampa vanno in EXPECTED di
// src/data/formerItalianNames.test.ts, che resta rosso finche' tabella e impronte non coincidono.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

/** Lo stato dei nomi prima di ogni lotto. */
const SNAPSHOTS = [
    '9385bb829^', // lotto 1: abilita' e condizioni
    '1fbf91bfd^', // lotto 2: azioni, talenti di abilita', bardo
    '33a7be4cc^', // lotto 3a: stirpi, background, archetipi, classi
    '5250c1403^', // lotto 3b: tratti e termini
    '93905ed09^', // lotto 4: incantesimi e rituali
    '8b80c4b69^', // lotto 5: oggetti
];
/** Categoria della ricerca -> categoria delle traduzioni e suo file */
const CATEGORIES = {
    spells: ['spell', 'spells'],
    feats: ['feat', 'feats'],
    actions: ['action', 'actions'],
    conditions: ['condition', 'conditions'],
};
const OUTPUT = 'src/data/generated/formerItalianNames.generated.ts';

/** Nomi inglesi del catalogo di oggi: una voce che non c'e' piu' non si puo' cercare. */
const catalogNames = category => [...new Set(['pf2e', 'custom-items'].map(dir => `src/data/${dir}/${category}`).filter(dir => fs.existsSync(dir))
    .flatMap(dir => fs.readdirSync(dir, { recursive: true }).filter(f => f.endsWith('.json') && !path.basename(f).startsWith('_')).map(f => path.join(dir, f)))
    .map(file => JSON.parse(fs.readFileSync(file, 'utf8')).name).filter(Boolean))];
const CATALOG = Object.fromEntries(Object.keys(CATEGORIES).map(category => [category, catalogNames(category)]));

const readAt = commit => file => commit
    ? execFileSync('git', ['show', `${commit}:${file}`], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })
    : fs.readFileSync(file, 'utf8');

/** `translations.ts` di quel commit (o di adesso), con le sue dipendenze lette dallo stesso punto della storia. */
async function namesAt(commit) {
    const read = readAt(commit);
    const fromSnapshot = {
        name: 'snapshot',
        setup(b) {
            b.onResolve({ filter: /.*/ }, args => {
                if (args.path.endsWith('.json')) return { external: true };
                const base = args.kind === 'entry-point' ? args.path : path.posix.join(path.posix.dirname(args.importer), args.path);
                for (const file of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`]) {
                    if (!/\.tsx?$/.test(file)) continue;
                    try { return { path: file, namespace: 'snapshot', pluginData: read(file) }; } catch { /* il prossimo */ }
                }
                return { external: true };
            });
            b.onLoad({ filter: /.*/, namespace: 'snapshot' }, args => ({ contents: args.pluginData, loader: args.path.endsWith('x') ? 'tsx' : 'ts' }));
        },
    };
    const { outputFiles } = await build({
        entryPoints: ['src/data/translations.ts'], bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'error', plugins: [fromSnapshot],
    });
    // Un modulo per istantanea: il commento finale rende diverso l'indirizzo anche con lo stesso codice
    const { getContentNameIt } = await import(`data:text/javascript;base64,${Buffer.from(`${outputFiles[0].text}\n//${commit}`).toString('base64')}`);
    const store = globalThis[Symbol.for('pf2e-app.contentTranslations')];
    const names = {};
    for (const [category, [kind, file]] of Object.entries(CATEGORIES)) {
        const bulk = JSON.parse(read(`src/data/i18n/${file}.it.json`)).names;
        if (store) Object.assign(store[kind].names = {}, bulk);
        // Si calcola subito: `store` e' condiviso fra le istantanee
        names[category] = new Map(CATALOG[category].map(english => [english, getContentNameIt(kind, english) ?? bulk[english]]));
    }
    return names;
}

const today = await namesAt(undefined);
const former = Object.fromEntries(Object.keys(CATEGORIES).map(c => [c, new Set()]));
for (const commit of SNAPSHOTS) {
    const then = await namesAt(commit);
    for (const category of Object.keys(CATEGORIES)) {
        for (const [english, name] of then[category]) {
            const current = today[category].get(english);
            if (name && current && name !== current && name !== english) former[category].add(`${name}|${english}`);
        }
    }
}

const lines = set => [...set].sort((a, b) => (a < b ? -1 : 1)).join('\n').replace(/[\\`$]/g, '\\$&');
fs.writeFileSync(OUTPUT, `// GENERATO da scripts/generate-former-names.mjs: non modificare a mano.
// Nomi italiani di prima dei lotti dei nomi ufficiali: «nome di prima|nome inglese». Si carica solo in italiano (src/hooks/useFormerNames.ts).
export const FORMER_NAMES: Readonly<Record<${Object.keys(CATEGORIES).map(c => `'${c}'`).join(' | ')}, string>> = {
${Object.entries(former).map(([category, set]) => `    ${category}: \`\n${lines(set)}\n\`,`).join('\n')}
};
`);
console.log(`${OUTPUT}: ${fs.statSync(OUTPUT).size} byte. Conteggi e impronte per EXPECTED in src/data/formerItalianNames.test.ts:`);
for (const [category, set] of Object.entries(former)) {
    // Lo stesso testo che il test legge dalla tabella: senza le barre aggiunte da `lines`
    const text = [...set].sort((a, b) => (a < b ? -1 : 1)).join('\n').trim();
    console.log(`        ${category}: '${set.size} ${createHash('sha256').update(text).digest('hex').slice(0, 16)}',`);
}
