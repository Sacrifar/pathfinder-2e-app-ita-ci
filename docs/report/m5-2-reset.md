# M5-2: reset selettivo dei moduli UI nel setup (fine dell'ordine-dipendenza dei vi.mock)

Branch `lavoro/m5-2-reset` (da `lavoro/m5-memoria` be95f838e). File: `src/testSetup.ts`, `vitest.config.ts`, `vitest.isolated.config.ts`. Nessun codice applicativo. Nessuna asserzione toccata.

## Esito
Funziona e basta. Reset selettivo in `testSetup.ts`; 8 file riportati da `test:isolated` alla suite principale; shuffle singleFork sui semi 1, 42, 1234 verdi su 765 file (il seme 1234 prima era rosso).

## Meccanismo (e perché)
- vitest 2.1.9, `isolate:false`: il runner NON azzera mai la cache di vite-node tra un file e l'altro, ma il registro dei mock è già per file (`VitestMocker.registries`, chiave = file corrente) e il modulo di setup viene tolto dalla cache e rieseguito prima di ogni file (`VitestTestRunner.importFile`, source `setup`). Quindi il mock non arriva solo perché il componente è già in cache, legato al modulo vero (o al mock del file precedente).
- `testSetup.ts` prende `globalThis.__vitest_worker__.moduleCache` e chiama `invalidateDepTree` sulle radici `src/(components|hooks|contexts|pages|layouts|services)/` (esclusi test e node_modules): invalida anche chi le importa. `src/data/**`, utils (se non dipendono dalla UI) e JSON restano in cache: il dataset non si ricarica (con `PF2E_TEST_RESET_DEBUG=1`: ≤50 moduli per file, 0 in `src/data`).
- Quando: solo se il file in partenza O il precedente del worker contiene `vi.mock`/`vi.doMock`/`vi.hoisted` (58 file su 765; stato in `globalThis.__pf2eSetupPrevFileMocks`). Prima versione (reset a ogni file) funzionava ma faceva scattare timeout RPC `fetch` (60 s di vitest) in 3 corse su 6 su file a caso (ogni modulo rivalutato = `fetch` + `resolveId` al processo principale); la versione ristretta: 0 timeout in 4 corse (3 normali + sonda).
- `PF2E_TEST_NO_RESET=1` spegne il reset per confronti A/B.

## Prove
1. Riproduzione: `GMSessionManager.memberActions` + `PersistentDamageReminder`, singleFork seme 1: rosso («useLanguage must be used within a LanguageProvider», 6 test) prima; verde dopo (semi 1, 2). Gruppo di 13 file (gli 8 riportati + coppia + vicini), shuffle semi 1/42/1234/7/99: verde; con `PF2E_TEST_NO_RESET=1`: 2 file rossi nei semi 1 e 42.
2. Suite principale (ora 765 file, 10868 test): 121,7 / 119,9 / 119,8 s (baseline 114-123 s, +5%); senza reset 116-124 s. Memoria (sonda `test-load.mjs`, delta dopo gc per file non primo): con reset 5/5 MB (RSS/heap) sui file senza RM, uguale a senza reset (5/4-5); nessun peggioramento.
3. Shuffle singleFork, heap 12 GB, suite completa: seme 1: 335 s, seme 42: 357 s, seme 1234: 331 s: tutti 765/765 verdi. Con heap di default il singleFork muore ancora per OOM (a ~646 file su 765, ~5 min): invariato rispetto a M5-1, non peggiorato (dato: serve `NODE_OPTIONS=--max-old-space-size=12288`).
4. Riportati in suite principale: `SituationalEffectsPanel.{ally,allyBadge,myOffers,sessionCharacter}`, `CombatantStatsEditor`, `SessionPanel.turnEnd`, `CombatantConditions.outranked`, `GearSellSectionGranted` (verdi in 5 semi nel gruppo e nelle 3 corse shuffle complete). Restano in `test:isolated` i motivati: indice creature (memoria), `gmItemLibraryCloud`/`gmMonstersCloud` (fresh state), `useDiceRollerOutcome`, `data/i18n/index`, `gmSessionRemoved`, `gmSessionCoinGifts` (non rivalutati qui: sono vi.mock di firebase, bare specifier, non verificati col reset).
5. `npx tsc -b`: 0 errori. `npm run lint`: 0 errori (148 warning preesistenti). `npm run test:isolated`: 7 file / 69 test verdi, 38 s. `check:delegato -- --base lavoro/m5-memoria`: VERDE.

## Non verificato
- I file isolati rimasti (firebase mock, `useDiceRollerOutcome`, `data/i18n/index`) non sono stati riprovati nella suite principale.
- Corse normali: 3 con la versione finale (verdi) più 1 sonda; con la prima versione ci furono timeout `fetch` e un `gmSession.test.ts` con hook scaduto (preesistente, anche senza reset in M5-1/M3).
- Se un test usa `vi.mock` via helper in un altro file (non nel sorgente del test), il reset non scatta: finora nessun caso.
- Comandi `git`: nessun push.

## Lezione nuova / Candidato strumento
- Lezione nuova: docs/lezioni/test-tipi-lint.md — con `isolate:false` il registro dei mock è per file ma la cache moduli no; il reset selettivo vive in `src/testSetup.ts` (solo file con vi.mock, corrente o precedente); resettare a ogni file fa scattare i timeout RPC `fetch`.
- Candidato strumento: script `test:shuffle` (singleFork, heap 12 GB, semi 1/42/1234) che fallisce su rossi, OOM o «Worker exited unexpectedly».
