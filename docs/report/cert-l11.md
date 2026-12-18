# L11 – Browser nel giro di certificazione

## Esito

Implementati il lavoro Chromium e il finale su `claude/cert-l11`, base `e9a37d126` di `lavoro/migliorie-6`. Nessun commit, push o avvio della CI. File dei rilievi vuoto. Il primo giro pubblico spetta al coordinatore.

**Rilievo sul campione reale** — La parte 0/10 supera Vitest. La rigenerazione dei copioni si ferma prima di Chromium sul comando 20 di `rogue-21`, salvataggio del primo livello. `psychicArchetype.lastUpdated` cambia da `2026-12-18T16:11:42.494Z` a `2026-12-18T16:13:37.375Z`. In `src/utils/psychicArchetype.ts` la creazione della dedizione usa `new Date().toISOString()`. Il confronto in `verificaParte` vede i due orari. Per riprodurre usare i comandi locali di COMANDI con parte 0 di 10. Il problema è emerso prima della modifica allo script QA.

## File e comportamento

- `.github/workflows/giro-banco.yml` e `scripts/giro-banco/matrice.mjs` dividono la matrice in 20 lavori per gli strati lunghi, 10 di salvataggio e 10 browser. Appena termina la matrice salvataggio, ciascun browser scarica solo `parte-salvataggio-N` dal run corrente, installa Playwright 1.64.1 e Chromium, genera i dati e costruisce `dist` con Vite. La configurazione `QA_BUILD=dist` avvia l'anteprima tramite la API di Vite dentro lo script QA.
- `pacchetto.mjs` e `revisione.mjs` controllano origine, parte, tentativo, run e codice del produttore prima della ripetizione. `scripts/qa/certificazione.mjs` con `src/certificazione/progresso.ts` registra ogni PG dopo la chiusura del contesto, anche in caso di scarto. Cartelle distinte per copioni e avanzamenti.
- `finale.mjs` controlla ogni esito contro il piano indipendente anche se uno dei lavori è fallito o saltato. Nove righe, compresa quella del browser. I tempi delle parti sono in `durateMs` e nel riepilogo. `finale.test.mjs` e `workflow.test.mjs` verificano produttore, aggregazione e collegamenti del workflow.
- `docs/COMANDI.md` descrive il lancio pubblico, il controllo prima di deploy e certificazione e la riproduzione locale. `docs/MAPPA-APP.md` segue il passaggio da un artefatto all'altro. Aggiornati insieme `docs/audit/INVENTARIO-COPERTURA.md` e la sezione corrispondente della sua fonte `scripts/audit/inventario-copertura.mjs`. Nessun ricalcolo delle tabelle storiche.
- `docs/DELEGA.md` richiede il controllo per tutte le classi certificate nello stesso lotto della correzione. `docs/BUG-REGISTRO.md` usa il prefisso `[fuga]` nel sintomo e il riferimento alla prova nel campo Fix. Restano le dieci colonne esistenti.

Altri lettori controllati: `salvataggio.cert.test.ts`, `preparaParte`, `piano-browser.mjs`, `piano.ts`, `progresso-banco.mjs`, `ci-pubblica.sh`, `pw.mjs`, `ambiente-qa.mjs`, `vite-effimero.mjs`.

## Tempi e scelta delle parti

Con 57 PG e 10 parti, gli indici 0–6 ricevono 6 PG ciascuno, 7–9 ne ricevono 5. Misurati sulla parte 0/10 93,99 s di Vitest, inclusi 61,20 s per i sei PG. Il file pesa 1.035.922 byte. Il log locale di L10 riporta 126,26 s per due PG in Chromium su build pronta e 161,34 s con 34 s di build QA. Uso circa 63 s/PG per la sola ripetizione come stima, con la rigenerazione attuale conteggiata a parte.

La rigenerazione della stessa parte con `piano-browser.mjs` ha richiesto 74,57 s. Per sei PG stimo (94 + 75 + 6 × 63) × 1,6 / 60 ≈ 14,6 minuti per i processi sui runner, usando il fattore indicativo del progetto §2.8. Aggiungendo circa 5 minuti per la preparazione di ciascuno dei due lavori (stima di [ci-matrice.md](ci-matrice.md)), restano circa 10 minuti entro i 35 per build, installazione Chromium, code e finale. Con sei parti fino a dieci PG alla volta, la sola ripetizione richiederebbe quasi 7 minuti in più. La durata del run su Actions va misurata dal coordinatore.

