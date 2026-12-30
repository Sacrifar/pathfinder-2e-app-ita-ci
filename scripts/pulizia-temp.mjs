// `npm run pulizia:temp`: profili di Chromium sotto Temp/claude fermi da 6 ore e cache di vitest in Temp ferme da 24 ore, rimasti da
// giri interrotti. Senza opzioni ELENCA soltanto (numero e peso); toglie solo con `npm run pulizia:temp -- --esegui`.
// `--dettagli`: una riga per cartella. Regole e protezioni: pulizia-temp-lib.mjs.
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { ORE_CACHE, ORE_PROFILO, elimina, trova } from './pulizia-temp-lib.mjs';

const args = process.argv.slice(2);
const ignote = args.filter((a) => a !== '--esegui' && a !== '--dettagli');
if (ignote.length) {
  console.error(`Opzioni sconosciute: ${ignote.join(' ')}\nUso: npm run pulizia:temp [-- --dettagli] [--esegui]`);
  process.exit(2);
}
const esegui = args.includes('--esegui');
const temp = process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, 'Temp') : os.tmpdir();

/** Processi vivi con riga di comando e avvio; null se il sistema non risponde. */
function leggiProcessi() {
  const opzioni = { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true, timeout: 60000 };
  try {
    if (process.platform !== 'win32') {
      return execFileSync('ps', ['-eo', 'etimes=,args='], opzioni).split('\n').map((r) => /^\s*(\d+)\s+(.*)$/.exec(r)).filter(Boolean)
        .map(([, secondi, comando]) => ({ comando, avvio: Date.now() - Number(secondi) * 1000 }));
    }
    const script = '[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-CimInstance Win32_Process -ErrorAction Stop | ForEach-Object { '
      + "[pscustomobject]@{ comando = [string]$_.CommandLine; avvio = $(if ($_.CreationDate) { ([DateTimeOffset]$_.CreationDate).ToUnixTimeMilliseconds() } else { 0 }) } } | ConvertTo-Json -Compress";
    const processi = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { ...opzioni, stdio: ['ignore', 'pipe', 'ignore'] }));
    return Array.isArray(processi) && processi.length ? processi : null;
  } catch { return null; }
}

const processi = leggiProcessi();
if (!processi) {
  console.error('Elenco dei processi non disponibile: non si può sapere che cosa è in uso' + (esegui ? ', non tolgo niente.' : '.'));
  process.exit(1);
}
const contesto = () => ({ adesso: Date.now(), processi });
const gb = (byte) => `${(byte / 1024 ** 3).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} GB`;
const somma = (voci) => `${voci.length} (${gb(voci.reduce((t, v) => t + v.byte, 0))})`;

const voci = trova(temp, contesto());
for (const [tipo, titolo] of [['profilo', `Profili di Chromium in ${path.join(temp, 'claude')} (fermi da almeno ${ORE_PROFILO} ore)`], ['cache', `Cache di vitest in ${temp} (ferme da almeno ${ORE_CACHE} ore)`]]) {
  const sue = voci.filter((v) => v.tipo === tipo);
  console.log(`${titolo}\n  da togliere: ${somma(sue.filter((v) => !v.motivo))}`);
  for (const motivo of new Set(sue.map((v) => v.motivo).filter(Boolean))) console.log(`  lasciate, ${motivo}: ${somma(sue.filter((v) => v.motivo === motivo))}`);
  if (args.includes('--dettagli')) for (const v of sue) console.log(`    ${v.motivo ?? 'da togliere'} | ${gb(v.byte)} | ${v.ultima ? new Date(v.ultima).toLocaleString('it-IT') : '—'} | ${v.dir}`);
}

const daTogliere = voci.filter((v) => !v.motivo);
if (!esegui) {
  if (daTogliere.length) console.log(`Solo elenco, niente è stato tolto. Per togliere ${somma(daTogliere)}: npm run pulizia:temp -- --esegui`);
} else {
  // Un browser può essersi aperto durante la misura: i processi si rileggono prima di togliere
  const aggiornati = daTogliere.length ? leggiProcessi() : processi;
  const esiti = daTogliere.map((v) => ({ ...v, errore: aggiornati ? elimina(temp, v, { adesso: Date.now(), processi: aggiornati }) : 'elenco dei processi non disponibile' }));
  console.log(`Tolte: ${somma(esiti.filter((v) => !v.errore))}`);
  for (const v of esiti.filter((x) => x.errore)) console.error(`  non tolta (${v.errore}): ${v.dir}`);
  if (esiti.some((v) => v.errore)) process.exitCode = 1;
}
