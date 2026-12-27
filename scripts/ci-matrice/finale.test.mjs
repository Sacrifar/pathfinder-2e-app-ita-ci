import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { load } from 'js-yaml';
import { lavori, scegliSeme, argomenti } from './matrice.mjs';

const sha = 'a'.repeat(40);
const seme = '42';
const cartella = resolve('scripts/ci-matrice');
const k9 = 'src/audit/k9Invariants.audit.test.ts';
const k10 = 'src/audit/k10Matrix.audit.test.ts';

function esempio() {
    const needs = {
        piano: { result: 'success', outputs: { seme } },
        prove: { result: 'success' }, verifica: { result: 'success' },
    };
    const dati = {};
    for (const { id, gruppo, piano } of lavori) {
        const file = id === 'k9' ? k9 : id === 'k10' ? k10 : 'src/' + id + '.test.ts';
        const esito = { id, sha, tentativo: '1', seme, codice: 0 };
        dati[id] = { esito };
        if (piano) continue;
        const prove = [[['gruppo', 'prima'], 'passed'], [['seconda'], 'passed'], [['terza'], 'skipped']];
        const piani = lavori.filter(l => l.piano && l.gruppo === gruppo);
        for (const p of piani) (dati[p.id].esito.file ??= []).push(file);
        const indice = Object.keys(dati).length % piani.length;
        (dati[piani[indice].id].esito.raccolta ??= []).push({ file, prove, suite: 2, suiteTodo: 0 });
        dati[id].vitest = {
            success: true, numTotalTests: 3, numPassedTests: 2, numFailedTests: 0, numFailedTestSuites: 0,
            numTotalTestSuites: 2, numPassedTestSuites: 2, numPendingTestSuites: 0,
            numPendingTests: 1, numTodoTests: 0,
            testResults: [{ name: file, status: 'passed',
                assertionResults: prove.map(([titoli, status]) => ({
                    fullName: titoli.join(' '), status, title: titoli.at(-1), ancestorTitles: titoli.slice(0, -1),
                })) }],
        };
    }
    return { dati, needs, tentativo: '1' };
}