## Comandi eseguiti

- `npm run test:cert -- src/certificazione/strati/salvataggio.cert.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con `CERT_BROWSER` nello scratchpad e parte 0/10. 12/12 verdi. Chiamata a `leggiParte` sul risultato reale rossa per il timestamp.
- `node --test --test-concurrency=1 scripts/giro-banco/*.test.mjs scripts/qa/certificazione.test.mjs` verde, 79 + 12 prove. Dopo l'aggiunta del test YAML e dei tempi, ripetuti i file di `scripts/giro-banco/` con 81/81 verdi in 14,99 s.
- test:guardie: verde in 667 s. Principale 96 file con 6.048 prove superate, audit 14 file con 195 superate e isolati 3 file con 14 superate. Totale 6.257 verdi e 35 saltate.
- Confronto diagnostico nello scratchpad fra il JSON originale e l'uscita di `piano-browser.mjs`. Su 930 comandi e sei archivi finali, 21 differenze esclusivamente in `rogue-21.psychicArchetype.lastUpdated` (20 livelli e riapertura). Controllati anche piano e mappe degli slug. Nessun campo escluso dal confronto.
- `npx eslint --no-ignore` con `no-unused-vars`, `no-unreachable` e `no-dupe-keys` sugli script del giro, sullo script QA e sul generatore dell'inventario verde. La configurazione normale ignora `scripts/`.
- `npm run check:delegato -- --no-tsc --base lavoro/migliorie-6 --allow …` con i percorsi del lotto e `VITEST_MAX_FORKS=2` verde. Area, residui, sezioni, parità, ESLint sul file TypeScript, fixture QA e test vicino a `progresso.ts` superati. TypeScript mirato su `progresso.ts` con `--noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --types node --strict --skipLibCheck` verde.
- Vitest mirato su `src/utils/bugRegistryAreas.test.ts` 2/2 verde con 1–2 fork. Confrontate le 18 righe della nuova sezione tra generatore e inventario, identiche. `git diff --check` pulito.

## Test visti rossi prima del fix

In `scripts/giro-banco/finale.test.mjs` fallivano i due controlli dei rilanci nuovi, il verde a nove righe, i sette casi «rosso nel browser» (mancante, scarto, doppione, parte sbagliata, punta, giro, codice), salvataggio fallito e browser saltato. Poi visti rossi i sei casi «pacchetto browser con salvataggio» prima di collegare il produttore. Prove della suddivisione, tempi e lettura YAML aggiunte ad implementazione avviata.

## Checklist

1. Rosso prima del fix — sì per i casi di regressione del finale e del produttore. Le prove aggiunte dopo sono indicate sopra.
2. EN e IT — n.a. Nessuna stringa dell'app.
3. Inglese nell'interfaccia — n.a. Nessun testo a schermo.
4. Slug e ID — n.a. Invariata la risoluzione dei talenti.
5. Livello — n.a. Nessuna soglia modificata.
6. Righe situazionali — n.a. Nessun intervento sui modificatori.
7. Inventario — n.a. Nessun cambiamento ai dati del giocatore.
8. Desktop e mobile — n.a. Nessuna schermata modificata. Chromium ripete il percorso desktop inglese di L10.
9. Doppia applicazione — n.a. Nessun effetto di gioco.
10. Riscontro sul codice — sì. Matrici, errori, piano, progressi e perimetro del browser distinti dal giro reale ancora da eseguire.
11. Manuale — n.a. Nessuna regola di gioco.
12. Advisor — n.a. Strumento assente.
13. Altri oggetti — n.a. Nessun oggetto modificato.
14. Test dell'area — sì. Raccolta, YAML, certificazione QA e salvataggio mirato. Controlli completi riservati alla CI.
15. Lettori — sì. Dal file scritto da Vitest all'esito scaricato da `ci-pubblica.sh`.
16. Collisioni — sì. Prove di doppioni, parte errata, altro run e altra punta. Il browser usa cartelle distinte per ingresso e uscita.

## Da ricontrollare nel browser

Con il commit di L11 eseguire da Git Bash `CI_BASE=claude/cert-l11 GIRO=banco ATTENDI=1 bash scripts/ci-pubblica.sh claude/cert-l11 banco-l11`. Nei log di Chromium verificare per ogni PG le scritture L1–L20 e la riapertura, con 5 o 6 PG per parte. Atteso per la certificazione in `esito-banco` il verde con tutte le nove righe a 57/57 e scarti 0. Confrontare i tempi dei lavori e le code con i circa 35 minuti del giro precedente. Nessuna modifica alle schermate.

## Non verificato

Giro intero, build di produzione, suite completa, audit separati e `tsc -b` riservati alla CI.

## Decisioni richieste

Estensione dell'elenco chiuso dei volatili per il timestamp dello Psichico, con prova della presenza del campo e dei dati adiacenti. Il test esistente conta esattamente 13 voci. In attesa dell'autorizzazione prevista da DELEGA per cambiare l'aspettativa di L8 ho lasciato invariati `volatili.ts`, `volatiliJson.ts` e `volatili.cert.test.ts`. Allo stato attuale è atteso un rosso nella parte browser 0/10.

## Advisor

Nessuna consultazione, strumento non disponibile.

## Candidato strumento

Una data annidata nello stato di una dedizione può cambiare anche tra due costruzioni identiche. Una prova che confronti due copioni dello stesso PG in istanti diversi prima di avviare Chromium isolerebbe questi casi. Il controllo completo in `leggiParte` li segnala già quando riceve quel PG.

ESITO: job browser sì (parti 10), finale esteso e provato sì, documenti sì, regola fughe sì, guardie verdi sì

## Correttivo 1

Su `claude/cert-l11`, base `48fc5bf20`. I sette rilievi provengono dal registro della PR #815. Il coordinatore ha autorizzato l’estensione della lista chiusa a 14 voci per D1. Nessuna modifica all’app.

### File e comportamento

- R1 e D1. `volatili.ts` elenca `psychicArchetype.lastUpdated`. In `volatiliJson.ts` la normalizzazione condivisa dai test e da Chromium richiede, se la dedizione è presente, un orario valido nel formato di `Date.toISOString()`. Sulla sola copia per il confronto lo porta a `1970-01-01T00:00:00.000Z`. Resta visibile la perdita del campo e ogni differenza nelle altre proprietà. La prova in `volatili.cert.test.ts` costruisce due stati con l’orologio controllato e verifica anche la mancata modifica dell’originale, una data inesistente, un formato errato, l’assenza del campo, un trucchetto diverso e un omonimo su un altro percorso.
- R2. `scripts/qa/certificazione.mjs` espone il ciclo `ripetiParte` usato dal comando. Le prove in `certificazione.test.mjs` registrano l’ordine di apertura, ripetizione, chiusura e avanzamento per due PG. Coprono successo, gesto fallito e `pageerror` sul primo PG, con prosecuzione sul secondo e codice finale. Anche il processo figlio di `scripts/giro-banco/finale.test.mjs` usa il ciclo e l’avanzamento reali. Conserva il codice sentinella 7 per verificare la propagazione dal figlio.
- Sul campione reale, scelta la Dedizione dello Psichico, `ClassModalHost.tsx` propone le due finestre disponibili. Per il gesto `racket` lo script QA chiude la finestra del Ladro oppure il selettore «Class mechanics» tramite il suo pulsante «Close». Per riaprire il PG usa il menu della scheda, «Back to Home» e «Load Character». Non dipende più dal numero di voci lasciate in cronologia dalle finestre (`useBackToClose.ts`). Invariati i confronti sui salvataggi.
- R3 e R4. In `workflow.test.mjs` verificati i tre upload, il ripristino del pacchetto unico, il controllo finale e la pubblicazione di `esito-banco` anche in caso di errore al primo tentativo. Controllati `job.status`, punta, strato, parte, divisore e cartella di avanzamento effettivi per i processi delle tre matrici. YAML invariato.
- R5. Prima di pubblicare, `avviaProgressoBrowser` confronta dispositivo e identificativo delle directory con `statSync` a precisione intera. Un collegamento alla stessa cartella viene respinto. La prova usa una junction Windows e rilegge il copione byte per byte, poi verifica l’avanzamento in una cartella nuova.
- R6 e R7. `scripts/audit/inventario-copertura.mjs` filtra i file `.cert.test.ts` e `.cert.test.tsx` prima delle quattro tabelle e del calcolo del rischio. `scripts/giro-banco/inventario.test.mjs` verifica il filtro, la classificazione reale di `piano.test.ts` come guardia e la corrispondenza della riga K14 con `docs/audit/INVENTARIO-COPERTURA.md`. Allineati fonte e K14 del documento, senza rigenerare le tabelle storiche. K14 distingue la costruzione desktop nel giro avviato a mano dagli altri percorsi QA.

Altri lettori controllati: `proprieta.ts`, `salvataggio.ts`, `copioneBrowser.ts`, `piano-browser.mjs`, `perApertura`, `attendiSalvataggio`, `ripeti`, `progresso.ts`, `pacchetto.mjs`, `finale.mjs`, `giro-banco.yml`, `vitest.config.ts`, `test-guardie.mjs` e `qa/flussi/indice.mjs`.

### N1 — Orari in atteso

Prima della normalizzazione nuova, eseguito `piano-browser.mjs` con vite-node e `vitest.cert.config.ts` in sequenza sulle parti 0–9/10. Verificati ID e ordine di ciascuna parte, 57 PG distinti, 1.197 archivi (20 salvataggi e una riapertura per PG). Ricerca ricorsiva di stringhe con data ISO e ora, sequenze di 13 cifre e numeri di valore assoluto almeno 10¹². Un solo percorso, `atteso.psychicArchetype.lastUpdated`. Le 63 occorrenze sono 21 per ciascuno di `rogue-21` (0/10), `rogue-22` (1/10) e `rogue-23` (2/10). Sono orari reali scritti da `src/utils/psychicArchetype.ts` con `new Date().toISOString()`. Nessun altro campo e nessun numero da `Date.now()`.

### Test visti rossi prima del fix

- R1. `volatili.cert.test.ts`, conteggio 13 anziché 14 e «due costruzioni dello Psichico». `certificazione.test.mjs`, «il copione rigenerato» falliva al primo salvataggio.
- R2. Prove sul ciclo dopo l’estrazione. Togliendo in memoria la chiamata alla ripetizione falliscono tutti e tre i casi. Togliendo l’assegnazione dello scarto falliscono i due percorsi d’errore.
- R3 e R4. Le vecchie prove accettavano quattro alterazioni in memoria del workflow. Le nuove falliscono se i passi dopo un errore sono disabilitati, `CERT_PREPARAZIONE` è fisso a success, `CERT_PARTE` è fisso a zero o l’upload usa la cartella sbagliata.
- R5. «Un alias della cartella» falliva per mancato rifiuto della junction. R6 e R7. «Le tabelle ordinarie» includeva i tre file del banco e «K14» trovava la vecchia negazione.
- R6. Verificata anche la classificazione diretta dei file esclusi, inizialmente etichettati come `suite` da `runTag`.
- Chromium reale. Primo tentativo dopo la correzione della data, `rogue-21` rosso al gesto `racket` L1 per timeout di 15 s su `.class-modal-close`. Il ciclo ha registrato lo scarto e completato `bard-04` con 177 comandi e archivio identico.
- Secondo tentativo, 20 salvataggi conformi per `rogue-21`, poi timeout di 15 s su `waitForURL('**/characters')` dopo un solo `goBack()`. Anche in questo caso il secondo PG è arrivato in fondo.

