// Caricamento di Playwright e configurazione comune del kit QA (vedi docs/QA-PLAYBOOK.md).
// Il repo NON ha la dipendenza `playwright`: la si installa in una cartella esterna (scratchpad).
// Ordine di risoluzione:
//   1. `import('playwright')` risolto dalla cartella dello script (se il kit è stato copiato accanto a un node_modules);
//   2. cartella esterna indicata da QA_PLAYWRIGHT_DIR (quella dove hai fatto `npm i playwright@1.64.1`).
// Variabili d'ambiente (tutte opzionali):
//   QA_PORT            porta del dev server Vite (default 5181; una porta propria per sessione)
//   QA_PLAYWRIGHT_DIR  cartella che contiene node_modules/playwright
//   QA_CHROMIUM_EXE    percorso di chrome.exe; default: il `chromium-*` piu' recente nella cache di Playwright, se esiste
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch (err) {
    const dir = process.env.QA_PLAYWRIGHT_DIR;
    if (!dir) {
      throw new Error(
        "Playwright non trovato. Installalo FUORI dal repo (cartella nello scratchpad: `npm i playwright@1.64.1`) " +
        "e lancia lo script con QA_PLAYWRIGHT_DIR=<quella cartella>. Dettagli: docs/QA-PLAYBOOK.md. (" + err.message + ')'
      );
    }
    const req = createRequire(path.join(path.resolve(dir), 'noop.js'));
    const mod = await import(pathToFileURL(req.resolve('playwright')).href);
    return mod.chromium ? mod : mod.default;
  }
}

export const { chromium } = await loadPlaywright();
export const PORT = process.env.QA_PORT || '5181';
export const BASE = `http://localhost:${PORT}`;

// Chromium piu' recente nella cache di Playwright (`chromium-<build>`), senza numeri fissi: la versione cambia a ogni
// `playwright install`. Salta le cartelle senza chrome.exe (installazione incompleta, `chromium_headless_shell-*` non
// corrisponde al pattern). undefined = nessuna: si usa il Chromium predefinito di Playwright.
export function findChromium(cacheDir) {
  let names;
  try { names = fs.readdirSync(cacheDir); } catch { return undefined; }
  const builds = names
    .map((n) => /^chromium-(\d+)$/.exec(n))
    .filter(Boolean)
    .sort((a, b) => Number(b[1]) - Number(a[1]));
  for (const [dirName] of builds) {
    for (const sub of ['chrome-win64', 'chrome-win']) {
      const p = path.join(cacheDir, dirName, sub, 'chrome.exe');
      if (fs.existsSync(p)) return p;
    }
  }
  return undefined;
}

function defaultChromium() {
  if (process.env.QA_CHROMIUM_EXE) return process.env.QA_CHROMIUM_EXE;
  const local = process.env.LOCALAPPDATA;
  if (!local) return undefined;
  return findChromium(path.join(local, 'ms-playwright'));
}
// undefined = Chromium predefinito di Playwright
export const CHROMIUM_EXE = defaultChromium();
