// Guard against import cycles BETWEEN output chunks.
//
// Why: with `manualChunks`, two chunks can end up importing each other (A imports B and B imports A). In dev and in vitest the
// modules are separate files and the cycle is harmless, but in the production bundle the browser evaluates the chunks in
// import order and a module-level read of a binding of the other chunk throws «ReferenceError: Cannot access 'x' before
// initialization» (TDZ): the app stays white. 2026-12-09: featSlotUsage (pulled into `pf2e-core`) imported classProgressions
// (`class-data`) while `class-data` already imported `pf2e-core`.
//
// The plugin looks at the STATIC imports of every chunk (`chunk.imports`; dynamic imports are loaded later and cannot
// close a cycle at evaluation time) and fails `vite build` if it finds a cycle, printing the chunks and the way around.
import type { Plugin } from 'vite';

export interface ChunkNode {
  fileName: string;
  /** Static imports (file names of other chunks). */
  imports: readonly string[];
}

/** Every distinct elementary cycle found (one per strongly connected component, shortest path back to the start), as chunk file names. */
export function findChunkCycles(chunks: readonly ChunkNode[]): string[][] {
  const graph = new Map<string, string[]>();
  for (const chunk of chunks) graph.set(chunk.fileName, [...chunk.imports]);

  const cycles: string[][] = [];
  const seenKeys = new Set<string>();
  const finished = new Set<string>();
  const onPath: string[] = [];
  const onPathSet = new Set<string>();

  const visit = (node: string): void => {
    onPath.push(node);
    onPathSet.add(node);
    for (const next of graph.get(node) ?? []) {
      if (!graph.has(next)) continue; // import of an asset or external file: no outgoing edges we know of
      if (onPathSet.has(next)) {
        const cycle = onPath.slice(onPath.indexOf(next));
        // Normalised key (rotated to the smallest name) so the same cycle found from another start is reported once.
        const start = cycle.indexOf([...cycle].sort()[0]);
        const key = [...cycle.slice(start), ...cycle.slice(0, start)].join(' > ');
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          cycles.push(cycle);
        }
      } else if (!finished.has(next)) {
        visit(next);
      }
    }
    onPath.pop();
    onPathSet.delete(node);
    finished.add(node);
  };

  for (const node of graph.keys()) if (!finished.has(node)) visit(node);
  return cycles;
}

/** Readable name: `assets/js/class-data-AbC123.js` -> `class-data`. */
function shortName(fileName: string): string {
  const base = fileName.split('/').pop() ?? fileName;
  return base.replace(/-[\w-]{8}\.js$/, '').replace(/\.js$/, '');
}

export function describeChunkCycle(cycle: readonly string[]): string {
  return [...cycle, cycle[0]].map(shortName).join(' -> ');
}

export function chunkCycleGuard(): Plugin {
  return {
    name: 'pf2e-chunk-cycle-guard',
    apply: 'build',
    generateBundle(_options, bundle) {
      const chunks: ChunkNode[] = [];
      for (const output of Object.values(bundle)) {
        if (output.type === 'chunk') chunks.push({ fileName: output.fileName, imports: output.imports });
      }
      const cycles = findChunkCycles(chunks);
      if (cycles.length === 0) return;
      const lines = cycles.map((cycle) => `  - ${describeChunkCycle(cycle)}`);
      this.error(
        `Static import cycle between output chunks (white page in production: «Cannot access 'x' before initialization»):\n${lines.join('\n')}\n` +
          'Fix: break the edge (move the shared module to a leaf chunk or into the manualChunks rule of the chunk that owns it, in vite.config.ts), ' +
          'or make the module-level reads lazy. See vite-plugins/chunk-cycles.ts.',
      );
    },
  };
}