### Comandi eseguiti

- `node --test --test-concurrency=1 scripts/giro-banco/*.test.mjs scripts/qa/certificazione.test.mjs` verde, 103/103 in 58,44 s. Ripetuto dopo le ultime modifiche a `runTag` e ai gesti QA, 103/103 in 58,75 s.
- `node node_modules/vitest/vitest.mjs run --config vitest.cert.config.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1 src/certificazione/strati/volatili.cert.test.ts src/certificazione/strati/salvataggio.cert.test.ts` con `CERT_PARTE=0`, `CERT_PARTI=10` e `CERT_BROWSER` nello scratchpad. 17/17 verdi in 103,59 s. Rigenerazione e verifica indipendente con `leggiParte` superata per i sei PG.
- Chromium con Playwright e Vite dev sulla porta 5195. Lo script nello scratchpad ha verificato la parte intera con `leggiParte`, selezionato `rogue-21` e `bard-04` e chiamato `ripetiParte` con `ripeti` reale, in inglese a 1440 × 900. Terzo tentativo verde. Ladro 138 comandi in 98,32 s e Bardo 177 in 94,52 s. Per ciascuno 20 salvataggi e archivio identico alla riapertura. Avanzamento finale 2/2 con 0 scarti, codice 0. Server e browser chiusi.
- ESLint verde sui tre file TypeScript e sui sei script con `--no-ignore` e regole `no-unused-vars`, `no-unreachable`, `no-dupe-keys`.
- test:guardie: verde in 650 s con `npm.cmd run test:guardie`, massimo due fork. Principale 96 file, 6.048 superate e 32 saltate. Audit delle guardie 14 file, 195 superate e 3 saltate. Isolati 3 file e 14 superate. Totale 6.257 superate e 35 saltate.
- `npm.cmd run check:delegato -- --no-tsc --base 48fc5bf20 --allow …` con `VITEST_MAX_FORKS=2` rosso per il solo «No test files found». La configurazione principale esclude proprio `volatili.cert.test.ts`, verde 5/5 con la configurazione del banco. Area, residui, sezioni, dati, parità, ESLint e fixture QA verdi. `git diff --check` pulito.

