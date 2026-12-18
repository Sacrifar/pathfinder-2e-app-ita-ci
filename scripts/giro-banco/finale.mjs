import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gruppi, matrice, nome } from './matrice.mjs';

function verifica(piano, punta, artefatti) {
    const errori = [];
    const righe = [];
    const attesi = new Set(piano);
    if (!piano.length || attesi.size !== piano.length || piano.some(id => typeof id !== 'string' || !id))
        errori.push('Piano vuoto, duplicato o non valido');
    if (!punta) errori.push('Punta assente');
    const strati = Object.values(gruppi).flatMap(g => g.strati);
    const risultati = Object.fromEntries(strati.map(s => [s, []]));
    for (const id of Object.keys(artefatti)) {
        if (!matrice.some(job => nome(job) === id)) errori.push(id + ' pacchetto inatteso');
    }
    for (const job of matrice) {
        const id = nome(job);
        const a = artefatti[id];
        const errore = motivo => errori.push(id + ' ' + motivo);
        if (!a) {
            errore(Object.hasOwn(artefatti, id) ? 'senza esito' : 'pacchetto mancante');
            continue;
        }
        if (a.punta !== punta) errore('punta diversa');
        if (a.strato !== job.strato || a.parte !== job.parte || a.parti !== job.parti) errore('parte errata');
        if (!Number.isInteger(a.codice)) errore('senza codice di uscita');
        else if (a.codice !== 0) errore('codice ' + a.codice);
        const richiesti = gruppi[job.strato].strati;
        if (!Array.isArray(a.strati)) {
            errore('senza esito degli strati');
            continue;
        }
        if (a.strati.length !== richiesti.length) errore('numero di strati errato');
        const parte = new Set(piano.filter((_, i) => i % job.parti === job.parte));
        for (const s of richiesti) {
            const voci = a.strati.filter(v => v?.strato === s);
            if (voci.length !== 1 || !Array.isArray(voci[0].eseguiti)) {
                errore(s + ' strato mancante, doppio o senza esito');
                continue;
            }
            const { eseguiti, fatti, totali, scarti } = voci[0];
            if (!parte.size || totali !== parte.size || fatti !== totali || eseguiti.length !== fatti)
                errore(s + ' avanzamento incompleto');
            if (scarti !== 0) errore(s + ' scarti ' + scarti);
            for (const pg of eseguiti) {
                if (!attesi.has(pg?.id)) {
                    errore(s + ' PG inatteso ' + pg?.id);
                    continue;
                }
                if (!parte.has(pg.id)) errore(s + ' PG nella parte sbagliata ' + pg.id);
                if (pg.scarti !== 0) errore(s + ' ' + pg.id + ' scarti ' + pg.scarti);
                risultati[s].push(pg);
            }
        }
    }
    for (const s of strati) {
        const visti = new Set();
        let scarti = 0;
        for (const pg of risultati[s]) {
            if (visti.has(pg.id)) errori.push(s + ' PG doppio ' + pg.id);
            visti.add(pg.id);
            if (Number.isInteger(pg.scarti)) scarti += pg.scarti;
        }
        for (const id of piano) if (!visti.has(id)) errori.push(s + ' PG mancante ' + id);
        righe.push(s + ' ' + visti.size + '/' + piano.length + ' PG distinti, scarti ' + scarti);
    }
    return { punta, piano, risultati, righe, errori };
}

function leggi(file) {
    try {
        return JSON.parse(readFileSync(file, 'utf8'));
    } catch (e) {
        console.error(e.message);
        return null;
    }
}

if (import.meta.main) {
    const dir = 'pacchetti';
    const artefatti = {};
    for (const id of existsSync(dir) ? readdirSync(dir) : [])
        artefatti[id] = leggi(join(dir, id, 'esito.json'));
    const piano = leggi(process.env.CERT_PIANO);
    const esito = verifica(Array.isArray(piano) ? piano : [], process.env.CERT_PUNTA, artefatti);
    const { errori, righe } = esito;
    if (process.env.CERT_MATRICE !== 'success') errori.push('Matrice non riuscita');
    if (process.env.CERT_PREPARAZIONE !== 'success') errori.push('Preparazione o verifica finale fallita');
    // Un filtro -t senza corrispondenze può uscire con 0 anche se salta tutti i test.
    if (leggi('l8.json')?.numPassedTests !== 1) errori.push('Confronto L8 assente o fallito');
    const colore = errori.length ? 'ROSSO' : 'VERDE';
    const testo = ['Banco ' + colore + ' ' + esito.punta, ...righe, ...errori].join('\n') + '\n';
    console.log(testo);
    writeFileSync('riepilogo.txt', testo);
    writeFileSync('esito.json', JSON.stringify({ colore, ...esito }, null, 2));
    process.exitCode = Number(errori.length > 0);
}
