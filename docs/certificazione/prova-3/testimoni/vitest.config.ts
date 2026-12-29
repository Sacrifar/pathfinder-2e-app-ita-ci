import { mergeConfig } from 'vitest/config'
import base from '../../../../vitest.config'

export default mergeConfig(base, {
  test: { include: ['docs/certificazione/prova-3/testimoni/*.test.tsx'] },
})