### Checklist del correttivo

1. Rosso prima del fix — sì per i difetti riprodotti. Per le guardie, regressioni simulate in memoria come indicato sopra.
2. EN e IT — n.a. Nessuna stringa nuova nell’app.
3. Inglese in italiano — n.a. Il copione usa la UI inglese prevista.
4. Slug e ID — n.a. Invariata la risoluzione.
5. Livello — sì, salvataggi da 1 a 20 per entrambi i PG.
6. Righe situazionali — n.a. Nessuna modifica.
7. Inventario del PG — n.a. Nessuna modifica ai dati.
8. Desktop e mobile — n.a. Nessuna schermata modificata. Provato il copione desktop.
9. Doppia applicazione — n.a. Nessuna regola di gioco.
10. Riscontro sul codice — sì, conteggi verificati negli esiti e nella scansione.
11. Manuale — n.a. Solo strumenti del banco.
12. Advisor — n.a. Nessuna consultazione, strumento assente.
13. Altri oggetti — n.a. Nessun oggetto coinvolto.
14. Prove dell’area — sì, Node, salvataggio, volatili, Chromium e guardie.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, prova con junction e verifica del copione intatto.

### Limiti e consegna

La decisione D1 è attuata. Nessuna decisione pendente. Da ricontrollare in CI la build di produzione e il giro intero, inclusi gli altri 55 PG in Chromium. Suite completa, audit separati e `tsc -b` non eseguiti in locale. Nessun commit, push o cambio di branch.

