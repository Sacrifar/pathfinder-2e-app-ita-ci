import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { raccogli } from './pacchetto.mjs';
import { argomenti } from './matrice.mjs';

// Prova mirata del formato della versione installata di Vitest, compresi gli skip condizionali.
test('il piano indipendente coincide con il JSON Vitest delle fixture QA', async t => {
    const dir = mkdtempSync(join(tmpdir(), 'ci-vitest-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const output = join(dir, 'vitest.json');
    const file = 'src/utils/qaFixtures.test.ts';
    const lavoro = { gruppo: 'suite', shard: '1/1' };
    const piano = await raccogli(lavoro, '42', [file]);
    assert.deepEqual(piano.file, [file]);
    const args = argomenti(lavoro, '42').map(a => a.startsWith('--outputFile.json=') ? '--outputFile.json=' + output : a);
    execFileSync(process.execPath, ['node_modules/vitest/vitest.mjs', ...args, file,
        '--poolOptions.forks.minForks=1', '--poolOptions.forks.maxForks=2'], { stdio: 'inherit' });
    const report = JSON.parse(readFileSync(output, 'utf8'));
    assert.ok(report.numPendingTests > 0);
    const prove = report.testResults[0].assertionResults.map(a => [[...a.ancestorTitles, a.title], a.status]);
    const [voce] = piano.raccolta;
    assert.equal(voce.suite, report.numTotalTestSuites);
    assert.equal(voce.suiteTodo, report.numPendingTestSuites);
    assert.deepEqual(piano.raccolta, [{ file, prove, suite: voce.suite, suiteTodo: voce.suiteTodo }]);
});
