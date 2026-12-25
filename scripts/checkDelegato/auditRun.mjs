// Parte con I/O di `npm run check:delegato -- --audit --base <ref>`: lancia audit:effects e i *.audit.test.ts di src/utils sul branch e, se
// qualcosa è rosso, rilancia SOLO i file rossi su una copia temporanea della base (git worktree detached sul merge-base), così il delegato
// distingue «l'ho rotto io» da «era già rotto». Non fa checkout né stash nel worktree del delegato e non ne tocca il codice; come
// `npm run audit:effects` però rigenera i dati (src/data/generated, gitignorato) e gli audit riscrivono docs/audit/archetype-testmatrix.md:
// se `git status` cambia durante il giro, il comando lo segnala. I JSON grezzi degli audit vanno nella cartella temporanea (AUDIT_OUT).
//
// SICUREZZA (non cambiare senza rileggere): `node_modules` della copia è una junction e su questa macchina `git worktree remove --force` o una
// rimozione ricorsiva che la attraversano cancellano il `node_modules` VERO del delegato. Per questo:
//  - la junction sta FUORI dal worktree (<tmp>/node_modules accanto a <tmp>/base: Node risale fino lì), mai dentro;
//  - prima di qualunque `git worktree remove` o rimozione ricorsiva si toglie la junction con rmdir (toglie solo il collegamento) e si
//    VERIFICA con lstat che sia sparita; solo ENOENT vale «assente»: qualunque altro errore di lstat = stato ignoto = non si rimuove nulla;
//    se la junction resta, niente remove e si stampano le istruzioni per la pulizia manuale;
//  - la pulizia sta in un `finally`, nei gestori di SIGINT/SIGTERM e, per le interruzioni brutali (timeout dello strumento, taskkill /F, che non
//    eseguono nessun gestore), nella pulizia all'avvio delle cartelle <tmpdir>/cdelegato-<pid>-* il cui processo non esiste più;
//  - niente `git worktree prune` (agirebbe sui worktree di altre sessioni).
// SOLO WINDOWS: `--audit` rifiuta di partire se `deps.platform` non è 'win32' (senza creare nulla). Su Linux e macOS `symlinkSync(…, 'junction')`
// crea un symlink, `rmdirSync` va in ENOTDIR e la pulizia si fermerebbe sempre con un falso rosso e istruzioni Windows; lì si usa `npm run audit:effects`.
// I percorsi passano da `deps.path` (win32 o posix, iniettabile) e la piattaforma da `deps.platform`: i test provano entrambe senza dipendere dall'host.
// La logica pura (JSON di vitest, classificazione) sta in ../check-delegato-lib.mjs, testata in src/utils/delegateCheck.test.ts; la pulizia e il
// flusso (con spawn e fs iniettati, per win32 e posix) in src/utils/auditRun.test.ts.
import { spawn, spawnSync } from 'node:child_process';
import * as nodeFs from 'node:fs';
import { tmpdir } from 'node:os';
import * as nodePath from 'node:path';
import {
  auditConfigFor, classifyAuditFailures, normPath, parseRenames, parseVitestJson, touchesGeneratedDataInputs,
} from '../check-delegato-lib.mjs';

const MAX_BUFFER = 64 * 1024 * 1024;
const TMP_PREFIX = 'cdelegato-';
const GENERATORS = ['scripts/generate-pf2e-data.mjs', 'scripts/generate-creature-index.mjs'];

let activeChild = null;

/** Ferma il processo figlio in corso (con i suoi worker: su Windows `taskkill /T /F`). */
function killActiveChild() {
  const c = activeChild;
  if (!c || c.pid === undefined) return;
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(c.pid), '/T', '/F'], { stdio: 'ignore' });
    else c.kill('SIGTERM');
  } catch { /* già finito */ }
}

