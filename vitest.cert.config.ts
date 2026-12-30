import os from 'node:os'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { pf2eJsonSlim } from './vite-plugins/pf2e-json-slim'
import { creatureTextsCompact } from './vite-plugins/creature-texts-compact'

// Banco di prova della certificazione (src/certificazione, fase 9): escluso dalla suite, `npm run test:cert`.
// Progetto in docs/certificazione/progetto-banco.md.
export default defineConfig({
  plugins: [react(), pf2eJsonSlim(), creatureTextsCompact()],
  test: {
    include: ['src/certificazione/**/*.cert.test.{ts,tsx}'],
    setupFiles: ['./src/testSetup.ts', './src/certificazione/setup.ts'],
    isolate: false,
    unstubGlobals: true,
    // In CI più processi Vitest insieme nella stessa cartella: la cache dei risultati è un file solo, e serve soltanto a ordinare i file
    cache: false,
    // Un personaggio intero, con proprietà e situazioni, dura minuti: non è il limite di un test unitario
    testTimeout: 30 * 60_000,
    hookTimeout: 5 * 60_000,
    pool: 'forks',
    poolOptions: { forks: { maxForks: Math.max(1, Math.min(6, (os.availableParallelism?.() ?? os.cpus().length) - 1)), minForks: 1 } },
  },
})
