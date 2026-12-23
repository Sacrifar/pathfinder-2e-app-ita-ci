import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DIFETTI, erroriProve, fileDelPacchetto, filtroDelPacchetto, gruppi, matrice, stratiDelPacchetto } from './matrice.mjs';
import { revisione } from './revisione.mjs';
import { nomeAvanzamento, nomeVoci } from '../../src/certificazione/progresso.ts';

const { CERT_PROGRESSO: dir, CERT_STRATO: strato, CERT_PARTE } = process.env;
const parte = CERT_PARTE === DIFETTI ? DIFETTI : Number(CERT_PARTE);
const parti = Number(process.env.CERT_PARTI);
const job = matrice.find(j => j.strato === strato && j.parte === parte && j.parti === parti);
if (!dir || !job) throw new Error('Parametri del pacchetto non validi');
const gruppo = gruppi[strato];

// Una cartella nuova evita di includere avanzamenti di un tentativo precedente.
mkdirSync(dir);
const errori = [];
const origine = revisione(errori);
const file = fileDelPacchetto(job);
const richiesti = stratiDelPacchetto(job);
const esito = { ...origine, strato, parte, parti, codice: null, strati: [], fileSuperati: [], prove: {} };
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
const filtro = filtroDelPacchetto(job);
const args = browser ? ['scripts/qa/certificazione.mjs'] : [
    'node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.cert.config.ts',
    // Un file, un processo: il secondo serve solo al supporto, che non deve condividere lo stato con il file principale.
    '--poolOptions.forks.minForks=1', '--poolOptions.forks.maxForks=2', '--disableConsoleIntercept',
    '--reporter=default', '--reporter=json', '--outputFile.json=' + report, ...filtro ? ['-t', filtro] : [], ...file];

// L8 scrive su stderr i frammenti da confrontare tra parti nel lavoro finale.
const log = join(dir, 'scelte.log');
const fd = strato === 'scelte' ? openSync(log, 'w') : undefined;
const inizio = Date.now();
// Il pacchetto dei difetti non ha un indice suo: per le prove è la parte 0.
const indice = parte === DIFETTI ? 0 : parte;
const run = spawnSync(process.execPath, args, { stdio: ['ignore', 'inherit', fd ?? 'inherit'], env: { ...process.env, CERT_PARTE: String(indice) } });
esito.durataMs = Date.now() - inizio;
if (fd !== undefined) closeSync(fd);
if (run.error) console.error(run.error);
esito.codice = run.status ?? 1;
const { fileSuperati, strati, prove } = esito;
if (!browser) {
    try {
        const { testResults } = JSON.parse(readFileSync(report, 'utf8'));
        for (const f of file) {
            const suite = testResults.find(s => resolve(s.name) === resolve(f));
            if (suite?.assertionResults.some(t => t.status === 'passed')) fileSuperati.push(f);
            if (suite) prove[f] = suite.assertionResults.map(t => [t.fullName, t.status]);
        }
    } catch (e) {
        console.error(e.message);
    }
}
for (const f of file) {
    if (!fileSuperati.includes(f)) console.error('Nessuna prova superata in ' + f);
}
const mancanze = erroriProve(job, prove);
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
for (const s of richiesti) {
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
// Una prova sui PG che matrice.mjs non dichiara finirebbe qui, sui soli PG della parte 0, e sembrerebbe eseguita su tutti.
if (parte === DIFETTI) for (const s of gruppo.strati) {
    const f = join(dir, nomeAvanzamento(s, indice, parti));
    if (existsSync(f) && JSON.parse(readFileSync(f, 'utf8')).eseguiti.length) mancanze.push('prova sui PG non dichiarata in matrice.mjs per ' + s);
}
if (strato === 'oggetti' && parte === 3) process.kill(process.pid, 'SIGKILL'); // PROVA DEL ROSSO, da non unire
if (mancanze.length) esito.mancanze = mancanze;
for (const m of mancanze) console.error(m);
writeFileSync(join(dir, 'esito.json'), JSON.stringify(esito, null, 2));
console.log(JSON.stringify({ ...esito, prove: undefined }));
if (fd !== undefined) process.stderr.write(readFileSync(log));
process.exitCode = esito.codice || Number(strati.length !== richiesti.length || fileSuperati.length !== file.length
    || mancanze.length > 0 || Boolean(soloElenchi && !esito.elenchi));
