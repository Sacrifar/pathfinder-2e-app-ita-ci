# Report: test rossi solo nella suite completa (stato lingua / traduzioni)

Branch `claude/test-stato-lingua` (da `origin/lavoro/effetti-stampa-forme`, ee6bbdf75).

## Causa
Non è la lingua ma la **cache dei loader**: con `isolate:false` `getFeats()`/`getSpells()`/`getGear()`/`getActions()` costruiscono la cache una volta per worker e fissano `nameIt` alla prima chiamata. Se un file del worker li chiama prima che `loadContentTranslations()` abbia riempito i dizionari, tutti i file successivi vedono nomi solo inglesi.
Polluter trovato per bisezione: `src/utils/prereqSpellWeapon.test.ts` (importa `getFeatById`/`getSpells` e non carica le traduzioni). `printActions.test.ts` + `prereqSpellWeapon.test.ts` (in sequenza, un worker) riproduce da solo il fallimento. Gli altri tre file (SummonCard, printInventory, printLevels) falliscono per lo stesso meccanismo, ognuno in base a quali file lo precedono nel worker.
Riprodotto anche con `--maxWorkers=1 --no-file-parallelism`: gli stessi 4 test rossi (SummonCard x2, printActions, printLevels; printInventory dipende dall'ordine).

## Fix
- Nuovo `src/testSetup.ts`: `await loadContentTranslations()` (idempotente) prima di ogni file.
- `vitest.config.ts`: `setupFiles: ['./src/testSetup.ts']`. (Tocca la config dei test: unico file fuori dai `*.test.ts`, richiesto dal «setup comune».)
- Nessun test indebolito, nessun codice dell'app toccato. `src/data/i18n/index.test.ts` (che parte da `vi.resetModules()`) resta verde.
- `docs/LEZIONI-AGENTI.md`: una riga.

## Comandi ed esiti
- `vitest run --no-file-parallelism --maxWorkers=1 prereqSpellWeapon printActions printLevels printInventory SummonCard i18n/index`: 6 file, 57 test verdi (prima: printActions rosso).
- Suite completa `npx vitest run` (parallela): **0 test falliti** (10131 passati, 78 skipped); 9 file in errore di raccolta «Timeout calling "fetch"» (gmSession, barbarianFeatEffects, classTrainedSkills, customGear, featSelection, rangerFeatEffects, levelSections, classProficiency, witchPatronChange), tutti non toccati; rilanciati da soli con `--hookTimeout=90000`: 9/9 verdi (189 test). Nella corsa precedente del coordinatore erano 8 file di questo tipo; l'insieme cambia a ogni corsa (carico macchina).
- `npx tsc -b`: 0 errori; eslint sui 2 file: 0; `npm run check:delegato -- --base origin/lavoro/effetti-stampa-forme`: VERDE.

## Non verificato
- Non ho lanciato `npm run test:isolated`/`test:all` (il setup è solo nella config principale).
- Il setup aggiunge il caricamento dei JSON IT una volta per worker (la corsa completa mostra «setup 107s» cumulati su più worker; durata totale 202 s, in linea con prima).
- Nel worktree c'era già `docs/report-fix/s11-materiali-scudi.md` modificato (non mio): non incluso nel commit.
