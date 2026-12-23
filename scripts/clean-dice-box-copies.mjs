// Postinstall di root: rimuove le copie doppie che il postinstall di @3d-dice/dice-box (copyAssets.js) ricrea in public/assets.
// dice-box copia i propri asset in public/assets/ammo e public/assets/themes; l'app usa solo public/assets/dice-box/{ammo,themes} (SF-L13),
// e check-dist-assets.mjs fallisce se in dist finiscono due copie. Rimuove SOLO quelle due cartelle, mai public/assets/dice-box.
// Funziona su Windows e Linux (fs.rmSync). Uso: node scripts/clean-dice-box-copies.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TARGETS = ['public/assets/ammo', 'public/assets/themes'];

let removed = 0;
for (const rel of TARGETS) {
  const full = path.join(ROOT, ...rel.split('/'));
  if (!fs.existsSync(full)) continue;
  try {
    fs.rmSync(full, { recursive: true, force: true });
    console.log(`clean-dice-box-copies: rimosso ${rel}`);
    removed += 1;
  } catch (err) {
    console.error(`clean-dice-box-copies: impossibile rimuovere ${rel}: ${err instanceof Error ? err.message : String(err)}`);
  }
}
if (removed === 0) console.log('clean-dice-box-copies: nessuna copia doppia da rimuovere');
