import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Window } from 'happy-dom';
import { raccogli } from './lingua-raccolta.mjs';
import { analizza } from './lingua-regole.mjs';

test('Sfoglia esclude il solo nome originale, non le sigle della stessa riga', async () => {
  const win = new Window();
  try {
    win.document.body.innerHTML = `
      <button class="content-browser-row">
        <div class="content-browser-row-name">
          <h3>Abilità sacrilega</h3>
          <span class="text-sm text-muted" title="Nome originale" aria-label="DC">Unholy Skill</span>
          <span class="text-sm text-muted">HP</span>
        </div>
        <span title="Nome originale">Skill</span>
      </button>`;
    win.HTMLElement.prototype.getBoundingClientRect = () => ({ width: 20, height: 20 });
    const page = { evaluate: (fn, arg) => win.eval(`(${fn})(${JSON.stringify(arg)})`) };
    for (const root of [null, '.content-browser-row']) {
      const voci = await raccogli(page, root);
      assert.deepEqual([...voci].flatMap(({ k, t }) => [...analizza(t)].map(r => [k, t, r.regola])), [
        ['aria-label', 'DC', 'sigla-inglese'],
        ['testo', 'HP', 'sigla-inglese'],
        ['testo', 'Skill', 'sigla-inglese'],
      ]);
    }
  } finally {
    await win.happyDOM.close();
  }
});
