import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { conMacchina, consistenza, erroriProve, fileDelPacchetto, gruppi, macchine, matrice, nome, riguardaElenco, stratiDelPacchetto } from './matrice.mjs';
import { revisione } from './revisione.mjs';
import { caricaEccezioni, CLASSI_ATTESE, confrontaEccezioni } from '../../src/certificazione/atteso.schema.ts';
import { gestiBrowser } from '../../src/certificazione/banco/gestiBrowser.ts';

/** Un elenco dei rilievi di un PG o di un'altra provenienza, come lo scrive `registroVoci`. */
const elencoValido = e => typeof e?.da === 'string' && CLASSI_ATTESE.includes(e.classe)
    && Array.isArray(e.voci) && e.voci.every(v => typeof v === 'string');

function verifica(piano, artefatti, eccezioni) {
    const errori = [];
    const origine = revisione(errori);
    const righe = [];
    const durateMs = {};
    const valido = Array.isArray(piano) && piano.length === consistenza && piano.length > 0 && new Set(piano).size === piano.length
        && piano.every(id => typeof id === 'string' && id.trim());
    const attesi = valido ? new Set(piano) : null;
    if (!valido) errori.push('Piano assente o non valido, attesi ' + consistenza + ' PG distinti, copertura non verificabile');
    const strati = Object.values(gruppi).flatMap(g => g.strati);
    const risultati = Object.fromEntries(strati.map(s => [s, []]));
    /** Gli elenchi delle parti complete, per gli strati che li scrivono. */
    const rilevate = Object.fromEntries(Object.values(gruppi).filter(g => g.voci).flatMap(g => g.strati).map(s => [s, []]));
    /** I pacchetti di uno strato che trovano la stessa differenza fra il file e prove.json. */
    const diversi = new Map();
    const superate = new Set();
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
        if (a.punta !== origine.punta) errore('punta diversa');
        if (a.giro !== origine.giro) errore('giro diverso');
        if (a.githubSha !== origine.githubSha) errore('GITHUB_SHA diverso');
        if (a.ciBase !== origine.ciBase) errore('CI_BASE diversa');
        if (a.progressoInnestato !== origine.progressoInnestato) errore('innesto diverso di progresso.ts');
        if (a.tentativo !== 1) errore('tentativo ' + a.tentativo + ' non ammesso');
        if (a.strato !== job.strato || a.parte !== job.parte || a.parti !== job.parti) errore('parte errata');
        if (Number.isSafeInteger(a.durataMs) && a.durataMs >= 0) durateMs[id] = a.durataMs;
        if (!Number.isInteger(a.codice)) errore('senza codice di uscita');
        else if (a.codice !== 0) errore('codice ' + a.codice);
        for (const f of fileDelPacchetto(job)) {
            if (!Array.isArray(a.fileSuperati) || !a.fileSuperati.includes(f)) errore('nessuna prova superata in ' + f);
        }
        const mancanze = erroriProve(job, a.prove);
        if (!mancanze.some(m => m.startsWith('elenco delle prove'))) for (const f of fileDelPacchetto(job)) {
            for (const [n, stato] of a.prove[f]) if (stato === 'passed') superate.add(f + ' ' + n);
        }
        // Il pacchetto sa anche cose che qui non si vedono più, come un avanzamento fuori posto.
        const sue = a.mancanze ?? [];
        if (!Array.isArray(sue) || !sue.every(m => typeof m === 'string')) errore('mancanze non valide');
        else mancanze.push(...sue.filter(m => !mancanze.includes(m)));
        for (const m of mancanze) {
            if (!riguardaElenco(m)) errore(m);
            else diversi.set(job.strato + ' ' + m, [...diversi.get(job.strato + ' ' + m) ?? [], { id, m }]);
        }
        const richiesti = stratiDelPacchetto(job);
        if (!Array.isArray(a.strati)) {
            errore('senza esito degli strati');
            continue;
        }
        if (a.strati.length !== richiesti.length) errore('numero di strati errato');
        const altre = gruppi[job.strato].voci;
        /** Chi non porta un elenco, anche vuoto, non dice che cosa ha incontrato: non può passare per chi non ha incontrato niente. */
        const elenchiCompleti = (s, elenchi, provenienze) => {
            if (!(Array.isArray(elenchi) && elenchi.every(elencoValido))) {
                errore(s + ' elenchi dei rilievi assenti o non validi');
                return false;
            }
            const muti = provenienze.filter(da => !elenchi.some(e => e.da === da));
            for (const da of muti) errore(s + ' senza l’elenco dei rilievi di ' + da);
            return !muti.length;
        };
        // Gli scenari non hanno strati per PG: l'elenco dice che la loro prova principale è arrivata in fondo.
        if (altre && !gruppi[job.strato].strati.length) elenchiCompleti(job.strato, a.elenchi, altre);
        const parte = valido ? new Set(piano.filter((_, i) => i % job.parti === job.parte)) : null;
        for (const s of richiesti) {
            const voci = a.strati.filter(v => v?.strato === s);
            if (voci.length !== 1 || !Array.isArray(voci[0].eseguiti)) {
                errore(s + ' strato mancante, doppio o senza esito');
                continue;
            }
            const { eseguiti, fatti, totali, scarti, elenchi } = voci[0];
            if (altre && elenchiCompleti(s, elenchi, [...eseguiti.map(pg => pg?.id), ...altre])) rilevate[s].push(elenchi);
            if ((parte && (!parte.size || totali !== parte.size)) || fatti !== totali || eseguiti.length !== fatti)
                errore(s + ' avanzamento incompleto');
            if (scarti !== 0) errore(s + ' scarti ' + scarti);
            for (const pg of eseguiti) {
                if (typeof pg?.id !== 'string' || !pg.id) {
                    errore(s + ' PG senza identificativo');
                    continue;
                }
                if (attesi && !attesi.has(pg.id)) {
                    errore(s + ' PG inatteso ' + pg?.id);
                    continue;
                }
                if (parte && !parte.has(pg.id)) errore(s + ' PG nella parte sbagliata ' + pg.id);
                if (pg.scarti !== 0) errore(s + ' ' + pg.id + ' scarti ' + pg.scarti);
                risultati[s].push(pg);
            }
        }
    }
    // Una prova nuova o tolta la vedono tutti i pacchetti del file, che elencano anche le prove escluse dal filtro: una riga sola.
    for (const [{ id, m }, ...altri] of diversi.values()) errori.push(id + ' ' + m + (altri.length ? ', e altri ' + altri.length + ' pacchetti' : ''));
    for (const s of strati) {
        const visti = new Set();
        let scarti = 0;
        for (const pg of risultati[s]) {
            if (visti.has(pg.id)) errori.push(s + ' PG doppio ' + pg.id);
            visti.add(pg.id);
            if (Number.isInteger(pg.scarti)) scarti += pg.scarti;
        }
        for (const id of attesi ?? []) if (!visti.has(id)) errori.push(s + ' PG mancante ' + id);
        righe.push(s + ' ' + visti.size + '/' + (attesi?.size ?? '?') + ' PG distinti, scarti ' + scarti);
    }
    // Le voci degli scenari, con i loro casi, le controlla per intero scenari.cert.test.ts, che gira in una parte sola.
    const delGiro = eccezioni.filter(e => !e.voce.startsWith('scenario '));
    for (const [s, ricevute] of Object.entries(rilevate)) {
        // Con una parte in meno il giro è già rosso, e l'unione non dice quali voci sono superate.
        if (ricevute.length !== gruppi[s].parti) continue;
        for (const classe of CLASSI_ATTESE) {
            const viste = ricevute.flat().filter(e => e.classe === classe).flatMap(e => e.voci);
            for (const e of confrontaEccezioni(delGiro, s, classe, viste).superate) errori.push(s + ' eccezione superata ' + e.id);
        }
    }
    const gesti = new Set();
    for (const pg of risultati.salvataggio) {
        if (!Array.isArray(pg.gesti) || !pg.gesti.length || pg.gesti.some(g => !gestiBrowser.includes(g)))
            errori.push('salvataggio comandi assenti o non validi ' + pg.id);
        else for (const g of pg.gesti) gesti.add(g);
    }
    for (const g of gestiBrowser) if (!gesti.has(g)) errori.push('salvataggio comando mancante ' + g);
    return { ...origine, piano, risultati, righe, prove: superate.size, durateMs, errori };
}

