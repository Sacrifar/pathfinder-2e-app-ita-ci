#!/usr/bin/env node
// PreToolUse hook (Bash): blocks in-place file edits from the shell
// (sed -i, perl -i, awk -i inplace). See AGENTS.md "Gotchas": files are
// edited only with the agent's Edit/Write tools. Read-only uses
// (sed -n, awk '{print}', grep, npm, git) pass through.
let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let command = '';
  try {
    command = String(JSON.parse(raw)?.tool_input?.command ?? '');
  } catch {
    process.exit(0);
  }
  // Split on shell separators (quote-aware: text inside quotes, e.g. a lesson
  // line written with printf, is not a command) so each simple command is
  // checked on its own. Heredoc bodies are skipped. `bash -c "..."`, `sh -c`
  // and `eval` payloads are checked too.
  const { splitSimple, tokenize } = require('./shell-pitfalls.cjs');
  const expand = (cmd) =>
    splitSimple(cmd).flatMap((part) => {
      const t = tokenize(part);
      const w = (t[0] || '').replace(/^.*[\\/]/, '');
      if (/^(bash|sh|zsh|eval)(\.exe)?$/.test(w)) {
        const payload = t.slice(1).filter((x) => !/^-[a-z]+$/.test(x)).join(' ');
        return [part, ...expand(payload)];
      }
      return [part];
    });
  const parts = expand(command);
  const hit = parts.find((part) => {
    // The tool must be the command word (optionally after xargs / $( / `),
    // so "grep -i sed file" is not a match.
    const p = part.trim().replace(/^(.*(\$\(|`)|xargs(\s+-\S+)*\s+)/, '');
    if (/^sed\s/.test(p) && /\s(-[a-zA-Z]*i[a-zA-Z]*(\.\S*)?|--in-place(=\S*)?)(\s|$)/.test(p)) return true;
    if (/^perl\s/.test(p) && /\s-[a-zA-Z0-9]*i[a-zA-Z0-9.]*(\s|$)/.test(p)) return true;
    if (/^g?awk\s/.test(p) && /\s(-i\s+inplace|--include[= ]inplace)/.test(p)) return true;
    return false;
  });
  if (hit) {
    process.stderr.write(
      'Bloccato: modifica di file dalla shell (sed -i / perl -i / awk -i inplace). ' +
        'In questo repo i file si modificano solo con Edit/Write (AGENTS.md, Gotchas).\n',
    );
    process.exit(2);
  }
  process.exit(0);
});
