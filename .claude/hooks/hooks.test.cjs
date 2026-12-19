#!/usr/bin/env node
// Test degli hook PreToolUse (block-shell-edits, shell-pitfalls, slow-search-warn).
// Esecuzione: node .claude/hooks/hooks.test.cjs   (dalla radice del repo)
// Ogni caso passa all'hook un JSON come quello dell'harness e controlla
// exit code (2 = bloccato, 0 = permesso) e, per gli avvisi, la presenza di
// additionalContext su stdout.
const { spawnSync } = require('child_process');
const path = require('path');

const hooks = path.join(__dirname);
const cwd = path.resolve(__dirname, '..', '..');

function run(hook, tool, toolInput) {
  const r = spawnSync('node', [path.join(hooks, hook)], {
    input: JSON.stringify({ tool_name: tool, tool_input: toolInput, cwd }),
    encoding: 'utf8',
    env: { ...process.env, CLAUDE_PROJECT_DIR: cwd },
  });
  return { code: r.status, out: r.stdout.trim(), err: r.stderr.trim() };
}

const cases = [];
// [hook, tool, input, atteso, descrizione]  atteso: 'block' | 'allow' | 'warn'
const SH = 'shell-pitfalls.cjs';
const ED = 'block-shell-edits.cjs';
const SS = 'slow-search-warn.cjs';
const bash = (hook, command, expect, why) => cases.push([hook, 'Bash', { command }, expect, why]);
const ps = (command, expect, why) => cases.push([SH, 'PowerShell', { command }, expect, why]);

