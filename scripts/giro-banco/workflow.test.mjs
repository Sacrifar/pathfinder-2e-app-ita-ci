import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { load } from 'js-yaml';

const { jobs } = load(readFileSync('.github/workflows/giro-banco.yml', 'utf8'));
const passo = (job, nome) => job.steps.find(s => s.uses?.startsWith('actions/' + nome + '@'));
const azione = (job, nome) => passo(job, nome).with;
const ancheDopoErrore = "always() && github.run_attempt == '1'";

for (const id of ['pacchetto', 'salvataggio', 'browser']) {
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
    assert.equal(azione(jobs.finale, 'download-artifact').pattern, 'parte-*');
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
        pacchetto: 'CERT_MATRICE', salvataggio: 'CERT_SALVATAGGIO', browser: 'CERT_CHROMIUM',
    })) {
        assert.ok(jobs.finale.needs.includes(id));
        assert.equal(env[variabile], '${{ needs.' + id + '.result }}');
        assert.equal(jobs.piano.outputs[id], '${{ steps.piano.outputs.' + id + ' }}');
        assert.equal(jobs[id].strategy.matrix, '${{ fromJSON(needs.piano.outputs.' + id + ') }}');
        assert.equal(jobs[id].strategy['fail-fast'], false);
        const invio = azione(jobs[id], 'upload-artifact');
        assert.equal(invio.name, 'parte-' + (id === 'pacchetto' ? '${{ matrix.strato }}' : id) + '-${{ matrix.parte }}');
        assert.ok(!invio.overwrite);
    }
});
