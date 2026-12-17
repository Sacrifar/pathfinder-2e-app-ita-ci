# Avanzamento del giro del banco

## Esito

Implementazione su `claude/progresso-banco`, senza commit. Avanzamento verificato su 7 strati su 7. Le prove mirate sono 300/300 verdi contando una volta ciascuno i 132 test degli strati, i 165 del registro e i 3 del modulo. Fixture e guardie sono riportate a parte.

## File e comportamento

`src/certificazione/progresso.ts` pubblica lo stato iniziale e quello di ogni personaggio con un file temporaneo e una rinomina nella stessa cartella. Senza `CERT_PROGRESSO` restituisce una funzione inerte. La percentuale è arrotondata all'intero. La fine stimata è l'inizio più il tempo medio per personaggio moltiplicato per il totale. Prima del primo completamento la stima e l'ultimo personaggio sono nulli.

Altri lettori controllati: nessuno preesistente per il nuovo dato. `scripts/progresso-banco.mjs` legge gli orari ISO in ora locale. Uso in `docs/COMANDI.md`.

Ogni giro usa una cartella dedicata. I file si chiamano `<strato>.json` oppure `<strato>-<parte>-di-<parti>.json` con l'indice a partire da zero. Ogni parte ha come totale il numero di personaggi che ha selezionato. Due giri della stessa parte dello stesso strato richiedono cartelle diverse.

| File in `src/certificazione/strati/` | Strati e criteri |
|---|---|
| `numeri.cert.test.ts` | `numeri` e `situazioni` condividono il ciclo. Ognuno conta le proprie voci non dichiarate e superate. Un rifiuto di sessione conclude il personaggio per entrambi, con uno scarto per ciascuno se imprevisto. |
| `scelte.cert.test.ts` | `scelte` e `proprieta` hanno due cicli. Si contano le cause nuove, le voci storiche non riscontrate e le verifiche di concessioni, rimozioni e copie fallite. Il test di Nimble Strike verifica ancora la stessa causa e in più il conteggio zero per la causa registrata. |
| `scheda.cert.test.ts` | `scheda` conta gli scarti restituiti da `esiti` dopo 40 viste. |
| `comandi.cert.test.ts` | `comandi` e `pannelli` pubblicano separatamente gli scarti di `esiti` dopo 80 viste ciascuno. |

Il cronometro parte all'ingresso del ciclo di verifica. Per scheda e comandi la preparazione del campione precede il ciclo. Gli scarti sono quelli residui dei personaggi conclusi. Le verifiche globali del piano e delle varianti restano in Vitest. Il 100% indica il completamento dei personaggi e l'esito finale resta quello di Vitest. Nessuna modifica alle guardie o al registro.

## Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run src/certificazione/progresso.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` verde 3/3 in 14,75 s.
- `CERT_PARTI=42`, `CERT_PARTE=0`, `CERT_PROGRESSO` nella sottocartella `giro-banco` dello scratchpad, `node node_modules/vitest/vitest.mjs run --config vitest.cert.config.ts src/certificazione/strati --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Monitor attivo sul processo e sui JSON. A metà di scelte, `rogue-01` 1/2 (50%), inizio 05:25:03.913 UTC, aggiornamento 05:25:22.261, fine stimata 05:25:40.609. Secondo personaggio `bard-08` per il resto 0 degli indici 0 e 42 su 55.

- Giro verde 132/132 in 1.032,89 s. `node scripts/progresso-banco.mjs` ha mostrato comandi a 1/2 dopo 314,100 s, fine stimata 06:37:58 locali, poi a 2/2 alle 06:38 mentre pannelli partiva da 0/2. Lettura PowerShell dei sette file finali con controllo di nome, 2/2, 100%, ultimo `bard-08`, zero scarti, aggiornamento successivo all'inizio e uguale alla stima di fine. Nessun temporaneo residuo.
- `node node_modules/vitest/vitest.mjs run src/certificazione/progresso.test.ts src/certificazione/eccezioni.test.ts src/utils/qaFixtures.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` verde in 61,26 s. Progresso 3/3, eccezioni 165/165 e fixture 3.479 verdi con 32 saltate.
- `node node_modules/eslint/bin/eslint.js --no-ignore` sui sei TypeScript modificati e sul comando MJS verde, nessun messaggio. L'opzione include anche `scripts/`, esclusa di norma dalla configurazione.
- test:guardie: verde in 619 s con `npm.cmd run test:guardie`, dopo due letture stabili dei processi Node. Principale 6.047 verdi e 32 saltati, inclusa `storageWritesScan.test.ts` 24/24. Audit 195 verdi e 3 saltati. Isolati 14/14 verdi. Totale 6.256 verdi e 35 saltati.
- `git diff --check` verde. Lo script nello scratchpad `controlli-statici-progresso.mjs` usa le funzioni di `scripts/check-delegato-lib.mjs` per verificare l'elenco esatto dei nove file, area, residui, sezioni del report e parità i18n. Verde. Git avvisa che non può leggere il file ignore globale dell'utente.

## Checklist

1. Rosso prima del fix — parziale, errore di raccolta indicato sotto.
2. Stringhe bilingui — n.a., comando in italiano per il coordinatore.
3. Nomi inglesi — n.a., il comando riporta l'ID del copione.
4. Slug e ID Foundry — n.a., nessun rilevatore di talento nuovo.
5. Livello — n.a., nessun cambio al builder.
6. Righe situazionali — n.a., nessun cambio al pannello.
7. Inventario — n.a., nessun dato di gioco salvato.
8. Desktop e mobile — n.a., nessuna modifica alla scheda.
9. Doppia applicazione — sì, un incremento per personaggio e strato, anche quando due controlli usano lo stesso ciclo.
10. Corrispondenza del report — sì, incrociati punti di aggiornamento, JSON e log.
11. Manuale — n.a., nessuna regola di gioco.
12. Advisor — n.a., non disponibile.
13. Estensioni ad altri oggetti — n.a., nessuna.
14. Test dell'area — sì, cartella degli strati sul campione del brief e test del modulo.
15. Lettori — sì, modulo e comando provati insieme.
16. Collisioni — sì, file indipendenti per strato e parte, temporaneo distinto per processo.

## Test visti rossi prima del fix

`src/certificazione/progresso.test.ts` è andato in errore in raccolta per il modulo ancora assente. I tre test non sono stati eseguiti in quel giro. Il controllo aggiuntivo della causa registrata in `scelte.cert.test.ts` è nato con la modifica alla funzione che conta gli scarti.

## Advisor

Nessuna consultazione, strumento non disponibile.

## Da ricontrollare nel browser

Nessuna schermata interessata.

## Non verificato

Giro da 55 personaggi, suite completa, build e `tsc -b` completo fuori dalle verifiche locali del brief. Non ho eseguito il comando aggregato `check:delegato` perché imposta `maxForks=3` per i test vicini. Con il limite di due del brief ho eseguito separatamente i controlli statici, il lint, le fixture e i test interessati, usando la configurazione dedicata per gli strati.

## Decisioni richieste

Nessuna.

## Candidato hook

`Get-CimInstance Win32_Process` in sandbox ha dato accesso negato. La richiesta di autorizzazione non è andata a buon fine. Usare due letture di `Get-Process -Name node` con ID, CPU, avvio e memoria come in `docs/lezioni/shell-comandi.md`.
