# Avanzamento del giro del banco

## Esito

Implementazione su `claude/progresso-banco`. Per i cinque rilievi della revisione e le verifiche aggiornate vedi [Correttivo 1](#correttivo-1). Nel giro iniziale l'avanzamento è stato verificato su 7 strati su 7. Le prove mirate iniziali erano 300/300 verdi contando una volta ciascuno i 132 test degli strati, i 165 del registro e i 3 del modulo. Fixture e guardie sono riportate a parte.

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

Il cronometro della stima parte all'ingresso del ciclo di verifica. Per scheda e comandi la preparazione del campione precede il ciclo e dal correttivo 1 pubblica il PG in costruzione. Gli scarti sono quelli residui dei personaggi conclusi. Le verifiche globali del piano e delle varianti restano in Vitest. Il 100% indica il completamento dei personaggi e l'esito finale resta quello di Vitest. Nessuna modifica alle guardie o al registro.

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

## Correttivo 1

Percorsi relativi a `src/certificazione/` per il modulo e i test, a `src/certificazione/strati/` per gli strati.

| ID | Esito | File | Prova |
|---|---|---|---|
| R1 | Fatto | `progresso.ts`, `progresso.test.ts`, `scheda.ts`, `scheda.cert.test.ts`, `comandi.cert.test.ts`, `scripts/progresso-banco.mjs` | Un generatore legge lo stato iniziale prima del primo PG. Durante la costruzione di rogue-01 e bard-08 legge il proprio ID nel JSON e nell'uscita del comando, con 0/2 e stima nulla. Il primo completamento porta a 1/2. Anche la prova R14–21 della scheda usa lo stesso avvio. |
| R2 | Fatto | `scelte.cert.test.ts` | Con un registro locale privo di Nimble Strike, L10 e L12 valgono un solo scarto. Seguono la voce storica mancante di rogue-15 e due cause nuove insieme a quella nota. Il test legge dal JSON i cumulativi 1, 2 e 4. Tutte le 26 prove del file sono verdi. |
| R3 | Fatto | `numeri.cert.test.ts` | Le prove 31 e 31b passano a `eseguiTutti` il callback reale `gestisciRifiuto`. Per entrambi i contatori confrontano le chiamate complete e in ordine. Il primo PG vale uno scarto se imprevisto, zero se dichiarato. Il secondo conclude con zero. |
| R4 | Fatto | `progresso.test.ts` | Quattro pubblicazioni, ciascuna con una sola `writeFileSync` nella cartella di destinazione su un nome escluso dal filtro `.json`. Ogni `renameSync` porta proprio quel file a `scheda.json` prima della scrittura successiva. Il temporaneo termina già in `.tmp`. |
| R5 | Fatto | `scripts/progresso-banco.mjs`, `progresso.test.ts` | Sul comando reale l'ordine era 0, 1, 10, 2. Il confronto numerico dei nomi mostra prima le parti 0, 1, 2, 10 di comandi e poi la parte 0 di pannelli. |

### Verifiche del correttivo

Due sessioni sullo stesso worktree hanno lavorato rispettivamente a R1–R2 e a R3–R5. La sessione R1–R2 ha eseguito le verifiche integrate. Le prove mirate sono 271/271 verdi contando ogni test una sola volta.

- `node node_modules/vitest/vitest.mjs run --config vitest.cert.config.ts` sui quattro file della tabella, parte 0 di 55 (`rogue-01`), `CERT_PROGRESSO` nella cartella `corr1-verifica-0-55` dello scratchpad. 102/102 verdi in 458,27 s. Tutti i comandi Vitest del correttivo usano `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`.
- Alle 07:07 il comando ha mostrato contemporaneamente `in costruzione rogue-01` per comandi e scheda, entrambi a 0/1 con stima assente. I tempi di costruzione rilevati sono 12.546 e 12.267 ms. Alle 07:12 comandi era a 1/1 e pannelli a 0/1. Alla fine tutti e sette i JSON riportavano 1/1, 100%, ultimo `rogue-01`, zero scarti residui e stima uguale all'aggiornamento.
- `progresso.test.ts` 4/4 e `eccezioni.test.ts` 165/165 con la configurazione principale in 17,09 s.
- `node node_modules/eslint/bin/eslint.js --no-ignore` sui sette TypeScript e sul comando MJS del correttivo, nessun errore o avviso.
- test:guardie: verde in 556 s con `npm.cmd run test:guardie`, dopo due letture stabili dei processi Node. Principale 6.047 verdi e 32 saltati, audit 195 verdi e 3 saltati, isolati 14/14 verdi. Totale 6.256 verdi e 35 saltati.
- `git diff --check` e controlli statici sui nove file verdi. Lo script `controlli-statici-809-c1.mjs` nello scratchpad usa `check-delegato-lib.mjs` per area, sezioni, residui e parità i18n. Git segnala l'ignore globale non leggibile.

Altri lettori controllati: `scripts/progresso-banco.mjs` per gli stati pubblicati, i cicli di scelte e proprietà per il conteggio e i due strati numeri e situazioni per il rifiuto.

Test visti rossi prima del fix per R1 e R2. Alla prima prova mancava `preparaCampione`. Alla seconda il campo `scarti` era assente invece di valere 1.

Per R3 entrambe le varianti sono risultate rosse in assenza di `gestisciRifiuto`, poi verdi in 21,42 s. La prima versione con `it.each([false, true])` rendeva il file non verificabile da due prove di `eccezioni.test.ts`. I test 31 e 31b hanno ora titoli fissi, introdotti dopo l'avvio del giro degli strati. Ripetuto tutto `numeri.cert.test.ts` sulla stessa parte, 37/37 verdi in 52,89 s, poi riprovato anche il registro con esito positivo.

Per R4 il test rafforzato era già verde sullo scrittore esistente. Per R5 la prova del comando è fallita sull'inversione tra 2 e 10, poi `progresso.test.ts` è passato 4/4.

Il correttivo resta senza commit. Il giro mirato copre una parte su 55 e tutti i test dei quattro file toccati. Giro completo, suite completa, build e `tsc -b` esclusi dalle verifiche locali. Come nel giro iniziale, i controlli di `check:delegato` sono stati eseguiti separatamente per rispettare il limite di due processi Vitest. Le fixture QA sono comprese nelle guardie.

**Correttivo 2** — R6 chiuso. Le prove 31 e 31b di `numeri.cert.test.ts`, rosse prima della correzione, verificano una sola chiamata alla funzione di stampa simulata con il messaggio esatto e l’a capo. I due rifiuti fittizi sono spariti dal log. Il giro reale mantiene `process.stdout`. Verdi 2/2 prove mirate e 4/4 in `progresso.test.ts`, ESLint pulito.
