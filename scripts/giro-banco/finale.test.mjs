import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { gruppi, matrice, nome } from './matrice.mjs';

const piano = Array.from({ length: 57 }, (_, i) => 'pg-' + i);
const punta = 'a'.repeat(40);

test('il pacchetto salva il codice anche se Vitest non arriva al primo PG', () => {
    // Nella cartella vuota il processo Node termina con errore prima di caricare Vitest.
    const cwd = mkdtempSync(join(tmpdir(), 'giro-banco-'));
    try {
        const run = spawnSync(process.execPath, [fileURLToPath(new URL('./pacchetto.mjs', import.meta.url))], {
            cwd, encoding: 'utf8',
            env: { ...process.env, CERT_PUNTA: punta, CERT_STRATO: 'scheda',
                CERT_PARTE: '1', CERT_PARTI: '2', CERT_PROGRESSO: 'avanzamento' },
        });
        assert.equal(run.status, 1);
        assert.deepEqual(JSON.parse(readFileSync(join(cwd, 'avanzamento', 'esito.json'), 'utf8')),
            { punta, strato: 'scheda', parte: 1, parti: 2, codice: 1, strati: [] });
    } finally {
        rmSync(cwd, { recursive: true, force: true });
    }
});

function prova(modifica = () => {}, l8 = 1) {
    const artefatti = {};
    for (const job of matrice) {
        const { strato, parte, parti } = job;
        const eseguiti = piano.filter((_, i) => i % parti === parte).map(id => ({ id, scarti: 0 }));
        const strati = gruppi[strato].strati.map(s => ({
            strato: s, eseguiti: structuredClone(eseguiti), scarti: 0, fatti: eseguiti.length, totali: eseguiti.length,
        }));
        artefatti[nome(job)] = { ...job, punta, codice: 0, strati };
    }
    const a = artefatti['parte-comandi-0'];
    modifica(artefatti, a, a.strati[1]);
    const cwd = mkdtempSync(join(tmpdir(), 'giro-banco-'));
    try {
        writeFileSync(join(cwd, 'piano.json'), JSON.stringify(piano));
        writeFileSync(join(cwd, 'l8.json'), JSON.stringify({ numPassedTests: l8 }));
        for (const [id, dati] of Object.entries(artefatti)) {
            const dir = join(cwd, 'pacchetti', id);
            mkdirSync(dir, { recursive: true });
            if (dati) writeFileSync(join(dir, 'esito.json'), JSON.stringify(dati));
        }
        const run = spawnSync(process.execPath, [fileURLToPath(new URL('./finale.mjs', import.meta.url))], {
            cwd, encoding: 'utf8',
            env: { ...process.env, CERT_PUNTA: punta, CERT_PIANO: 'piano.json',
                CERT_MATRICE: 'success', CERT_PREPARAZIONE: 'success' },
        });
        const esito = JSON.parse(readFileSync(join(cwd, 'esito.json'), 'utf8'));
        const atteso = esito.errori.length ? 'ROSSO' : 'VERDE';
        assert.equal(run.status, Number(atteso === 'ROSSO'), run.stderr);
        assert.equal(esito.colore, atteso);
        assert.ok(readFileSync(join(cwd, 'riepilogo.txt'), 'utf8').includes(atteso));
        return esito;
    } finally {
        rmSync(cwd, { recursive: true, force: true });
    }
}

test('verde solo con tutti i PG su ciascuno dei sette strati', () => {
    const esito = prova();
    assert.deepEqual(esito.errori, []);
    assert.equal(esito.righe.length, 7);
    for (const r of esito.righe) assert.match(r, /57\/57/);
});

test('rosso anche se Vitest esce con zero senza eseguire il confronto L8', () => {
    assert.match(prova(undefined, 0).errori.join(), /Confronto L8/);
});

for (const [motivo, cambia] of [
    ['pacchetto mancante', a => { delete a['parte-scheda-1']; }],
    ['senza esito', a => { a['parte-scheda-1'] = null; }],
    ['PG mancante pg-0', (a, b, s) => s.eseguiti.shift()],
    ['PG doppio pg-13', (a, b, s) => { s.eseguiti[0].id = 'pg-13'; }],
    ['PG inatteso', (a, b, s) => { s.eseguiti[0].id = 'estraneo'; }],
    ['codice 1', (a, b) => { b.codice = 1; }],
    ['senza codice', (a, b) => { delete b.codice; }],
    ['punta', (a, b) => { b.punta = 'altra'; }],
    ['parte errata', (a, b) => { b.parte++; }],
    ['strato mancante', (a, b) => b.strati.pop()],
    ['scarti', (a, b, s) => { s.eseguiti[0].scarti = s.scarti = 1; }],
    ['parte sbagliata', (a, b, s) => {
        s.eseguiti[0].id = 'pg-1';
        a['parte-comandi-1'].strati[1].eseguiti[0].id = 'pg-0';
    }],
    ['pacchetto inatteso', (a, b) => { a.copia = b; }],
]) {
    test('rosso — ' + motivo, () => {
        const { errori } = prova(cambia);
        assert.ok(errori.some(e => e.includes(motivo)), errori.join('\n'));
    });
}