Lezione nuova: `docs/lezioni/shell-comandi.md` — in PowerShell, se `npm.ps1` non è firmato, usare `npm.cmd run` con gli stessi argomenti.

Candidato hook: per i file `.cert.test.ts(x)` selezionati da `check:delegato` usare `vitest.cert.config.ts` con una parte esplicita. La configurazione principale li esclude. Per le prove in sandbox avviare gli script esterni dalla radice del worktree, lasciando lì anche la directory corrente di Vite. Con CIM negato, due letture di `Get-Process` hanno confermato che l’unico Node presente era inattivo.

ESITO: rilievi chiusi 7 su 7 (rifiutati con prova 0), orari trovati 1, prova browser rogue-21 verde sì, guardie verdi sì

## Correttivo 2

R5 su `claude/cert-l11`, base `8b46d0740`. Su Windows il controllo del correttivo 1 confronta già dispositivo e inode con `statSync` e rifiuta sia `copioni` e `COPIONI` sia una junction alla stessa cartella. In entrambi i casi il copione resta intatto. Chiamando direttamente `progresso('browser')` prima di questo correttivo, la pubblicazione iniziale a zero PG lo sostituiva.

### File e comportamento

`progresso.ts` e `pacchetto.mjs` usano la stessa funzione `nomeAvanzamento`. Solo per il browser il nome diventa `progresso-browser-N-di-M.json` o `progresso-browser.json` per una parte sola. Il copione mantiene `browser-N-di-M.json`. Restano il controllo delle cartelle in `certificazione.mjs` e la scrittura atomica. Aggiornata la voce Chromium in `docs/MAPPA-APP.md`.