// --- B1 sleep
bash(SH, 'sleep 100; cat "$SP/check.txt" | tail -20', 'block', 'B1 sleep 100');
bash(SH, 'npm run build && sleep 5 && ls', 'block', 'B1 sleep 5 in catena');
bash(SH, 'sleep 1; ls', 'allow', 'sleep 1 ammesso');
bash(SH, 'grep -n "sleep 100" docs/x.md', 'allow', 'sleep solo come testo');
// --- B2 watch
bash(SH, 'npm test', 'block', 'B2 npm test');
bash(SH, 'npm run test', 'block', 'B2 npm run test');
bash(SH, 'npx vitest', 'block', 'B2 npx vitest');
bash(SH, 'vitest src/utils/x.test.ts', 'block', 'B2 vitest senza run');
bash(SH, 'npm test -- --run src/utils/x.test.ts', 'allow', 'npm test -- --run (legittimo)');
bash(SH, 'npx vitest run src/utils/x.test.ts > out.txt 2>&1', 'allow', 'vitest run');
bash(SH, 'npm run test:isolated', 'allow', 'test:isolated');
bash(SH, 'npm run test:all', 'allow', 'test:all');
bash(SH, 'npx vitest list --filesOnly', 'allow', 'vitest list');
bash(SH, 'npx vitest run --related src/a.ts', 'allow', 'vitest run con altri flag');
bash(SH, 'npx vitest related --run src/a.ts', 'warn', 'W2 vitest related');
// --- B3 cmdlet in Bash
bash(SH, 'Get-ChildItem src', 'block', 'B3 cmdlet');
bash(SH, 'ls src | Select-Object -First 3', 'block', 'B3 cmdlet in pipe');
bash(SH, "$env:FOO='x'; node a.js", 'block', 'B3 $env:');
bash(SH, 'ls 2>$null', 'block', 'B3 2>$null');
bash(SH, 'grep -rn "Get-ChildItem" src', 'allow', 'cmdlet solo come testo');
bash(SH, 'git commit -m "fix; Get-Item x"', 'allow', 'cmdlet dentro messaggio di commit');
bash(SH, 'pwsh -NoProfile -Command "Get-ChildItem; Get-Item x"', 'allow', 'pwsh -Command ammesso');
bash(SH, "cat > \"$SP/a.txt\" <<'EOF'\nGet-ChildItem\nnpm test\nEOF", 'allow', 'cmdlet/npm test dentro heredoc su scratchpad');
// --- B4 eslint
bash(SH, 'npx eslint src/utils/file-che-non-esiste-xyz.ts', 'block', 'B4 percorso inesistente');
bash(SH, 'npx eslint package.json src/utils/non-esiste-xyz.ts', 'block', 'B4 uno solo mancante');
bash(SH, 'npx eslint package.json src/utils', 'allow', 'B4 percorsi esistenti');
bash(SH, 'npx eslint "src/**/*.ts"', 'allow', 'B4 glob');
bash(SH, 'npx eslint --max-warnings 0 package.json', 'allow', 'B4 flag con valore');
bash(SH, 'npx eslint --cache .', 'allow', 'B4 punto');
bash(SH, 'npx eslint package.json 2>&1 | tail -5', 'allow', 'B4 2>&1 e pipe');
bash(SH, 'npx eslint package.json && npx tsc -b 2>&1', 'allow', 'B4 && poi 2>&1');
bash(SH, 'npx eslint package.json 2>/dev/null', 'allow', 'B4 2>/dev/null');
bash(SH, 'npx eslint package.json > out.txt', 'allow', 'B4 > file');
bash(SH, 'npx eslint package.json >> out.txt 2>&1', 'allow', 'B4 >> file e 2>&1');
bash(SH, 'npx eslint package.json 2> out.txt', 'allow', 'B4 2> staccato');
bash(SH, 'npx eslint src/utils/non-esiste-xyz.ts 2>&1 | tail -5', 'block', 'B4 mancante con redirezione');
// --- B5 heredoc su file del repo
bash(SH, "cat >> src/utils/a.test.ts <<'EOF'\ndescribe('x', () => {});\nEOF", 'block', 'B5 cat >> repo');
bash(SH, "cd \"C:/x\" && cat > src/zz.ts <<EOF\nx\nEOF", 'block', 'B5 cat > repo dopo cd');
bash(SH, "tee docs/a.md <<'EOF'\nx\nEOF", 'block', 'B5 tee repo');
bash(SH, "cat > \"C:/Users/u/AppData/Local/Temp/claude/x/scratchpad/s.cjs\" <<'EOF'\nx\nEOF", 'allow', 'B5 scratchpad');
bash(SH, "cat > /tmp/s.cjs <<'EOF'\nx\nEOF", 'allow', 'B5 /tmp');
bash(SH, 'cat docs/DELEGA.md | head -20', 'allow', 'cat in lettura');
bash(SH, "git commit -m \"$(cat <<'EOF'\nmsg\nEOF\n)\"", 'allow', 'commit con heredoc nel messaggio');
// --- B6 redirezioni di scrittura verso file del repo (senza heredoc)
const REPO = cwd.replace(/\\/g, '/');
bash(SH, 'printf \'%s\\n\' "- una riga" >> docs/lezioni/test.md', 'block', 'B6 printf >> docs');
bash(SH, 'echo "x" >> docs/EFFECTS-AUDIT.md', 'block', 'B6 echo >> docs');
bash(SH, 'echo x > src/utils/a.ts', 'block', 'B6 echo > src');
bash(SH, 'echo x >src/utils/a.ts', 'block', 'B6 senza spazio');
bash(SH, 'cat a.txt > src/utils/b.ts', 'block', 'B6 cat file > src (senza heredoc)');
bash(SH, 'echo x >> AGENTS.md', 'block', 'B6 file di radice (.md)');
bash(SH, 'echo {} > package.json', 'block', 'B6 file di radice (.json)');
bash(SH, 'echo x >> .claude/hooks/a.cjs', 'block', 'B6 .claude');
bash(SH, 'echo x >> scripts/a.mjs', 'block', 'B6 scripts');
bash(SH, 'echo x | tee docs/a.md', 'block', 'B6 tee repo');
bash(SH, 'echo x | tee -a docs/a.md', 'block', 'B6 tee -a repo');
bash(SH, 'ls | tee "$SP/a.txt" docs/b.md', 'block', 'B6 tee con file scratch e file repo');
bash(SH, 'npm run x 2>&1 >> docs/log.md', 'block', 'B6 con 2>&1 prima');
bash(SH, 'cd src/utils && echo x > a.ts', 'block', 'B6 relativo dopo cd nel repo');
bash(SH, `echo x > "${REPO}/docs/x.md"`, 'block', 'B6 percorso assoluto nel repo');
bash(SH, 'echo a && echo b >> docs/x.md', 'block', 'B6 dopo &&');
bash(SH, 'echo ok >> "$SP/n.txt"', 'allow', 'B6 scratchpad ($SP)');
bash(SH, 'echo ok >> "C:/Users/u/AppData/Local/Temp/claude/x/scratchpad/n.txt"', 'allow', 'B6 scratchpad assoluto');
bash(SH, 'echo ok > /tmp/a.txt', 'allow', 'B6 /tmp');
bash(SH, 'ls > $TEMP/a.txt', 'allow', 'B6 $TEMP');
bash(SH, 'ls > $OUT', 'allow', 'B6 variabile non risolvibile');
bash(SH, 'npm run x > /dev/null 2>&1', 'allow', 'B6 /dev/null e 2>&1');
bash(SH, 'npm run x 2>/dev/null', 'allow', 'B6 2>/dev/null');
bash(SH, 'echo err >&2', 'allow', 'B6 >&2');
bash(SH, 'npm run x &>/dev/null', 'allow', 'B6 &>/dev/null');
bash(SH, 'npx vitest run a.test.ts > out.txt 2>&1', 'allow', 'B6 output in radice (.txt)');
bash(SH, 'npm run build > build.log 2>&1', 'allow', 'B6 output in radice (.log)');
bash(SH, 'npm run audit:effects > audit-out/run.json', 'allow', 'B6 audit-out');
bash(SH, 'npm run build > dist/x.txt', 'allow', 'B6 dist');
bash(SH, 'echo x > "C:/Users/u/Desktop/note.txt"', 'allow', 'B6 fuori dal repo');
bash(SH, 'cd /c/Users/u && echo x > a.md', 'allow', 'B6 relativo dopo cd fuori dal repo');
bash(SH, 'echo "a > docs/x.md"', 'allow', 'B6 > dentro apici doppi');
bash(SH, "echo 'a >> docs/x.md'", 'allow', 'B6 >> dentro apici singoli');
bash(SH, 'git commit -m "docs: x >> y > src/z"', 'allow', 'B6 messaggio di commit');
bash(SH, "git log --format='%h > %s' | head -3", 'allow', 'B6 formato con > tra apici');
bash(SH, 'grep -rn "=>" src/utils', 'allow', 'B6 => tra apici');
bash(SH, 'node -e "const f = a=>a; console.log(f(1))"', 'allow', 'B6 arrow in node -e');
bash(SH, 'sort < docs/a.md | head', 'allow', 'B6 lettura con <');
bash(SH, 'cat docs/a.md | tee "$SP/copy.md"', 'allow', 'B6 tee su scratchpad');
bash(SH, 'echo x # > docs/a.md', 'allow', 'B6 > in un commento');
bash(SH, "cat > \"$SP/a.txt\" <<'EOF'\necho x >> src/utils/a.ts\nEOF", 'allow', 'B6 > dentro il corpo di un heredoc su scratchpad');
bash(SH, 'diff <(sort a) <(sort b) | head', 'allow', 'B6 process substitution');
bash(SH, 'tee --help', 'allow', 'B6 tee senza file');
ps("'x' > docs/a.md", 'warn', 'W5 PowerShell > su file del repo');
ps('Get-ChildItem src 2>$null > $null', 'allow', 'W5 $null');
ps('npm run x > "$env:TEMP\\a.txt"', 'allow', 'W5 TEMP');
// --- W6 cd senza subshell, W7 audit senza config
bash(SH, 'cd src/utils && npx vitest run x.test.ts', 'warn', 'W6 cd cartella && cmd');
bash(SH, '(cd src/utils && ls)', 'allow', 'W6 subshell ok');
bash(SH, 'git status', 'allow', 'W6 niente cd');
bash(SH, 'cd "C:/Pathbuilder2e Ita/x" && git status', 'allow', 'W6 cd assoluto con unita e virgolette');
bash(SH, 'cd /c/x && ls', 'allow', 'W6 cd assoluto Git Bash');
bash(SH, 'cd "$SP" && ls', 'allow', 'W6 cd con variabile');
bash(SH, 'bash script.sh', 'allow', 'W6 niente cd (bash script.sh)');
bash(SH, 'npx vitest run src/audit/loader.fidelity.audit.test.ts', 'warn', 'W7 audit senza config');
bash(SH, 'npx vitest --run --config vitest.audit.config.ts src/audit/loader.fidelity.audit.test.ts', 'allow', 'W7 con config');
bash(SH, 'npx vitest run src/utils/x.test.ts', 'allow', 'W7 file non audit');

