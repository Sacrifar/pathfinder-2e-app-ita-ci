// Uso: node scripts/test-load.mjs --label prima [--parallel 2] [--files a.test.ts,b.test.tsx] [--touched a.test.ts,b.test.tsx] [--single-fork] [--out file.json]
//   --single-fork: un solo worker per corsa (ordine deterministico, un solo file "primo"): per misurare il delta marginale di pochi file.
//   Misure a worker multipli: il primo file di ogni worker paga il dataset ed e' escluso dalle medie ("file primi esclusi").
//
// Misura il carico dei test vitest, sempre allo stesso modo, per confrontare un lotto di affidabilita' prima/dopo:
//  1. sonda RSS/heap: setup temporaneo che registra per ogni file di test RSS e heapUsed del worker (pid) prima e dopo il file,
//     DOPO un gc forzato (worker con --expose-gc): delta in MB, con la media separata tra i file che contengono vi.resetModules() (RM) e gli altri;
//  2. esperimento a carico: lancia --parallel suite complete (o i soli --files) CONTEMPORANEAMENTE, come fanno piu' sessioni sulla
//     stessa macchina, e conta le "vittime": file rossi per Timeout calling "fetch" / "X is not a function" / "Invalid hook call".
// --touched: elenco di file di cui stampare anche il delta RSS medio (i file toccati dal lotto). Senza --files gira la suite principale.
// Scrive un JSON con i dati grezzi (default: cartella temporanea del sistema) e crea/rimuove file temporanei in radice (vitest.load.tmp.*).
// Un confronto prima/dopo: stessa macchina, nessun altro vitest in esecuzione, ripeti con la stessa --parallel.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i >= 0 && args[i + 1] ? args[i + 1] : fallback; };
const label = opt('label', 'misura');
const parallel = Math.max(1, Number(opt('parallel', '2')));
const files = opt('files', '').split(',').map(s => s.trim()).filter(Boolean);
const touched = opt('touched', '').split(',').map(s => s.trim().replace(/\\/g, '/')).filter(Boolean);
const singleFork = args.includes('--single-fork');
const outDir = path.join(os.tmpdir(), 'test-load');
mkdirSync(outDir, { recursive: true });
const out = opt('out', path.join(outDir, `${label}.json`));
const stamp = `${label}-${Date.now()}`;

const probePath = path.join(root, 'vitest.load.tmp.probe.ts');
const configPath = path.join(root, 'vitest.load.tmp.config.ts');
const probeOut = i => path.join(outDir, `${stamp}-rss${i}.jsonl`);

// Le misure sono prese DOPO un gc forzato (i worker partono con --expose-gc via poolOptions.forks.execArgv): senza gc l'RSS dipende
// da quando V8 decide di raccogliere e il delta per file oscilla di centinaia di MB tra una corsa e l'altra. Si registrano RSS e
// heapUsed (il secondo e' il piu' stabile; l'RSS puo' non scendere perche' V8 non restituisce subito le pagine al sistema).
writeFileSync(probePath, `import { afterAll, expect } from 'vitest';
import { appendFileSync } from 'node:fs';
const gc = () => { const g = (globalThis as { gc?: () => void }).gc; if (g) { g(); g(); } return !!g; };
const snap = () => { const gcOk = gc(); const m = process.memoryUsage(); return { rss: m.rss, heap: m.heapUsed, gcOk }; };
const before = snap();
afterAll(() => {
    const after = snap();
    // Il nome file si legge qui, non all'avvio del setup: al setup lo stato di vitest punta ancora al file precedente del worker.
    const file = expect.getState().testPath ?? 'unknown';
    appendFileSync(process.env.TEST_LOAD_OUT!, JSON.stringify({ pid: process.pid, file, gcOk: after.gcOk, before: before.rss, after: after.rss, beforeHeap: before.heap, afterHeap: after.heap }) + '\\n');
});
`);
writeFileSync(configPath, `import { mergeConfig } from 'vitest/config';
import base from './vitest.config';
export default mergeConfig(base, { test: { setupFiles: [${JSON.stringify(probePath)}], poolOptions: { forks: { execArgv: ['--expose-gc']${singleFork ? ', singleFork: true' : ''} } } } });
`);

const vitestBin = path.join(root, 'node_modules', 'vitest', 'vitest.mjs');
const runSuite = i => new Promise(resolve => {
    const json = path.join(outDir, `${stamp}-run${i}.json`);
    const t0 = Date.now();
    const child = spawn(process.execPath, [vitestBin, 'run', '--config', configPath, '--reporter=json', `--outputFile=${json}`, ...files], {
        cwd: root, env: { ...process.env, TEST_LOAD_OUT: probeOut(i) }, stdio: ['ignore', 'ignore', 'ignore'],
    });
    child.on('exit', code => resolve({ i, json, code, seconds: Math.round((Date.now() - t0) / 1000) }));
});

const VICTIM = /Timeout calling|is not a function|Invalid hook call/;
const mb = n => Math.round(n / 1048576);
const rel = f => path.relative(root, f).replace(/\\/g, '/');
const hasRM = f => { try { return /^[^/\n]*vi\.resetModules\(/m.test(readFileSync(path.join(root, f), 'utf8')); } catch { return false; } };
const mean = a => (a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length) : 0);

