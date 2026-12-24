import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isInventoryTest, runTag, controlTable } from '../audit/inventario-copertura.mjs';

test('le tabelle ordinarie escludono le prove del banco e mantengono la guardia del piano', () => {
    const piano = 'src/certificazione/banco/piano.test.ts';
    const file = [
        piano, 'src/certificazione/strati/scelte.cert.test.ts', 'src/certificazione/strati/scheda.cert.test.ts',
        'src/certificazione/strati/pannelli.cert.test.tsx', 'src/utils/esempio.test.tsx',
    ];
    assert.deepEqual(file.filter(isInventoryTest), [piano, 'src/utils/esempio.test.tsx']);
    for (const prova of file.slice(1, 4)) assert.equal(runTag(prova), 'banco');
    assert.equal(runTag(piano), 'guardia');
});

test('K14 descrive nel generatore e nel documento i limiti del giro Chromium', () => {
    const riga = testo => testo.split(/\r?\n/).find(s => s.startsWith('| K14 |'));
    const k14 = riga(controlTable());
    assert.match(k14, /\| parziale \|/);
    assert.match(k14, /scripts\/qa\/certificazione\.mjs/);
    assert.match(k14, /a mano/);
    assert.match(k14, /desktop/);
    assert.match(k14, /riapertura/);
    assert.match(k14, /mobile/);
    assert.equal(riga(readFileSync('docs/audit/INVENTARIO-COPERTURA.md', 'utf8')), k14);
});
