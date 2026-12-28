// Logica pura di `npm run check:delegato` (nessun I/O): testata in src/utils/delegateCheck.test.ts.

/** Rende un percorso con barre normali, senza "./" iniziale e senza virgolette. */
export function normPath(p) {
  return p.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^"|"$/g, '');
}

/** Estrae i percorsi da `git status --porcelain` (rinomine: il nuovo nome; cancellati inclusi con deleted=true). */
export function parsePorcelain(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.length < 4) continue;
    const status = line.slice(0, 2);
    let path = line.slice(3);
    if (path.includes(' -> ')) path = path.split(' -> ')[1];
    out.push({ path: normPath(path), deleted: status.includes('D') });
  }
  return out;
}

/** Glob minimale: `**` = qualsiasi profondità, `*` = dentro un segmento, `?` = un carattere. */
export function globToRegExp(glob) {
  let g = normPath(glob.trim());
  if (g.endsWith('/')) g += '**';
  let re = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*') {
      if (g[i + 1] === '*') {
        i++;
        if (g[i + 1] === '/') { i++; re += '(?:.*/)?'; } else re += '.*';
      } else re += '[^/]*';
    } else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp('^' + re + '$');
}

export function matchesAny(path, globs) {
  const p = normPath(path);
  return globs.some(g => globToRegExp(g).test(p));
}

/** File cambiati fuori da `allow`. */
export function filesOutsideArea(files, allow) {
  return files.filter(f => !matchesAny(f, allow));
}

const PROBE_NAME = /(^|\/)(zz[^/]*|[^/]*probe[^/]*|tmp[^/]*|[^/]*scratch[^/]*)\.(test\.)?(ts|tsx|mjs|js)$/i;
const TEST_FILE = /\.(test|spec)\.(ts|tsx|js|mjs)$/;

export function isProbeName(path) {
  return PROBE_NAME.test(normPath(path));
}

/**
 * Residui in un file: `content` è il testo attuale, `isNew` se il file è nuovo (non tracciato/aggiunto),
 * `addedLines` (opzionale) le righe aggiunte rispetto a HEAD, usate per `console.log` (altrimenti tutto il file se nuovo, niente se no).
 * Restituisce un elenco di stringhe in italiano.
 */
