// Unisce le parti della misura di copertura, le confronta con un giro verde della CI normale e scrive il riepilogo.
// Rosso se manca una parte, se il rapporto di una parte è vuoto, a zero o più corto di quanto la parte dichiara, se i file contati non sono
// quelli del repo, se le prove non sono quelle della CI normale o se una prova è rossa.
import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import libCoverage from 'istanbul-lib-coverage';
import { lavori } from '../ci-matrice/matrice.mjs';
import { area, daContare } from './aree.mjs';
import { confronta, controllaParte, elencaProve } from './confronto.mjs';

const { GITHUB_SHA: sha } = process.env;
const errori = [];
const parti = lavori.filter(l => !l.piano);
const leggi = (...p) => JSON.parse(readFileSync(join(...p), 'utf8'));

const prove = { qui: {}, normali: {} };
const mappe = { senzaAudit: libCoverage.createCoverageMap({}), totale: libCoverage.createCoverageMap({}) };
const tempi = [];
const conteggi = [];
let istruzioni = {};
let piuVersioni = new Set();
let radice;
for (const { id, gruppo } of parti) {
    try {
        const dir = join('pacchetti', 'copertura-' + id);
        const esito = leggi(dir, 'esito.json');
        if (esito.id !== id || esito.sha !== sha || esito.tentativo !== '1') errori.push(id + ': esito di un altro giro');
        if (esito.codice !== 0) errori.push(id + ': codice di uscita ' + esito.codice);
        radice = esito.root;
        tempi.push(esito);
        (prove.qui[gruppo] ??= []).push(...elencaProve(leggi(dir, 'vitest.json'), esito.root));
        const parte = leggi(dir, 'parte.json');
        const copertura = leggi(dir, 'copertura', 'copertura.json');
        errori.push(...controllaParte(id, parte, copertura));
        conteggi.push(id + ': ' + parte.file + ' file, ' + parte.eseguite + ' istruzioni eseguite, ' + parte.senzaContatori?.length + ' moduli strumentati su '
            + parte.trasformati + ' senza contatori');
        if (parte.istruzioni) istruzioni = parte.istruzioni;
        for (const f of parte.piuVersioni) piuVersioni.add(f);
        mappe.totale.merge(structuredClone(copertura));
        if (gruppo !== 'audit') mappe.senzaAudit.merge(copertura);
    } catch (e) {
        errori.push(id + ': parte mancante o illeggibile (' + e.message + ')');
    }
    try {
        const dir = join('riferimento', 'ci-' + id);
        (prove.normali[gruppo] ??= []).push(...elencaProve(leggi(dir, 'vitest.json'), leggi(dir, 'esito.json').root));
    } catch (e) {
        errori.push(id + ': riferimento della CI normale mancante (' + e.message + ')');
    }
}

const confronti = Object.keys(prove.normali).map(g => confronta(g, prove.qui[g] ?? [], prove.normali[g]));
for (const c of confronti) {
    if (c.mancanti.length) errori.push(c.gruppo + ': ' + c.mancanti.length + ' prove in meno della CI normale, es. ' + c.mancanti.slice(0, 5).join(' | '));
    if (c.inattese.length) errori.push(c.gruppo + ': ' + c.inattese.length + ' prove assenti nella CI normale, es. ' + c.inattese.slice(0, 5).join(' | '));
    for (const r of c.rosse) errori.push('ROSSA' + (r.tempoScaduto ? ' (tempo scaduto)' : '') + ': ' + r.prova + ' — ' + r.errore);
}

const corto = p => relative(radice, p).replaceAll('\\', '/');
const presenti = new Set(mappe.totale.files().map(corto));
const senzaIstruzioni = Object.keys(istruzioni).filter(f => !presenti.has(f));
if (!Object.keys(istruzioni).length) errori.push('elenco completo dei file assente: i file mai importati non sono contati');
for (const f of senzaIstruzioni) if (istruzioni[f]) errori.push(f + ': ha istruzioni ma manca dal rapporto');
for (const f of presenti) if (!(f in istruzioni)) errori.push(f + ': fuori dall\'elenco completo');
// L'elenco completo viene da una parte sola: si controlla sui file del repo, che con la misura non c'entrano.
const attesi = execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', 'src'], { encoding: 'utf8', maxBuffer: 1e9 }).split('\n').filter(daContare);
for (const f of attesi) if (!(f in istruzioni)) errori.push(f + ': nel repo ma non contato');
for (const f of Object.keys(istruzioni)) if (!attesi.includes(f)) errori.push(f + ': contato ma non fra i file attesi del repo');

