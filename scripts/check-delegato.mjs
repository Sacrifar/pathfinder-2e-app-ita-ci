// Controllo di chiusura per i delegati. Uso:
//   npm run check:delegato -- --allow "src/utils/**,docs/report-fix/x.md" [--shared] [--base <ref>] [--no-tsc] [--audit]
//   --audit (richiede --base, lento: alcuni minuti, lancialo con timeout ≥ 10 min o in background): lancia anche audit:effects e i
//   *.audit.test.ts di src/utils; i rossi si rilanciano su una copia temporanea della base (git worktree detached sul merge-base, in
//   <tmpdir>/cdelegato-<pid>-*, node_modules collegato FUORI da quel worktree) per dire «rotto da te» o «già rotto». Come `npm run audit:effects`
//   rigenera prima i dati (src/data/generated, gitignorato) e gli audit riscrivono docs/audit/archetype-testmatrix.md: se `git status` cambia, avvisa.
//   Nel tuo worktree niente checkout/stash; i JSON grezzi degli audit vanno nella cartella temporanea (AUDIT_OUT), non in audit-out/.
//   --audit-only "a.audit.test.ts,b.audit.test.ts": con --audit, lancia solo quei file (percorsi relativi alla radice) invece di tutto.
//   --cert: lancia i *.cert.test.ts(x) cambiati (vitest.cert.config.ts, un processo solo: anche molti minuti; CERT_PARTI/CERT_PARTE per ridurli).
//   Senza, li elenca come saltati. I *.emulator.test.ts cambiati si elencano e basta: vogliono l'emulatore Firestore.
//   La riga finale (ESITO) dice quanti ne restano non lanciati.
//   Esegue sempre anche src/utils/qaFixtures.test.ts (fixture dei QA nel browser).
// Exit 0 = verde, 1 = rosso. Senza --audit è di sola lettura (git status/diff); con --audit crea e rimuove una cartella temporanea
// fuori dal repo (+ un worktree registrato in .git per la durata del comando); nessuna dipendenza nuova.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  parsePorcelain, filesOutsideArea, findResidues, addedLinesFromDiff, i18nKeyDiff, findAppearanceIssues, touchesAppearance, cssMeasuresCheck, deliverySectionsCheck, truncateLines, formatFailureLines, testsForChangedFiles, extractIsolatedTests, splitIsolatedTests,
  separateConfigTests, verdictLine, parseEslintJson, newLintWarnings, parseRenames,
} from './check-delegato-lib.mjs';
import { remoteCssImportMessages } from './checkDelegato/remoteCssImport.mjs';
import { runAuditCheck } from './checkDelegato/auditRun.mjs';

const root = resolve(fileURLToPath(import.meta.url), '..', '..');
const argv = process.argv.slice(2);
const opt = name => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const flag = name => argv.includes(name);
const allow = (opt('--allow') ?? '').split(',').map(s => s.trim()).filter(Boolean);
const base = opt('--base');
const shared = flag('--shared');
const noTsc = flag('--no-tsc');
const cert = flag('--cert');
const audit = flag('--audit');
const auditOnly = (opt('--audit-only') ?? '').split(',').map(s => s.trim()).filter(Boolean);
if (audit && !base) { console.log('ERRORE: --audit richiede --base <ref> (serve per dire se un rosso c\'era già sulla base)'); process.exit(1); }

const git = args => spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const quote = s => `"${s.replace(/"/g, '\\"')}"`;
const run = cmd => spawnSync(cmd, { cwd: root, encoding: 'utf8', shell: true, maxBuffer: 64 * 1024 * 1024 });

const notRun = { cert: 0, emulator: 0 }; // prove cambiate elencate e non lanciate: vanno nella riga finale
const problems = [];
const warnings = [];
const notes = [];
const ok = [];

