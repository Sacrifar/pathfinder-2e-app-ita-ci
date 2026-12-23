// Impronta di tutto ciò da cui nasce la build di QA, per `--riusa-build`: la build si riusa solo se l'impronta è la stessa di
// quando è stata fatta. Nel dubbio cambia (e si ricostruisce): conta tutto il repo tranne i documenti.
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// docs/ non entra nella build, ed è dove `--aggiorna`/`--abbassa` riscrivono gli elenchi noti; .claude/ ha gli altri worktree
const FUORI = [':(exclude)docs', ':(exclude).claude', ':(exclude)*.md'];
// Ignorati da git ma letti dalla build
const IGNORATI = ['src/data/generated'];

export function improntaBuild(root) {
  // stderr in pipe: gli avvisi di git (fine riga) non sporcano l'uscita del QA, e un errore vero resta nell'eccezione
  const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 512 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  const hash = crypto.createHash('sha1');
  const aggiungi = (etichetta, dato) => { hash.update(`\0${etichetta}\0`); hash.update(dato); };
  const file = (relativo) => {
    let contenuto;
    try { contenuto = fs.readFileSync(path.join(root, relativo)); } catch (e) { if (e.code !== 'ENOENT' && e.code !== 'EISDIR') throw e; contenuto = 'assente'; }
    aggiungi(relativo, contenuto);
  };
  const elenco = (buffer) => buffer.toString('utf8').split('\0').filter(Boolean);

  aggiungi('indice', git('ls-files', '-s', '-z', '--', '.', ...FUORI));
  // modificati o cancellati rispetto all'indice, e nuovi non ancora aggiunti: conta il contenuto che la build leggerebbe
  for (const f of elenco(git('diff', '--name-only', '-z', '--', '.', ...FUORI))) file(f);
  for (const f of elenco(git('ls-files', '-o', '--exclude-standard', '-z', '--', '.', ...FUORI))) file(f);
  const tutto = (cartella) => { // con le sottocartelle: i pezzi delle creature stanno in generated/creatures/
    const dir = path.join(root, cartella);
    if (!fs.existsSync(dir)) return;
    for (const voce of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (voce.isDirectory()) tutto(`${cartella}/${voce.name}`); else file(`${cartella}/${voce.name}`);
    }
  };
  for (const cartella of IGNORATI) tutto(cartella);
  for (const nome of fs.readdirSync(root).filter((n) => n === '.env' || n.startsWith('.env.')).sort()) file(nome);
  for (const nome of Object.keys(process.env).filter((n) => n.startsWith('VITE_')).sort()) aggiungi(nome, String(process.env[nome]));
  return hash.digest('hex');
}
