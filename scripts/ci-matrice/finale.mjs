import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { config, lavori, separati } from './matrice.mjs';

const errori = [];
const righe = [];
const { GITHUB_SHA: sha, GITHUB_RUN_ATTEMPT: tentativo, GITHUB_WORKFLOW: workflow } = process.env;
const needs = JSON.parse(process.env.CI_NEEDS);
const seme = needs.piano?.outputs?.seme;
if (tentativo !== '1') errori.push('tentativo ' + tentativo + ' non ammesso');
if (!/^[a-f0-9]{40}$/.test(sha)) errori.push('SHA non valido');
if (workflow === 'Nightly') {
    if (!/^\d+$/.test(seme)) errori.push('seme mancante o non valido');
    righe.push('Seme della suite mescolata: ' + seme);
} else if (workflow !== 'CI' || seme) errori.push('workflow o seme inatteso');
for (const nome of new Set(['piano', 'prove', 'verifica', ...Object.keys(needs)])) {
    if (needs[nome]?.result !== 'success') errori.push(nome + ': ' + (needs[nome]?.result ?? 'assente'));
}

const cartelle = existsSync('pacchetti') ? readdirSync('pacchetti') : [];
for (const dir of cartelle)
    if (!lavori.some(l => 'ci-' + l.id === dir)) errori.push('artefatto inatteso: ' + dir);

function leggi(id, nome) {
    const path = join('pacchetti', 'ci-' + id, nome);
    try { return JSON.parse(readFileSync(path, 'utf8')); }
    catch { throw new Error(nome + ' mancante o illeggibile'); }
}

function importaReport(id, root, eseguiti, raccolta) {
    const v = leggi(id, 'vitest.json');
    if (v.success !== true || v.numFailedTests !== 0 || v.numFailedTestSuites !== 0)
        errori.push(id + ' report rosso');
    const contatori = { passed: 0, failed: 0, skipped: 0, todo: 0 };
    let suite = 0, suiteTodo = 0;
    let pianoCompleto = true;
    for (const f of v.testResults) {
        const file = relative(root, f.name).replaceAll('\\', '/');
        if (f.status !== 'passed') errori.push(id + ' file rosso: ' + file);
        if (eseguiti.has(file)) errori.push(id + ' ' + file + ' doppio');
        if (separati[id] ? file !== separati[id] : Object.values(separati).includes(file))
            errori.push(id + ' pacchetto errato per ' + file);
        const piano = raccolta.get(file);
        if (piano) {
            suite += piano.suite;
            suiteTodo += piano.suiteTodo;
        } else pianoCompleto = false;
        const prove = [];
        for (const [i, a] of f.assertionResults.entries()) {
            const { status, ancestorTitles, title } = a ?? {};
            // I totali di Vitest includono anche le asserzioni con titoli illeggibili.
            if (!Object.hasOwn(contatori, status)) errori.push(file + ' stato ' + status);
            else contatori[status]++;
            if (!Array.isArray(ancestorTitles) || !ancestorTitles.every(t => typeof t === 'string')
                || typeof title !== 'string') {
                errori.push(file + ' asserzione ' + (i + 1) + ': ancestorTitles o title non valido');
                continue;
            }
            prove.push([[...ancestorTitles, title], status]);
        }
        if (!prove.some(p => p[1] === 'passed')) errori.push(file + ' senza prove superate');
        eseguiti.set(file, prove);
    }
    if (!v.testResults.length) errori.push(id + ' shard vuoto');
    // Vitest 2.1.9 conta sia le suite ancora in esecuzione sia i describe.todo come pending.
    const { numTotalTestSuites: totale, numPassedTestSuites: verdi,
        numPendingTestSuites: pendenti, numFailedTestSuites: rosse } = v;
    if (![totale, verdi, pendenti, rosse].every(n => Number.isSafeInteger(n) && n >= 0)
        || totale !== verdi + pendenti + rosse) errori.push(id + ' contatori suite incoerenti');
    if (pianoCompleto && (totale !== suite || pendenti !== suiteTodo)) errori.push(id + ' suite incomplete');
    const { passed, failed, skipped, todo } = contatori;
    if (v.numTotalTests !== passed + failed + skipped + todo || v.numPassedTests !== passed || v.numFailedTests !== failed
        || v.numPendingTests !== skipped || v.numTodoTests !== todo) errori.push(id + ' contatori incoerenti');
}

// Preserva la molteplicità dei titoli uguali, anche nei test parametrizzati.
const chiavi = prove => JSON.stringify(prove.map(p => JSON.stringify(p)).sort());
function provaValida(p) {
    return Array.isArray(p) && Array.isArray(p[0]) && p[0].length > 0
        && p[0].every(t => typeof t === 'string') && ['passed', 'skipped', 'todo'].includes(p[1]);
}
function conta(mappa, stato) {
    let totale = 0;
    for (const prove of mappa.values()) totale += prove.filter(p => p[1] === stato).length;
    return totale;
}

