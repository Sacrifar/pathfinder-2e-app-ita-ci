# SF2-L9 lotto 4: 6 residui UI senza vi.resetModules()

Branch `lavoro/sf2-l9-mock-4` (da `lavoro/seguiti-finali-2`). Solo file `*.test.ts(x)` e questo report. Nessun codice di produzione modificato (le mutazioni della prova sono state ripristinate con `git checkout`; `git status` mostra solo i 7 file di test).

## 1. File convertiti (6)
Tolti `vi.resetModules()`, `beforeAll` con `await import(...)` e `afterAll(resetModules)`; il soggetto e' importato in modo statico dopo i `vi.mock` (vitest li solleva; `src/testSetup.ts` rivaluta da solo hooks/services/components e chi li importa prima di un file con mock). Asserzioni invariate.

- `components/desktop/StrikeEffectApply.test.tsx`: import statici di `GlossaryChips` e `StrikeEffectApply`.
- `components/desktop/SessionPanelRecharge.test.tsx`: import statico di `SessionPanel` (cast a `Panel` in un `const`).
- `hooks/useAllyEffectsReconcile.hook.test.tsx`: import statici di `act`/`createElement` (react), `createEmptyCharacter`, `acceptAllyOffer`, `resetAllyOffersStore`, `useAllyEffectsReconcile`, `mountFake`; l'oggetto `m` e `HostElement` sono `const` in cima.
- `layouts/ResponsiveLayout.test.tsx`: import statico del layout.
- `layouts/authLoadingState.test.tsx`: import statici di layout, `GMSessionManager`, `LanguageProvider` (stessa valutazione, quindi stessa istanza del contesto). Il mock di `services/firebase` resta (non serve il vero Firebase), ma il commento sul reset e' stato riscritto.
- `utils/sessionCharacter.test.ts`: import statici di `subscribeSessionChange`, `sessionCharacter`, `sessionMemberStorage` (sessionCharacter importa `services/gmSession`, quindi il setup lo rivaluta come importatore di una radice UI).

`utils/testResetModulesScan.test.ts`: tolte le 6 voci da `KNOWN_RESET_FILES`, tolti l'helper `ui()` e la costante `UI_STATIC_IMPORT` (ora inutilizzati), commento aggiornato. Restano 9 voci, tutte servizi firebase/gmSession.

## 2. Prova che i test vedono ancora il codice
Mutazioni temporanee sul codice di produzione (tutte insieme, una per file), poi `git checkout`:

| File di test | Mutazione | Esito |
|---|---|---|
| authLoadingState | `authLoading ? null :` -> `false ? null :` in ResponsiveLayout | FALLISCE |
| sessionCharacter | ramo `'pending'` -> `'none'` | FALLISCE |
| useAllyEffectsReconcile.hook | tolta la guardia `role === 'pending'` | FALLISCE |
| StrikeEffectApply | `aria-disabled={empty \|\| undefined}` -> `undefined` | FALLISCE |
| SessionPanelRecharge | classe `gm-recharge-chip` rinominata | FALLISCE |

Risultato del giro: 5 file rossi (1 test rosso ciascuno), 34 test verdi. ResponsiveLayout.test non e' stato mutato a parte (la mutazione 1 e' sul suo soggetto e l'ha visto `authLoadingState`).

## 3. Verifiche
- I 6 file + `testResetModulesScan`: 7/7 file, 49/49 test verdi, insieme (stesso comando vitest, `isolate:false`).
- `npx tsc -b` 0 errori; `npx eslint` sui 7 file toccati 0 problemi.
- Shuffle seme 42: vedi sezione 4. `check:delegato`: vedi sezione 4.

## 4. Esito shuffle e check:delegato
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (8 file; controllo «area» saltato, nessun `--allow`).
- `npm run test:shuffle -- --seeds 42` (singleFork, file in ordine casuale): 827/829 file verdi, 11604 test verdi, 2 rossi in 467 s. I due rossi NON dipendono da questo lotto, falliscono anche da soli e non toccano file convertiti:
  - `src/utils/flySpeedEngineCustom.test.ts` («volo condizionale derivato dalla terra (Arcane Propulsion)», atteso 35, ricevuto undefined): logica di produzione/dati, nessun mock UI.
  - `src/utils/importCycles.test.ts` («New (or grown) import cycle»: ciclo che coinvolge `services/gmSession.ts`, `utils/sessionCharacter.ts`, `utils/sessionMemberStorage.ts`): il test scansiona solo i sorgenti di produzione (esclude `*.test.*`), quindi non e' causato dai miei file di test. Il branch parte da 5ab994969; `lavoro/seguiti-finali-2` e' avanzato di 10 commit dopo (non verificato se li sistemano).
  Tutti i 6 file convertiti e `testResetModulesScan` sono verdi nel giro shuffle.

## Residui in `KNOWN_RESET_FILES`
9 servizi con mock di firebase/gmSession: `allyOffersStore`, `firebaseSync.twoDevices`, `gmEncounterLibrary`, `gmSession`, `gmSessionEffectGifts`, `gmSessionLeave`, `gmSessionNotesCloud`, `gmSessionOffers`, `gmSessionStorageQuota` (lotto 5, motivo B558).

## Non verificato
Suite completa (compito del coordinatore); shuffle con semi diversi da 42.

## Candidato strumento
Nessuno nuovo.

## Lezione nuova
Nessuna.
