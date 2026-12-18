import os from 'node:os'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { pf2eJsonSlim } from './vite-plugins/pf2e-json-slim'
import { creatureTextsCompact } from './vite-plugins/creature-texts-compact'

// Separate from vite.config.ts (build/dev settings are not needed by tests).
export default defineConfig({
  // Same data as the app: tests must fail if code starts reading a field the slim plugin drops
  plugins: [react(), pf2eJsonSlim(), creatureTextsCompact()],
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    // Traduzioni italiane dei contenuti caricate prima di ogni file: vedi src/testSetup.ts
    setupFiles: ['./src/testSetup.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', '.claude/**', 'reference/**', 'src/audit/**',
      // Banco di prova della certificazione: vitest.cert.config.ts (`npm run test:cert`)
      'src/**/*.cert.test.{ts,tsx}',
      // Servono l'emulatore Firestore: vitest.emulator.config.ts
      'src/**/*.emulator.test.ts',
      // Needs fresh module state (fails with isolate:false): run it via `npm run test:isolated`
      'src/services/gmItemLibraryCloud.test.ts', 'src/services/gmMonstersCloud.test.ts',
      // Carica l'intero indice creature (~2,5 GB nel worker, che poi li trattiene): processo a parte, `npm run test:isolated`
      'src/utils/foundryCreatureToGMMonster.test.ts',
      // Fa vi.mock('../services/gmSession') e monta il vero useDiceRoller: se un file precedente del worker ha gia' in cache useDiceRoller
      // (quasi tutti i componenti lo importano) il mock non si applica e `shared` resta vuoto. Prima passava solo perche' i vi.resetModules()
      // di altri file svuotavano il registro (M2 li ha tolti): processo a parte, `npm run test:isolated`
      'src/hooks/useDiceRollerOutcome.test.tsx',
      // Verifica lo stato iniziale del modulo (mappe vuote), che qui riempie src/testSetup.ts prima di ogni file: processo a parte,
      // `npm run test:isolated` (M5 memoria: prima ripartiva con vi.resetModules(), che ricaricava i JSON nel worker)
      'src/data/i18n/index.test.ts',
      // Loader con le cache vuote (fase 8): processo a parte, `npm run test:isolated`
      'src/data/gameDataStore.loader.test.ts',
      // Monta App con i dati di gioco tolti e il loader a cache vuote (fase 8, lotto 2): processo a parte, `npm run test:isolated`
      'src/App.gameDataGate.test.tsx', 'src/gameDataModuleScan.test.ts',
      // vi.mock di firebase: non arriva a un gmSession gia' in cache nel worker (isolate:false); il vecchio vi.resetModules() ricaricava
      // un'altra copia del grafo (M5 memoria): processo a parte, `npm run test:isolated`
      'src/services/gmSessionRemoved.test.ts', 'src/services/gmSessionCoinGifts.test.ts', 'src/services/gmSessionDeleted.test.ts',
      // Carica tutte le 388 creature evocabili (~15 s): spostato fuori dai fork della suite principale (lotto A5), `npm run test:isolated`
      'src/utils/summonTexts.orphans.test.ts',
      // Carica tutte le ~6100 creature del bestiario (lotto C2): suite isolata
      'src/utils/bestiaryTexts.orphans.test.ts',
      // Carica tutto il bestiario per le descrizioni (L0b): suite isolata
      'src/utils/creatureDescriptions.orphans.test.ts',
      // Carica le ~1.100 creature della tranche 1 (N4): nei fork condivisi faceva esaurire la memoria (4 GB) alla suite, suite isolata
      'src/utils/monsterRowsItScan.test.ts',
      // Lotti dei testi delle creature: scandisce tutto il bestiario (~45 s), suite isolata
      'src/utils/creatureTextLots.test.ts'],
    // (I pannelli sopra una sessione GM finta — SituationalEffectsPanel.*, CombatantStatsEditor, SessionPanel.turnEnd,
    // CombatantConditions.outranked, GearSellSectionGranted — sono tornati qui con M5-2: src/testSetup.ts rivaluta
    // componenti/hook/servizi prima di ogni file, quindi import statico + vi.mock non dipendono piu' dall'ordine.)
    // Almost all run time is importing pf2e-loader, which eagerly loads the whole game dataset.
    // Without isolation each worker imports it once instead of once per test file.
    // Tests must therefore not rely on fresh module state: reset caches/stubs in beforeEach/afterEach.
    isolate: false,
    // Con isolate:false uno stub globale (vi.stubGlobal) non ripristinato resta nel worker e rompe i file successivi
    // (B469, B477). Vitest chiama vi.unstubAllGlobals() prima di OGNI test: uno stub fatto in beforeEach/nel test vive
    // per quel test, uno fatto in beforeAll o a livello di modulo viene tolto prima del primo test (va spostato in beforeEach).
    unstubGlobals: true,
    // Il primo accesso al dataset di gioco (getFeats/getSpells, traduzioni, import del loader) costa 3-5s per worker e, con
    // isolate:false e una suite da ~4 min, il carico fa sforare i 5s di default a test diversi a ogni run: sono artefatti
    // del carico, non regressioni. Timeout alzati per questo; i warm-up pesanti restano comunque negli hook dei singoli file.
    testTimeout: 20_000,
    hookTimeout: 20_000,
    // Con un fork per core (12) il processo principale di vite-node non regge le migliaia di richieste "fetch" dei JSON
    // (import.meta.glob eager su class-features, ~741 file x 5 glob, per worker) e il timeout RPC fisso di 60 s di vitest scatta a
    // file diversi a ogni corsa ("Timeout calling fetch ... abundant-vials.json", hook gmSession scaduto, e a cascata
    // "getClasses/cleanDescriptionForDisplay is not a function" perche' il worker ha perso un modulo a meta' import).
    // Con 6 fork la suite e' piu' veloce (130 s contro 156 s) e senza timeout. Non e' un ciclo di import: sono artefatti del carico.
    // (`--maxWorkers` da CLI confligge con minForks di vitest 2.x: per sperimentare usa --poolOptions.forks.maxForks=N.)
    // Il tetto di 6 dipende dai core: ogni fork carica tutto il dataset (isolate:false), quindi su un runner CI da 4 vCPU
    // (GitHub ubuntu-latest) 6 fork esauriscono memoria/CPU (runner shutdown, step Test bloccato): core-1, al massimo 6.
    poolOptions: { forks: { maxForks: Math.max(1, Math.min(6, (os.availableParallelism?.() ?? os.cpus().length) - 1)), minForks: 1 } },
  },
})
