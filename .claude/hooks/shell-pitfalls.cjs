#!/usr/bin/env node
// PreToolUse hook (Bash + PowerShell): intercetta gli errori di comando gia'
// documentati in docs/LEZIONI-AGENTI.md e ripetuti dagli agenti su questa
// macchina (Windows 11, Git Bash + PowerShell). Scelta dei controlli basata
// sul conteggio dei transcript (docs/report/lezioni-agenti-riordino.md).
//
// BLOCCA (exit 2, sempre sbagliato):
//   B1  Bash: `sleep N` con N >= 2 (l'harness lo rifiuta comunque)
//   B2  Bash: `npm test` / `vitest` senza `--run` / `run` (watch, non termina)
//   B3  Bash: cmdlet PowerShell (Get-ChildItem, ...) o `$env:X` come comando
//   B4  Bash: `eslint` con un percorso che non esiste (nessun file controllato)
//   B5  Bash: `cat > / >> file <<EOF` o `tee file <<EOF` verso file del repo
//       (il classifier lo nega: si usa Edit/Write)
//   B6  Bash: redirezione di scrittura (`>`, `>>`, `tee`) verso file del repo, anche senza heredoc
//       (`printf/echo ... >> docs/x.md`); ammessi scratchpad/TEMP, /dev/null, `2>&1`, audit-out/dist/..., out.txt in radice
//   P1  PowerShell: `/dev/null`, heredoc `<<EOF`, `export VAR=`
// AVVISA (exit 0 + additionalContext, non blocca):
//   W1  Bash: comando che termina con `&` (processo ucciso a fine comando)
//   W2  `vitest related` (piu' lento della suite intera qui)
//   W3  PowerShell: Set-Content / Out-File su file del repo
//   W4  Bash: script python/node (heredoc o -e/-c) che scrive file del repo
//   W5  PowerShell: redirezione `>`/`>>` verso file del repo
//   W6  Bash: `cd <cartella> && cmd` fuori da una subshell (la cartella resta spostata per le chiamate dopo)
//   W7  Bash: `vitest` su un file di `src/audit/` senza `--config vitest.audit.config.ts` («No test files found»)
//
// La logica sta in funzioni pure esportate (analyze) per i test:
// .claude/hooks/hooks.test.cjs  ->  node .claude/hooks/hooks.test.cjs
const fs = require('fs');
const path = require('path');

/** Rimuove i corpi degli heredoc (<<TAG ... TAG), che non sono comandi. */
function stripHeredocs(command) {
  const out = [];
  let tag = null;
  for (const line of String(command).split('\n')) {
    if (tag !== null) {
      if (line.trim() === tag) tag = null;
      continue;
    }
    out.push(line);
    const m = line.match(/<<-?\s*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1/);
    if (m) tag = m[2];
  }
  return out.join('\n');
}

/** Divide su && || ; | e a-capo, ignorando i separatori dentro apici. */
function splitSimple(command) {
  const s = stripHeredocs(command);
  const parts = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) {
      cur += c;
      if (c === quote && s[i - 1] !== '\\') quote = null;
      continue;
    }
    if (c === '"' || c === "'") {
      quote = c;
      cur += c;
      continue;
    }
    if (c === '\n' || c === ';') {
      parts.push(cur);
      cur = '';
      continue;
    }
    if (c === '|' || (c === '&' && s[i + 1] === '&')) {
      parts.push(cur);
      cur = '';
      if (s[i + 1] === c) i++;
      continue;
    }
    cur += c;
  }
  parts.push(cur);
  return parts.map((p) => p.trim()).filter(Boolean);
}

function tokenize(part) {
  const tokens = [];
  const re = /"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+)/g;
  let m;
  while ((m = re.exec(part))) tokens.push(m[1] ?? m[2] ?? m[3]);
  return tokens;
}

const DRIVE_PATH = /^[A-Za-z]:[\\/]/;

