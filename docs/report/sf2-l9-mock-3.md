# SF2-L9 lotto 3: 5 componenti senza vi.resetModules()

Branch `lavoro/sf2-l9-mock-3` (da `lavoro/seguiti-finali-2` @ 68190d4ee). Solo file `*.test.ts(x)` e questo report. Nessun codice di produzione modificato (le mutazioni della prova sono state ripristinate con `git checkout`, `git status` pulito sui file di produzione).

## 1. File convertiti (5)
Tolti `vi.resetModules()`, `beforeAll`/`beforeEach` con `await import(...)` e `afterAll(resetModules)`; il soggetto e' importato in modo statico in cima (vitest solleva i `vi.mock`; `src/testSetup.ts` rivaluta da solo le radici UI prima di un file con mock). Asserzioni invariate, salvo il punto sotto.

- `components/common/FreeDiceRoller.test.tsx` (mock di `react`, `useDiceRoller`, `useLanguage`): import statico; `beforeEach` azzera solo i `vi.fn`/`openState`.
- `components/common/SessionRemovedNotice.test.tsx`: import statico di componente e costante; `beforeAll` rimosso (`stubWindow()` e' gia' in `beforeEach`); resta `afterAll(unstubAllGlobals)`.
- `components/desktop/CombatantStatsEditorStates.test.tsx`: import statico di `CombatantStatsEditor` e `renderToStaticMarkup`.
- `components/desktop/FeatBrowserEscapeAndLimits.test.tsx`: import statico di `FeatBrowser`, `renderToStaticMarkup`, `detailModalDepth`.
- `components/desktop/FeatBrowserSourceAndAll.test.tsx` (mock anche di `data/pf2e-loader`: il mock arriva a `FeatBrowser` rivalutato, il caso «feat senza source» passa): import statico; l'involucro che azzera `fx.ran` a ogni render e' un `const` in cima.

**Unico cambio di asserzione** (`FeatBrowserEscapeAndLimits`, «unregisters on unmount»): lo stack di `utils/detailModalEscape` e' stato di modulo, e `utils` resta in cache tra i file del worker; con il reset ripartiva vuoto, ora altri file lasciano modali registrati (visto: profondita' 14 invece di 1 con shuffle semi 1 e 1234). L'asserzione e' diventata relativa: `before = detailModalDepth()` poi `before + 1` dopo il render e `before` dopo il cleanup. Stessa semantica (registra una volta, deregistra allo smontaggio), niente dipendenza dall'ordine. Non esiste una funzione di reset esportata e il codice di produzione non si tocca.

Tolti i 5 file da `KNOWN_RESET_FILES` (`utils/testResetModulesScan.test.ts`, solo l'elenco e il commento).

## 2. Prova che i test vedono ancora il codice
Mutazioni temporanee sul codice di produzione, poi ripristinate:

| File di test | Mutazione | Esito |
|---|---|---|
| FreeDiceRoller | tolto `setOpen(false)` in `handleRoll` | «aperto: 6 dadi, click su d8 … e chiude» FALLISCE |
| SessionRemovedNotice | `role="status"` → `role="dialog"` | «shows a short non-blocking status message» FALLISCE |
| CombatantStatsEditorStates | avviso `saveFailed` spento (`false &&`) | «salvataggio rifiutato: compare gm.statsSaveFailed» FALLISCE |
| FeatBrowserEscapeAndLimits | handler Esc non chiama `onClose` | «Esc closes the picker» FALLISCE |
| FeatBrowserEscapeAndLimits | avviso `feat-list-truncated` spento | «shows how many feats are listed…» FALLISCE |
| FeatBrowserEscapeAndLimits | tolta la chiamata `unregister()` allo smontaggio | «unregisters on unmount» FALLISCE (anche con la versione relativa) |
| FeatBrowserSourceAndAll | classe `detail-source` rinominata | «shows the source (publication) of the open feat» FALLISCE |

## 3. Verifiche
- I 5 file: 5/5 verdi, 28/28 test.
- Shuffle singleFork (`--pool=forks --poolOptions.forks.singleFork=true --sequence.shuffle.files --sequence.seed=N`) sui 21 file = 5 corretti + scansione + 15 vittime (`CombatantStatsEditor`, `CombatantStatsEditorFocus`, `FeatBrowserAdditionalFeats`/`DedicationFollowUp`/`SlotLevel`/`SortIt`/`UnmetPrereq`, `SessionPanel.turnEnd`, `SessionQueue.gameData`, `useEscapeToClose.dom`, `RollOutcome`, `ActiveConditions`, `ArmorOptionsModal`, `ClassModalsCr13Texts`, `CombatantConditions`): semi 1, 42, 1234 e 7 → 21/21 file, 173/173 test verdi (prima della correzione relativa di `detailModalDepth` i semi 1 e 1234 avevano 1 rosso).
- Scansione `testResetModulesScan.test.ts` verde (nessuna voce obsoleta, nessun nuovo violatore). Residui in elenco: 15 (6 UI/hook/layout/utils + 9 servizi firebase/gmSession).
- `npx tsc -b` 0 errori; `npx eslint` sui 6 file toccati 0 problemi; `npm run check:delegato -- --base lavoro/seguiti-finali-2` VERDE (controllo «area» saltato: nessun `--allow`). Suite completa non lanciata (compito del coordinatore).

## Residui UI per il lotto 4 (in `KNOWN_RESET_FILES`)
`StrikeEffectApply`, `SessionPanelRecharge`, `useAllyEffectsReconcile.hook`, `ResponsiveLayout`, `authLoadingState`, `utils/sessionCharacter`; poi i 9 servizi con mock di firebase/gmSession.

## Candidato strumento
Nessuno nuovo.

## Lezione nuova
`docs/lezioni/test-tipi-lint.md` — togliendo `vi.resetModules()` da un test, lo stato di modulo in `utils` (es. `detailModalEscape.stack`) non riparte piu' vuoto: asserzioni su valori assoluti di quello stato (profondita', contatori) vanno rese relative al valore di partenza, altrimenti falliscono solo con certi ordini di shuffle.
