# Suite di test stabile (`npm run test:all`)

**Esito**: risolto con una sola riga di configurazione. `npm run test:all` verde due volte di fila su `lavoro/effetti-stampa-forme` (3817e30ac) + questa modifica: 0 file falliti, 0 test falliti.

## Causa (confermata)
Carico, non un ciclo di import. Con un fork per core (12) il processo principale di vite-node non regge le richieste RPC `fetch` dei JSON: `import.meta.glob` eager su `class-features/*.json` (741 file, 5 glob in `classFeatures.ts`/`archetypeChoiceOptions.ts`/`embedResolver.ts`/`sorcererBloodlineSpells.ts`/`witchSpells.ts`, più `wizardArcaneSchool.ts`) viene ripetuto in ogni worker, e il timeout RPC fisso di 60 s di vitest 2.1.9 (birpc, non configurabile) scatta a file diversi a ogni corsa. «getClasses / cleanDescriptionForDisplay is not a function» sono la conseguenza a cascata: il worker perde un modulo a metà import e, con `isolate:false`, i file successivi nello stesso worker vedono un modulo rotto. Con 6 fork nessuno dei sintomi compare e non c'è nessun ciclo reale (nessun `undefined` senza timeout).

## File cambiati
- `vitest.config.ts`: `poolOptions: { forks: { maxForks: 6, minForks: 1 } }` + commento.

## Comandi ed esiti
| Corsa | File | Test | Durata |
|---|---|---|---|
| Prima (log Coord-A, 12 fork) | 7 falliti / 715 | 10113 passati | 156 s (collect 698 s) |
| 6 fork, `vitest run` diretto | 715 passati | 10325 passati, 4 skipped | 131 s |
| `npm run test:all` n.1 | 715 passati + 2 isolati | 10325 + 27 | 157 s totali (127 s principale + 13 s isolata + generate) |
| `npm run test:all` n.2 | 715 passati + 2 isolati | 10325 + 27 | 148 s totali (120 s + 13 s + generate) |

Nota: i 10325 test (contro 10113) includono i test dei file che prima fallivano in raccolta.

## Note
- `--maxWorkers=N` da CLI dà «minThreads and maxThreads must not conflict» con vitest 2.1.9: per sperimentare usa `--poolOptions.forks.maxForks=N --poolOptions.forks.minForks=1`.
- Il tetto 6 non è stato confrontato con 8 o 4: non serve per l'obiettivo. Una macchina con altre sessioni attive (QA, dev server) potrebbe richiedere ancora meno.

## Non verificato
- Stabilità con carico esterno alto (altre sessioni che girano insieme): due corse sono un campione piccolo.
- `vitest.isolated.config.ts` non toccato (13 s, mai fallito).
- Non ho ridotto il costo dei glob eager su `class-features` (sarebbe codice dell'app): è la causa di fondo, un'ottimizzazione possibile ma fuori ambito.
