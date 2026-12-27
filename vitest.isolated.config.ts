import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { pf2eJsonSlim } from './vite-plugins/pf2e-json-slim'
import { creatureTextsCompact } from './vite-plugins/creature-texts-compact'

// Tests that need fresh module state per file (isolate: true). They are excluded from the main
// suite (vitest.config.ts uses isolate: false). Run with `npm run test:isolated`.
export default defineConfig({
  plugins: [react(), pf2eJsonSlim(), creatureTextsCompact()],
  test: {
    include: ['src/services/gmItemLibraryCloud.test.ts', 'src/services/gmMonstersCloud.test.ts',
      'src/utils/foundryCreatureToGMMonster.test.ts', 'src/hooks/useDiceRollerOutcome.test.tsx',
      // Stato iniziale del modulo (mappe vuote): in un worker condiviso lo riempie src/testSetup.ts (M5 memoria, al posto di vi.resetModules)
      'src/data/i18n/index.test.ts',
      // Loader con le cache vuote (fase 8: i getter lanciano GameDataNotReadyError prima di setGameData)
      'src/data/gameDataStore.loader.test.ts',
      // Monta App con i dati di gioco tolti e il loader a cache vuote (fase 8, lotto 2)
      'src/App.gameDataGate.test.tsx', 'src/gameDataModuleScan.test.ts',
      // vi.mock di firebase: in un worker condiviso non arriva a un gmSession gia' in cache (M5 memoria, al posto di vi.resetModules)
      'src/services/gmSessionRemoved.test.ts', 'src/services/gmSessionCoinGifts.test.ts', 'src/services/gmSessionDeleted.test.ts',
      // Chiavi orfane dei testi evocati: carica 388 creature (~15 s), fuori dalla suite principale (lotto A5)
      'src/utils/summonTexts.orphans.test.ts',
      // Chiavi orfane dei testi del bestiario del GM: carica tutte le ~6100 creature (lotto C2)
      'src/utils/bestiaryTexts.orphans.test.ts',
      // Chiavi orfane delle descrizioni delle creature (lotto L0b): stessa scansione di tutto il bestiario
      'src/utils/creatureDescriptions.orphans.test.ts',
      // Righe composte delle ~1.100 creature della tranche 1 (N4): fuori dai fork condivisi della suite principale (memoria)
      'src/utils/monsterRowsItScan.test.ts',
      // Lotti dei testi delle creature: conteggio, elenco di lavoro e chiusura, scandisce tutto il bestiario (~45 s)
      'src/utils/creatureTextLots.test.ts'],
    // Solo i dati di gioco (fase 8, import statico del blob + setGameData): niente traduzioni, i18n/index.test.ts verifica lo stato iniziale vuoto
    setupFiles: ['./src/gameDataTestSetup.ts'],
    isolate: true,
    // Con piu' file pesanti in parallelo (M5 ne ha spostati qui 11) il caricamento del dataset in ogni processo puo' superare i 5 s di default
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
})
