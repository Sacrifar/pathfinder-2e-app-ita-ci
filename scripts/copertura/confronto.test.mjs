import assert from 'node:assert/strict';
import { test } from 'node:test';
import { area, daContare } from './aree.mjs';
import { confronta, controllaParte, elencaProve } from './confronto.mjs';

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

const copertura = (...conteggi) => Object.fromEntries(conteggi.map((s, i) => ['/r/src/' + i + '.ts', { s: { 0: s, 1: 0 } }]));
const parte = altro => ({ processi: 2, moduli: 3, trasformati: 3, senzaContatori: [], file: 3, eseguite: 2, ...altro });

test('parte intera: niente da segnalare', () => {
    assert.deepEqual(controllaParte('suite-1', parte(), copertura(4, 1, 0)), []);
});

test('contatori tutti a zero: rosso anche se la parte li dichiara così', () => {
    assert.match(controllaParte('suite-1', parte({ eseguite: 0 }), copertura(0, 0, 0)).join(), /nessuna istruzione eseguita/);
});

test('meno file o meno istruzioni eseguite di quante la parte ne dichiara: rosso', () => {
    assert.match(controllaParte('suite-1', parte(), copertura(4)).join(), /1 file letti, 3 dichiarati/);
    assert.match(controllaParte('suite-1', parte(), copertura(4, 0, 0)).join(), /1 istruzioni eseguite, 2 dichiarate/);
});

test('rapporto già corto alla fonte: rosso se troppi moduli strumentati non hanno contatori', () => {
    const corta = { moduli: 1, file: 1, eseguite: 1, trasformati: 100, senzaContatori: Array.from({ length: 99 }, (_, i) => i + '.ts') };
    assert.match(controllaParte('suite-1', parte(corta), copertura(4)).join(), /99 moduli strumentati su 100 senza contatori/);
    assert.deepEqual(controllaParte('suite-1', parte({ trasformati: 100, senzaContatori: ['a.ts'] }), copertura(4, 1, 0)), []);
});

test('una parte che non dichiara i conteggi è rossa', () => {
    assert.notDeepEqual(controllaParte('suite-1', { processi: 2, moduli: 3, piuVersioni: [] }, copertura(4, 1, 0)), []);
});

test('aree', () => {
    assert.deepEqual(['src/utils/a.ts', 'src/App.tsx', 'src/pages/A.tsx', 'src/data/i18n/index.ts'].map(area), ['utils', 'resto', 'resto', 'data']);
});

test('file da contare, ricavati dall\'elenco del repo', () => {
    assert.deepEqual(['src/App.tsx', 'src/utils/a.ts', 'src/utils/a.test.ts', 'src/x.dom.test.tsx', 'src/audit/b.ts', 'src/data/pf2e/a/b.json', 'src/c.d.ts',
        'src/data/a.json', 'src/testSetup.ts', 'src/a/__fixtures__/b.ts', 'src/styles/a.css', 'scripts/a.mjs'].filter(daContare), ['src/App.tsx', 'src/utils/a.ts']);
});
