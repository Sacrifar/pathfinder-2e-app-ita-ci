import { fileURLToPath } from 'node:url'
import { mergeConfig } from 'vitest/config'
import audit from './vitest.audit.config'
import isolati from './vitest.isolated.config'
import suite from './vitest.config'
import { esclusi, estensioni, inclusi } from './scripts/copertura/aree.mjs'

// Fotografia della copertura, SOLO in CI (.github/workflows/copertura.yml, docs/COMANDI.md «Copertura dei test»). Stesse prove delle tre
// configurazioni normali, più la strumentazione. Il pacchetto @vitest/coverage-istanbul lo installa il lavoro della CI con --no-save.
const gruppi = { suite, audit, isolati }
const base = gruppi[process.env.COPERTURA_GRUPPO as keyof typeof gruppi]
if (!base) throw new Error('COPERTURA_GRUPPO mancante: usare scripts/copertura/pacchetto.mjs')

const fornitore = fileURLToPath(new URL('./scripts/copertura/fornitore.mjs', import.meta.url))
process.env.COPERTURA_FORNITORE = fornitore

export default mergeConfig(base, {
  test: {
    // Il codice strumentato è più lento: limiti larghi. Il finale elenca le prove che hanno superato il limite della configurazione normale.
    testTimeout: 180_000,
    hookTimeout: 180_000,
    coverage: {
      enabled: true, provider: 'custom', customProviderModule: fornitore,
      all: true, include: inclusi, exclude: esclusi, extension: estensioni,
      reporter: [['json', { file: 'copertura.json' }]], reportsDirectory: 'risultati/copertura', reportOnFailure: true,
    },
  },
})