// 1. File cambiati
let changed = []; // { path, deleted, isNew }
if (base) {
  const d = git(['diff', '--name-status', `${base}...`]);
  if (d.status !== 0) { console.log(`ERRORE git diff con base "${base}": ${d.stderr.trim()}`); process.exit(1); }
  for (const line of d.stdout.split('\n').filter(Boolean)) {
    const [st, ...rest] = line.split('\t');
    changed.push({ path: rest[rest.length - 1].replace(/\\/g, '/'), deleted: st.startsWith('D'), isNew: st.startsWith('A') });
  }
  const u = git(['ls-files', '--others', '--exclude-standard']);
  for (const p of u.stdout.split('\n').filter(Boolean)) changed.push({ path: p, deleted: false, isNew: true });
  const s = git(['status', '--porcelain', '-uall']);
  for (const e of parsePorcelain(s.stdout)) if (!changed.some(c => c.path === e.path) && !e.deleted) changed.push({ path: e.path, deleted: false, isNew: false });
} else {
  const s = git(['status', '--porcelain', '-uall']);
  if (s.status !== 0) { console.log(`ERRORE git status: ${s.stderr.trim()}`); process.exit(1); }
  const raw = s.stdout.split('\n').filter(l => l.length > 3);
  const parsed = parsePorcelain(s.stdout);
  changed = parsed.map((e, i) => ({ ...e, isNew: raw[i].startsWith('??') || raw[i][0] === 'A' }));
}
const live = changed.filter(c => !c.deleted && existsSync(resolve(root, c.path)));
console.log(`check:delegato — ${changed.length} file cambiati${base ? ` rispetto a ${base}` : ''}${shared ? ' (worktree condiviso)' : ''}`);
// Senza --base si guarda solo il lavoro non committato: a lavoro committato i controlli sui file cambiati (lint, test vicini, report)
// non vedrebbero niente e il verde sarebbe vuoto (successo due volte il 2026-12-09, #662 e #663).
if (!base && !shared && changed.length === 0) problems.push('nessun file cambiato e manca --base: il lavoro committato non viene controllato. Rilancia con --base origin/<branch base del brief>');

// a. area
if (allow.length === 0) notes.push('area: SALTATO (manca --allow)');
else {
  const out = filesOutsideArea(changed.map(c => c.path), allow);
  if (out.length === 0) ok.push('area: tutti i file cambiati sono nell\'area consentita');
  else if (shared) {
    warnings.push(`area: ${out.length} file fuori area (avviso, --shared: possono essere di altri):`);
    out.forEach(f => warnings.push(`  ${f}`));
  } else {
    problems.push(`area: ${out.length} file fuori da --allow:`);
    out.forEach(f => problems.push(`  ${f}`));
  }
}
// i file da controllare: in --shared e con --allow, solo quelli della propria area
const mine = allow.length ? live.filter(c => !filesOutsideArea([c.path], allow).length) : live;

// b. residui
const residues = [];
for (const c of mine) {
  if (!/\.(ts|tsx|js|mjs|cjs)$/.test(c.path)) continue;
  const content = readFileSync(resolve(root, c.path), 'utf8');
  let addedLines = null;
  if (!c.isNew) {
    const d = git(base ? ['diff', `${base}...`, '--', c.path] : ['diff', 'HEAD', '--', c.path]);
    addedLines = addedLinesFromDiff(d.stdout);
  }
  residues.push(...findResidues(c.path, content, { isNew: c.isNew, addedLines }));
}
if (residues.length) { problems.push('residui:'); residues.forEach(r => problems.push(`  ${r}`)); }
else ok.push('residui: nessun .skip/.only/debugger/console.log/file sonda');

// b2. aspetto (docs/CSS-MAPPA.md sez. 4): righe aggiunte dei .css/.tsx dell'area
const appearanceErrors = [];
const appearanceWarnings = [];
const touched = [];
for (const c of mine) {
  if (!/\.(css|tsx)$/.test(c.path)) continue;
  let added;
  if (c.isNew) added = readFileSync(resolve(root, c.path), 'utf8').split(/\r?\n/);
  else added = addedLinesFromDiff(git(base ? ['diff', '-U0', `${base}...`, '--', c.path] : ['diff', '-U0', 'HEAD', '--', c.path]).stdout);
  const r = findAppearanceIssues(c.path, added);
  appearanceErrors.push(...r.errors);
  appearanceWarnings.push(...r.warnings);
  if (touchesAppearance(c.path, added)) touched.push(c.path);
}
if (appearanceErrors.length) { problems.push('stili:'); appearanceErrors.forEach(r => problems.push(`  ${r}`)); }
else ok.push('stili: nessun !important nuovo');
if (appearanceWarnings.length) { warnings.push('stili (avvisi):'); appearanceWarnings.forEach(r => warnings.push(`  ${r}`)); }
if (touched.length) notes.push(`aspetto toccato (${touched.length} file): controlla a 1440 e 375 px (docs/CSS-MAPPA.md)`);

