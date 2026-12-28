// Parte pura di `npm run test:shuffle`: analizza l'output di una corsa vitest (un seme) e decide se e' verde.
// Vitest 2.x esce con 0 anche quando un worker muore per OOM dopo aver gia' riportato file verdi: va letto l'output.

// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;]*[A-Za-z]/g;
export const stripAnsi = text => text.replace(ANSI, '');

// Frasi che indicano un crollo del worker / esaurimento di memoria (anche con exit code 0).
const CRASH_PATTERNS = [
  [/Worker exited unexpectedly/i, 'Worker exited unexpectedly'],
  [/JavaScript heap out of memory/i, 'JavaScript heap out of memory'],
  [/FATAL ERROR:.*(?:allocation failed|out of memory)/i, 'FATAL ERROR: allocazione fallita (OOM)'],
  [/ERR_WORKER_OUT_OF_MEMORY/, 'ERR_WORKER_OUT_OF_MEMORY'],
  [/Worker terminated due to reaching memory limit/i, 'Worker terminated: limite di memoria'],
  [/\[vitest-pool\]: Worker .* emitted error/i, 'vitest-pool: worker ha emesso un errore'],
  [/Unhandled (?:Rejection|Errors?)/, 'Unhandled error/rejection'],
];

/** Elenca i file rossi (righe " ❯ file (N tests | M failed)" o " FAIL  file"), senza duplicati, in ordine di comparsa. */
export function failedFilesFrom(text) {
  const seen = new Set();
  const out = [];
  const re = /^\s*(?:❯|×|FAIL)\s+(\S+\.test\.[tj]sx?)\b/gm;
  for (const m of text.matchAll(re)) {
    const f = m[1].replace(/\\/g, '/');
    if (!seen.has(f)) { seen.add(f); out.push(f); }
  }
  return out;
}

/** Legge "Test Files  2 failed | 763 passed | 1 skipped (766)". */
export function parseTestFilesLine(text) {
  const m = text.match(/^\s*Test Files\s+(.*?)\s*\((\d+)\)\s*$/m);
  if (!m) return null;
  const grab = word => { const x = m[1].match(new RegExp(`(\\d+)\\s+${word}`)); return x ? Number(x[1]) : 0; };
  return { failed: grab('failed'), passed: grab('passed'), skipped: grab('skipped'), total: Number(m[2]) };
}

/** Legge "Tests  3 failed | 10868 passed (10871)"; null se assente. */
export function parseTestsLine(text) {
  const m = text.match(/^\s*Tests\s+(.*?)\s*\((\d+)\)\s*$/m);
  if (!m) return null;
  const grab = word => { const x = m[1].match(new RegExp(`(\\d+)\\s+${word}`)); return x ? Number(x[1]) : 0; };
  return { failed: grab('failed'), passed: grab('passed'), total: Number(m[2]) };
}

/**
 * Esito di una corsa (un seme).
 * @param {string} rawOutput stdout+stderr di vitest
 * @param {number|null} exitCode codice di uscita (null se il processo e' stato interrotto)
 * @param {number|null} expectedFiles numero di file di test attesi (null = non controllare)
 */
export function analyzeRun(rawOutput, exitCode, expectedFiles) {
  const text = stripAnsi(rawOutput);
  const problems = [];
  const failedFiles = failedFilesFrom(text);
  const files = parseTestFilesLine(text);
  const tests = parseTestsLine(text);

  for (const [re, label] of CRASH_PATTERNS) if (re.test(text)) problems.push(`crash: ${label}`);
  if (exitCode !== 0) problems.push(`vitest uscito con codice ${exitCode ?? 'null (interrotto)'}`);
  if (!files) {
    problems.push('riga «Test Files» assente: la corsa non e\' arrivata al riepilogo');
  } else {
    if (files.failed > 0) problems.push(`${files.failed} file rossi`);
    if (expectedFiles != null && files.total < expectedFiles) problems.push(`file eseguiti ${files.total} < attesi ${expectedFiles}`);
  }
  if (tests && tests.failed > 0) problems.push(`${tests.failed} test rossi`);

  return {
    ok: problems.length === 0,
    problems,
    passedFiles: files ? files.passed : 0,
    totalFiles: files ? files.total : 0,
    failedFiles,
  };
}

export function parseSeeds(arg) {
  if (arg == null) return [1, 42, 1234];
  const seeds = String(arg).split(',').map(s => s.trim()).filter(Boolean).map(Number);
  if (!seeds.length || seeds.some(n => !Number.isInteger(n) || n < 0)) throw new Error(`semi non validi: "${arg}" (attesi interi separati da virgola)`);
  return seeds;
}

/** Aggiunge --max-old-space-size alle NODE_OPTIONS esistenti, sostituendo un'eventuale opzione gia' presente. */
export function withHeapOption(existing, heapMb) {
  const kept = String(existing ?? '').split(/\s+/).filter(o => o && !o.startsWith('--max-old-space-size'));
  return [...kept, `--max-old-space-size=${heapMb}`].join(' ');
}

export function formatSeedLine(seed, result, seconds) {
  const head = `seme ${seed}: ${result.ok ? 'OK ' : 'ROSSO'} file ${result.passedFiles}/${result.totalFiles} in ${Math.round(seconds)} s`;
  if (result.ok) return head;
  const red = result.failedFiles.slice(0, 5);
  const extra = result.failedFiles.length > red.length ? ` (+${result.failedFiles.length - red.length})` : '';
  return `${head} | ${result.problems.join('; ')}${red.length ? ` | rossi: ${red.join(', ')}${extra}` : ''}`;
}
