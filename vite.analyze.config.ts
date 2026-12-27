// Strumento di sola analisi: stessa build di vite.config.ts, ma in una cartella a parte e con un plugin che scrive
// l'elenco dei moduli di ogni chunk (dimensione resa) in ANALYZE_STATS (JSON). Non tocca dist/.
// Uso: ANALYZE_OUT=<cartella> ANALYZE_STATS=<file.json> npx vite build --config vite.analyze.config.ts
import { mergeConfig, type Plugin, type UserConfig } from 'vite'
import { writeFileSync } from 'node:fs'
import base from './vite.config'

const statsPath = process.env.ANALYZE_STATS || 'bundle-stats.json'

const statsPlugin = (): Plugin => ({
  name: 'analyze-module-stats',
  apply: 'build',
  generateBundle(_o, bundle) {
    // Grafo dei moduli (importatori statici) per risalire da un chunk pesante a chi lo porta nell'avvio.
    const graph: Record<string, { imports: string[]; dyn: string[] }> = {}
    for (const id of this.getModuleIds()) {
      const mi = this.getModuleInfo(id)
      if (mi) graph[id] = { imports: [...mi.importedIds], dyn: [...mi.dynamicallyImportedIds] }
    }
    writeFileSync(statsPath.replace(/\.json$/, '.graph.json'), JSON.stringify(graph))
    const chunks = Object.values(bundle)
      .filter((c) => c.type === 'chunk')
      .map((c) => {
        const ch = c as import('rollup').OutputChunk
        return {
          name: ch.fileName,
          isEntry: ch.isEntry,
          imports: ch.imports,
          dynamicImports: ch.dynamicImports,
          modules: Object.entries(ch.modules).map(([id, m]) => ({ id, size: m.renderedLength })),
        }
      })
    writeFileSync(statsPath, JSON.stringify(chunks))
  },
})

export default (env: Parameters<Extract<typeof base, (...a: never[]) => unknown>>[0]) => {
  const cfg = (typeof base === 'function' ? base(env) : base) as UserConfig
  return mergeConfig(cfg, {
    plugins: [statsPlugin()],
    build: { outDir: process.env.ANALYZE_OUT || 'dist-analyze', emptyOutDir: true, minify: false },
  })
}
