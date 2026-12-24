import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { load } from 'js-yaml';

const { jobs } = load(readFileSync('.github/workflows/giro-banco.yml', 'utf8'));
const passo = (job, nome) => job.steps.find(s => s.uses?.startsWith('actions/' + nome + '@'));
const azione = (job, nome) => passo(job, nome).with;
const ancheDopoErrore = "always() && github.run_attempt == '1'";

test('la macchina passa il suo indice e pubblica le cartelle dei suoi pacchetti anche dopo un errore', () => {
    const { macchina } = jobs;
    assert.ok(macchina.steps.some(s => s.run === 'node scripts/giro-banco/macchina.mjs'));
    assert.equal(macchina.env.CERT_MACCHINA, '${{ matrix.macchina }}');
    assert.equal(macchina.env.CERT_PUNTA, '${{ needs.piano.outputs.punta }}');
    const invio = passo(macchina, 'upload-artifact');
    assert.equal(invio.if, ancheDopoErrore);
    assert.equal(invio.with.path, macchina.env.CERT_PROGRESSO + '/');
    // Nessun lavoro aspetta le macchine, tranne il finale: il browser parte appena ha i copioni.
    assert.deepEqual(Object.keys(jobs).filter(id => [jobs[id].needs].flat().includes('macchina')), ['finale']);
});

for (const id of ['salvataggio', 'browser']) {
    test(id + ' passa al processo la parte della matrice e pubblica il suo avanzamento anche dopo un errore', () => {
        const job = jobs[id];
        const processo = job.steps.find(s => s.run === 'node scripts/giro-banco/pacchetto.mjs');
        const env = { ...job.env, ...processo.env };
        assert.equal(env.CERT_PARTE, '${{ matrix.parte }}');
        assert.equal(env.CERT_PARTI, '${{ matrix.parti }}');
        assert.equal(env.CERT_STRATO, '${{ matrix.strato }}');
        assert.equal(env.CERT_PUNTA, '${{ needs.piano.outputs.punta }}');
        const invio = passo(job, 'upload-artifact');
        assert.equal(invio.if, ancheDopoErrore);
        assert.ok(env.CERT_PROGRESSO);
        assert.equal(invio.with.path.replace(/\/$/, ''), env.CERT_PROGRESSO);
    });
}

test('il browser riceve solo il copione della sua parte, senza aspettare gli strati lunghi', () => {
    assert.deepEqual(jobs.browser.needs, ['piano', 'salvataggio']);
    const ingresso = azione(jobs.browser, 'download-artifact');
    assert.deepEqual(ingresso, { name: azione(jobs.salvataggio, 'upload-artifact').name, path: jobs.browser.env.CERT_BROWSER });
    assert.notEqual(ingresso.path, jobs.browser.env.CERT_PROGRESSO);
    assert.equal(jobs.browser.env.QA_BUILD, 'dist');
    const comandi = jobs.browser.steps.map(s => s.run).join('\n');
    assert.match(comandi, /playwright install .*chromium[\s\S]*vite build[\s\S]*node scripts\/giro-banco\/pacchetto\.mjs/);
});

test('il finale raccoglie e verifica le tre matrici anche in caso di errore', () => {
    assert.equal(jobs.finale.if, 'always()');
    // Prima quelli da normalizzare se è uno solo, poi le macchine, che portano già una cartella per pacchetto.
    const scarichi = jobs.finale.steps.filter(s => s.uses?.startsWith('actions/download-artifact@'));
    assert.deepEqual(scarichi.map(s => s.with), [
        { pattern: 'parte-*', path: 'pacchetti' }, { pattern: 'macchina-*', path: 'pacchetti', 'merge-multiple': true },
    ]);
    const normalizza = jobs.finale.steps.find(s => s.run?.includes('pacchetti/esito.json'));
    const controllo = jobs.finale.steps.find(s => s.run?.endsWith('giro-banco/finale.mjs'));
    const pubblica = passo(jobs.finale, 'upload-artifact');
    assert.equal(normalizza.if, ancheDopoErrore);
    assert.equal(controllo.if, ancheDopoErrore);
    assert.equal(pubblica.if, ancheDopoErrore);
    assert.equal(pubblica.with.name, 'esito-banco');
    const { env } = controllo;
    assert.equal(env.CERT_PREPARAZIONE, '${{ job.status }}');
    assert.equal(jobs.piano.outputs.punta, '${{ steps.piano.outputs.punta }}');
    for (const [id, variabile] of Object.entries({
        macchina: 'CERT_MATRICE', salvataggio: 'CERT_SALVATAGGIO', browser: 'CERT_CHROMIUM',
    })) {
        assert.ok(jobs.finale.needs.includes(id));
        assert.equal(env[variabile], '${{ needs.' + id + '.result }}');
        assert.equal(jobs.piano.outputs[id], '${{ steps.piano.outputs.' + id + ' }}');
        assert.equal(jobs[id].strategy.matrix, '${{ fromJSON(needs.piano.outputs.' + id + ') }}');
        assert.equal(jobs[id].strategy['fail-fast'], false);
        const invio = azione(jobs[id], 'upload-artifact');
        assert.equal(invio.name, id === 'macchina' ? 'macchina-${{ matrix.macchina }}' : 'parte-' + id + '-${{ matrix.parte }}');
        assert.ok(!invio.overwrite);
    }
});