// b3. prova CSS obbligatoria: un .css nel diff richiede la sezione «Misure CSS» in un report docs/report/*.md del diff
const cssCheck = cssMeasuresCheck(mine.map(c => c.path), p => (existsSync(resolve(root, p)) ? readFileSync(resolve(root, p), 'utf8') : null));
if (!cssCheck.needed) ok.push('misure CSS: nessun .css cambiato');
else if (cssCheck.ok) ok.push(`misure CSS: sezione «Misure CSS» presente nel report (${cssCheck.cssFiles.length} file .css)`);
else cssCheck.problems.forEach(p => problems.push(`misure CSS: ${p}`));

// b3bis. sezioni di consegna: codice cambiato richiede nel report «Checklist», «Test visti rossi prima del fix» e «test:guardie»
const deliveryCheck = deliverySectionsCheck(mine.map(c => c.path), p => (existsSync(resolve(root, p)) ? readFileSync(resolve(root, p), 'utf8') : null));
if (!deliveryCheck.needed) ok.push('sezioni di consegna: nessun codice di src/ cambiato');
else if (deliveryCheck.ok) ok.push('sezioni di consegna: «Checklist», «Test visti rossi prima del fix» e test:guardie presenti nel report');
else deliveryCheck.problems.forEach(p => problems.push(`sezioni di consegna: ${p}`));

// b4. @import remoti nei .css cambiati (bloccano il rendering; fase Ottimizzazione, lotto D)
const remoteImports = [];
for (const c of mine) {
  if (!/\.css$/.test(c.path)) continue;
  remoteImports.push(...remoteCssImportMessages(c.path, readFileSync(resolve(root, c.path), 'utf8')));
}
if (remoteImports.length) { problems.push('@import remoti nei CSS:'); remoteImports.forEach(r => problems.push(`  ${r}`)); }
else ok.push('@import remoti: nessuno nei .css cambiati');

// c. parità i18n
try {
  const d = i18nKeyDiff(readFileSync(resolve(root, 'src/i18n/en.ts'), 'utf8'), readFileSync(resolve(root, 'src/i18n/it.ts'), 'utf8'));
  const bad = [
    ...d.onlyEn.map(k => `solo in en.ts: ${k}`), ...d.onlyIt.map(k => `solo in it.ts: ${k}`),
    ...d.dupEn.map(k => `duplicata in en.ts: ${k}`), ...d.dupIt.map(k => `duplicata in it.ts: ${k}`),
  ];
  if (bad.length) { problems.push(`chiavi i18n: ${bad.length} differenze (se non sono tue, segnalale):`); bad.slice(0, 30).forEach(b => problems.push(`  ${b}`)); if (bad.length > 30) problems.push(`  … altre ${bad.length - 30}`); }
  else ok.push('chiavi i18n: en.ts e it.ts allineati');
} catch (e) { problems.push(`chiavi i18n: lettura fallita (${e.message})`); }

// d. dati
const dataTouched = changed.filter(c => c.path.startsWith('src/data/pf2e/'));
if (dataTouched.length) { problems.push(`dati: ${dataTouched.length} file cambiati sotto src/data/pf2e/ (vietato):`); dataTouched.slice(0, 10).forEach(c => problems.push(`  ${c.path}`)); }
else ok.push('dati: src/data/pf2e/ intatto');