const intervalli = righe => {
    const r = [];
    for (const n of righe.map(Number).sort((a, b) => a - b)) {
        if (r.length && r.at(-1)[1] === n - 1) r.at(-1)[1] = n;
        else r.push([n, n]);
    }
    return r;
};
function misura(fc) {
    const { lines, branches, functions } = fc.toSummary().data;
    return { righe: [lines.covered, lines.total], rami: [branches.covered, branches.total], funzioni: [functions.covered, functions.total] };
}
const file = {};
for (const p of mappe.totale.files().sort()) {
    const fc = mappe.totale.fileCoverageFor(p);
    const scoperte = fc.getUncoveredLines().map(Number);
    file[corto(p)] = {
        totale: misura(fc),
        senzaAudit: mappe.senzaAudit.files().includes(p) ? misura(mappe.senzaAudit.fileCoverageFor(p)) : null,
        funzioniScoperte: Object.entries(fc.fnMap).filter(([k]) => fc.f[k] === 0).map(([, { name, loc }]) => ({
            nome: name, da: loc.start.line, a: loc.end.line, righe: scoperte.filter(n => n >= loc.start.line && n <= loc.end.line).length })),
        righeScoperte: intervalli(scoperte),
        ramiScoperti: Object.entries(fc.branchMap).flatMap(([k, r]) => fc.b[k].flatMap((n, i) =>
            n ? [] : [(r.locations[i]?.start?.line ?? r.loc.start.line) + ':' + r.type])),
    };
}

const aree = {};
for (const [f, v] of Object.entries(file)) for (const nome of [area(f), 'TOTALE']) {
    const a = aree[nome] ??= { file: 0, totale: {}, senzaAudit: {} };
    a.file++;
    for (const vista of ['totale', 'senzaAudit']) for (const m of ['righe', 'rami', 'funzioni']) {
        const [c, t] = v[vista]?.[m] ?? [0, v.totale[m][1]];
        const x = a[vista][m] ??= [0, 0];
        x[0] += c;
        x[1] += t;
    }
}

const perc = ([c, t]) => (t ? (100 * c / t).toFixed(1) : '-') + '% (' + c + '/' + t + ')';
const ordine = ['utils', 'components', 'data', 'hooks', 'services', 'resto', 'TOTALE'].filter(a => aree[a]);
const riepilogo = [
    '## Copertura ' + (errori.length ? 'ROSSO' : 'VERDE'), sha,
    '| Area | File | Righe | Rami | Funzioni | Righe senza audit | Rami senza audit |\n|---|---|---|---|---|---|---|\n' + ordine.map(a => {
        const { file: n, totale: t, senzaAudit: s } = aree[a];
        return '| ' + [a, n, perc(t.righe), perc(t.rami), perc(t.funzioni), perc(s.righe), perc(s.rami)].join(' | ') + ' |';
    }).join('\n'),
    ...confronti.map(c => c.gruppo + ': ' + c.eseguite + ' prove eseguite, ' + c.normali + ' nella CI normale, ' + c.rosse.length + ' rosse, '
        + c.saltate + ' saltate (' + c.saltateNormali + '), ' + c.lente.length + ' oltre il limite normale'),
    ...tempi.map(t => t.id + ': ' + t.secondi + ' s, memoria minima libera ' + t.memoria.minimoDisponibileMB + ' MB su ' + t.memoria.totaleMB
        + ', picco di un processo ' + t.memoria.piccoProcessoMB + ' MB'),
    ...conteggi,
    'File da contare nel repo: ' + attesi.length + ', contati: ' + Object.keys(istruzioni).length,
    'File senza istruzioni (solo tipi o riesportazioni): ' + senzaIstruzioni.length + '. File con più versioni trasformate: ' + piuVersioni.size,
    ...errori,
].join('\n\n');
console.log(riepilogo);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, riepilogo + '\n');
mkdirSync('esito', { recursive: true });
writeFileSync('esito/riepilogo.txt', riepilogo + '\n');
writeFileSync('esito/copertura.json', JSON.stringify({ sha, errori, aree, confronti, tempi, senzaIstruzioni, piuVersioni: [...piuVersioni], file }));
if (errori.length) process.exitCode = 1;
