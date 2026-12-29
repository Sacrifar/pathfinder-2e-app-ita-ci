// Testimoni della prova 2: npx vitest run --config docs/certificazione/prova-2/testimoni/vitest.config.ts -t Bxxx
import { defineConfig } from 'vitest/config'
import base from '../../../../vitest.config'

export default defineConfig({
  ...base,
  test: {
    ...base.test,
    include: ['docs/certificazione/prova-2/testimoni/*.test.tsx'],
    poolOptions: { forks: { minForks: 1, maxForks: 1 } },
  },
})
