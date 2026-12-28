// Bench Node dell'avvio (non e' un test: non asserisce nulla sui tempi). Lanciato da `npm run bench:avvio` (scripts/bench/bench-avvio.mjs),
// che passa BENCH_OUT (file JSON di uscita) e BENCH_N (ricalcoli per fixture). Misura:
//  (a) prima chiamata (a freddo) dei getter del loader e di prepareStoredCharacter;
//  (b) mediana di N ricalcoli recalculateCharacter su alcune fixture di scripts/qa/fixtures;
//  (c) chiamate a recalculateCharacter e tempo per un cambio di livello del piano scelte (getFeatPlanChoices).
// Ordine degli import: i18n e types PRIMA del loader (un import diverso apre un ciclo all'avvio: vedi docs/lezioni/test-tipi-lint.md).
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { test, vi } from 'vitest';

const ROOT = path.resolve(__dirname, '..', '..');
const FIXTURES = path.join(ROOT, 'scripts', 'qa', 'fixtures');
const N = Math.max(3, Number(process.env.BENCH_N || 30));
const OUT = process.env.BENCH_OUT;

const ms = (n: number) => Math.round(n * 10) / 10;
const timed = <T>(fn: () => T): [T, number] => { const t = performance.now(); const r = fn(); return [r, ms(performance.now() - t)]; };
const fixture = (file: string) => { const j = JSON.parse(fs.readFileSync(path.join(FIXTURES, file), 'utf8')); return Array.isArray(j) ? j[0] : j; };
const stats = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const at = (q: number) => s[Math.min(s.length - 1, Math.floor(q * s.length))];
  return { medianMs: ms(at(0.5)), p90Ms: ms(at(0.9)), minMs: ms(s[0]), maxMs: ms(s[s.length - 1]) };
};

test('bench avvio', async () => {
  const result: Record<string, unknown> = { n: N };

  // (a) import e prime chiamate a freddo
  const [i18n, tI18n] = await (async () => { const t = performance.now(); const m = await import('../../src/data/i18n'); return [m, ms(performance.now() - t)] as const; })();
  const tTranslations = await (async () => { const t = performance.now(); await i18n.loadContentTranslations(); return ms(performance.now() - t); })();
  await import('../../src/types');
  // Fase 8: il blob dei dati non e' piu' importato dal loader; lo carica loadGameData() in produzione (qui: stesso import dinamico, misurato a parte)
  const tGameData = await (async () => {
    const t = performance.now();
    const { data } = await import('../../src/data/generated/pf2e-data.generated.js');
    (await import('../../src/data/gameDataStore')).setGameData(data);
    return ms(performance.now() - t);
  })();
  const tLoaderImport = await (async () => { const t = performance.now(); await import('../../src/data/pf2e-loader'); return ms(performance.now() - t); })();
  const loader = await import('../../src/data/pf2e-loader');
  const getters = ['getFeats', 'getSpells', 'getGear', 'getWeapons', 'getArmor', 'getShields', 'getActions', 'getClasses', 'getAncestries', 'getConditions'] as const;
  const loaderResult: Record<string, { coldMs: number; warmMs: number; count: number }> = {};
  for (const name of getters) {
    const fn = (loader as unknown as Record<string, () => unknown[]>)[name];
    const [list, cold] = timed(fn);
    const [, warm] = timed(fn);
    loaderResult[name] = { coldMs: cold, warmMs: warm, count: Array.isArray(list) ? list.length : 0 };
  }
  result.imports = { i18nMs: tI18n, loadContentTranslationsMs: tTranslations, gameDataMs: tGameData, loaderMs: tLoaderImport };
  result.loader = loaderResult;

  const { prepareStoredCharacter } = await import('../../src/utils/prepareStoredCharacter');
  const recalculator = await import('../../src/utils/characterRecalculator');
  const { getFeatPlanChoices } = await import('../../src/utils/featPlanChoices');
  const { resetPlanRecalcMemo } = await import('../../src/utils/planRecalc');

  const taren = fixture('utente-taren-voss-kineticist-L5.json');
  const cases: Array<[string, Record<string, unknown>]> = [
    ['Taren L5 (cineta, 55 talenti)', taren],
    ['Taren L20 (livello alzato)', { ...taren, level: 20 }],
    ['chierico L5 (incantatore)', fixture('G-chierico-L5.json')],
    ['necromante L18 (incantatore)', fixture('G-necromante-aura-ectoplasmatica-L18.json')],
  ];

  // (a) prepareStoredCharacter a freddo (prima chiamata del processo, sul primo fixture) e a regime; (b) ricalcoli
  const recalcResult: Record<string, unknown> = {};
  let first = true;
  for (const [name, raw] of cases) {
    const [prepared, prepMs] = timed(() => prepareStoredCharacter(raw as never));
    const [, recalcFirst] = timed(() => recalculator.recalculateCharacter(prepared));
    const times: number[] = [];
    for (let i = 0; i < N; i++) { const [, t] = timed(() => recalculator.recalculateCharacter(prepared)); times.push(t); }
    recalcResult[name] = { prepareMs: prepMs, prepareIsCold: first, firstRecalcMs: recalcFirst, ...stats(times) };
    first = false;
  }
  result.prepareAndRecalc = recalcResult;

  // (c) cambio di livello del piano scelte: 10 -> 11 sulla fixture L12 (i talenti sopra il livello restano memorizzati)
  const labels = { language: 'en' as const, t: (k: string) => k, getName: (e: { name: string }) => e.name };
  const base = prepareStoredCharacter({ ...fixture('G-cineta-scudi-frantumati-L12.json'), level: 10 } as never);
  const at10 = recalculator.recalculateCharacter(base);
  resetPlanRecalcMemo();
  getFeatPlanChoices(at10, labels as never); // il piano che la scheda mostra gia'
  const at11 = recalculator.recalculateCharacter({ ...at10, level: 11 });
  const spy = vi.spyOn(recalculator, 'recalculateCharacter');
  const [, warmMs] = timed(() => getFeatPlanChoices(at11, labels as never));
  const warmCalls = spy.mock.calls.length;
  spy.mockClear();
  resetPlanRecalcMemo();
  const [, scratchMs] = timed(() => getFeatPlanChoices(at11, labels as never));
  const scratchCalls = spy.mock.calls.length;
  spy.mockRestore();
  result.levelChange = { from: 10, to: 11, calls: warmCalls, ms: warmMs, emptyMemoCalls: scratchCalls, emptyMemoMs: scratchMs };

  if (OUT) {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, JSON.stringify(result, null, 1));
  }
}, 600_000);
