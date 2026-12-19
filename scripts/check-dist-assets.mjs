// Controlli sugli asset statici di dist/ (SF-L7, SF-L13): niente copie duplicate di asset che il service worker precacherebbe piu' volte.
// 1. ammo.wasm: UNA sola copia, quella che dice-box (physics worker) carica davvero: `${origin}${assetPath}ammo/ammo.wasm.wasm`
//    con assetPath '/assets/dice-box/' (GlobalDiceDisplay.tsx) => dist/assets/dice-box/ammo/ammo.wasm.wasm.
// 2. temi dice-box: UNA sola cartella, quella che dice-box carica davvero: `${origin}${assetPath}themes/<tema>/` => dist/assets/dice-box/themes/.
//    Qualunque altra cartella `themes` in dist (es. assets/themes, assets/dice-box/assets/themes) e' una copia inutile.
// 3. generale: nessuna coppia di file con lo stesso contenuto (sha256, file da 256 byte in su) in percorsi diversi, salvo voci in ALLOWED_DUPLICATES.
// Uso: node scripts/check-dist-assets.mjs [cartella-dist]   (default: dist). Raccoglie tutti i problemi, li stampa ed esce 1.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.resolve(ROOT, process.argv[2] ?? 'dist');
const EXPECTED_AMMO = 'assets/dice-box/ammo/ammo.wasm.wasm';
const EXPECTED_THEMES_DIR = 'assets/dice-box/themes';
const MIN_DUP_BYTES = 256;
// Duplicati voluti (percorso relativo a dist, uno per gruppo: basta che il gruppo contenga una di queste voci). Ogni voce deve avere un motivo.
const ALLOWED_DUPLICATES = [];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}
const rel = (full) => path.relative(distDir, full).split(path.sep).join('/');

if (!fs.existsSync(distDir)) {
  console.error(`check-dist-assets: ${distDir} non esiste (lancia prima npm run build)`);
  process.exit(1);
}

const files = walk(distDir);
const problems = [];

// 1. ammo
const ammo = files.filter((f) => /ammo.*\.wasm$/i.test(path.basename(f))).map(rel);
console.log(`check-dist-assets: ammo ${ammo.length} copia/e: ${ammo.join(', ') || '(nessuna)'}`);
if (ammo.length !== 1 || ammo[0] !== EXPECTED_AMMO) problems.push(`ammo: atteso esattamente 1 file, ${EXPECTED_AMMO}`);

// 2. temi: una sola cartella `themes` (con i file del tema), quella attesa
const themeDirs = new Set();
for (const f of files) {
  const parts = rel(f).split('/');
  const i = parts.indexOf('themes');
  if (i >= 0 && i < parts.length - 1) themeDirs.add(parts.slice(0, i + 1).join('/'));
}
console.log(`check-dist-assets: cartelle temi: ${[...themeDirs].join(', ') || '(nessuna)'}`);
if (themeDirs.size !== 1 || !themeDirs.has(EXPECTED_THEMES_DIR)) {
  problems.push(`temi: attesa esattamente 1 cartella, ${EXPECTED_THEMES_DIR} (trovate: ${[...themeDirs].join(', ') || 'nessuna'})`);
}

// 3. duplicati per contenuto
const byHash = new Map();
for (const f of files) {
  const size = fs.statSync(f).size;
  if (size < MIN_DUP_BYTES) continue;
  const hash = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  if (!byHash.has(hash)) byHash.set(hash, []);
  byHash.get(hash).push({ path: rel(f), size });
}
let dupGroups = 0;
for (const group of byHash.values()) {
  if (group.length < 2) continue;
  if (group.some((g) => ALLOWED_DUPLICATES.includes(g.path))) continue;
  dupGroups += 1;
  problems.push(`duplicato (${group[0].size} byte): ${group.map((g) => g.path).join(' | ')}`);
}
console.log(`check-dist-assets: ${files.length} file, ${dupGroups} gruppi di duplicati`);

if (problems.length) {
  for (const p of problems) console.error(`check-dist-assets: ${p}`);
  process.exit(1);
}
