#!/usr/bin/env node
// PreToolUse hook (Edit / Write / NotebookEdit): blocks edits to the raw
// FoundryVTT data under src/data/pf2e/. That folder is replaced wholesale on
// data updates; corrections go through src/data/errataSystem.ts and items
// missing from Foundry go in src/data/custom-items/ (AGENTS.md).
// The data-update procedure itself replaces files from the shell, so it is
// not affected.
let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let filePath = '';
  try {
    const input = JSON.parse(raw)?.tool_input ?? {};
    filePath = String(input.file_path ?? input.notebook_path ?? '');
  } catch {
    process.exit(0);
  }
  const normalized = filePath.replace(/\\/g, '/').toLowerCase();
  if (/(^|\/)src\/data\/pf2e\//.test(normalized)) {
    process.stderr.write(
      'Bloccato: i JSON in src/data/pf2e/ non si modificano a mano (vengono sostituiti a ogni aggiornamento dei dati). ' +
        'Correzioni: src/data/errataSystem.ts. Oggetti mancanti: src/data/custom-items/.\n',
    );
    process.exit(2);
  }
  process.exit(0);
});