// e. tsc ed eslint
if (noTsc) notes.push('tsc: SALTATO (--no-tsc)');
else {
  const r = run('npx tsc -b');
  if (r.status === 0) ok.push('tsc -b: 0 errori');
  else {
    const lines = truncateLines((r.stdout || '') + (r.stderr || ''), 30);
    problems.push('tsc -b: errori (se in file non tuoi, segnalali):'); lines.forEach(l => problems.push(`  ${l}`));
  }
}
const lintFiles = mine.map(c => c.path).filter(p => /\.(ts|tsx)$/.test(p));
if (lintFiles.length === 0) notes.push('eslint: nessun .ts/.tsx cambiato da controllare');
else {
  const r = run(`npx eslint -f json ${lintFiles.map(quote).join(' ')}`);
  const lint = parseEslintJson(r.stdout || '', root);
  const show = (title, list) => {
    problems.push(title);
    truncateLines(list.map(m => `${m.file}:${m.line} ${m.message} (${m.rule})`).join('\n'), 30).forEach(l => problems.push(`  ${l}`));
  };
  if (lint.error) {
    problems.push(`eslint: ${lint.error}:`); truncateLines((r.stderr || '') + (r.stdout || ''), 30).forEach(l => problems.push(`  ${l}`));
  } else {
    // Gli avvisi non fanno uscire eslint con errore: quelli in piu' rispetto alla base si trovano rileggendo la versione di prima del file
    const from = base ? git(['merge-base', base, 'HEAD']).stdout.trim() : 'HEAD';
    const renames = parseRenames(git(['diff', '-M', '--name-status', from]).stdout);
    const fresh = [];
    for (const file of new Set(lint.warnings.map(w => w.file))) {
      const old = git(['show', `${from}:${renames.get(file) ?? file}`]);
      let before = [];
      if (old.status === 0) {
        const b = spawnSync(`npx eslint -f json --stdin --stdin-filename ${quote(file)}`, { cwd: root, encoding: 'utf8', shell: true, maxBuffer: 64 * 1024 * 1024, input: old.stdout });
        const parsed = parseEslintJson(b.stdout || '', root);
        if (parsed.error) problems.push(`eslint: versione di base di ${file} non letta (${parsed.error}): i suoi avvisi risultano tutti nuovi`);
        else before = parsed.warnings;
      }
      fresh.push(...newLintWarnings(lint.warnings.filter(w => w.file === file), before));
    }
    if (lint.errors.length) show('eslint: errori:', lint.errors);
    if (fresh.length) show(`eslint: ${fresh.length} avvisi nuovi rispetto a ${base ?? 'HEAD'} (contano nel tetto di \`npm run lint\`):`, fresh);
    if (!lint.errors.length && !fresh.length) {
      ok.push(`eslint: 0 errori e nessun avviso nuovo su ${lintFiles.length} file${lint.warnings.length ? ` (${lint.warnings.length} avvisi già sulla base)` : ''}`);
    }
  }
}

// e2. fixture QA: sempre (un rosso lì è sfuggito a un delegato); il test è veloce e non dipende dal diff
{
  const r = run('npx vitest run src/utils/qaFixtures.test.ts');
  if (r.status === 0) ok.push('fixture QA: src/utils/qaFixtures.test.ts verde');
  else {
    const lines = truncateLines((r.stdout || '') + (r.stderr || ''), 40);
    problems.push('fixture QA: src/utils/qaFixtures.test.ts rosso (se non dipende da te, segnalalo):'); lines.forEach(l => problems.push(`  ${l}`));
  }
}

