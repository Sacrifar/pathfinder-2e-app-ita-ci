import { spawnSync } from 'node:child_process';
import { closeSync, mkdirSync, openSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileDelPacchetto, gruppi } from './matrice.mjs';
import { revisione } from './revisione.mjs';
import { nomeAvanzamento, nomeVoci } from '../../src/certificazione/progresso.ts';

const { CERT_PROGRESSO: dir, CERT_STRATO: strato } = process.env;
const parte = Number(process.env.CERT_PARTE);
const parti = Number(process.env.CERT_PARTI);
const gruppo = gruppi[strato];
if (!gruppo || !dir || !Number.isInteger(parte) || parti !== gruppo.parti || parte < 0 || parte >= parti)
    throw new Error('Parametri del pacchetto non validi');

// Una cartella nuova evita di includere avanzamenti di un tentativo precedente.
mkdirSync(dir);
const errori = [];
const origine = revisione(errori);
const file = fileDelPacchetto({ strato, parte });
const esito = { ...origine, strato, parte, parti, codice: null, strati: [], fileSuperati: [] };
const browser = strato === 'browser';
if (strato === 'salvataggio') process.env.CERT_BROWSER = dir;
if (browser) {
    // Il copione contiene HEAD (pubblico). L'esito che lo accompagna identifica anche punta privata e run.
    try {
        const sorgente = JSON.parse(readFileSync(join(process.env.CERT_BROWSER, 'esito.json'), 'utf8'));
        if (sorgente.strato !== 'salvataggio' || sorgente.parte !== parte || sorgente.parti !== parti
            || sorgente.codice !== 0 || Object.entries(origine).some(([k, v]) => sorgente[k] !== v))
            errori.push('Salvataggio non riuscito o estraneo alla parte e al giro');
    } catch (e) {
        errori.push('Salvataggio illeggibile: ' + e.message);
    }
}
for (const f of file) {
    if (!statSync(f, { throwIfNoEntry: false })?.isFile()) errori.push('File richiesto assente ' + f);
}
if (errori.length) {
    for (const errore of errori) console.error(errore);
    writeFileSync(join(dir, 'esito.json'), JSON.stringify({ ...esito, errori }, null, 2));
    process.exit(1);
}

const report = join(dir, 'vitest.json');
const args = browser ? ['scripts/qa/certificazione.mjs'] : [
    'node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.cert.config.ts',
    '--poolOptions.forks.minForks=1', '--poolOptions.forks.maxForks=2', '--disableConsoleIntercept',
    '--reporter=default', '--reporter=json', '--outputFile.json=' + report, ...file];

// L8 scrive su stderr i frammenti da confrontare tra parti nel lavoro finale.
const log = join(dir, 'scelte.log');
const fd = strato === 'scelte' ? openSync(log, 'w') : undefined;
const inizio = Date.now();
const run = spawnSync(process.execPath, args, { stdio: ['ignore', 'inherit', fd ?? 'inherit'] });
if (browser || strato === 'salvataggio') esito.durataMs = Date.now() - inizio;
if (fd !== undefined) closeSync(fd);
if (run.error) console.error(run.error);
esito.codice = run.status ?? 1;
const { fileSuperati, strati } = esito;
if (!browser) {
    try {
        const { testResults } = JSON.parse(readFileSync(report, 'utf8'));
        for (const f of file) {
            const suite = testResults.find(s => resolve(s.name) === resolve(f));
            if (suite?.assertionResults.some(t => t.status === 'passed')) fileSuperati.push(f);
        }
    } catch (e) {
        console.error(e.message);
    }
}
for (const f of file) {
    if (!fileSuperati.includes(f)) console.error('Nessuna prova superata in ' + f);
}
function leggiElenchi(s) {
    const raccolte = JSON.parse(readFileSync(join(dir, nomeVoci(s, parte, parti)), 'utf8'));
    if (raccolte.strato !== s || raccolte.parte !== parte || raccolte.parti !== parti || !Array.isArray(raccolte.elenchi))
        throw new Error('Voci estranee per ' + s);
    return raccolte.elenchi;
}
// Un gruppo senza strati per PG (gli scenari) porta gli elenchi da solo.
const soloElenchi = gruppo.voci && !gruppo.strati.length;
if (soloElenchi) {
    try {
        esito.elenchi = leggiElenchi(strato);
    } catch (e) {
        console.error(e.message);
    }
}
for (const s of gruppo.strati) {
    try {
        const stato = JSON.parse(readFileSync(join(dir, nomeAvanzamento(s, parte, parti)), 'utf8'));
        if (stato.strato !== s || (stato.parte ?? 0) !== parte || (stato.parti ?? 1) !== parti)
            throw new Error('Avanzamento estraneo per ' + s);
        const { eseguiti, fatti, totali, scarti } = stato;
        const esitoStrato = { strato: s, eseguiti, fatti, totali, scarti };
        if (gruppo.voci) esitoStrato.elenchi = leggiElenchi(s);
        strati.push(esitoStrato);
    } catch (e) {
        console.error(e.message);
    }
}
writeFileSync(join(dir, 'esito.json'), JSON.stringify(esito, null, 2));
console.log(JSON.stringify(esito));
if (fd !== undefined) process.stderr.write(readFileSync(log));
process.exitCode = esito.codice || Number(strati.length !== gruppo.strati.length || fileSuperati.length !== file.length || Boolean(soloElenchi && !esito.elenchi));