/** Dipendenze di sistema, iniettabili nei test. `run` è asincrono (così i gestori dei segnali possono girare mentre vitest lavora). */
export function makeRealDeps() {
  return {
    path: nodePath,
    fs: {
      lstat: nodeFs.lstatSync, rmdir: nodeFs.rmdirSync, rm: nodeFs.rmSync, exists: nodeFs.existsSync, mkdir: nodeFs.mkdirSync,
      mkdtemp: nodeFs.mkdtempSync, readdir: nodeFs.readdirSync, readFile: nodeFs.readFileSync, link: nodeFs.linkSync,
      copy: nodeFs.copyFileSync, symlink: nodeFs.symlinkSync,
    },
    git: (args, cwd) => spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: MAX_BUFFER }),
    run: (cmd, args, cwd, env) => new Promise(resolve => {
      const child = spawn(cmd, args, { cwd, env: env ? { ...process.env, ...env } : process.env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
      activeChild = child;
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', d => { if (stdout.length < MAX_BUFFER) stdout += d; });
      child.stderr.on('data', d => { if (stderr.length < MAX_BUFFER) stderr += d; });
      child.on('error', e => { activeChild = null; resolve({ status: -1, stdout, stderr: `${stderr}${e.message}` }); });
      child.on('close', code => { activeChild = null; resolve({ status: code ?? -1, stdout, stderr }); });
    }),
    proc: {
      once: (sig, fn) => process.once(sig, fn),
      removeListener: (sig, fn) => process.removeListener(sig, fn),
      exit: code => process.exit(code),
      write: text => process.stderr.write(text),
      killChild: killActiveChild,
    },
    tmpdir,
    platform: process.platform,
    pid: process.pid,
    isPidAlive: pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } },
    node: process.execPath,
  };
}

/**
 * Stato di una voce del file system SENZA seguire i link: 'absent' SOLO per ENOENT/ENOTDIR; 'present' con il risultato di lstat; 'unknown' per
 * qualunque altro errore (EPERM, EBUSY, EIO…). Chi decide di rimuovere qualcosa non deve mai trattare 'unknown' come 'absent'.
 */
function probe(deps, p) {
  try { return { state: 'present', st: deps.fs.lstat(p) }; } catch (e) {
    return { state: e && (e.code === 'ENOENT' || e.code === 'ENOTDIR') ? 'absent' : 'unknown', error: e };
  }
}

/** Istruzioni per la pulizia a mano quando la junction non si è lasciata togliere. */
function manualCleanup(junction, tmp) {
  return `pulizia a mano, in quest'ordine: 1) cmd /c rmdir "${junction}" (SENZA /s: toglie solo il collegamento); 2) verifica che node_modules del tuo worktree sia intatto; 3) solo dopo: git worktree remove --force "${tmp}\\base" e cancella la cartella "${tmp}". NON usare git worktree remove / rm -r prima del punto 1: cancellerebbero node_modules`;
}

/** Cancella la voce di registro (`<git-common-dir>/worktrees/<nome>`) di un worktree la cui cartella non esiste più: `git worktree remove` in quel caso rifiuta e `prune` è vietato. */
function unregisterMissingWorktree(root, wt, deps, notes) {
  const P = deps.path;
  const common = deps.git(['rev-parse', '--git-common-dir'], root);
  if (common.status !== 0) return;
  // nei worktree collegati il percorso è assoluto: resolve (non join) lo rispetta, e risolve quello relativo rispetto alla radice
  const base = P.join(P.resolve(root, common.stdout.trim()), 'worktrees');
  if (!deps.fs.exists(base)) return;
  const wanted = normPath(wt).toLowerCase();
  for (const name of deps.fs.readdir(base)) {
    try {
      const gitdir = normPath(String(deps.fs.readFile(P.join(base, name, 'gitdir'), 'utf8')).trim()).replace(/\/\.git$/, '').toLowerCase();
      if (gitdir === wanted) { deps.fs.rm(P.join(base, name), { recursive: true, force: true }); notes.push(`registrazione del worktree ${name} rimossa`); }
    } catch { /* voce altrui o incompleta: non si tocca */ }
  }
}

/**
 * Toglie la copia temporanea `tmp` (con <tmp>/base e <tmp>/node_modules). Ordine obbligato: junction (verificata con lstat) → git worktree remove
 * → rimozione della cartella. Se la junction resta, o se lo stato di un percorso è ignoto (lstat con un errore diverso da ENOENT), ritorna
 * { ok: false, leftover, help } senza rimuovere altro.
 */
