import { defineConfig } from 'vitest/config'

// Tests that need the Firestore emulator (`*.emulator.test.ts`), excluded from the main suite. Only demo project ids, nothing reaches
// the cloud. Run: firebase emulators:exec --only firestore --project demo-pf2e-mazzo "npx vitest run -c vitest.emulator.config.ts"
export default defineConfig({
  test: {
    include: ['src/**/*.emulator.test.ts'],
    environment: 'node',
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
})