Altri lettori controllati: `progresso-banco.mjs` esclude i copioni prima di aprirli. `finale.mjs` legge soltanto `esito.json` per ciascun pacchetto, quindi il suo codice resta invariato. In `finale.test.mjs` il pacchetto legge il nuovo file reale e il finale riceve i due PG e lo scarto del secondo anche nel caso senza piano. Controllati anche `salvataggio.ts`, `leggiParte`, `scelte.cert.test.ts`, `giro-banco.yml` e `ci-pubblica.sh`.

### Test visti rossi prima del fix

- `certificazione.test.mjs` — entrambi gli alias perdevano il copione all’avvio diretto del contatore. La prova della cartella nuova e «pacchetto browser con salvataggio conforme» in `finale.test.mjs` fallivano per assenza del nuovo file.
- `progresso.test.ts` — «stampa solo gli avanzamenti browser» falliva perché il comando interpretava anche un copione con JSON incompleto.

### Comandi eseguiti

- `node --test --test-concurrency=1 scripts/giro-banco/*.test.mjs scripts/qa/certificazione.test.mjs` verde, 105/105 in 59,63 s. Eseguiti entrambi gli alias su Windows, nessun salto.
- `node node_modules/vitest/vitest.mjs run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/certificazione/progresso.test.ts` verde, 6/6 in 12,21 s.
- ESLint verde sui due file TypeScript e sui cinque script. Per gli script usati `--no-ignore` e le regole `no-unused-vars`, `no-unreachable` e `no-dupe-keys`. TypeScript mirato su `progresso.ts` verde con `--noEmit --target ES2022 --module NodeNext --moduleResolution NodeNext --types node --strict --skipLibCheck`.
- `npm.cmd run check:delegato -- --no-tsc --base 8b46d0740 --allow …` con `VITEST_MAX_FORKS=2` verde sui nove file, comprese fixture QA e prove di progresso. `git diff --check` pulito.
- test:guardie: verde in 646 s con `npm.cmd run test:guardie`. Principale 6.048 superate e 32 saltate, audit 195 superate e 3 saltate, isolati 14 superate. Totale 6.257 superate e 35 saltate. Con accesso CIM negato, più letture di `Get-Process` hanno confermato prima dell’avvio che il solo processo Node rimasto era inattivo.

### Checklist del correttivo

1. Rosso prima del fix — sì, quattro prove Node e una Vitest.
2. EN e IT — n.a. Nessuna stringa dell’app.
3. Inglese in italiano — n.a. Nessun testo di gioco.
4. Slug e ID — n.a. Nessuna modifica.
5. Livello — n.a. Nessuna soglia.
6. Righe situazionali — n.a. Nessun modificatore.
7. Inventario — n.a. Nessun dato del PG modificato.
8. Desktop e mobile — n.a. Nessuna schermata.
9. Doppia applicazione — n.a. Nessun effetto di gioco.
10. Riscontro sul codice — sì, controllati nomi, esiti e conteggi.
11. Manuale — n.a. Nessuna regola di gioco.
12. Advisor — n.a. Strumento assente, nessuna consultazione.
13. Altri oggetti — n.a. Nessun oggetto coinvolto.
14. Prove dell’area — sì, giro banco, certificazione QA e progresso.
15. Lettori — sì, dal file sul disco al comando locale e al riepilogo finale.
16. Collisioni — sì, stesso copione verificato dopo il rifiuto, la pubblicazione iniziale diretta e il primo aggiornamento per ciascun alias.

### Limiti e consegna

Nessuna decisione pendente. Nessuna modifica all’app. Chromium reale non ripetuto per questo correttivo. Il giro intero, la build, la suite completa, gli audit separati e `tsc -b` restano in CI. Nessun commit, push o cambio di branch.

ESITO: R5 chiuso sì, prove verdi sì

## Correttivo 3

PR #815, branch `claude/cert-l11`, base `2f36cec2c`. Rilievi aggiuntivi assenti. Ho confrontato i sette log del run 50358708532 con i clic e i salvataggi locali.