let results = [];
try {
    console.log(`[test-load] ${label}: ${parallel} suite in parallelo${files.length ? `, ${files.length} file` : ' (suite principale)'}...`);
    results = await Promise.all(Array.from({ length: parallel }, (_, i) => runSuite(i)));
} finally {
    rmSync(probePath, { force: true });
    rmSync(configPath, { force: true });
}

const summary = { label, parallel, runs: [], rss: {} };
const rssRows = [];
const seenPids = new Set();
for (const r of results) {
    let victims = [], failed = [], total = 0;
    if (existsSync(r.json)) {
        const data = JSON.parse(readFileSync(r.json, 'utf8'));
        for (const tf of data.testResults ?? []) {
            total++;
            if (tf.status === 'passed') continue;
            const msgs = [tf.message, ...(tf.assertionResults ?? []).flatMap(a => a.failureMessages ?? [])].join('\n');
            failed.push(rel(tf.name));
            if (VICTIM.test(msgs)) victims.push(rel(tf.name));
        }
    }
    summary.runs.push({ run: r.i, exitCode: r.code, seconds: r.seconds, files: total, failed, victims });
    if (existsSync(probeOut(r.i))) {
        for (const line of readFileSync(probeOut(r.i), 'utf8').split('\n').filter(Boolean)) {
            const e = JSON.parse(line);
            // first = primo file di quel worker: il suo delta contiene il caricamento una tantum del dataset, non e' attribuibile al file
            rssRows.push({ file: rel(e.file), delta: mb(e.after - e.before), deltaHeap: mb(e.afterHeap - e.beforeHeap), pid: e.pid, first: !seenPids.has(`${r.i}:${e.pid}`), gcOk: e.gcOk, run: r.i });
            seenPids.add(`${r.i}:${e.pid}`);
        }
    }
}
// Le medie usano solo i file NON primi del loro worker (il primo paga il caricamento del dataset): `marginal`.
const marginal = rssRows.filter(r => !r.first);
const rm = marginal.filter(r => hasRM(r.file)), plain = marginal.filter(r => !hasRM(r.file));
summary.rss = {
    filesProbed: rssRows.length,
    firstOfWorker: rssRows.length - marginal.length,
    gcMissing: rssRows.filter(r => !r.gcOk).length,
    meanDeltaMB_withResetModules: { n: rm.length, mean: mean(rm.map(r => r.delta)), meanHeap: mean(rm.map(r => r.deltaHeap)) },
    meanDeltaMB_withoutResetModules: { n: plain.length, mean: mean(plain.map(r => r.delta)), meanHeap: mean(plain.map(r => r.deltaHeap)) },
    top: [...marginal].sort((a, b) => b.deltaHeap - a.deltaHeap).slice(0, 15),
    touched: touched.map(t => {
        const rows = marginal.filter(r => r.file.endsWith(t));
        const firstRow = rssRows.find(r => r.first && r.file.endsWith(t));
        return { file: t, n: rows.length, meanDeltaMB: mean(rows.map(r => r.delta)), meanHeapMB: mean(rows.map(r => r.deltaHeap)), firstOfWorkerOnly: !rows.length && !!firstRow };
    }),
    rows: rssRows,
};
summary.touchedMeanDeltaMB = mean(summary.rss.touched.filter(t => t.n).map(t => t.meanDeltaMB));
summary.touchedMeanHeapMB = mean(summary.rss.touched.filter(t => t.n).map(t => t.meanHeapMB));
writeFileSync(out, JSON.stringify(summary, null, 2));

console.log(`\n== ${label} ==`);
for (const r of summary.runs) {
    console.log(`corsa ${r.run}: ${r.seconds}s, ${r.files} file, ${r.failed.length} rossi, ${r.victims.length} vittime di carico (timeout/"is not a function"/"Invalid hook call")`);
    for (const f of r.failed.slice(0, 20)) console.log(`   ${r.victims.includes(f) ? 'VITTIMA' : 'rosso  '} ${f}`);
}
console.log(`vittime totali: ${summary.runs.reduce((s, r) => s + r.victims.length, 0)} su ${parallel} suite in parallelo`);
console.log(`delta RSS / heap dopo gc, medio per file non primo del worker (MB; ${summary.rss.firstOfWorker} file primi esclusi): con vi.resetModules n=${rm.length} -> ${summary.rss.meanDeltaMB_withResetModules.mean} / ${summary.rss.meanDeltaMB_withResetModules.meanHeap}; senza n=${plain.length} -> ${summary.rss.meanDeltaMB_withoutResetModules.mean} / ${summary.rss.meanDeltaMB_withoutResetModules.meanHeap}`);
if (summary.rss.gcMissing) console.log(`ATTENZIONE: ${summary.rss.gcMissing} file senza global.gc (--expose-gc non applicato): misure non affidabili`);
if (touched.length) {
    for (const t of summary.rss.touched) console.log(`   ${t.file}: ${t.n ? `RSS ${t.meanDeltaMB} MB, heap ${t.meanHeapMB} MB (n=${t.n})` : t.firstOfWorkerOnly ? 'primo del worker (non misurabile: usa --single-fork)' : 'non sondato'}`);
    console.log(`delta medio dei file toccati: RSS ${summary.touchedMeanDeltaMB} MB, heap ${summary.touchedMeanHeapMB} MB`);
}
console.log(`dati grezzi: ${out}`);
