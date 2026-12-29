// Suite principale in singleFork con ordine dei file mescolato, un seme dopo l'altro. Uso:
//   npm run test:shuffle                       # semi 1, 42, 1234
//   npm run test:shuffle -- --seeds 7,99       # semi a scelta
//   npm run test:shuffle -- --heap 2048        # heap diverso da 12288 MB (con poco heap deve rilevare l'OOM ed uscire != 0)
// Exit 0 solo se TUTTI i semi sono verdi. Vitest esce 0 anche se un worker muore per OOM dopo file gia' verdi: qui l'output viene
// letto (vedi test-shuffle-lib.mjs) e una corsa che mostra OOM / «Worker exited unexpectedly» / file mancanti / rossi e' rossa.
// Una corsa con OOM o worker caduto viene interrotta subito: non serve attendere la fine.
import { spawn, spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeRun, parseSeeds, withHeapOption, formatSeedLine, stripAnsi } from './test-shuffle-lib.mjs';

const root = resolve(fileURLToPath(import.meta.url), '..', '..');
const argv = process.argv.slice(2);
const opt = name => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };

let seeds;
try { seeds = parseSeeds(opt('--seeds')); } catch (e) { console.error(e.message); process.exit(2); }
const heapMb = Number(opt('--heap') ?? 12288);
if (!Number.isInteger(heapMb) || heapMb < 256) { console.error(`--heap non valido: "${opt('--heap')}" (MB, intero >= 256)`); process.exit(2); }

const vitestBin = resolve(root, 'node_modules', 'vitest', 'vitest.mjs');
const env = { ...process.env, NODE_OPTIONS: withHeapOption(process.env.NODE_OPTIONS, heapMb) };

// Interrompe subito una corsa il cui output mostra un crollo (OOM / worker caduto): vitest a quel punto non finisce piu' bene.
const ABORT_ON = [/Worker exited unexpectedly/i, /JavaScript heap out of memory/i, /FATAL ERROR:.*(?:allocation failed|out of memory)/i, /ERR_WORKER_OUT_OF_MEMORY/];

function killTree(child) {
  if (child.exitCode !== null) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  else child.kill('SIGKILL');
}

// File attesi: quelli che la configurazione include (stessa lista usata dalla corsa).
const listed = spawnSync(process.execPath, [vitestBin, 'list', '--filesOnly'], { cwd: root, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const expectedFiles = listed.status === 0 ? stripAnsi(listed.stdout).split('\n').filter(l => /\.test\.[tj]sx?$/.test(l.trim())).length : null;
if (!expectedFiles) {
  console.error(`ATTENZIONE: impossibile contare i file attesi (vitest list uscito con ${listed.status}): il controllo «file mancanti» e' saltato.`);
}
console.log(`test:shuffle — semi ${seeds.join(', ')}, heap ${heapMb} MB, file attesi ${expectedFiles ?? '?'}`);

function runSeed(seed) {
  return new Promise(resolvePromise => {
    const start = Date.now();
    const args = [vitestBin, 'run', '--pool=forks', '--poolOptions.forks.singleFork=true', '--sequence.shuffle.files', `--sequence.seed=${seed}`, '--reporter=default'];
    const child = spawn(process.execPath, args, { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    let aborted = false;
    let tail = '';
    const onData = chunk => {
      const s = chunk.toString();
      output += s;
      process.stdout.write(s);
      tail = (tail + stripAnsi(s)).slice(-2000);
      if (!aborted && ABORT_ON.some(re => re.test(tail))) {
        aborted = true;
        console.log(`\n[test:shuffle] crollo rilevato nel seme ${seed}: corsa interrotta.`);
        killTree(child);
      }
    };
    child.stdout.on('data', onData);
    child.stderr.on('data', onData);
    child.on('close', code => {
      const result = analyzeRun(output, code, expectedFiles);
      if (aborted && result.ok) result.ok = false;
      resolvePromise({ seed, result, seconds: (Date.now() - start) / 1000 });
    });
    child.on('error', err => {
      resolvePromise({ seed, result: { ok: false, problems: [`avvio fallito: ${err.message}`], passedFiles: 0, totalFiles: 0, failedFiles: [] }, seconds: 0 });
    });
  });
}

const results = [];
for (const seed of seeds) results.push(await runSeed(seed));

console.log('\n=== test:shuffle: riepilogo ===');
for (const r of results) console.log(formatSeedLine(r.seed, r.result, r.seconds));
const bad = results.filter(r => !r.result.ok);
console.log(bad.length ? `ROSSO: ${bad.length}/${results.length} semi con problemi` : `VERDE: ${results.length}/${results.length} semi`);
process.exit(bad.length ? 1 : 0);