function toFsPath(p, cwd, paths = path) {
  let q = p.replace(/^~\//, `${process.env.HOME || process.env.USERPROFILE || ''}/`);
  // Solo Git Bash su Windows usa /c/ per il drive C:. Su POSIX e' una cartella.
  if (paths === path.win32) q = q.replace(/^\/([a-zA-Z])\//, (_, d) => `${d.toUpperCase()}:/`);
  // Su POSIX "C:/..." sarebbe relativo. Dopo cd su un drive anche i nomi
  // relativi seguono quel drive, fino al prossimo percorso assoluto.
  const base = cwd || process.cwd();
  if (DRIVE_PATH.test(q) || (DRIVE_PATH.test(base) && !paths.isAbsolute(q))) {
    return path.win32.resolve(base, q);
  }
  return paths.resolve(base, q);
}

const CMDLET_RE =
  /^(Get|Set|Select|Where|Remove|New|Start|Stop|Write|Test|Invoke|Out|Copy|Move|Add|Measure|Format|ForEach|Sort|Group|Join|Split|Resolve|Import|Export|ConvertTo|ConvertFrom|Rename|Clear|Compare|Wait|Read|Tee)-[A-Z][A-Za-z]+$/;

const ESLINT_VALUE_FLAGS = new Set([
  '-c', '--config', '-f', '--format', '--ext', '--rule', '--rulesdir', '--max-warnings',
  '--ignore-pattern', '--ignore-path', '--cache-location', '--cache-strategy', '-o',
  '--output-file', '--parser', '--parser-options', '--plugin', '--resolve-plugins-relative-to',
  '--env', '--global', '--stdin-filename', '--concurrency', '--flag',
]);

/** Percorsi di lavoro temporanei: li' i heredoc sono ammessi. */
function isScratch(p) {
  return /scratchpad|[\\/]Temp[\\/]|[\\/]tmp[\\/]|^\/tmp\/|\$TMP|\$TEMP|\$env:(TEMP|TMP|LOCALAPPDATA)|\$\{?(SP|S|SCRATCH)\b/i.test(p);
}

// --- B6: redirezioni di scrittura (`>`, `>>`, `tee`) verso file del repo ---------------------------------------------------------
// Cartelle di OUTPUT dentro il repo (non sono sorgenti): una redirezione li' e' ammessa.
const OUTPUT_DIRS = new Set(['audit-out', 'dist', 'node_modules', 'coverage', 'test-results', 'playwright-report', '.vite', '.git']);
// File a livello di radice che sono sorgenti/configurazione (gli altri, es. out.txt, errors.log, sono output di comandi).
const ROOT_SOURCE_EXT = /\.(md|ts|tsx|js|jsx|cjs|mjs|json|css|html|ya?ml|toml)$/i;

/**
 * Bersagli delle redirezioni di scrittura di UN comando semplice, con lo stesso criterio quote-aware del resto del file:
 * `>`/`>>`/`>|`/`&>`/`N>` fuori da apici e da commenti, e gli argomenti file di `tee`. Non contano: `2>&1`, `>&2`, `>(...)`, la lettura (`<`),
 * `=>` / `->`. Il bersaglio e' restituito senza apici.
 */
function redirectTargets(part) {
  const targets = [];
  let quote = null;
  for (let i = 0; i < part.length; i++) {
    const c = part[i];
    if (quote) {
      if (c === '\\' && quote === '"') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '\\') { i++; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '#' && (i === 0 || /\s/.test(part[i - 1]))) break; // commento fino a fine riga
    if (c !== '>') continue;
    if (part[i - 1] === '=' || part[i - 1] === '-') continue; // => e ->
    let j = i + 1;
    if (part[j] === '>') j++; // >>
    if (part[j] === '|') j++; // >|
    if (part[j] === '&' || part[j] === '(') { i = j; continue; } // 2>&1, >&2, >(...)
    while (j < part.length && /\s/.test(part[j])) j++;
    const rest = part.slice(j);
    const m = rest.match(/^(?:"((?:[^"\\]|\\.)*)"|'([^']*)'|([^\s;&|<>()]+))/);
    if (m) targets.push(m[1] ?? m[2] ?? m[3]);
    i = j + (m ? m[0].length : 0) - 1;
  }
  // tee [-a] file...: i file sono gli argomenti non-opzione
  const tokens = tokenize(part);
  let w = 0;
  while (w < tokens.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[w])) w++;
  if (tokens[w] === 'tee') {
    for (const a of tokens.slice(w + 1)) {
      if (a.startsWith('-') || /^\d*>/.test(a) || a === '2>&1') continue;
      if (/^[<>]/.test(a)) break;
      targets.push(a);
    }
  }
  return targets;
}

/** Il bersaglio e' un file del repo che si modifica solo con Edit/Write? (null = no / non determinabile) */
function repoWriteTarget(target, cwd, root, paths) {
  if (!target || /^\/dev\//.test(target) || /^&/.test(target)) return null;
  if (isScratch(target)) return null;
  if (/^\$/.test(target) || /^\$\{/.test(target)) return null; // variabile non risolvibile (es. $OUT)
  const abs = toFsPath(target, cwd, paths);
  // path.posix.relative risolverebbe di nuovo il drive sotto process.cwd().
  if (DRIVE_PATH.test(abs) !== DRIVE_PATH.test(root)) return null;
  if (DRIVE_PATH.test(root)) paths = path.win32;
  const rel = paths.relative(root, abs);
  if (!rel || rel.startsWith('..') || paths.isAbsolute(rel)) return null; // fuori dal repo
  const segs = rel.split(/[\\/]/);
  if (OUTPUT_DIRS.has(segs[0])) return null;
  if (segs.length === 1 && !ROOT_SOURCE_EXT.test(segs[0])) return null; // out.txt, errors.log... in radice
  return rel.replace(/\\/g, '/');
}

/** Tutti i file del repo scritti da redirezioni / tee di un comando (segue i `cd` del comando). */
function findRepoWrites(command, cwd, root, paths = path) {
  const found = [];
  let dir = cwd ? toFsPath(cwd, undefined, paths) : root;
  for (const part of splitSimple(command)) {
    const tokens = tokenize(part);
    if (tokens[0] === 'cd' && tokens[1]) { dir = toFsPath(tokens[1], dir, paths); continue; }
    for (const t of redirectTargets(part)) {
      const hit = repoWriteTarget(t, dir, root, paths);
      if (hit) found.push(hit);
    }
  }
  return found;
}

/** Restituisce { block: string[], warn: string[] } per un comando. */
function analyze({ tool, command, cwd }, paths = path) {
  const block = [];
  const warn = [];
  const cmd = String(command ?? '');
  if (!cmd.trim()) return { block, warn };
  const root = toFsPath(process.env.CLAUDE_PROJECT_DIR || cwd || process.cwd(), undefined, paths);

  if (/power\s*shell/i.test(tool || '')) {
    if (/\/dev\/null/.test(cmd)) {
      block.push('P1: `/dev/null` non esiste in PowerShell: usa `$null` (es. `2>$null`, `| Out-Null`).');
    }
    if (/<<-?\s*['"]?[A-Za-z_][A-Za-z0-9_]*['"]?\s*$/m.test(cmd)) {
      block.push("P1: l'heredoc `<<EOF` e' sintassi Bash: in PowerShell usa la here-string `@'...'@` (chiusura a colonna 0) oppure lo strumento Bash.");
    }
    if (/^\s*export\s+\w+=/m.test(cmd)) {
      block.push('P1: `export VAR=x` e\' sintassi Bash: in PowerShell `$env:VAR = "x"`.');
    }
    const writes = cmd.match(/\b(Set-Content|Out-File|Add-Content)\b[^\n]*/gi) || [];
    if (writes.some((w) => !isScratch(w))) {
      warn.push('W3: scrivere file del repo da PowerShell (Set-Content/Out-File) cambia encoding e fine riga: per i file del progetto usa Edit/Write (AGENTS.md).');
    }
    // W5: redirezione `>`/`>>` (UTF-16 in Windows PowerShell 5) verso file del repo; solo avviso: here-string e backtick rendono il parsing meno affidabile
    const psWrites = findRepoWrites(cmd, cwd, root, paths);
    if (psWrites.length) {
      warn.push(`W5: la redirezione \`>\`/\`>>\` verso \`${psWrites[0]}\` scrive un file del repo (encoding e fine riga rischiosi): per i file del progetto usa Edit/Write (AGENTS.md).`);
    }
    return { block, warn };
  }

  // --- Bash ---
  const hasPwsh = /\b(powershell|pwsh)(\.exe)?\b/i.test(stripHeredocs(cmd));

  // W1: `&` finale (non `&&`, non `>&2`, non `2>&1`), una riga alla volta
  const noHd = stripHeredocs(cmd);
  if (noHd.split('\n').some((l) => /(^|[^&>|\d<])&\s*$/.test(l.trimEnd()) && !/^\s*#/.test(l))) {
    warn.push('W1: un processo lanciato con `&` finale puo\' venire ucciso quando il comando Bash termina: per i processi lunghi usa `run_in_background` dello strumento Bash.');
  }

  // W6: `cd <cartella> && cmd` fuori da una subshell: la cartella di lavoro resta spostata anche per le chiamate dopo (ripetuto in ~9 report)
  if (noHd.split('\n').some((l) => /^\s*cd\s+(?!["']?([-/~$]|[A-Za-z]:))("[^"]+"|'[^']+'|\S+)\s*(&&|;)/.test(l))) {
    warn.push('W6: `cd <cartella> && cmd` sposta la cartella di lavoro anche per le chiamate Bash seguenti (percorsi relativi sbagliati): usa percorsi assoluti o una subshell `(cd <cartella> && cmd)`.');
  }

  for (const part of splitSimple(cmd)) {
    const tokens = tokenize(part.replace(/^[(`{]+\s*/, '').replace(/^\$\(\s*/, ''));
    if (!tokens.length) continue;
    let i = 0;
    while (i < tokens.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[i])) i++;
    const word = tokens[i] || '';
    const rest = tokens.slice(i + 1);

    // B1: sleep >= 2 secondi
    if (word === 'sleep' && rest[0] && Number(rest[0]) >= 2) {
      block.push(`B1: \`sleep ${rest[0]}\` in primo piano viene rifiutato dall'harness: avvia il comando lungo con run_in_background e aspetta la notifica di fine (o un ciclo \`until\` con lo strumento Monitor); niente attese a sleep.`);
    }

    // B3: cmdlet / $env: in Bash
    if (!hasPwsh && (CMDLET_RE.test(word) || /^\$env:/i.test(word))) {
      block.push(`B3: \`${word}\` e' PowerShell ma lo strumento Bash e' Git Bash: usa lo strumento PowerShell (o l'equivalente POSIX), senza mescolare le sintassi.`);
    }
    if (!hasPwsh && /\s2>\$null\b/.test(part)) {
      block.push('B3: `2>$null` e\' PowerShell: in Bash usa `2>/dev/null`.');
    }

    // B2: test in watch mode (npm test = `vitest`)
    const npmTest = word === 'npm' && (rest[0] === 'test' || (rest[0] === 'run' && rest[1] === 'test'));
    const isVitest = word === 'vitest' || (['npx', 'pnpx'].includes(word) && rest.includes('vitest'));
    if (npmTest || isVitest) {
      // `run` e' un'opzione valida solo per vitest; per npm il "run" e' di `npm run`.
      const noWatch =
        rest.includes('--run') || rest.includes('--watch=false') || rest.includes('--no-watch') ||
        (isVitest && (rest.includes('run') || rest.includes('list') || rest.includes('bench')));
      if (!noWatch) {
        block.push('B2: `npm test` / `vitest` senza `--run` parte in watch mode e non termina mai: usa `npm test -- --run <file>` o `npx vitest run <file>`.');
      }
      // W7: gli audit sono esclusi dalla config principale: senza `--config vitest.audit.config.ts` esce «No test files found»
      if (rest.some((r) => /(^|[\\/])src[\\/]audit[\\/]/.test(r)) && !rest.some((r) => /vitest\.audit\.config/.test(r))) {
        warn.push('W7: i file di `src/audit/` sono esclusi dalla config principale ("No test files found"): usa `npx vitest --run --config vitest.audit.config.ts <file>` (o `npm run audit:effects`).');
      }
      if (rest.includes('related')) {
        warn.push("W2: `vitest related` e' piu' lento della suite intera in questo repo (percorre tutto il grafo degli import): lancia direttamente i file di test pertinenti.");
      }
    }

    // B4: eslint con percorsi inesistenti
    const eslintIdx =
      word === 'eslint' ? i : ['npx', 'pnpx'].includes(word) ? tokens.findIndex((t, k) => k > i && t === 'eslint') : -1;
    if (eslintIdx >= 0) {
      const args = tokens.slice(eslintIdx + 1);
      const missing = [];
      for (let k = 0; k < args.length; k++) {
        const a = args[k];
        if (a === '--') continue;
        // redirezioni: `2>&1`, `>&2`, `&>f`, `2>/dev/null`, `>f`, `>>f` non sono percorsi.
        // Se l'operatore e' da solo (`>`, `2>`, `<`) il bersaglio e' il token dopo.
        if (/^(\d*|&)(>>?|<)/.test(a)) {
          if (/^(\d*|&)(>>?|<)$/.test(a)) k++;
          continue;
        }
        if (a.startsWith('-')) {
          if (ESLINT_VALUE_FLAGS.has(a)) k++;
          continue;
        }
        if (/[*?[\]{}]/.test(a) || /^\$|`/.test(a)) continue;
        if (!fs.existsSync(toFsPath(a, cwd, paths))) missing.push(a);
      }
      if (missing.length) {
        block.push(`B4: eslint si ferma con "No files matching the pattern" (e non controlla NESSUN file) se un solo percorso non esiste. Mancano: ${missing.join(', ')}. Verifica prima con Glob o \`find src -name\`.`);
      }
    }
  }

  // B5: heredoc di scrittura su file del repo (negato dal classifier)
  const hdLine = /(^|[;&|]|\n)\s*(cat|tee)\b([^\n]*)/g;
  let m;
  while ((m = hdLine.exec(cmd))) {
    const line = m[3];
    if (!/<<-?\s*['"]?[A-Za-z_]/.test(line)) continue;
    const redir =
      m[2] === 'tee'
        ? line.match(/^\s*(?:-a\s+)?("[^"]+"|'[^']+'|[^\s<>|&;-][^\s<>|&;]*)/)
        : line.match(/>>?\s*("[^"]+"|'[^']+'|[^\s<>|&;]+)/);
    const target = redir ? redir[1].replace(/^["']|["']$/g, '') : '';
    if (target && !/^\/dev\//.test(target) && !isScratch(target)) {
      block.push(`B5: scrivere o aggiungere codice a \`${target}\` con heredoc (\`cat >/>> file <<EOF\`) viene negato dal classifier e riscrive il file alla cieca: usa Edit/Write (heredoc solo per file nello scratchpad).`);
      break;
    }
  }

  // B6: redirezione di scrittura (`>`, `>>`, `tee`) verso file del repo, anche senza heredoc (`printf/echo ... >> docs/x.md`)
  if (!block.some((b) => b.startsWith('B5'))) {
    const writes = findRepoWrites(cmd, cwd, root, paths);
    if (writes.length) {
      block.push(`B6: scrivere o aggiungere a \`${writes[0]}\` con una redirezione (\`>\`, \`>>\`, \`tee\`) modifica un file del repo alla cieca (encoding, fine riga, nessun controllo): usa Edit/Write. Le redirezioni vanno bene verso lo scratchpad/TEMP, /dev/null, audit-out/, dist/ e file di output in radice (.txt, .log).`);
    }
  }

  // W4: script python/node che scrive file del repo
  if (
    /\b(python3?|node)\b[^\n]*(<<|\s-e\s|\s-c\s)/.test(cmd) &&
    /(writeFileSync|appendFileSync|open\([^)]*['"][wa]b?['"]|\.write_text|\.write\()/.test(cmd) &&
    /\b(src|docs|scripts)\//.test(cmd) &&
    !isScratch(cmd.match(/(writeFileSync|open|write_text)\(([^,)]*)/)?.[2] || '')
  ) {
    warn.push('W4: uno script python/node che riscrive file del repo viene spesso negato dal classifier (e rischia encoding/fine riga): per cambiare il codice usa Edit/Write; lo script va bene solo per file nello scratchpad.');
  }

  return { block, warn };
}

module.exports = { analyze, splitSimple, stripHeredocs, tokenize, redirectTargets, findRepoWrites };

if (require.main === module) {
  let raw = '';
  process.stdin.on('data', (c) => (raw += c));
  process.stdin.on('end', () => {
    let input;
    try {
      input = JSON.parse(raw);
    } catch {
      process.exit(0);
    }
    const { block, warn } = analyze({
      tool: input?.tool_name,
      command: input?.tool_input?.command,
      cwd: input?.cwd,
    });
    if (block.length) {
      process.stderr.write(`Bloccato (docs/LEZIONI-AGENTI.md): ${block.join(' ')}\n`);
      process.exit(2);
    }
    if (warn.length) {
      process.stdout.write(
        JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            additionalContext: `Avviso (docs/LEZIONI-AGENTI.md): ${warn.join(' ')}`,
          },
        }),
      );
    }
    process.exit(0);
  });
}