// --- W1 & finale
bash(SH, 'npm run dev > "$SP/vite.txt" 2>&1 &', 'warn', 'W1 & finale');
bash(SH, 'npm run build 2>&1 | tail -5', 'allow', '2>&1 non e & finale');
bash(SH, 'npm run lint && echo ok', 'allow', '&& non e & finale');
// --- W4 script che scrive nel repo
bash(SH, "python - <<'EOF'\nopen('src/utils/a.ts','w').write('x')\nEOF", 'warn', 'W4 python scrive nel repo');
bash(SH, "node -e \"require('fs').writeFileSync('src/a.ts','x')\"", 'warn', 'W4 node -e scrive nel repo');
bash(SH, "node -e \"console.log(1)\"", 'allow', 'node -e innocuo');
// --- PowerShell
ps('Get-ChildItem src 2>/dev/null', 'block', 'P1 /dev/null');
ps("cat > f.txt <<'EOF'\nx\nEOF", 'block', 'P1 heredoc');
ps('export FOO=1', 'block', 'P1 export');
ps('Get-ChildItem src 2>$null | Select-Object -First 3', 'allow', 'PowerShell legittimo');
ps("@'\ntesto\n'@ | Set-Content \"$env:TEMP\\x.txt\"", 'allow', 'here-string + Set-Content su Temp');
ps('Set-Content src/utils/a.ts "x"', 'warn', 'W3 Set-Content su repo');
// --- sed -i (hook preesistente reso quote-aware)
bash(ED, "sed -i 's/a/b/' src/x.ts", 'block', 'sed -i');
bash(ED, 'cd x && sed -i.bak "s/a/b/" f', 'block', 'sed -i.bak dopo cd');
bash(ED, 'perl -pi -e "s/a/b/" f', 'block', 'perl -pi');
bash(ED, "awk -i inplace '{print}' f", 'block', 'awk -i inplace');
bash(ED, 'bash -c "sed -i s/a/b/ f"', 'block', 'sed -i dentro bash -c');
bash(ED, "xargs sed -i 's/a/b/'", 'block', 'xargs sed -i');
bash(ED, 'sed -n 1,10p docs/a.md', 'allow', 'sed -n in lettura');
bash(ED, 'grep -i sed file', 'allow', 'grep -i');
bash(ED, 'printf \'%s\\n\' "- l\'hook blocca sed -i e perl -i anche come testo" >> "$SP/note.txt"', 'allow', 'sed -i solo dentro apici (testo di una lezione)');
bash(ED, 'echo "awk -i inplace"', 'allow', 'awk -i inplace dentro echo');
// --- Grep / Glob
cases.push([SS, 'Grep', { pattern: 'foo', path: path.join(cwd, 'src') }, 'warn', 'Grep su src senza esclusioni']);
cases.push([SS, 'Grep', { pattern: 'foo' }, 'warn', 'Grep senza path']);
cases.push([SS, 'Grep', { pattern: 'foo', path: path.join(cwd, 'src', 'utils') }, 'allow', 'Grep su src/utils']);
cases.push([SS, 'Grep', { pattern: 'foo', path: path.join(cwd, 'src'), glob: '!**/pf2e/**' }, 'allow', 'Grep con esclusione pf2e']);
cases.push([SS, 'Grep', { pattern: 'foo', path: path.join(cwd, 'src'), type: 'ts' }, 'allow', 'Grep con type']);
cases.push([SS, 'Glob', { pattern: '**/*.json', path: path.join(cwd, 'src') }, 'warn', 'Glob **/*.json su src']);
cases.push([SS, 'Glob', { pattern: 'src/**/*.ts' }, 'allow', 'Glob con prefisso']);
cases.push([SS, 'Glob', { pattern: '**/*.test.ts', path: path.join(cwd, 'src', 'utils') }, 'allow', 'Glob su sottocartella']);

