// Profili di Chromium usa e getta del kit QA: pesano 100-250 MB l'uno e si eliminano sempre alla chiusura del contesto, anche se la
// prova fallisce. Ciò che resta da una chiusura saltata (eccezione fuori da un `finally`, `process.exit()`, Ctrl+C) si toglie
// all'uscita del processo. Un processo ucciso dall'esterno (taskkill /F) resta fuori: per quello c'è `npm run pulizia:temp`.
import fs from 'node:fs';
import path from 'node:path';

const daTogliere = new Set();
const dormi = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

function allUscita() {
  for (const dir of daTogliere) {
    // Chromium appena chiuso può tenere i file ancora per un momento (EBUSY/EPERM su Windows)
    for (let i = 0; i < 10; i++) {
      try { fs.rmSync(dir, { recursive: true, force: true }); daTogliere.delete(dir); break; } catch { dormi(200); }
    }
    if (daTogliere.has(dir)) console.error(`Profilo di Chromium non eliminato: ${dir}`);
  }
}

/** Cartella del profilo `nome` dentro `base`. Mai `base` stessa né fuori: il profilo si elimina per intero. */
export function cartellaProfilo(base, nome) {
  const dir = path.resolve(base, nome);
  const dentro = path.relative(path.resolve(base), dir);
  if (!dentro || dentro.split(path.sep)[0] === '..' || path.isAbsolute(dentro)) throw new Error(`il profilo «${nome}» deve essere una sottocartella di ${base}`);
  return dir;
}

export async function eliminaProfilo(dir) {
  try {
    await fs.promises.rm(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 150 });
    daTogliere.delete(dir);
  } catch { /* ci riprova allUscita, che lo dice se non riesce */ }
}

/**
 * Apre un contesto persistente con `apri()` sul profilo `dir`. `nuovo`: parte da un profilo vuoto. `tieni`: il profilo resta alla
 * chiusura (serve a uno script successivo); altrimenti si elimina dopo `ctx.close()`, chiunque lo chiami.
 */
export async function apriConProfilo(dir, apri, { nuovo = false, tieni = !nuovo } = {}) {
  if (nuovo) fs.rmSync(dir, { recursive: true, force: true });
  if (tieni) return apri();
  daTogliere.add(dir);
  let ctx;
  try { ctx = await apri(); } catch (e) { await eliminaProfilo(dir); throw e; } finally {
    // Sempre in coda, dopo il gestore di Playwright che all'uscita uccide Chromium: prima i file sarebbero ancora aperti
    process.removeListener('exit', allUscita);
    process.on('exit', allUscita);
  }
  const chiudi = ctx.close.bind(ctx);
  ctx.close = async (...args) => { try { return await chiudi(...args); } finally { await eliminaProfilo(dir); } };
  return ctx;
}
