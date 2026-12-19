#!/usr/bin/env node
// PostToolUse hook (Edit / Write / MultiEdit): dopo una modifica a docs/HANDOFF.md sposta le righe del Diario
// oltre la quindicesima in docs/handoff/diario/<fase>.md e poi controlla il formato (scripts/handoff-archivia-lib.mjs).
// Non blocca mai l'edit: se l'archiviazione sposta righe o il controllo trova problemi, li restituisce all'agente
// come contesto aggiuntivo (additionalContext).
const path = require('path');
const { pathToFileURL } = require('url');
const fs = require('fs');

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', async () => {
  let filePath = '';
  try {
    const input = JSON.parse(raw)?.tool_input ?? {};
    filePath = String(input.file_path ?? '');
  } catch {
    process.exit(0);
  }
  if (!/(^|\/)docs\/handoff\.md$/i.test(filePath.replace(/\\/g, '/'))) process.exit(0);
  if (!fs.existsSync(filePath)) process.exit(0);

  const messaggi = [];
  try {
    const lib = await import(pathToFileURL(path.resolve(__dirname, '..', '..', 'scripts', 'handoff-archivia-lib.mjs')).href);
    const { moved, diarioPath } = lib.archiviaFile(filePath);
    if (moved) {
      messaggi.push(`Il Diario di HANDOFF aveva più di ${lib.MAX_DIARIO} righe: ne ho spostate ${moved} in ${diarioPath} (testo invariato).`);
    }
    const problemi = lib.controllaHandoff(fs.readFileSync(filePath, 'utf8'));
    if (problemi.length) {
      messaggi.push('docs/HANDOFF.md non rispetta il formato fisso (npm run handoff:check):\n' + problemi.map((p) => `- ${p}`).join('\n'));
    }
  } catch (e) {
    messaggi.push(`Hook handoff-archivia: errore (${e && e.message ? e.message : e}). Esegui «npm run handoff:archivia» e «npm run handoff:check» a mano.`);
  }
  if (messaggi.length) {
    process.stdout.write(
      JSON.stringify({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: messaggi.join('\n') } }),
    );
  }
  process.exit(0);
});
