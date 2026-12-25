// Archiviazione/controllo di docs/HANDOFF.md. Uso:
//   npm run handoff:archivia [-- --file <percorso>]   sposta le righe del Diario oltre la quindicesima in docs/handoff/diario/<fase>.md
//   npm run handoff:check    [-- --file <percorso>]   exit 1 se il formato non rispetta i limiti (vedi «Archivio» in HANDOFF.md)
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { archiviaFile, controllaHandoff } from './handoff-archivia-lib.mjs';

const root = resolve(fileURLToPath(import.meta.url), '..', '..');
const argv = process.argv.slice(2);
const i = argv.indexOf('--file');
const file = i >= 0 ? resolve(argv[i + 1]) : resolve(root, 'docs', 'HANDOFF.md');

if (argv.includes('--check')) {
  const problemi = controllaHandoff(readFileSync(file, 'utf8'));
  if (problemi.length) {
    console.error(`HANDOFF non conforme (${file}):`);
    for (const p of problemi) console.error(`- ${p}`);
    process.exit(1);
  }
  console.log('HANDOFF conforme.');
} else {
  const { moved, diarioPath } = archiviaFile(file);
  console.log(moved ? `Spostate ${moved} righe del Diario in ${diarioPath}.` : 'Diario nei limiti: niente da spostare.');
}