const tutti = new Set();
for (const gruppo of Object.keys(config)) {
    const raccolta = new Map();
    const eseguiti = new Map();
    let elenco;
    let elenchiDiscordi = false;
    let pianoValido = true;
    // Prima i piani: un report può includere file da entrambe le metà della raccolta.
    const parti = lavori.filter(l => l.gruppo === gruppo);
    for (const { id, piano } of [...parti.filter(l => l.piano), ...parti.filter(l => !l.piano)]) {
        try {
            const a = leggi(id, 'esito.json');
            if (a.id !== id) errori.push(id + ' identificativo errato');
            if (a.sha !== sha) errori.push(id + ' SHA diverso');
            if (a.tentativo !== '1') errori.push(id + ' tentativo non ammesso');
            if (a.seme !== (seme ?? '')) errori.push(id + ' seme diverso');
            if (a.codice !== 0) errori.push(id + ' codice ' + a.codice);
            if (!piano) {
                importaReport(id, a.root ?? process.cwd(), eseguiti, raccolta);
                continue;
            }
            if (!Array.isArray(a.file) || !a.file.length || new Set(a.file).size !== a.file.length
                || !a.file.every(f => typeof f === 'string' && f)) {
                errori.push(id + ' elenco vuoto o doppio');
                pianoValido = false;
            } else if (elenco && chiavi(elenco) !== chiavi(a.file)) {
                errori.push(id + ' elenco diverso');
                elenchiDiscordi = true;
            } else elenco = a.file;
            if (!Array.isArray(a.raccolta) || !a.raccolta.length) throw new Error('raccolta vuota');
            for (const voce of a.raccolta) {
                const { file, prove, suite, suiteTodo } = voce ?? {};
                if (raccolta.has(file)) {
                    errori.push(id + ' raccolta ' + file + ' doppio');
                    pianoValido = false;
                    continue;
                }
                if (typeof file !== 'string' || !file || !Array.isArray(prove) || !prove.length || !prove.every(provaValida)
                    || !Number.isSafeInteger(suite) || suite < 1
                    || !Number.isSafeInteger(suiteTodo) || suiteTodo < 0 || suiteTodo > suite) {
                    errori.push(id + ' ' + file + ' senza prove o suite valide');
                    pianoValido = false;
                    continue;
                }
                raccolta.set(file, voce);
            }
        } catch (e) {
            errori.push(id + ' ' + e.message);
            if (piano) pianoValido = false;
        }
    }
    const file = elenco && !elenchiDiscordi ? new Set(elenco) : undefined;
    const attesi = new Map([...raccolta].map(([f, voce]) => [f, voce.prove]));
    if (file) for (const f of attesi.keys()) {
        if (!file.has(f)) {
            errori.push('raccolta ' + f + ' fuori elenco');
            pianoValido = false;
        }
    }
    if (!file || file.size !== attesi.size) pianoValido = false;
    for (const f of file ?? attesi.keys()) {
        if (tutti.has(f)) errori.push(f + ' doppio fra configurazioni');
        tutti.add(f);
        if (!attesi.has(f)) errori.push('raccolta ' + f + ' mancante');
        if (!eseguiti.has(f)) errori.push(f + ' mancante');
        else if (attesi.has(f) && chiavi(attesi.get(f)) !== chiavi(eseguiti.get(f))) errori.push(f + ' prove diverse');
    }
    if (file) for (const f of eseguiti.keys()) if (!file.has(f)) errori.push(f + ' inatteso');
    const passati = conta(eseguiti, 'passed');
    if (!passati) errori.push(gruppo + ' senza prove superate');
    righe.push(gruppo + ': ' + eseguiti.size + '/' + (file?.size ?? '?') + ' file, ' + passati + '/'
        + (pianoValido ? conta(attesi, 'passed') : '?') + ' prove superate, ' + conta(eseguiti, 'failed')
        + ' fallite, ' + conta(eseguiti, 'skipped') + ' saltate, ' + conta(eseguiti, 'todo') + ' todo'
        + (pianoValido ? '' : ' (copertura non verificabile)'));
}

const riepilogo = ['## ' + workflow + ' ' + (errori.length ? 'ROSSO' : 'VERDE'), sha, ...righe, ...errori].join('\n\n');
console.log(riepilogo);
appendFileSync(process.env.GITHUB_STEP_SUMMARY, riepilogo + '\n');
if (errori.length) process.exitCode = 1;
