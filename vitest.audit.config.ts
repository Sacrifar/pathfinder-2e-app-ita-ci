import os from 'node:os'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { pf2eJsonSlim } from './vite-plugins/pf2e-json-slim'
import { creatureTextsCompact } from './vite-plugins/creature-texts-compact'

// Effect audit harnesses (src/audit): slow, report-only, excluded from the normal suite.
// Run with `npm run audit:effects`; raw JSON goes to audit-out/ (or $AUDIT_OUT).
export default defineConfig({
  plugins: [react(), pf2eJsonSlim(), creatureTextsCompact()],
  test: {
    include: ['src/audit/**/*.audit.test.ts'],
    setupFiles: ['src/audit/setup.ts'],
    isolate: false,
    // Come in vitest.config.ts: ogni fork carica tutto il dataset, quindi al massimo 6 (core-1 sulle macchine piccole). Senza tetto vitest ne
    // apre uno per core. Per provare altri valori: --poolOptions.forks.maxForks=N
    pool: 'forks',
    poolOptions: { forks: { maxForks: Math.max(1, Math.min(6, (os.availableParallelism?.() ?? os.cpus().length) - 1)), minForks: 1 } },
  },
})
