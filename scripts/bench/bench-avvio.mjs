// `npm run bench:avvio` — strumento di MISURA dell'avvio (non e' un test: nessuna soglia, esce 0 se la misura riesce).
//   npm run bench:avvio                         bench Node (loader a freddo, ricalcoli, cambio di livello del piano)
//   npm run bench:avvio -- --n 50               ricalcoli per fixture (default 30)
//   npm run bench:avvio -- --confronta <file>   confronta con un JSON di una corsa precedente (colonne prima/dopo/delta)
//   npm run bench:avvio -- --browser            in piu': FCP e scheda visibile su `vite preview` (Playwright, desktop e mobile CPU 4x)
//   npm run bench:avvio -- --browser --skip-build   riusa dist/
//   npm run bench:avvio -- --browser --solo home    solo gli scenari il cui nome contiene il testo (es. "home", "scheda")
// Uscita: tabelle in console e JSON in bench-out/avvio-<data>.json (cartella in .gitignore). Uso e limiti: scripts/bench/README.md.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const has = (name) => args.includes(name);

const N = Number(opt('--n') || 30);
const compareFile = opt('--confronta');
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const outFile = path.resolve(ROOT, opt('--out') || path.join('bench-out', `avvio-${stamp}.json`));

const generated = path.join(ROOT, 'src', 'data', 'generated', 'pf2e-data.generated.js');
if (!fs.existsSync(generated)) {
  console.error('Manca il bundle dati: lancia prima `npm run generate:pf2e-data`.');
  process.exit(1);
}
if (compareFile && !fs.existsSync(path.resolve(compareFile))) {
  console.error(`File di confronto non trovato: ${compareFile}`);
  process.exit(1);
}

const git = (...a) => spawnSync('git', a, { cwd: ROOT, encoding: 'utf8' }).stdout.trim();

// --- bench Node ---
const vitestBin = path.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs');
const nodeTmp = outFile.replace(/\.json$/, '.node.tmp.json');
console.log(`[bench] bench Node (${N} ricalcoli per fixture)...`);
const r = spawnSync(process.execPath, [vitestBin, 'run', '--config', 'scripts/bench/vitest.bench.config.ts', '--reporter=dot', '--silent'], {
  cwd: ROOT, stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, BENCH_OUT: nodeTmp, BENCH_N: String(N) },
});
if (r.status !== 0 || !fs.existsSync(nodeTmp)) {
  console.error('Il bench Node non e riuscito (vedi sopra).');
  process.exit(1);
}
const node = JSON.parse(fs.readFileSync(nodeTmp, 'utf8'));
fs.rmSync(nodeTmp);

const result = {
  meta: { date: new Date().toISOString(), commit: git('rev-parse', '--short', 'HEAD'), branch: git('rev-parse', '--abbrev-ref', 'HEAD'), dirty: git('status', '--porcelain', '--', 'src').length > 0, node: process.version, n: N },
  node,
};

// --- parte browser (opzionale) ---
if (has('--browser')) {
  try {
    const { runBrowserBench } = await import('./avvio-browser.mjs');
    result.browser = await runBrowserBench({ root: ROOT, runs: Number(opt('--runs') || 3), skipBuild: has('--skip-build'), only: opt('--solo') });
  } catch (err) {
    console.error(`Parte browser non riuscita: ${err.message}`);
    result.browserError = String(err.message);
  }
}

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(result, null, 1));

// --- confronto (colonne prima / dopo / delta) ---
function flatten(obj, prefix = '', acc = {}) {
  for (const [k, v] of Object.entries(obj ?? {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'number') acc[key] = v;
    else if (Array.isArray(v)) v.forEach((row, i) => flatten(row, `${key}[${row.profile ? `${row.profile} | ${row.scenario}` : i}]`, acc));
    else if (v && typeof v === 'object') flatten(v, key, acc);
  }
  return acc;
}
const prev = compareFile ? flatten(JSON.parse(fs.readFileSync(path.resolve(compareFile), 'utf8'))) : null;
const cur = flatten(result);
const delta = (key) => {
  if (!prev || prev[key] === undefined || !(prev[key] > 0)) return '';
  const d = ((cur[key] - prev[key]) / prev[key]) * 100;
  return `${prev[key]}  ${d >= 0 ? '+' : ''}${d.toFixed(0)}%`;
};

function table(title, header, rows) {
  console.log(`\n${title}`);
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((row) => String(row[i]).length)));
  const line = (row) => row.map((c, i) => (i === 0 ? String(c).padEnd(widths[i]) : String(c).padStart(widths[i]))).join('  ');
  console.log(line(header));
  console.log(widths.map((w) => '-'.repeat(w)).join('  '));
  for (const row of rows) console.log(line(row));
}
const withPrev = (h) => (prev ? [...h, 'prima / delta'] : h);

console.log(`\n=== Bench avvio — ${result.meta.branch} @ ${result.meta.commit}${result.meta.dirty ? ' (src sporco)' : ''}, ${result.meta.node}, n=${N} ===`);
if (compareFile) console.log(`Confronto con: ${compareFile} ("prima / delta": valore precedente e variazione; negativo = piu veloce)`);

table('Import e prime chiamate a freddo del loader (ms)', withPrev(['voce', 'a freddo', 'a regime', 'elementi']),
  [
    ...Object.entries(node.imports).map(([k, v]) => { const key = `node.imports.${k}`; return [`import ${k.replace(/Ms$/, '')}`, v, '', '', ...(prev ? [delta(key)] : [])]; }),
    ...Object.entries(node.loader).map(([name, v]) => [name, v.coldMs, v.warmMs, v.count, ...(prev ? [delta(`node.loader.${name}.coldMs`)] : [])]),
  ]);

table('prepareStoredCharacter e recalculateCharacter per fixture (ms)', withPrev(['fixture', 'prepare', '1° ricalcolo', 'mediana', 'p90', 'min', 'max']),
  Object.entries(node.prepareAndRecalc).map(([name, v]) => {
    const key = `node.prepareAndRecalc.${name}.medianMs`;
    return [`${name}${v.prepareIsCold ? ' *' : ''}`, v.prepareMs, v.firstRecalcMs, v.medianMs, v.p90Ms, v.minMs, v.maxMs, ...(prev ? [delta(key)] : [])];
  }));
console.log('* prepare a freddo (prima chiamata del processo, dopo i getter del loader)');

const lc = node.levelChange;
table(`Cambio di livello del piano scelte (${lc.from} -> ${lc.to}, getFeatPlanChoices)`, withPrev(['memo', 'ricalcoli', 'ms']),
  [
    ['con memo (come l\'app)', lc.calls, lc.ms, ...(prev ? [delta('node.levelChange.ms')] : [])],
    ['memo vuota', lc.emptyMemoCalls, lc.emptyMemoMs, ...(prev ? [delta('node.levelChange.emptyMemoMs')] : [])],
  ]);

if (result.browser) {
  table('Browser: vite preview, mediana delle corse (ms)', withPrev(['profilo | scenario', 'FCP', 'scheda visibile', 'long task', 'long task ms']),
    result.browser.map((row) => [`${row.profile} | ${row.scenario}`, row.fcpMs, row.readyMs, row.longTaskCount, row.longTaskTotalMs,
      ...(prev ? [delta(`browser[${row.profile} | ${row.scenario}].readyMs`)] : [])]));
}
console.log(`\nJSON: ${path.relative(ROOT, outFile)}`);