/** Salvataggio e browser uno per uno; gli altri pacchetti, che sono quasi duecento, sommati per strato. */
function tempi(durateMs) {
    const secondi = ms => (ms / 1000) + ' s';
    return Object.entries(gruppi).flatMap(([strato]) => {
        const suoi = matrice.filter(job => job.strato === strato && nome(job) in durateMs);
        if (!conMacchina({ strato })) return suoi.map(job => nome(job) + ' esecuzione ' + secondi(durateMs[nome(job)]));
        const ms = suoi.map(job => durateMs[nome(job)]);
        return ms.length ? [strato + ' ' + ms.length + ' processi, in tutto ' + secondi(ms.reduce((a, b) => a + b)) + ', il più lungo ' + secondi(Math.max(...ms))] : [];
    });
}

/** Il log di un pacchetto sta nel lavoro della sua macchina, che la divisione può cambiare da una punta all'altra. */
function doveSono(errori) {
    return macchine.flatMap((pacchetti, i) => pacchetti.map(nome).filter(id => errori.some(e => e.startsWith(id + ' ')))
        .map(id => id + ' è nel lavoro «macchina ' + i + '»'));
}

function confrontoL8(report) {
    if (report?.numPassedTests !== 1 || report.testResults?.length !== 1) return false;
    const suite = report.testResults[0];
    if (typeof suite?.name !== 'string' || resolve(suite.name) !== resolve('src/certificazione/strati/scelte.cert.test.ts')
        || !Array.isArray(suite.assertionResults)) return false;
    const superate = suite.assertionResults.filter(t => t?.status === 'passed');
    return superate.length === 1 && superate[0].title === 'aggrega i valori effettivi di tutte le parti del piano';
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
    // Accanto alle cartelle dei pacchetti ci sono i log dei processi.
    for (const { name: id } of existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter(f => f.isDirectory()) : [])
        artefatti[id] = leggi(join(dir, id, 'esito.json'));
    const piano = leggi(process.env.CERT_PIANO);
    // Il registro del checkout, non della cartella corrente. CERT_ECCEZIONI lo sostituisce nelle prove di questo script.
    const eccezioni = process.env.CERT_ECCEZIONI ? leggi(process.env.CERT_ECCEZIONI) : caricaEccezioni();
    const esito = verifica(piano, artefatti, eccezioni);
    const { errori, righe } = esito;
    if (process.env.CERT_MATRICE !== 'success') errori.push('Matrice non riuscita');
    if (process.env.CERT_SALVATAGGIO !== 'success') errori.push('Salvataggio non riuscito');
    if (process.env.CERT_CHROMIUM !== 'success') errori.push('Browser non riuscito');
    if (process.env.CERT_PREPARAZIONE !== 'success') errori.push('Preparazione o verifica finale fallita');
    // Un filtro -t senza corrispondenze può uscire con 0 anche se salta tutti i test.
    if (!confrontoL8(leggi('l8.json'))) errori.push('Confronto L8 assente o fallito');
    const colore = errori.length ? 'ROSSO' : 'VERDE';
    const testo = ['Banco ' + colore + ' ' + esito.punta + ' tentativo ' + esito.tentativo,
        'GITHUB_SHA ' + esito.githubSha + ' CI_BASE ' + esito.ciBase,
        'progresso.ts ' + (esito.progressoInnestato ? 'innestato' : 'originale'),
        ...righe, esito.prove + ' prove distinte superate', ...tempi(esito.durateMs),
        ...errori, ...doveSono(errori)].join('\n') + '\n';
    console.log(testo);
    writeFileSync('riepilogo.txt', testo);
    writeFileSync('esito.json', JSON.stringify({ colore, ...esito }, null, 2));
    process.exitCode = Number(errori.length > 0);
}