### Causa e correzione

Un difetto del copione. Il Truffatore apre due volte gli aumenti iniziali, prima con DES e poi con la chiave della dedizione. `AbilityBoostModal` parte con le fonti vuote e le popola in `useEffect`. Alla riapertura `evaluateAll` può restituire subito zero pulsanti selezionati. I clic successivi aspettano i pulsanti, che a quel punto sono già selezionati. `toggleBoostSource` toglie quindi entrambi gli aumenti di stirpe. La finestra applica esattamente le scelte rimaste.

In `scripts/qa/certificazione.mjs` il gesto aspetta il primo pulsante visibile della fonte prima di leggerne le selezioni. La fonte può legittimamente non avere alcuna scelta attiva. Invariati l'ordine dei gesti, i dati attesi, i confronti, le eccezioni e i volatili. Nessuna modifica all'app.

Altri lettori controllati: `azioni.ts`, `copioneBrowser.ts`, `piano-browser.mjs`, `AbilityBoostModal.tsx`, `boostActions.ts`, `CharacterSheetPage.tsx`, `SkillTrainingModal.tsx`, `attendiSalvataggio` e `ripeti`.

### Test visti rossi prima del fix

`scripts/qa/certificazione.test.mjs` — «aumenti iniziali: alla riapertura cambia la chiave senza spegnere la stirpe». Con i pulsanti disponibili soltanto al primo gesto che ne attende la presenza restava selezionata la sola INT di classe. Mancavano INT e COS di stirpe.

### Riproduzione in Chromium

Vite dev sulla porta 5195, Chromium a 1440 × 900 in inglese. Nello scratchpad `c3-browser.mjs` richiama `ripetiParte` e `ripeti` di `scripts/qa/certificazione.mjs` su un PG alla volta, ogni volta in un contesto nuovo. Copione di `rogue-25` da `salvataggio.cert.test.ts` (parte 24/57, 12/12 verdi), gli altri da `piano-browser.mjs` con un indice per volta su 57. Stessi copioni prima e dopo.

Con i tempi normali di Vite dev i nove PG passavano già prima della modifica. Per riprodurre lo scarto in modo deterministico, solo nello scratchpad ho ritardato di 200 ms il primo `MessagePort.postMessage` alla seconda apertura degli aumenti, lasciando invariati i dati e i clic. Ho registrato i pulsanti letti e quelli cliccati, lo stato di selezione prima del clic, l'archivio e il contatore di addestramento. Con lo script originale sono ricomparsi tutti e nove gli errori della CI. In ciascun caso il copione leggeva `[]` e poi cliccava due pulsanti già selezionati.

| PG | Classe | Causa osservata a L1 | Correzione |
|---|---|---|---|
| rogue-10 | Copione | Secondo clic su CAR e COS, entrambe a 14 e PF 18 | Attendere le opzioni e conservare CAR e COS a 16, PF 19 |
| rogue-12 | Copione | Secondo clic su SAG e COS, entrambe a 14 e PF 18 | Attendere le opzioni e conservare SAG e COS a 16, PF 19 |
| rogue-20 | Copione | Secondo clic su CAR e COS, entrambe a 14 e PF 18 | Attendere le opzioni e conservare CAR e COS a 16, PF 19 |
| rogue-22 | Copione | INT e COS deselezionate, INT 14 e 9/9 posti, Diplomacy disabilitata | Attendere le opzioni e conservare INT 16, 7 + 3 posti |
| rogue-23 | Copione | Secondo clic su CAR e COS, entrambe a 14 e PF 18 | Attendere le opzioni e conservare CAR e COS a 16, PF 19 |
| rogue-25 | Copione | Secondo clic su CAR e COS, entrambe a 14 e PF 18 | Attendere le opzioni e conservare CAR e COS a 16, PF 19 |
| rogue-27 | Copione | Secondo clic su CAR e COS, entrambe a 14 e PF 18 | Attendere le opzioni e conservare CAR e COS a 16, PF 19 |
| rogue-29 | Copione | INT e COS deselezionate, INT 14 e 9/9 posti, Intimidation disabilitata | Attendere le opzioni e conservare INT 16, 7 + 3 posti |
| rogue-31 | Copione | INT e COS deselezionate, INT 14 e 9/9 posti, Religion disabilitata | Attendere le opzioni e conservare INT 16, 7 + 3 posti |

