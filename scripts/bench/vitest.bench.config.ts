// Config vitest dedicata al bench di avvio (scripts/bench/avvio.bench.test.ts). Separata da vitest.config.ts: la suite normale
// raccoglie solo `src/**/*.test.{ts,tsx}`, quindi `npm test` non vede questo file. Si lancia con `npm run bench:avvio`.
// Niente setupFiles: le traduzioni si caricano dentro il bench, cosi' il loro costo e' misurato.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { pf2eJsonSlim } from '../../vite-plugins/pf2e-json-slim';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export default defineConfig({
  root,
  plugins: [react(), pf2eJsonSlim()],
  test: {
    include: ['scripts/bench/**/*.bench.test.ts'],
    // Un processo per file, isolato: la misura "a freddo" ha senso solo con i moduli non ancora caricati
    pool: 'forks',
    isolate: true,
    testTimeout: 600_000,
    hookTimeout: 600_000,
  },
});
