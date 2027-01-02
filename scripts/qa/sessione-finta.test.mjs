import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODULI } from './sessione-finta.mjs';

const sync = MODULI['src/services/firebaseSync.ts'];
const source = [sync.syncCharactersThrottled, sync.syncCharactersWithCloud].join('\n');
const fake = await import('data:text/javascript,' + encodeURIComponent(source));

for (const name of ['syncCharactersThrottled', 'syncCharactersWithCloud']) {
  test(`${name} restituisce un riepilogo utilizzabile da AuthContext`, async () => {
    const result = await fake[name]();
    const notices = new Map(result.rejectedIds.map((id, i) => [id, result.rejected[i]]));
    assert.equal(notices.size, 0);
    assert.deepEqual(result.rejected, []);
    assert.deepEqual(result.rejectedIds, []);
  });
}