// e3. test dei file cambiati: i x.test.ts(x) e x.*.test.ts(x) vicini a ogni src/**/x.ts(x) cambiato (niente vitest related, lento)
{
  const tests = testsForChangedFiles(mine.map(c => c.path), dir => { try { return readdirSync(resolve(root, dir)); } catch { return []; } })
    .filter(t => t !== 'src/utils/qaFixtures.test.ts' && !t.endsWith('.audit.test.ts'));
  // i test esclusi dalla suite principale (vitest.config.ts) vanno col config isolato, altrimenti vitest li salta o esce con «No test files found»
  let isolatedList = [];
  try { isolatedList = extractIsolatedTests(readFileSync(resolve(root, 'vitest.isolated.config.ts'), 'utf8')); } catch { /* config assente: nessun isolato */ }
  const special = separateConfigTests(tests);
  notRun.cert = cert ? 0 : special.cert.length;
  notRun.emulator = special.emulator.length;
  const { main, isolated } = splitIsolatedTests(special.rest, isolatedList);
  if (tests.length === 0) notes.push('test dei file cambiati: nessun test vicino da eseguire');
  if (special.cert.length && !cert) {
    warnings.push(`test dei file cambiati: ${special.cert.length} prove del banco NON lanciate (pesanti: aggiungi --cert, o il giro del banco in CI):`);
    special.cert.forEach(f => warnings.push(`  ${f}`));
  }
  if (special.emulator.length) {
    warnings.push(`test dei file cambiati: ${special.emulator.length} prove dell'emulatore NON lanciate (le lancia il lavoro «emulatore» della CI):`);
    special.emulator.forEach(f => warnings.push(`  ${f}`));
  }
  const groups = [
    { label: 'config principale', files: main, cfg: '', forks: 3 },
    { label: 'config isolato', files: isolated, cfg: '--config vitest.isolated.config.ts ', forks: 3 },
    { label: 'banco', files: cert ? special.cert : [], cfg: '--config vitest.cert.config.ts ', forks: 1 },
  ];
  for (const g of groups) {
    if (g.files.length === 0) continue;
    const r = run(`npx vitest run ${g.cfg}--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=${g.forks} ${g.files.map(quote).join(' ')}`);
    if (r.status === 0) ok.push(`test dei file cambiati (${g.label}): ${g.files.length} file verdi`);
    else {
      const lines = truncateLines((r.stdout || '') + (r.stderr || ''), 40);
      problems.push(`test dei file cambiati (${g.label}): rossi su ${g.files.length} file (se non dipendono da te, segnalali):`); lines.forEach(l => problems.push(`  ${l}`));
    }
  }
}

// f. audit (opzionale, lento): audit:effects + *.audit.test.ts di src/utils; i rossi si confrontano con la base
if (audit) {
  const res = await runAuditCheck({ root, base, only: auditOnly, log: m => console.log(`... ${m}`) });
  res.warnings.forEach(w => warnings.push(w));
  res.errors.forEach(e => problems.push(e));
  if (res.failed.length === 0 && res.errors.length === 0) ok.push(`audit: ${res.total} test in ${res.files.length} file${auditOnly.length ? ' (--audit-only)' : ' (audit:effects + *.audit.test.ts di src/utils)'}, tutti verdi`);
  else if (res.classified) {
    const { onlyBranch, alsoBase, changed, newFile } = res.classified;
    if (onlyBranch.length) { problems.push(`audit: ${onlyBranch.length} test rossi SOLO nel branch (verdi sulla base ${base}: li hai rotti tu):`); formatFailureLines(onlyBranch).forEach(l => problems.push(l)); }
    if (changed.length) { problems.push(`audit: ${changed.length} test rossi sulla base ${base} ma con un errore DIVERSO (il tuo diff ha cambiato il motivo del rosso: confronta i messaggi):`); formatFailureLines(changed).forEach(l => problems.push(l)); }
    if (newFile.length) { problems.push(`audit: ${newFile.length} test rossi in file che non esistono sulla base (file nuovi del branch):`); formatFailureLines(newFile).forEach(l => problems.push(l)); }
    if (alsoBase.length) { warnings.push(`audit: ${alsoBase.length} test rossi ANCHE sulla base ${base} con lo stesso errore (preesistenti, non tuoi: segnalali, non correggerli se fuori area):`); formatFailureLines(alsoBase).forEach(l => warnings.push(l)); }
    if (!onlyBranch.length && !changed.length && !newFile.length) ok.push(`audit: nessun rosso nuovo (${alsoBase.length} preesistenti sulla base), ${res.total} test eseguiti`);
  } else if (res.failed.length) {
    // confronto con la base fallito: nel dubbio i rossi sono tuoi, elencali tutti
    problems.push(`audit: ${res.failed.length} test rossi, confronto con la base non riuscito (vedi sopra): trattali come tuoi finché non provi il contrario:`);
    formatFailureLines(res.failed).forEach(l => problems.push(l));
  }
}

// Esito
ok.forEach(l => console.log(`OK   ${l}`));
notes.forEach(l => console.log(`NOTA ${l}`));
warnings.forEach(l => console.log(`AVV  ${l}`));
problems.forEach(l => console.log(`KO   ${l}`));
console.log(verdictLine(problems.filter(p => !p.startsWith(' ')).length, notRun));
process.exit(problems.length ? 1 : 0);
