#!/usr/bin/env node
// PreToolUse hook (Grep / Glob): avviso non bloccante. Nei transcript le
// ricerche su `src` o sulla radice del repo senza escludere src/data/pf2e
// (migliaia di JSON Foundry) sono andate in timeout 104 volte in 71 sessioni
// ("Ripgrep search timed out after 20 seconds").
// Avvisa quando: path = src / radice del repo / assente, e il glob non
// esclude `pf2e` e non c'e' un tipo file; per Glob quando il pattern inizia
// con `**` su quei percorsi. Non blocca mai.
const path = require('path');

function analyze({ tool, input, cwd, projectDir }) {
  const p = String(input?.path ?? '').trim();
  const root = path.resolve(projectDir || cwd || process.cwd());
  const norm = (x) => path.resolve(cwd || root, x).replace(/[\\/]+$/, '').toLowerCase();
  const isBroad =
    !p || norm(p) === root.replace(/[\\/]+$/, '').toLowerCase() || norm(p) === path.join(root, 'src').toLowerCase();
  if (!isBroad) return null;
  if (tool === 'Grep') {
    const glob = String(input?.glob ?? '');
    const type = String(input?.type ?? '');
    const excludesData = /!.*pf2e|!.*data\/\*\*/.test(glob);
    const narrow = /(^|[\\/*])(utils|components|services|hooks|styles|i18n|pages)[\\/]/.test(glob);
    if (excludesData || type || narrow) return null;
    return 'Grep su `src` (o radice) senza escludere src/data/pf2e va spesso in timeout dopo 20 s: restringi il path (es. src/utils, src/components), oppure aggiungi glob "!**/pf2e/**" o type "ts"/"tsx".';
  }
  if (tool === 'Glob') {
    const pat = String(input?.pattern ?? '');
    if (/^\*\*\/\*\.json$|^\*\*\/\*$/.test(pat) || /^\*\*\/\*\.(json|ts|tsx|css)$/.test(pat)) {
      return 'Glob `**/*.<ext>` su `src` (o radice) tocca anche src/data/pf2e e va spesso in timeout: restringi il path o il pattern (es. src/utils/**/*.ts).';
    }
  }
  return null;
}

module.exports = { analyze };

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
    const msg = analyze({
      tool: input?.tool_name,
      input: input?.tool_input,
      cwd: input?.cwd,
      projectDir: process.env.CLAUDE_PROJECT_DIR,
    });
    if (msg) {
      process.stdout.write(
        JSON.stringify({
          hookSpecificOutput: { hookEventName: 'PreToolUse', additionalContext: `Avviso (docs/LEZIONI-AGENTI.md): ${msg}` },
        }),
      );
    }
    process.exit(0);
  });
}