// Esegui la stessa risoluzione del runner Linux anche sulla macchina Windows.
const { analyze, findRepoWrites } = require('./shell-pitfalls.cjs');
const posixRoot = '/home/runner/progetto';
const posixCases = [
  ['echo x > "C:/Users/u/Desktop/note.txt"', []],
  ['cd /c/Users/u && echo x > a.md', []],
  ['cd /c/Users/u && echo x > /home/runner/progetto/docs/a.md', ['docs/a.md']],
  ['cd src && echo x > a.ts', ['src/a.ts']],
];
let failed = 0;
for (const [command, expected] of posixCases) {
  const writes = findRepoWrites(command, posixRoot, posixRoot, path.posix);
  const ok = JSON.stringify(writes) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log(`${ok ? 'OK  ' : 'FAIL'} [shell-pitfalls] B6 POSIX :: ${command} -> ${JSON.stringify(writes)}`);
}
// Passa da analyze per includere anche la risoluzione di CLAUDE_PROJECT_DIR.
const rootCases = [
  [path.posix, '/a/repo', 'docs/a.md', true],
  [path.posix, '/a/repo', 'A:/repo/docs/a.md', false],
  [path.win32, '/c/Pathbuilder2e Ita/repo', 'docs/a.md', true],
  [path.win32, '/c/Pathbuilder2e Ita/repo', 'C:/Pathbuilder2e Ita/repo/docs/a.md', true],
];
const previousRoot = process.env.CLAUDE_PROJECT_DIR;
try {
  for (const [paths, root, target, inside] of rootCases) {
    process.env.CLAUDE_PROJECT_DIR = root;
    const input = { cwd: root, command: `echo x > "${target}"` };
    const { block } = analyze({ ...input, tool: 'Bash' }, paths);
    const { warn } = analyze({ ...input, tool: 'PowerShell' }, paths);
    const b6 = block.some((msg) => msg.startsWith('B6:') && msg.includes('`docs/a.md`'));
    const w5 = warn.some((msg) => msg.startsWith('W5:') && msg.includes('`docs/a.md`'));
    const ok = inside ? b6 && w5 : !block.length && !warn.length;
    if (!ok) failed++;
    console.log(`${ok ? 'OK  ' : 'FAIL'} [shell-pitfalls] ${root} -> ${target} B6=${b6} W5=${w5}`);
  }
} finally {
  if (previousRoot === undefined) delete process.env.CLAUDE_PROJECT_DIR;
  else process.env.CLAUDE_PROJECT_DIR = previousRoot;
}
for (const [hook, tool, input, expect, why] of cases) {
  const r = run(hook, tool, input);
  const got = r.code === 2 ? 'block' : r.out.includes('additionalContext') ? 'warn' : 'allow';
  const ok = got === expect;
  if (!ok) failed++;
  const label = JSON.stringify(input.command ?? input).replace(/\\n/g, '⏎').slice(0, 70);
  console.log(`${ok ? 'OK  ' : 'FAIL'} [${hook.replace('.cjs', '')}] ${expect.padEnd(5)} ${why} :: ${label}${ok ? '' : `  -> ottenuto ${got} (${r.err || r.out})`}`);
}
const total = cases.length + posixCases.length + rootCases.length;
console.log(`\n${total - failed}/${total} casi ok`);
process.exit(failed ? 1 : 0);