export function findResidues(path, content, { isNew = false, addedLines = null } = {}) {
  const p = normPath(path);
  const isTest = TEST_FILE.test(p);
  const found = [];
  const lines = content.split(/\r?\n/);
  lines.forEach((line, i) => {
    const n = i + 1;
    // ancorati a inizio riga: evitano falsi positivi su stringhe e regex che citano questi nomi
    if (/^\s*(?:(?:it|describe|test)(?:\.\w+)*\.skip\b|x(?:it|describe|test)\()/.test(line)) found.push(`${p}:${n} test saltato (.skip)`);
    if (/^\s*(?:it|describe|test)(?:\.\w+)*\.only\b/.test(line)) found.push(`${p}:${n} .only( lasciato`);
    if (/^\s*debugger\s*;?\s*$/.test(line)) found.push(`${p}:${n} debugger`);
  });
  if (!isTest && /\.(ts|tsx)$/.test(p)) {
    const scan = addedLines ?? (isNew ? lines : []);
    for (const l of scan) if (/\bconsole\.log\(/.test(l) && !/^\s*\/\//.test(l)) found.push(`${p} console.log aggiunto: ${l.trim().slice(0, 60)}`);
  }
  if (isNew && isProbeName(p)) found.push(`${p} file nuovo con nome da sonda (zz*/probe/tmp/scratch)`);
  return found;
}

/** Righe aggiunte da un diff unificato (senza l'intestazione `+++`). */
export function addedLinesFromDiff(diff) {
  return diff.split(/\r?\n/).filter(l => l.startsWith('+') && !l.startsWith('+++')).map(l => l.slice(1));
}

/** Chiavi di un dizionario i18n scritto come `'chiave': '...'` / `"chiave": "..."` a inizio riga. */
export function extractI18nKeys(source) {
  const keys = [];
  const re = /^[ \t]*(['"])((?:\\.|(?!\1)[^\\\n])+)\1[ \t]*:/gm;
  let m;
  while ((m = re.exec(source))) keys.push(m[2]);
  return keys;
}

/** Differenze di chiavi tra en e it (più chiavi duplicate nello stesso file). */
export function i18nKeyDiff(enSource, itSource) {
  const enKeys = extractI18nKeys(enSource);
  const itKeys = extractI18nKeys(itSource);
  const enSet = new Set(enKeys);
  const itSet = new Set(itKeys);
  const dups = arr => [...new Set(arr.filter((k, i) => arr.indexOf(k) !== i))];
  return {
    onlyEn: enKeys.filter(k => !itSet.has(k)),
    onlyIt: itKeys.filter(k => !enSet.has(k)),
    dupEn: dups(enKeys),
    dupIt: dups(itKeys),
  };
}

const MOBILE_SHEET_CSS = /(^|\/)mobile-character-sheet\.css$/;
const MOBILE_BROWSERS_CSS = /(^|\/)mobile-item-browsers\.css$/;

/**
 * Controlli CSS/aspetto (docs/CSS-MAPPA.md sez. 4) sulle sole righe aggiunte di un file.
 * Restituisce { errors, warnings } (stringhe in italiano).
 */
export function findAppearanceIssues(path, addedLines) {
  const p = normPath(path);
  const errors = [];
  const warnings = [];
  const isCss = /\.css$/.test(p);
  const isTsx = /\.tsx$/.test(p);
  for (const raw of addedLines) {
    const l = raw.trim();
    if (!l) continue;
    const short = l.slice(0, 70);
    if (isCss) {
      if (/!important/.test(l)) errors.push(`${p} !important nuovo: ${short}`);
      if (/^@media\b/.test(l)) {
        const odd = [...l.matchAll(/(\d+(?:\.\d+)?)px/g)].map(m => m[1]).filter(n => n !== '767.98' && n !== '768');
        if (odd.length) warnings.push(`${p} @media con breakpoint ${odd.join('/')}px (standard: max-width 767.98 / min-width 768): ${short}`);
      }
      if (MOBILE_SHEET_CSS.test(p) && /spell-browser|equipment-browser|browser-filters/.test(l) && /[{,]$/.test(l)) {
        warnings.push(`${p} selettore dei browser incantesimi/equip. nel file sbagliato (va in mobile-item-browsers.css): ${short}`);
      }
      if (MOBILE_BROWSERS_CSS.test(p) && /\.mobile-(?!item-browsers)[a-z]/.test(l) && /[{,]$/.test(l)) {
        warnings.push(`${p} selettore .mobile-* nel file dei browser (va in mobile-character-sheet.css?): ${short}`);
      }
    }
    if (isTsx && /style=\{\{/.test(l)) warnings.push(`${p} style={{ nuovo (meglio una classe CSS): ${short}`);
  }
  return { errors, warnings };
}

/** True se il file cambiato tocca l'aspetto: un .css, o un .tsx con className aggiunti. */
export function touchesAppearance(path, addedLines) {
  const p = normPath(path);
  if (/\.css$/.test(p)) return true;
  return /\.tsx$/.test(p) && addedLines.some(l => /className\s*=/.test(l));
}

const REPORT_PATH = /^docs\/report\/[^/]+\.md$/;

/** True se il percorso è un report di delegato (docs/report/*.md). */
export function isReportPath(path) {
  return REPORT_PATH.test(normPath(path));
}

/**
 * Testo della sezione «Misure CSS» di un report (dalla riga di intestazione fino alla prossima
 * intestazione di livello uguale o superiore), o null se manca l'intestazione.
 */
export function extractCssMeasuresSection(content) {
  const lines = content.split(/\r?\n/);
  const start = lines.findIndex(l => /^#{1,6}[ \t]*Misure CSS\b/i.test(l));
  if (start < 0) return null;
  const level = /^#+/.exec(lines[start])[0].length;
  const body = [];
  for (let i = start + 1; i < lines.length; i++) {
    const h = /^(#{1,6})[ \t]/.exec(lines[i]);
    if (h && h[1].length <= level) break;
    body.push(lines[i]);
  }
  return body.join('\n');
}

/**
 * Prova CSS obbligatoria (docs/DELEGA.md, «Misure CSS»): se tra i file cambiati c'è un .css, almeno un
 * report docs/report/*.md cambiato nello stesso diff deve avere la sezione «Misure CSS» con le due larghezze
 * (1440 e 375) e la conferma di aver letto CSS-MAPPA. `readReport(path)` restituisce il testo o null.
 * Restituisce { needed, ok, cssFiles, problems[] } (messaggi in italiano).
 */
export function cssMeasuresCheck(changedPaths, readReport) {
  const paths = changedPaths.map(normPath);
  const cssFiles = paths.filter(p => /\.css$/.test(p));
  if (cssFiles.length === 0) return { needed: false, ok: true, cssFiles, problems: [] };
  const reports = paths.filter(isReportPath);
  const how = 'Aggiungi al report la sezione «## Misure CSS» (modello in docs/DELEGA.md): elementi toccati, larghezze/altezze prima e dopo a 1440 e 375 px (scatti prima/dopo, docs/QA-PLAYBOOK.md) e conferma di aver letto docs/CSS-MAPPA.md.';
  if (reports.length === 0) {
    return { needed: true, ok: false, cssFiles, problems: [`CSS toccato (${cssFiles.length} file) ma nessun report docs/report/*.md nel diff. ${how}`] };
  }
  let best = null;
  for (const r of reports) {
    const section = extractCssMeasuresSection(readReport(r) ?? '');
    if (section === null) continue;
    const missing = [];
    if (!/\b1440\b/.test(section)) missing.push('misure a 1440 px');
    if (!/\b375\b/.test(section)) missing.push('misure a 375 px');
    if (!/CSS-MAPPA/i.test(section)) missing.push('conferma di lettura di CSS-MAPPA.md');
    if (missing.length === 0) return { needed: true, ok: true, cssFiles, problems: [] };
    if (best === null || missing.length < best.missing.length) best = { path: r, missing };
  }
  if (best) {
    return { needed: true, ok: false, cssFiles, problems: [`CSS toccato ma la sezione «Misure CSS» di ${best.path} è incompleta: manca ${best.missing.join(', ')}. ${how}`] };
  }
  return { needed: true, ok: false, cssFiles, problems: [`CSS toccato (${cssFiles.length} file) ma nessun report modificato (${reports.join(', ')}) ha l'intestazione «Misure CSS». ${how}`] };
}

/**
 * Sezioni di consegna obbligatorie (docs/DELEGA.md, «Prima di aprire la PR»): se il diff cambia codice di `src/` (.ts/.tsx non di test)
 * almeno un report docs/report/*.md cambiato nello stesso diff deve avere le intestazioni «Checklist» e «Test visti rossi prima del fix»
 * e nominare `test:guardie` (riga «test:guardie: esito»). Solo la presenza: la veridicità la guarda il coordinatore.
 * Restituisce { needed, ok, codeFiles, problems[] }.
 */
export function deliverySectionsCheck(changedPaths, readReport) {
  const paths = changedPaths.map(normPath);
  const codeFiles = paths.filter(p => /^src\/.*\.tsx?$/.test(p) && !/\.test\.tsx?$/.test(p) && !/\.d\.ts$/.test(p));
  if (codeFiles.length === 0) return { needed: false, ok: true, codeFiles, problems: [] };
  const how = 'Aggiungi al report le sezioni «## Checklist», «## Test visti rossi prima del fix» e la riga «test:guardie: esito» (modello in docs/DELEGA.md, «Prima di aprire la PR»).';
  const reports = paths.filter(isReportPath);
  if (reports.length === 0) {
    return { needed: true, ok: false, codeFiles, problems: [`codice cambiato (${codeFiles.length} file) ma nessun report docs/report/*.md nel diff. ${how}`] };
  }
  let best = null;
  for (const r of reports) {
    const text = readReport(r) ?? '';
    const missing = [];
    if (!/^#{1,6}[ \t]*Checklist\b/im.test(text)) missing.push('la sezione «Checklist»');
    if (!/^#{1,6}[ \t]*Test visti rossi prima del fix\b/im.test(text)) missing.push('la sezione «Test visti rossi prima del fix»');
    if (!/test:guardie/i.test(text)) missing.push('la riga «test:guardie: esito»');
    if (missing.length === 0) return { needed: true, ok: true, codeFiles, problems: [] };
    if (best === null || missing.length < best.missing.length) best = { path: r, missing };
  }
  return { needed: true, ok: false, codeFiles, problems: [`nel report ${best.path} manca ${best.missing.join(', ')}. ${how}`] };
}

// ---------------------------------------------------------------------------------------------
// --audit: audit:effects e *.audit.test.ts di src/utils, con confronto dei rossi sulla base (--base)
// ---------------------------------------------------------------------------------------------

/** Nome usato per un file di test che non parte (errore di import/setup): non ha test singoli. */
export const FILE_LEVEL = '(file)';

/** Percorso relativo alla radice, con barre normali (vitest scrive percorsi assoluti, anche con `C:/`). */
export function relativeToRoot(absPath, root) {
  const a = normPath(absPath);
  const r = normPath(root).replace(/\/+$/, '');
  return a.toLowerCase().startsWith(`${r.toLowerCase()}/`) ? a.slice(r.length + 1) : a;
}

/**
 * Legge l'output di `vitest --reporter=json`. Restituisce { files, total, success, failed[] }: `files` = file eseguiti (relativi),
 * `success` = il flag `success` di vitest (false anche per errori non gestiti senza test rossi),
 * `failed` = { file, name, message, detail } per ogni test rosso; `message` è la prima riga (per mostrarla), `detail` il messaggio normalizzato
 * per il confronto (vedi normalizeFailureDetail). Un file che non parte conta come un solo rosso con name `(file)`.
 * Un JSON illeggibile restituisce { error }.
 */
export function parseVitestJson(text, root) {
  let json;
  try { json = JSON.parse(text); } catch (e) { return { error: `output JSON di vitest illeggibile (${e.message})` }; }
  if (!json || !Array.isArray(json.testResults)) return { error: 'output JSON di vitest senza testResults' };
  const files = [];
  const failed = [];
  let total = 0;
  for (const r of json.testResults) {
    const file = relativeToRoot(String(r.name ?? ''), root);
    files.push(file);
    const tests = Array.isArray(r.assertionResults) ? r.assertionResults : [];
    total += tests.length;
    const bad = tests.filter(t => t.status === 'failed');
    for (const t of bad) {
      const messages = (t.failureMessages ?? []).map(String);
      failed.push({ file, name: String(t.fullName ?? t.title ?? '?'), message: firstLine(messages.join('\n')), detail: normalizeFailureDetail(messages, root) });
    }
    if (r.status === 'failed' && bad.length === 0) failed.push({ file, name: FILE_LEVEL, message: firstLine(String(r.message ?? '')), detail: normalizeFailureDetail([String(r.message ?? '')], root) });
  }
  return { files, total, success: json.success !== false, failed };
}

function firstLine(text) {
  const l = text.split(/\r?\n/).find(x => x.trim() !== '');
  return (l ?? '').trim().slice(0, 160);
}

/**
 * Messaggio di un rosso ridotto a ciò che deve essere uguale tra branch e base: senza colori ANSI, senza le righe dello stack (`at …`),
 * con la radice del worktree sostituita da `<root>` (la base sta in un'altra cartella) e gli spazi compattati. Serve a distinguere
 * «stesso test, stesso errore» da «stesso test, ma ora fallisce per un altro motivo» (audit con un unico test aggregato).
 * Limite: il testo è quello di chai, che per valori molto grandi lo accorcia.
 */
export function normalizeFailureDetail(messages, root) {
  const rootFwd = normPath(root).replace(/\/+$/, '');
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rootRe = new RegExp(`(?:${esc(rootFwd)}|${esc(rootFwd.replace(/\//g, '\\'))}|${esc(encodeURI(rootFwd))})`, 'gi');
  return messages.join('\n')
    .replace(/\u001b\[[0-9;]*m/g, '')
    .split(/\r?\n/)
    .filter(l => !/^\s*at\s/.test(l))
    .join('\n')
    .replace(rootRe, '<root>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 4000);
}

/** Percorsi rinominati da `git diff -M --name-status`: Map nuovo → vecchio (per lanciare sulla base il file col suo vecchio nome). */
export function parseRenames(nameStatus) {
  const map = new Map();
  for (const line of nameStatus.split(/\r?\n/)) {
    const [st, from, to] = line.split('\t');
    if (st && st.startsWith('R') && from && to) map.set(normPath(to), normPath(from));
  }
  return map;
}

/** True se il diff tocca ciò che il generatore dei dati legge (la copia della base deve rigenerarli, non riusare quelli del branch). */
export function touchesGeneratedDataInputs(paths) {
  return paths.map(normPath).some(p => /^scripts\/generate-/.test(p) || /^src\/data\/custom-items\//.test(p) || /^src\/data\/pf2e\//.test(p) || /^src\/data\/[^/]+\.json$/.test(p));
}

/** Chiave stabile di un rosso, uguale tra branch e base. */
export function failureKey(f) {
  return `${f.file}::${f.name}`;
}

/** Quale configurazione di vitest esegue il file: i test sotto src/audit stanno in vitest.audit.config.ts, gli altri in quella normale. */
export function auditConfigFor(file) {
  return normPath(file).startsWith('src/audit/') ? 'audit' : 'default';
}

/**
 * Confronto dei rossi del branch con la base. `base` = { failed[], missingFiles[] } (i rossi della stessa esecuzione sulla base, con i file già
 * tradotti nei nomi del branch se rinominati, e i file che sulla base non esistono). Ogni rosso del branch finisce in:
 *  - `onlyBranch`: verde sulla base (o test nuovo, anche in un file che sulla base non parte): l'hai rotto tu;
 *  - `alsoBase`: rosso anche sulla base CON LO STESSO ERRORE: preesistente, non tuo;
 *  - `changed`: rosso sulla base ma con un errore diverso (es. un audit con un solo test aggregato che ora elenca altri casi): conta come tuo;
 *  - `newFile`: il file non esiste sulla base (file nuovo del branch): è tuo.
 */
export function classifyAuditFailures(failed, base) {
  const baseByKey = new Map((base.failed ?? []).map(f => [failureKey(f), f]));
  const missing = new Set((base.missingFiles ?? []).map(normPath));
  const out = { onlyBranch: [], alsoBase: [], changed: [], newFile: [] };
  for (const f of failed) {
    const onBase = baseByKey.get(failureKey(f));
    if (missing.has(f.file)) out.newFile.push(f);
    else if (!onBase) out.onlyBranch.push(f);
    else if ((onBase.detail ?? onBase.message ?? '') === (f.detail ?? f.message ?? '')) out.alsoBase.push(f);
    else out.changed.push(f);
  }
  return out;
}

/** Righe di testo (italiano) per un elenco di rossi: `file › test — primo rigo del messaggio`, al massimo `max`. */
export function formatFailureLines(list, max = 15) {
  const lines = list.slice(0, max).map(f => `  ${f.file} › ${f.name}${f.message ? ` — ${f.message}` : ''}`);
  if (list.length > max) lines.push(`  … altri ${list.length - max}`);
  return lines;
}

export function truncateLines(text, max = 30) {
  const lines = text.split(/\r?\n/).filter(l => l.trim() !== '');
  if (lines.length <= max) return lines;
  return [...lines.slice(0, max), `… altre ${lines.length - max} righe`];
}

/**
 * Test vicini ai file sorgente cambiati: per ogni `src/**\/x.ts(x)` i `x.test.ts(x)` e `x.*.test.ts(x)` della stessa cartella; un file
 * `*.test.ts(x)` cambiato conta da sé. `listDir(dir)` ritorna i nomi dei file della cartella (iniettabile nei test). Esclude src/audit e src/data/pf2e.
 */
export function testsForChangedFiles(paths, listDir) {
  const out = new Set();
  for (const raw of paths) {
    const p = normPath(raw);
    // gli script di check:delegato non hanno test vicini: i loro test stanno in src/utils
    if (/^scripts\/(check-delegato[^/]*\.m?[jt]s|checkDelegato\/.+)$/.test(p)) {
      out.add('src/utils/delegateCheck.test.ts');
      out.add('src/utils/auditRun.test.ts');
      continue;
    }
    if (!/^src\/.+\.tsx?$/.test(p) || p.startsWith('src/audit/') || p.startsWith('src/data/pf2e/') || /\.d\.ts$/.test(p)) continue;
    if (/\.test\.tsx?$/.test(p)) { out.add(p); continue; }
    const slash = p.lastIndexOf('/');
    const dir = p.slice(0, slash);
    const stem = p.slice(slash + 1).replace(/\.tsx?$/, '');
    const re = new RegExp(`^${stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\..+)?\\.test\\.tsx?$`);
    for (const name of listDir(dir)) if (re.test(name)) out.add(`${dir}/${name}`);
  }
  return [...out].sort();
}

/** Percorsi `src/**\/*.test.ts(x)` elencati tra virgolette nel testo di vitest.isolated.config.ts (i test esclusi dalla suite principale). */
export function extractIsolatedTests(configText) {
  return [...String(configText).matchAll(/'(src\/[^']+\.test\.tsx?)'/g)].map(m => m[1]);
}

/**
 * Toglie dai test quelli che vitest.config.ts esclude per nome e che col config principale verrebbero saltati in silenzio:
 * `cert` (vitest.cert.config.ts, pesanti) ed `emulator` (vitest.emulator.config.ts, serve l'emulatore Firestore).
 */
export function separateConfigTests(tests) {
  const isCert = t => /\.cert\.test\.tsx?$/.test(t);
  const isEmulator = t => /\.emulator\.test\.ts$/.test(t);
  return { rest: tests.filter(t => !isCert(t) && !isEmulator(t)), cert: tests.filter(isCert), emulator: tests.filter(isEmulator) };
}

/** Ultima riga del controllo: chi legge solo quella deve sapere quante prove (file) non sono state lanciate. */
export function verdictLine(failedChecks, { cert, emulator }) {
  const notRun = [cert && `${cert} del banco`, emulator && `${emulator} dell’emulatore`].filter(Boolean);
  return `ESITO: ${failedChecks ? `ROSSO (${failedChecks} controlli falliti)` : 'VERDE'}${notRun.length ? `, NON lanciate: ${notRun.join(' e ')}` : ''}`;
}

/** Legge `eslint -f json`:{ errors, warnings } con percorsi relativi alla radice, oppure { error } se l'uscita non si legge. */
export function parseEslintJson(text, root) {
  let files;
  try { files = JSON.parse(text.slice(text.indexOf('['))); } catch { return { error: 'uscita di eslint illeggibile' }; }
  const all = files.flatMap(f => f.messages.map(m => ({
    file: relativeToRoot(f.filePath, root), line: m.line ?? 0, rule: m.ruleId ?? '(senza regola)', message: m.message, severity: m.severity,
  })));
  return { errors: all.filter(m => m.severity === 2), warnings: all.filter(m => m.severity !== 2) };
}

/** Gli avvisi di un file in piu' rispetto alla base. La riga non conta (il codice si sposta), il numero di avvisi uguali si'. */
export function newLintWarnings(now, before) {
  const key = w => `${w.rule}|${w.message}`;
  const known = new Map();
  for (const w of before) known.set(key(w), (known.get(key(w)) ?? 0) + 1);
  return now.filter(w => {
    const left = known.get(key(w)) ?? 0;
    if (left > 0) known.set(key(w), left - 1);
    return left === 0;
  });
}

/** Divide i test in { main, isolated }: gli isolati vanno lanciati con vitest.isolated.config.ts, gli altri con il config principale. */
export function splitIsolatedTests(tests, isolatedList) {
  const iso = new Set(isolatedList);
  return { main: tests.filter(t => !iso.has(t)), isolated: tests.filter(t => iso.has(t)) };
}