export function safeCleanup({ root, tmp }, deps) {
  const P = deps.path;
  const notes = [];
  const wt = P.join(tmp, 'base');
  const unknownResult = (p, e) => ({ ok: false, leftover: p, notes: [...notes, `lstat ${p}: ${e?.message ?? e}`], help: `non riesco a leggere lo stato di "${p}" (${e?.code ?? 'errore'}): non ho rimosso nulla. ${manualCleanup(P.join(tmp, 'node_modules'), tmp)}` });
  for (const j of [P.join(tmp, 'node_modules'), P.join(wt, 'node_modules')]) {
    const before = probe(deps, j);
    if (before.state === 'absent') continue;
    if (before.state === 'unknown') return unknownResult(j, before.error);
    // dentro il worktree può esserci una cartella VERA node_modules (la cache di vitest, .vite/): non è un collegamento, ci pensa git worktree remove.
    // Fuori dal worktree, <tmp>/node_modules è solo la nostra junction: se non lo è, non si tocca niente.
    const isLink = typeof before.st?.isSymbolicLink === 'function' ? before.st.isSymbolicLink() : true;
    if (!isLink && j === P.join(wt, 'node_modules')) continue;
    try { deps.fs.rmdir(j); } catch (e) { notes.push(`rmdir ${j}: ${e.message}`); }
    const after = probe(deps, j);
    if (after.state === 'unknown') return unknownResult(j, after.error);
    if (after.state === 'present') return { ok: false, leftover: j, notes, help: manualCleanup(j, tmp) };
  }
  const wtState = probe(deps, wt);
  if (wtState.state === 'unknown') return unknownResult(wt, wtState.error);
  if (wtState.state === 'present') {
    const r = deps.git(['worktree', 'remove', '--force', wt], root);
    const after = probe(deps, wt);
    if (r.status !== 0 || after.state !== 'absent') {
      notes.push(`git worktree remove: ${String(r.stderr ?? '').trim().slice(0, 200)}`);
      return { ok: false, leftover: wt, notes, help: `rimuovi a mano il worktree "${wt}" (git worktree remove --force "${wt}") e la cartella "${tmp}"; node_modules NON è stato toccato` };
    }
  } else {
    unregisterMissingWorktree(root, wt, deps, notes);
  }
  try { deps.fs.rm(tmp, { recursive: true, force: true }); } catch (e) { notes.push(`rm ${tmp}: ${e.message}`); }
  const tmpState = probe(deps, tmp);
  if (tmpState.state === 'absent') return { ok: true, notes };
  return { ok: false, leftover: tmp, notes, help: `cancella a mano la cartella "${tmp}"` };
}

/** All'avvio: toglie le copie temporanee lasciate da esecuzioni interrotte (processo del nome `cdelegato-<pid>-*` non più vivo). Mai quelle di un processo vivo. */
export function sweepStale({ root }, deps) {
  const out = { cleaned: [], leftovers: [] };
  let names = [];
  try { names = deps.fs.readdir(deps.tmpdir()); } catch { return out; }
  for (const name of names) {
    const m = new RegExp(`^${TMP_PREFIX}(\\d+)-`).exec(String(name));
    if (!m) continue;
    const pid = Number(m[1]);
    if (pid === deps.pid || deps.isPidAlive(pid)) continue;
    const tmp = deps.path.join(deps.tmpdir(), String(name));
    const r = safeCleanup({ root, tmp }, deps);
    if (r.ok) out.cleaned.push(tmp);
    else out.leftovers.push({ tmp, help: r.help });
  }
  return out;
}

/** I `*.audit.test.ts` sotto src/utils (percorsi relativi con `/`): il config normale li esegue, ma un delegato di solito lancia solo i test del proprio file. */
export function findUtilsAuditTests(root, deps = makeRealDeps()) {
  const P = deps.path;
  const out = [];
  const walk = rel => {
    for (const e of deps.fs.readdir(P.join(root, rel), { withFileTypes: true })) {
      const p = `${rel}/${e.name}`;
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.audit.test.ts')) out.push(p);
    }
  };
  if (deps.fs.exists(P.join(root, 'src/utils'))) walk('src/utils');
  return out.sort();
}

/**
 * Cartella `node_modules` che contiene vitest: quella del worktree se c'è, altrimenti la prima sopra (nei worktree dei delegati
 * `<root>/node_modules` può essere vuoto e le dipendenze stanno nel checkout principale, `../../../node_modules`: è il MODULE_NOT_FOUND
 * visto da più sessioni nei passi --audit). Se non si trova nulla, ripiega su `<root>/node_modules`.
 */
