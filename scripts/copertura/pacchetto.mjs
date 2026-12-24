// Una parte della misura di copertura in CI: stesse parti e stessi argomenti di scripts/ci-matrice, con vitest.copertura.config.ts.
import { spawn } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { argomenti, config, lavori } from '../ci-matrice/matrice.mjs';

const { GITHUB_SHA: sha, GITHUB_RUN_ATTEMPT: tentativo, CI_ID: id } = process.env;
const lavoro = lavori.find(l => l.id === id && !l.piano);
if (!lavoro || tentativo !== '1') throw new Error('Pacchetto o tentativo non valido');
mkdirSync('risultati');
mkdirSync('grezzi');

const args = argomenti(lavoro, '').map(a => a === config[lavoro.gruppo] ? 'vitest.copertura.config.ts' : a);
const env = { ...process.env, COPERTURA_GRUPPO: lavoro.gruppo, COPERTURA_GREZZI: resolve('grezzi'),
    COPERTURA_PARTE: resolve('risultati/parte.json'), COPERTURA_TUTTI: id === 'isolati' ? '1' : '' };
console.log('vitest', ...args);

// Memoria: minimo disponibile sul runner e picco del singolo processo node (solo Linux, /proc).
const memoria = { totaleMB: 0, minimoDisponibileMB: Infinity, piccoProcessoMB: 0 };
const kB = (testo, campo) => Number(testo.match(new RegExp('^' + campo + ':\\s+(\\d+) kB', 'm'))?.[1] ?? 0) / 1024;
function campiona() {
    const m = readFileSync('/proc/meminfo', 'utf8');
    memoria.totaleMB = Math.round(kB(m, 'MemTotal'));
    memoria.minimoDisponibileMB = Math.min(memoria.minimoDisponibileMB, Math.round(kB(m, 'MemAvailable')));
    for (const pid of readdirSync('/proc').filter(n => /^\d+$/.test(n))) {
        try {
            const s = readFileSync('/proc/' + pid + '/status', 'utf8');
            if (/^Name:\s+(node|MainThread)/m.test(s)) memoria.piccoProcessoMB = Math.max(memoria.piccoProcessoMB, Math.round(kB(s, 'VmHWM')));
        } catch { /* processo finito nel frattempo */ }
    }
}

const inizio = Date.now();
campiona();
const orologio = setInterval(campiona, 2000);
let codice = 1;
try {
    codice = await new Promise((ok, no) => {
        const p = spawn(process.execPath, ['node_modules/vitest/vitest.mjs', ...args], { stdio: 'inherit', env });
        p.on('error', no);
        p.on('close', c => ok(c ?? 1));
    });
} finally {
    clearInterval(orologio);
    const esito = { id, sha, tentativo, root: process.cwd(), codice, secondi: Math.round((Date.now() - inizio) / 1000), memoria };
    console.log(JSON.stringify(esito));
    writeFileSync('risultati/esito.json', JSON.stringify(esito));
    process.exitCode = codice;
}
