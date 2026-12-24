import assert from 'node:assert/strict';
import { test } from 'node:test';
import { area } from './aree.mjs';
import { confronta, elencaProve } from './confronto.mjs';

const prova = (title, status = 'passed', altro = {}) => ({ ancestorTitles: ['g'], title, status, duration: 1, failureMessages: [], ...altro });
const rapporto = (...assertionResults) => ({ testResults: [{ name: '/r/src/a.test.ts', assertionResults }] });
const elenco = (...p) => elencaProve(rapporto(...p), '/r');

test('stesse prove: niente da segnalare', () => {
    const r = confronta('suite', elenco(prova('x'), prova('y', 'skipped')), elenco(prova('x'), prova('y', 'skipped')));
    assert.deepEqual([r.eseguite, r.normali, r.saltate, r.mancanti, r.inattese, r.rosse], [1, 1, 1, [], [], []]);
});

test('una prova in meno si vede, anche fra titoli uguali', () => {
    const r = confronta('suite', elenco(prova('x')), elenco(prova('x'), prova('x')));
    assert.deepEqual(r.mancanti, ['src/a.test.ts > g > x']);
});

test('una prova saltata qui ed eseguita nella CI normale è mancante', () => {
    assert.equal(confronta('suite', elenco(prova('x', 'skipped')), elenco(prova('x'))).mancanti.length, 1);
});

test('rosse e lente elencate', () => {
    const r = confronta('audit', elenco(prova('x', 'failed', { failureMessages: ['Error: Test timed out in 5ms\n at'] }),
        prova('y', 'passed', { duration: 6000 })), elenco(prova('x'), prova('y')));
    assert.equal(r.rosse[0].tempoScaduto, true);
    assert.deepEqual(r.lente, [{ prova: 'src/a.test.ts > g > y', secondi: 6 }]);
    assert.deepEqual(r.mancanti, []);
});

test('un file che non si carica conta come rosso', () => {
    const r = confronta('suite', elencaProve({ testResults: [{ name: '/r/src/a.test.ts', assertionResults: [], message: 'boom' }] }, '/r'), elenco(prova('x')));
    assert.equal(r.rosse.length, 1);
    assert.equal(r.mancanti.length, 1);
});

test('aree', () => {
    assert.deepEqual(['src/utils/a.ts', 'src/App.tsx', 'src/pages/A.tsx', 'src/data/i18n/index.ts'].map(area), ['utils', 'resto', 'resto', 'data']);
});