function esegui(t, { dati, needs, tentativo }, workflow = 'Nightly', scaricato) {
    const cwd = mkdtempSync(join(tmpdir(), 'ci-matrice-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    for (const [id, contenuto] of Object.entries(dati)) {
        const dir = join(cwd, 'pacchetti', scaricato ? '' : 'ci-' + id);
        mkdirSync(dir, { recursive: true });
        for (const [nome, valore] of Object.entries(contenuto))
            writeFileSync(join(dir, nome + '.json'), JSON.stringify(valore));
    }
    scaricato?.(cwd);
    const r = spawnSync(process.execPath, [join(cartella, 'finale.mjs')], {
        cwd, encoding: 'utf8', env: { ...process.env, GITHUB_RUN_ATTEMPT: tentativo,
            GITHUB_SHA: sha, GITHUB_WORKFLOW: workflow, CI_NEEDS: JSON.stringify(needs),
            GITHUB_STEP_SUMMARY: join(cwd, 'riepilogo.md') },
    });
    const riepilogo = readFileSync(join(cwd, 'riepilogo.md'), 'utf8');
    if (workflow === 'Nightly') assert.match(riepilogo, /Seme.*42/);
    return { ...r, riepilogo };
}

test('CI senza seme, percorsi assoluti del runner e output vuoto omesso da Actions', t => {
    const x = esempio();
    delete x.needs.piano.outputs.seme;
    for (const { esito, vitest } of Object.values(x.dati)) {
        esito.seme = '';
        esito.root = resolve('checkout');
        if (vitest) for (const f of vitest.testResults) f.name = join(esito.root, f.name);
    }
    const r = esegui(t, x, 'CI');
    assert.equal(r.status, 0, r.stderr + r.stdout);
    assert.match(r.riepilogo, /CI VERDE/);
    assert.doesNotMatch(r.riepilogo, /Seme/);
});

test('verde con skip dichiarati, K9 e K10 inclusi una volta e seme nel riepilogo', t => {
    const r = esegui(t, esempio());
    assert.equal(r.status, 0, r.stderr + r.stdout);
    assert.match(r.riepilogo, /VERDE/);
    assert.match(r.riepilogo, /suite.*4\/4 file.*8\/8.*4 saltat/);
    assert.match(r.riepilogo, /audit.*6\/6 file.*12\/12.*6 saltat/);
});

function raccoltaAudit(x, nome) {
    return x.dati['piano-audit'].esito.raccolta.find(f => f.file === nome);
}

test('una suite todo dichiarata giustifica una suite pendente', t => {
    const x = esempio();
    const piano = raccoltaAudit(x, k9);
    piano.suite++;
    piano.suiteTodo++;
    x.dati.k9.vitest.numTotalTestSuites++;
    x.dati.k9.vitest.numPendingTestSuites++;
    const r = esegui(t, x);
    assert.equal(r.status, 0, r.stdout);
});

function esempioConDueFileNelloShard() {
    const x = esempio();
    const v = x.dati['suite-1'].vitest;
    const altro = structuredClone(v.testResults[0]);
    altro.name = 'src/altro.test.ts';
    v.testResults.push(altro);
    for (const id of ['piano-suite-1', 'piano-suite-2']) x.dati[id].esito.file.push(altro.name);
    const { raccolta } = x.dati['piano-suite-1'].esito;
    raccolta.push({ ...raccolta[0], file: altro.name });
    Object.assign(v, { numTotalTests: 6, numPassedTests: 4, numPendingTests: 2,
        numTotalTestSuites: 4, numPassedTestSuites: 4 });
    return x;
}

test('uno shard con una prova fallita conserva anche il file verde successivo', t => {
    const x = esempioConDueFileNelloShard();
    const v = x.dati['suite-1'].vitest;
    v.testResults[0].assertionResults[0].status = 'failed';
    v.testResults[0].status = 'failed';
    Object.assign(v, { success: false, numPassedTests: 3, numFailedTests: 1,
        numPassedTestSuites: 2, numFailedTestSuites: 2 });
    const r = esegui(t, x);
    assert.equal(r.status, 1);
    assert.match(r.riepilogo, /suite: 5\/5 file, 9\/10 prove superate.*1 fallit/);
    assert.doesNotMatch(r.riepilogo, /mancante|incoerenti/);
});

test('ancestorTitles assente conserva le altre prove e il file successivo dello shard', t => {
    const x = esempioConDueFileNelloShard();
    delete x.dati['suite-1'].vitest.testResults[0].assertionResults[0].ancestorTitles;
    const r = esegui(t, x);
    assert.equal(r.status, 1);
    assert.match(r.riepilogo, /suite: 5\/5 file, 9\/10 prove superate.*5 saltate/);
    assert.match(r.riepilogo, /suite-1\.test\.ts.*asserzione 1.*ancestorTitles/);
    assert.doesNotMatch(r.riepilogo, /mancante|incoerenti/);
});

test('senza piano conserva i risultati senza inventare file inattesi', t => {
    const x = esempio();
    delete x.dati['piano-audit'];
    const r = esegui(t, x);
    assert.equal(r.status, 1);
    assert.match(r.riepilogo, /audit: 6\/\? file, 12\/\? prove superate.*copertura non verificabile/);
    assert.doesNotMatch(r.riepilogo, /inatteso/);
});

test('una raccolta vuota lascia leggibili le prove successive e il totale dei file', t => {
    const x = esempio();
    x.dati['piano-audit'].esito.raccolta[0].prove = [];
    x.dati.k10.vitest.testResults[0].assertionResults.pop();
    const r = esegui(t, x);
    assert.equal(r.status, 1);
    assert.match(r.riepilogo, /audit: 6\/6 file, 12\/\? prove superate.*copertura non verificabile/);
    assert.match(r.riepilogo, /k10Matrix.*prove diverse/);
    assert.doesNotMatch(r.riepilogo, /k9Invariants.*mancante/);
});

test('una voce malformata non impedisce di stampare il riepilogo', t => {
    const x = esempio();
    x.dati['piano-audit'].esito.raccolta[0].prove = [null];
    const r = esegui(t, x);
    assert.equal(r.status, 1);
    assert.match(r.riepilogo, /audit: 6\/6 file, 12\/\? prove superate.*copertura non verificabile/);
});

for (const [caso, cambia, motivo] of [
    ['suite ancora in esecuzione con asserzioni verdi', x => {
        x.dati.k9.vitest.numPendingTestSuites++;
        x.dati.k9.vitest.numPassedTestSuites--;
    }, /k9.*suite incomplete/],
    ['totale suite incoerente', x => x.dati.k9.vitest.numPassedTestSuites++, /k9.*contatori/],
    ['suite omessa dal totale', x => {
        x.dati.k9.vitest.numTotalTestSuites--;
        x.dati.k9.vitest.numPassedTestSuites--;
    }, /k9.*suite incomplete/],
    ['asserzione mai eseguita', x => x.dati.k9.vitest.testResults[0].assertionResults[0].status = 'pending', /k9Invariants.*pending/],
    ...[k9, k10, 'src/audit-1.test.ts'].map(file => [file + ' interamente saltato nel piano e nel report', x => {
        const v = Object.values(x.dati).find(d => d.vitest?.testResults[0].name === file).vitest;
        for (const p of raccoltaAudit(x, file).prove) p[1] = 'skipped';
        for (const a of v.testResults[0].assertionResults) a.status = 'skipped';
        v.numPassedTests = 0;
        v.numPendingTests = 3;
    }, new RegExp(file + ' senza prove superate')]),
    ['gerarchie diverse con lo stesso nome concatenato', x => {
        const prove = raccoltaAudit(x, k9).prove;
        prove[0][0] = ['A B', 'C'];
        prove[1][0] = ['A', 'B C'];
        for (const i of [0, 1]) {
            Object.assign(x.dati.k9.vitest.testResults[0].assertionResults[i],
                { fullName: 'A B C', ancestorTitles: ['A'], title: 'B C' });
        }
    }, /k9Invariants.*prove diverse/],
    ['ancestorTitles stringa con gli stessi caratteri dei gruppi attesi', x => {
        raccoltaAudit(x, k9).prove[0][0] = ['A', 'B', 'C'];
        Object.assign(x.dati.k9.vitest.testResults[0].assertionResults[0],
            { fullName: 'A B C', ancestorTitles: 'AB', title: 'C' });
    }, /k9Invariants.*asserzione 1.*ancestorTitles/],
    ['shard mancante', x => delete x.dati['suite-1'], /suite-1.*mancante/],
    ['piano mancante', x => delete x.dati['piano-audit'], /piano-audit.*mancante/],
    ['report mancante', x => delete x.dati.k9.vitest, /k9.*vitest.json/],
    ['shard rosso', x => x.dati.k10.esito.codice = 7, /k10.*codice/],
    ['esito senza codice', x => delete x.dati.isolati.esito.codice, /isolati.*codice/],
    ['SHA diverso', x => x.dati.k9.esito.sha = 'b'.repeat(40), /k9.*SHA/],
    ['seme diverso', x => x.dati['suite-1'].esito.seme = '2', /suite-1.*seme/],
    ['tentativo 2 con artefatti del primo', x => x.tentativo = '2', /tentativo 2/],
    ['artefatto del tentativo 2', x => x.dati.k10.esito.tentativo = '2', /k10.*tentativo/],
    ['matrice rossa anche con tutti i report verdi', x => x.needs.prove.result = 'failure', /prove.*failure/],
    ['lavoro annullato', x => x.needs.verifica.result = 'cancelled', /verifica.*cancelled/],
    ['lavoro saltato', x => x.needs.piano.result = 'skipped', /piano.*skipped/],
    ['file mancante', x => x.dati['suite-1'].vitest.testResults.pop(), /suite-1.test.ts.*mancante/],
    ['file doppio a totale invariato', x => x.dati['audit-2'].vitest = x.dati['audit-1'].vitest, /audit-1.test.ts.*doppio/],
    ['file omesso già nella raccolta', x => x.dati['piano-audit'].esito.raccolta.pop(), /raccolta.*mancante/],
    ['file inatteso', x => x.dati.isolati.vitest.testResults[0].name = 'src/extra.test.ts', /extra.test.ts.*inatteso/],
    ['K9 scambiato con K10', x => {
        [x.dati.k9.vitest, x.dati.k10.vitest] = [x.dati.k10.vitest, x.dati.k9.vitest];
    }, /k9.*errato/],
    ['test perso con contatori coerenti', x => {
        const v = x.dati['suite-2'].vitest;
        v.testResults[0].assertionResults.shift();
        v.numPassedTests--; v.numTotalTests--;
    }, /suite-2.test.ts.*prove diverse/],
    ['test doppio a totale invariato', x => {
        const prove = x.dati.k9.vitest.testResults[0].assertionResults;
        prove[0] = prove[1];
    }, /k9Invariants.*prove diverse/],
    ['skip nuovo', x => {
        const v = x.dati.isolati.vitest;
        v.testResults[0].assertionResults[0].status = 'skipped';
        v.numPassedTests--; v.numPendingTests++;
    }, /isolati.test.ts.*prove diverse/],
    ['totale JSON errato', x => x.dati.k10.vitest.numTotalTests++, /k10.*contatori/],
    ['report rosso con codice zero', x => x.dati.k9.vitest.success = false, /k9.*rosso/],
]) {
    test('rosso per ' + caso, t => {
        const x = esempio();
        cambia(x);
        const r = esegui(t, x);
        assert.equal(r.status, 1, r.stderr + r.stdout);
        assert.match(r.riepilogo, /ROSSO/);
        assert.match(r.riepilogo, motivo);
    });
}

test('seme generato una volta o scelto a mano, solo la suite nightly viene mescolata', () => {
    assert.match(scegliSeme('Nightly', ''), /^\d+$/);
    assert.equal(scegliSeme('Nightly', '42'), '42');
    assert.throws(() => scegliSeme('Nightly', '42x'));
    assert.equal(scegliSeme('CI', ''), '');
    for (const l of lavori.filter(l => !l.piano)) {
        const args = argomenti(l, seme);
        assert.equal(args.includes('--sequence.seed=42'), l.gruppo === 'suite');
        assert.equal(args.includes('--sequence.shuffle.files'), l.gruppo === 'suite');
        assert.ok(!argomenti(l, '').includes('--sequence.shuffle.files'));
        if (l.id.startsWith('audit-')) {
            assert.ok(args.includes(k9) && args.includes(k10));
            assert.ok(args.includes('--poolOptions.forks.maxForks=2'));
        }
    }
});

test('il comando piano pubblica tutti i lavori una volta e il seme richiesto', t => {
    const cwd = mkdtempSync(join(tmpdir(), 'ci-piano-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const output = join(cwd, 'output');
    const r = spawnSync(process.execPath, [join(cartella, 'matrice.mjs')], {
        cwd, encoding: 'utf8', env: { ...process.env, GITHUB_WORKFLOW: 'Nightly', INPUT_SEME: '42', GITHUB_OUTPUT: output },
    });
    assert.equal(r.status, 0, r.stderr);
    const [matrice, seme] = readFileSync(output, 'utf8').trim().split('\n');
    assert.equal(seme, 'seme=42');
    const { id } = JSON.parse(matrice.slice('matrice='.length));
    assert.equal(new Set(id).size, 15);
    assert.deepEqual(id, lavori.map(l => l.id));
});

for (const codice of [0, 7]) {
    test('pacchetto registra e restituisce il codice ' + codice + ' di Vitest', t => {
        const cwd = mkdtempSync(join(tmpdir(), 'ci-pacchetto-'));
        t.after(() => rmSync(cwd, { recursive: true, force: true }));
        const dir = join(cwd, 'node_modules', 'vitest');
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'vitest.mjs'), 'process.exitCode = ' + codice);
        const r = spawnSync(process.execPath, [join(cartella, 'pacchetto.mjs')], {
            cwd, encoding: 'utf8', env: { ...process.env, GITHUB_SHA: sha, GITHUB_RUN_ATTEMPT: '1', CI_SEME: seme, CI_ID: 'suite-1' },
        });
        assert.equal(r.status, codice, r.stderr);
        const esito = JSON.parse(readFileSync(join(cwd, 'risultati', 'esito.json'), 'utf8'));
        assert.deepEqual(esito, { id: 'suite-1', sha, tentativo: '1', seme, root: cwd, codice });
        assert.match(r.stdout, /--shard=1\/4 .*--sequence.seed=42/);
    });
}

function verificaFinale(w) {
    assert.equal(w.jobs.finale.name, w.name);
    assert.deepEqual(w.jobs.finale.needs.slice().sort(), Object.keys(w.jobs).filter(k => k !== 'finale').sort());
    assert.equal(w.jobs.finale.if, 'always()');
    const passi = w.jobs.finale.steps;
    const i = passi.findIndex(p => p.run === 'node scripts/ci-matrice/finale.mjs');
    assert.ok(i >= 0, 'comando finale assente');
    assert.equal(passi[i].env.CI_NEEDS, '${{ toJSON(needs) }}');
    assert.equal(passi[i].if, "always() && github.run_attempt == '1'");
    assert.ok(!passi[i]['continue-on-error'] && !w.jobs.finale['continue-on-error']);
    const j = passi.findIndex(p => p.uses === 'actions/download-artifact@v7');
    const k = passi.findIndex(p => p.id === 'pacchetto_unico');
    assert.ok(j >= 0 && j < k && k < i);
    assert.deepEqual(passi[j].with, { pattern: 'ci-*', path: 'pacchetti' });
    assert.equal(passi[j].if, undefined);
    assert.equal(passi[k].if, passi[i].if);
}

function passoNode(w, passo, cwd, env = {}) {
    const codice = passo?.run.match(/^node <<'NODE'\r?\n([\s\S]*)\r?\nNODE\s*$/)?.[1];
    assert.ok(codice, 'passo Node mancante');
    return spawnSync(process.execPath, ['--input-type=commonjs'], {
        cwd, encoding: 'utf8', input: codice, env: { ...process.env, ...w.env, ...env },
    });
}

for (const nome of ['ci', 'nightly']) {
    const w = load(readFileSync('.github/workflows/' + nome + '.yml', 'utf8'));
    test(nome + ' rifiuta la rimozione del comando finale', () => {
        const copia = structuredClone(w);
        copia.jobs.finale.steps = copia.jobs.finale.steps.filter(p => p.run !== 'node scripts/ci-matrice/finale.mjs');
        assert.throws(() => verificaFinale(copia), /comando finale/);
    });

    test(nome + ' conserva il solo pacchetto estratto alla radice', t => {
        const x = esempio();
        x.dati = { k9: x.dati.k9 };
        const r = esegui(t, x, 'Nightly', cwd => {
            const passo = w.jobs.finale.steps.find(p => p.id === 'pacchetto_unico');
            const risultato = passoNode(w, passo, cwd);
            assert.equal(risultato.status, 1);
            assert.match(risultato.stderr, /Pacchetti mancanti: piano-suite-1/);
        });
        assert.equal(r.status, 1);
        assert.match(r.riepilogo, /audit: 1\/\? file, 2\/\? prove superate/);
        assert.doesNotMatch(r.riepilogo, /k9 .*mancante|artefatto inatteso/);
    });

    test(nome + ' blocca una matrice ridotta o sostituita dalla punta', () => {
        const passo = w.jobs.piano.steps.at(-1);
        assert.equal(passo.id, 'controlla_matrice');
        assert.ok(!passo.if && !passo['continue-on-error']);
        assert.equal(w.jobs.piano.outputs.matrice, '${{ steps.piano.outputs.matrice }}');
        assert.equal(w.jobs.prove.strategy.matrix, '${{ fromJSON(needs.piano.outputs.matrice) }}');
        assert.equal(passo?.env.MATRICE, '${{ steps.piano.outputs.matrice }}');
        const id = lavori.map(l => l.id);
        const prova = matrice => passoNode(w, passo, process.cwd(), { MATRICE: JSON.stringify(matrice) }).status;
        assert.equal(prova({ id }), 0);
        assert.equal(prova({ id: id.slice(1) }), 1);
        assert.equal(prova({ id: [...id.slice(1), 'altro'] }), 1);
        assert.equal(prova({ id, exclude: [{ id: 'k9' }] }), 1);
    });

    test(nome + ' verifica i pacchetti attesi anche se il finale della punta li ignora', t => {
        const cwd = mkdtempSync(join(tmpdir(), 'ci-artefatti-'));
        t.after(() => rmSync(cwd, { recursive: true, force: true }));
        const passo = w.jobs.finale.steps.find(p => p.id === 'pacchetto_unico');
        for (const { id } of lavori) {
            if (id === 'k9') continue;
            const dir = join(cwd, 'pacchetti', 'ci-' + id);
            mkdirSync(dir, { recursive: true });
            writeFileSync(join(dir, 'esito.json'), '{}');
        }
        assert.equal(passoNode(w, passo, cwd).status, 1);
        const esito = join(cwd, 'pacchetti', 'esito.json');
        writeFileSync(esito, JSON.stringify({ id: '../altro' }));
        assert.match(passoNode(w, passo, cwd).stderr, /Pacchetto non valido/);
        writeFileSync(esito, JSON.stringify({ id: 'k9' }));
        assert.equal(passoNode(w, passo, cwd).status, 0);
    });

    test(nome + ' controlla ogni tentativo e ogni dipendenza del finale', () => {
        if (nome === 'ci') {
            assert.equal(w.name, 'CI');
            assert.deepEqual(w.on.push.branches, ['ci/**']);
        }
        verificaFinale(w);
        assert.equal(w.jobs.prove.strategy['fail-fast'], false);
        for (const job of Object.values(w.jobs)) {
            const [primo, ...altri] = job.steps;
            assert.equal(primo.if, "github.run_attempt != '1'");
            assert.match(primo.run, /exit 1/);
            for (const passo of altri)
                if (passo.if) assert.match(passo.if, /github.run_attempt == '1'/);
        }
    });
}