export function locateNodeModules(root, deps) {
  const P = deps.path;
  let dir = root;
  for (let i = 0; i < 10; i++) {
    const nm = P.join(dir, 'node_modules');
    if (deps.fs.exists(P.join(nm, 'vitest', 'vitest.mjs'))) return nm;
    const up = P.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return P.join(root, 'node_modules');
}

/**
 * Esegue vitest (con `node vitest.mjs`, senza shell: niente problemi di virgolette) in `cwd` con il reporter JSON. `kind` 'audit' =
 * vitest.audit.config.ts (senza flag di pool, che con quel config fanno partire 0 test), 'default' = config normale con 3 fork.
 * `env` (opzionale) si aggiunge all'ambiente (AUDIT_OUT). Restituisce il risultato di parseVitestJson oppure { error }: JSON mancante o
 * illeggibile, 0 test eseguiti, uscita non zero (o success=false) senza test rossi (errore non gestito: non deve mai risultare verde).
 */
export async function runVitestJson({ root, cwd, kind, files, tmp, env }, deps) {
  const P = deps.path;
  const out = P.join(tmp, `vitest-${kind}-${Math.random().toString(36).slice(2, 8)}.json`);
  const args = [P.join(locateNodeModules(root, deps), 'vitest/vitest.mjs'), 'run', ...(kind === 'audit' ? ['--config', 'vitest.audit.config.ts'] : ['--poolOptions.forks.maxForks=3']), '--reporter=json', `--outputFile=${out}`, ...files];
  const r = await deps.run(deps.node, args, cwd, env);
  if (!deps.fs.exists(out)) return { error: `vitest (${kind}) non ha prodotto il JSON (uscita ${r.status}): ${(r.stderr || r.stdout || '').trim().split(/\r?\n/).slice(-5).join(' | ').slice(0, 400)}` };
  const parsed = parseVitestJson(String(deps.fs.readFile(out, 'utf8')), cwd);
  if (parsed.error) return parsed;
  if (parsed.total === 0 && parsed.failed.length === 0) return { error: `vitest (${kind}) non ha eseguito nessun test (uscita ${r.status})` };
  if ((r.status !== 0 || !parsed.success) && parsed.failed.length === 0) return { error: `vitest (${kind}) è uscito con codice ${r.status} (success=${parsed.success}) senza test rossi: errore non gestito? ${(r.stderr || '').trim().split(/\r?\n/).slice(-3).join(' | ').slice(0, 300)}` };
  return parsed;
}

/** Lancia i generatori dei dati in `cwd` (come `preaudit:effects`). Ritorna un messaggio d'errore o null. */
async function runGenerators(cwd, deps) {
  for (const script of GENERATORS) {
    const g = await deps.run(deps.node, [script], cwd);
    if (g.status !== 0) return `${script} fallito in ${cwd}: ${(g.stderr || g.stdout).trim().split(/\r?\n/).slice(-3).join(' | ').slice(0, 300)}`;
  }
  return null;
}

/** Copia temporanea della base: worktree detached sul merge-base in <tmp>/base, node_modules collegato FUORI da esso, dati generati agganciati o rigenerati. */
async function createBaseWorktree({ root, tmp, mergeBase, regenerate, log }, deps) {
  const P = deps.path;
  const wt = P.join(tmp, 'base');
  const add = deps.git(['worktree', 'add', '--detach', wt, mergeBase], root);
  if (add.status !== 0) throw new Error(`git worktree add ${mergeBase}: ${String(add.stderr ?? '').trim().slice(0, 300)}`);
  // junction accanto al worktree, non dentro: Node risale dalla cartella del file fino a <tmp>/node_modules
  deps.fs.symlink(locateNodeModules(root, deps), P.join(tmp, 'node_modules'), 'junction');
  log(`audit: copia della base pronta (${mergeBase.slice(0, 9)}), node_modules collegato fuori dal worktree`);
  if (regenerate) {
    // I generatori scrivono sul posto: se i file fossero hard link scriverebbero anche nel worktree del delegato. Qui si rigenera, non si aggancia.
    log('audit: il diff tocca gli input dei dati generati: li rigenero nella copia della base…');
    const err = await runGenerators(wt, deps);
    if (err) throw new Error(err);
  } else {
    const ignored = deps.git(['ls-files', '--others', '--ignored', '--exclude-standard', '--', 'src'], root);
    if (ignored.status !== 0) throw new Error(`git ls-files (dati generati): ${String(ignored.stderr ?? '').trim().slice(0, 200)}`);
    for (const rel of String(ignored.stdout ?? '').split(/\r?\n/).filter(Boolean)) {
      const dest = P.join(wt, rel);
      deps.fs.mkdir(P.dirname(dest), { recursive: true });
      try { deps.fs.link(P.join(root, rel), dest); } catch { deps.fs.copy(P.join(root, rel), dest); }
    }
  }
  return wt;
}

/** Righe di `git status --porcelain` presenti in `after` e non in `before` (cosa hanno scritto gli audit nel worktree). */
function newStatusLines(before, after) {
  const was = new Set(String(before).split(/\r?\n/).filter(Boolean));
  return String(after).split(/\r?\n/).filter(l => l && !was.has(l));
}

/**
 * Lancia gli audit sul branch e, se ci sono rossi, li confronta con la base (merge-base di `base` e HEAD).
 * `only` (opzionale) limita l'esecuzione a quei file (prove rapide). Restituisce
 * { files, total, failed, classified, errors, warnings }: `classified` = { onlyBranch, alsoBase, changed, newFile } oppure null
 * (nessun rosso, o confronto fallito: vedi `errors`; in quel caso tutti i `failed` vanno trattati come tuoi).
 */
export async function runAuditCheck({ root, base, only, log = () => {}, installSignals = true }, deps = makeRealDeps()) {
  const P = deps.path;
  const errors = [];
  const warnings = [];
  const files = [];
  const failed = [];
  let total = 0;
  let classified = null;

  if (deps.platform !== 'win32') {
    errors.push(`audit: --audit è supportato solo su Windows (qui: ${deps.platform}; la copia della base usa una junction): lancia npm run audit:effects e i *.audit.test.ts di src/utils a mano. Non ho creato nulla`);
    return { files, total, failed, classified, errors, warnings };
  }

  const sweep = sweepStale({ root }, deps);
  sweep.cleaned.forEach(t => warnings.push(`audit: tolta una copia temporanea lasciata da un'esecuzione interrotta (${t})`));
  sweep.leftovers.forEach(l => warnings.push(`audit: copia temporanea di un'esecuzione interrotta NON rimossa (${l.tmp}): ${l.help}`));

  const tmp = deps.fs.mkdtemp(P.join(deps.tmpdir(), `${TMP_PREFIX}${deps.pid}-`));
  const env = { AUDIT_OUT: P.join(tmp, 'audit-out') };
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return undefined;
    cleaned = true;
    const r = safeCleanup({ root, tmp }, deps);
    if (!r.ok) errors.push(`audit: pulizia della copia temporanea NON completata (${r.leftover}): ${r.help}`);
    return r;
  };
  const onSignal = sig => {
    deps.proc.killChild();
    const r = cleanup();
    deps.proc.write(`\ncheck:delegato --audit interrotto (${sig})${r && !r.ok ? `: ${r.help}` : ': copia temporanea rimossa'}\n`);
    deps.proc.exit(sig === 'SIGINT' ? 130 : 143);
  };
  if (installSignals) { deps.proc.once('SIGINT', onSignal); deps.proc.once('SIGTERM', onSignal); }

  const merge = r => {
    if (r.error) { errors.push(`audit: ${r.error}`); return; }
    files.push(...r.files); failed.push(...r.failed); total += r.total;
  };
  try {
    // come `npm run audit:effects` (preaudit:effects): i dati generati devono riflettere il diff del delegato, altrimenti l'esito non lo vede
    // (e senza src/data/generated tutto fallirebbe uguale su branch e base, cioè un falso verde)
    log('audit: rigenero i dati (come preaudit:effects)…');
    const genErr = await runGenerators(root, deps);
    if (genErr) { errors.push(`audit: ${genErr}`); return { files, total, failed, classified, errors, warnings }; }

    const statusBefore = deps.git(['status', '--porcelain', '-uall'], root).stdout ?? '';
    const onlyList = (only ?? []).map(normPath);
    const auditGroup = onlyList.length ? onlyList.filter(f => auditConfigFor(f) === 'audit') : [];
    const defaultGroup = onlyList.length ? onlyList.filter(f => auditConfigFor(f) === 'default') : findUtilsAuditTests(root, deps);
    if (!onlyList.length || auditGroup.length) {
      log(`audit: ${onlyList.length ? `${auditGroup.length} file di src/audit` : 'audit:effects (tutto src/audit)'} sul branch…`);
      merge(await runVitestJson({ root, cwd: root, kind: 'audit', files: auditGroup, tmp, env }, deps));
    }
    if (defaultGroup.length) {
      log(`audit: ${defaultGroup.length} *.audit.test.ts fuori da src/audit sul branch…`);
      merge(await runVitestJson({ root, cwd: root, kind: 'default', files: defaultGroup, tmp, env }, deps));
    }
    const written = newStatusLines(statusBefore, deps.git(['status', '--porcelain', '-uall'], root).stdout ?? '');
    if (written.length) warnings.push(`audit: durante il giro gli audit hanno modificato il tuo worktree (git status): ${written.join('; ')}. Di solito è docs/audit/archetype-testmatrix.md rigenerato: controlla con git diff e non committarlo se non è tuo`);
    if (failed.length === 0 || errors.length) return { files, total, failed, classified, errors, warnings };

    const failedFiles = [...new Set(failed.map(f => f.file))];
    const mb = deps.git(['merge-base', base, 'HEAD'], root);
    if (mb.status !== 0) { errors.push(`audit: confronto con la base impossibile: git merge-base ${base} HEAD: ${String(mb.stderr ?? '').trim().slice(0, 200)}`); return { files, total, failed, classified, errors, warnings }; }
    const mergeBase = mb.stdout.trim();
    log(`audit: ${failed.length} rossi in ${failedFiles.length} file: confronto con la base ${base} (merge-base ${mergeBase.slice(0, 9)}, copia temporanea)…`);

    // rinomine e input dei dati generati, dal merge-base al working tree (commit + non committato)
    const diff = deps.git(['diff', '-M', '--name-status', mergeBase], root);
    const renames = parseRenames(diff.stdout ?? '');
    const names = String(diff.stdout ?? '').split(/\r?\n/).filter(Boolean).flatMap(l => l.split('\t').slice(1));
    const untracked = deps.git(['ls-files', '--others', '--exclude-standard'], root);
    const regenerate = touchesGeneratedDataInputs([...names, ...String(untracked.stdout ?? '').split(/\r?\n/).filter(Boolean)]);

    let wt;
    try { wt = await createBaseWorktree({ root, tmp, mergeBase, regenerate, log }, deps); } catch (e) { errors.push(`audit: confronto con la base impossibile: ${e.message}`); return { files, total, failed, classified, errors, warnings }; }

    const baseName = f => renames.get(f) ?? f;
    const missingFiles = failedFiles.filter(f => !deps.fs.exists(P.join(wt, baseName(f))));
    const toRun = failedFiles.filter(f => !missingFiles.includes(f));
    const newName = new Map(toRun.map(f => [baseName(f), f]));
    const baseFailed = [];
    for (const kind of ['audit', 'default']) {
      const group = toRun.filter(f => auditConfigFor(f) === kind).map(baseName);
      if (group.length === 0) continue;
      const r = await runVitestJson({ root, cwd: wt, kind, files: group, tmp, env }, deps);
      if (r.error) { errors.push(`audit: esecuzione sulla base (${kind}): ${r.error}`); return { files, total, failed, classified, errors, warnings }; }
      const notRun = group.filter(g => !r.files.includes(g));
      if (notRun.length) { errors.push(`audit: sulla base questi file non sono stati eseguiti, confronto impossibile: ${notRun.join(', ')}`); return { files, total, failed, classified, errors, warnings }; }
      baseFailed.push(...r.failed.map(f => ({ ...f, file: newName.get(f.file) ?? f.file })));
    }
    classified = classifyAuditFailures(failed, { failed: baseFailed, missingFiles });
    return { files, total, failed, classified, errors, warnings };
  } finally {
    cleanup();
    if (installSignals) { deps.proc.removeListener('SIGINT', onSignal); deps.proc.removeListener('SIGTERM', onSignal); }
  }
}
