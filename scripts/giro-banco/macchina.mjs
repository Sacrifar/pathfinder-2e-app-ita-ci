// Un lavoro della CI: esegue i pacchetti assegnati alla sua macchina, pochi processi per volta, ognuno nella sua cartella.
// Non giudica: ogni pacchetto scrive il proprio esito, e il passo finale li pretende tutti, anche quello di un processo morto.
import { spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { matrice, nome } from './matrice.mjs';

const { CERT_PROGRESSO: dir } = process.env;
// PROVA: gli stessi sei pacchetti con un numero diverso di processi
const processi = Number(process.env.PROVA_PROCESSI);
const parti = { comandi: [0, 1, 2, 37, 38, 39], copie: [2, 3, 4, 20, 21, 22], apertura: [0, 1, 2, 3, 4, 5] }[process.env.PROVA_STRATO];
const pacchetti = matrice.filter(j => j.strato === process.env.PROVA_STRATO && parti.includes(j.parte));
if (!dir || !pacchetti?.length) throw new Error('Parametri della macchina non validi');
mkdirSync(dir);

/** Memoria libera più bassa, processo più grande e uso della CPU: dicono se `processi` va ancora bene. Solo su Linux. */
function sorveglia() {
    if (!existsSync('/proc/meminfo')) return () => '';
    const mb = (testo, voce) => Math.round(Number(new RegExp('^' + voce + ':\\s+(\\d+)', 'm').exec(testo)?.[1] ?? 0) / 1024);
    const cpu = () => {
        const v = readFileSync('/proc/stat', 'utf8').split('\n')[0].trim().split(/\s+/).slice(1).map(Number);
        return { ferma: v[3] + v[4], tutto: v.reduce((a, b) => a + b) };
    };
    const inizio = cpu();
    const totale = mb(readFileSync('/proc/meminfo', 'utf8'), 'MemTotal');
    let libera = Infinity, massimo = 0;
    const misura = () => {
        libera = Math.min(libera, mb(readFileSync('/proc/meminfo', 'utf8'), 'MemAvailable'));
        for (const pid of readdirSync('/proc').filter(p => /^\d+$/.test(p))) {
            try { massimo = Math.max(massimo, mb(readFileSync('/proc/' + pid + '/status', 'utf8'), 'VmHWM')); } catch { /* finito nel frattempo */ }
        }
    };
    misura();
    const timer = setInterval(misura, 3000);
    return () => {
        clearInterval(timer);
        misura();
        const fine = cpu();
        const uso = 100 * (1 - (fine.ferma - inizio.ferma) / (fine.tutto - inizio.tutto));
        return `RISORSE ${availableParallelism()} CPU al ${uso.toFixed(0)}%, memoria ${totale} MB, libera al minimo ${libera} MB, processo più grande ${massimo} MB`;
    };
}

const secondi = da => Math.round((Date.now() - da) / 1000) + ' s';
function esegui(job) {
    const id = nome(job), log = join(dir, id + '.log'), inizio = Date.now();
    const fd = openSync(log, 'w');
    console.log(new Date().toISOString() + ' parte ' + id);
    return new Promise(fatto => {
        const figlio = spawn(process.execPath, ['scripts/giro-banco/pacchetto.mjs'], {
            stdio: ['ignore', fd, fd],
            env: { ...process.env, CERT_STRATO: job.strato, CERT_PARTE: String(job.parte), CERT_PARTI: String(job.parti), CERT_PROGRESSO: join(dir, id) },
        });
        let chiuso = false;
        const chiudi = (codice, motivo = '') => {
            if (chiuso) return;
            chiuso = true;
            closeSync(fd);
            console.log('::group::' + id + ' ' + (codice === 0 ? 'verde' : 'ROSSO ' + codice + motivo) + ' in ' + secondi(inizio));
            process.stdout.write(readFileSync(log, 'utf8'));
            console.log('\n::endgroup::');
            fatto(codice === 0);
        };
        figlio.on('error', e => chiudi('non avviato', ' ' + e.message));
        figlio.on('close', (codice, segnale) => chiudi(codice ?? 'interrotto', segnale ? ' da ' + segnale : ''));
    });
}

const inizio = Date.now(), riassumi = sorveglia();
const coda = [...pacchetti], rossi = [];
console.log('Pacchetti: ' + pacchetti.map(nome).join(', '));
await Promise.all(Array.from({ length: processi }, async () => {
    for (let job; (job = coda.shift());) if (!await esegui(job)) rossi.push(nome(job));
}));
console.log(riassumi());
console.log(pacchetti.length + ' pacchetti in ' + secondi(inizio) + ', ' + (rossi.length ? 'ROSSI ' + rossi.join(', ') : 'tutti verdi'));
process.exitCode = Number(rossi.length > 0);