### Verifiche del correttivo

- Chromium dopo la modifica, con lo stesso ritardo sul secondo passaggio. 9/9 verdi, 180 salvataggi da L1 a L20 e 9 archivi identici alla riapertura in 914,87 s. Senza ritardo altri due PG verdi anche nel run originale, `rogue-21` e `bard-04`, 40 salvataggi e 2 riaperture in 190,24 s. Tempi di ripetizione esclusa la generazione dei copioni. Browser e server chiusi.
- `node --test --test-concurrency=1 scripts/giro-banco/*.test.mjs scripts/qa/certificazione.test.mjs` verde, 106/106 in 63,58 s, inclusa la nuova regressione.
- Vitest mirato con 1–2 fork, 99/99 verdi in 51,46 s su `CharacterSheetPage.statActions.dom.test.tsx`, `SkillTrainingModal.positions.dom.test.tsx`, `boostActions.test.ts` e `skillActions.test.ts`.
- test:guardie: verde in 570 s con `npm.cmd run test:guardie`. Principale 6.048 superate e 32 saltate, audit delle guardie 195 superate e 3 saltate, isolati 14 superate. Totale 6.257 superate e 35 saltate. Con accesso CIM negato, letture successive di `Get-Process` hanno confermato che l'unico processo Node presente prima dell'avvio era inattivo.
- `npm.cmd run check:delegato -- --no-tsc --base 2f36cec2c --allow "scripts/qa/certificazione.mjs,scripts/qa/certificazione.test.mjs,docs/report/cert-l11.md"` verde sui tre file, incluse fixture QA. Tipi e lint degli script verificati separatamente. `git diff --check` pulito.
- ESLint verde sui due script con `--no-ignore` e regole `no-unused-vars`, `no-unreachable` e `no-dupe-keys`.
- `tsc --noEmit --allowJs --checkJs` mirato ai due script, normalmente esclusi dal progetto, rosso. Corretto nel test nuovo l'accesso a `dataset` su `Element` con `getAttribute`. Ripetuto il confronto con l'API TypeScript, risoluzione Bundler e alias del progetto, leggendo la base con `git show` in memoria. 27 diagnostiche identiche a `2f36cec2c` per file, riga di sorgente, codice e messaggio. Di queste 15 nei due script (tipo dell'ambiente e oggetti parziali dei test preesistenti), 12 nelle dipendenze. Nessuna nuova diagnostica.

### Checklist del correttivo

1. Rosso prima del fix — sì, prova Node e nove riproduzioni in Chromium.
2. EN e IT — n.a. Nessuna stringa dell'app.
3. Inglese in italiano — n.a. Percorso QA in inglese.
4. Slug e ID — n.a. Nessuna modifica.
5. Livello — sì, L1–L20 e riapertura per 11 PG.
6. Righe situazionali — n.a. Nessun modificatore.
7. Inventario — n.a. Dati invariati.
8. Desktop e mobile — n.a. Nessuna schermata modificata. Provato il copione desktop.
9. Doppia applicazione — sì, la regressione verifica che il cambio della chiave lasci attivi i due aumenti di stirpe.
10. Riscontro sul codice — sì, confrontati log CI, clic, dati salvati ed esiti locali.
11. Manuale — n.a. Nessuna modifica alle regole.
12. Advisor — n.a. Strumento assente, nessuna consultazione.
13. Altri oggetti — n.a. Nessun oggetto coinvolto.
14. Prove dell'area — sì, banco e certificazione QA.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, ogni fonte è distinta per prefisso e ogni PG ha un contesto vuoto.

### Limiti e consegna

Nessuna decisione pendente. Da verificare in CI la build di produzione e il giro intero. Suite completa, audit separati e `tsc -b` non eseguiti in locale. Nessun commit, push o cambio di branch.

Candidato strumento — una prova Chromium che ritardi il rendering delle scelte alla riapertura permetterebbe di individuare altre letture premature di elenchi vuoti.

ESITO: PG verdi 9 su 9, bug app trovati 0 (corretti 0), difetti copione 1, guardie verdi sì
