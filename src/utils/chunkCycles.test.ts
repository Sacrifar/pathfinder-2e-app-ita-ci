import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { describeChunkCycle, findChunkCycles } from '../../vite-plugins/chunk-cycles';

/**
 * Il ciclo vero lo vede `vite build` (plugin chunkCycleGuard, vite.config.ts), che qui non si può lanciare. Questa è la parte
 * che si controlla senza build: `data/classProgressions.ts` sta nel chunk foglia `class-progressions` (vite.config.ts) perché
 * lo legge featSlotUsage, che vive in `pf2e-core`, mentre `class-data` importa `pf2e-core`. Se avesse import a runtime, il
 * chunk foglia non lo sarebbe più e il ciclo class-data <-> pf2e-core tornerebbe (pagina bianca in produzione).
 */
/** Specificatori degli import/export a runtime di un sorgente (apici singoli o doppi); `import type` escluso. */
function runtimeImportsOf(source: string): string[] {
  const withClause = [...source.matchAll(/^\s*(?:import|export)\s(?!type\b)[^;]*?from\s+(['"])([^'"]+)\1/gm)].map((m) => m[2]);
  const bare = [...source.matchAll(/^\s*import\s+(['"])([^'"]+)\1/gm)].map((m) => m[2]);
  return [...withClause, ...bare];
}

describe('classProgressions.ts resta un modulo foglia (chunk class-progressions)', () => {
  it('non ha import a runtime (solo `import type`)', () => {
    const source = readFileSync(new URL('../data/classProgressions.ts', import.meta.url), 'utf8');
    expect(runtimeImportsOf(source)).toEqual([]);
  });

  it('il rilevatore degli import a runtime vede apici singoli e doppi, `export … from` e import senza nome, e salta `import type`', () => {
    const source = [
      "import { a } from './singoli';",
      'import { b } from "./doppi";',
      'import c from "../data/doppi-default";',
      "import './senza-nome';",
      'import "./senza-nome-doppi";',
      "export { d } from './riesporta';",
      'export * from "./riesporta-doppi";',
      'import { x,',
      '  y } from "./su-piu-righe";',
      "import type { T } from './solo-tipo';",
      'import type { U } from "./solo-tipo-doppi";',
    ].join('\n');
    expect(runtimeImportsOf(source)).toEqual([
      './singoli', './doppi', '../data/doppi-default', './riesporta', './riesporta-doppi', './su-piu-righe', './senza-nome', './senza-nome-doppi',
    ]);
  });

  it('vite.config.ts lo assegna al chunk class-progressions prima della regola class-data', () => {
    const config = readFileSync(new URL('../../vite.config.ts', import.meta.url), 'utf8');
    const leaf = config.indexOf("return 'class-progressions'");
    const classData = config.indexOf("return 'class-data'");
    expect(leaf).toBeGreaterThan(-1);
    expect(classData).toBeGreaterThan(leaf);
  });
});

const node = (fileName: string, ...imports: string[]) => ({ fileName, imports });

describe('findChunkCycles (guardia dei cicli tra chunk)', () => {
  it('un grafo senza cicli non segnala nulla', () => {
    expect(
      findChunkCycles([node('a.js', 'b.js', 'c.js'), node('b.js', 'c.js'), node('c.js')]),
    ).toEqual([]);
  });

  it('trova il ciclo di due chunk (il caso class-data <-> pf2e-core)', () => {
    const cycles = findChunkCycles([
      node('assets/js/pf2e-core-AbCd1234.js', 'assets/js/class-data-EfGh5678.js'),
      node('assets/js/class-data-EfGh5678.js', 'assets/js/pf2e-core-AbCd1234.js'),
    ]);
    expect(cycles).toHaveLength(1);
    expect(describeChunkCycle(cycles[0])).toMatch(/^(pf2e-core -> class-data -> pf2e-core|class-data -> pf2e-core -> class-data)$/);
  });

  it('trova un ciclo lungo e lo riporta una volta sola', () => {
    const cycles = findChunkCycles([
      node('a.js', 'b.js'),
      node('b.js', 'c.js'),
      node('c.js', 'a.js'),
      node('d.js', 'a.js'),
    ]);
    expect(cycles).toHaveLength(1);
    expect([...cycles[0]].sort()).toEqual(['a.js', 'b.js', 'c.js']);
  });

  it('ignora gli import di file che non sono chunk (asset, css)', () => {
    expect(findChunkCycles([node('a.js', 'asset.css', 'b.js'), node('b.js')])).toEqual([]);
  });
});
