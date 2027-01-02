# Comandi, test, controlli pesanti e deploy

Da leggere prima di lanciare qualcosa di più dei test mirati, e prima di CI o deploy. Le regole brevi che valgono sempre stanno in [AGENTS.md](../AGENTS.md).

## Commands

```bash
npm run dev              # Dev server on port 5173 (host exposed); restart it after editing JSON data, check the console after changing rules data
npm run build            # tsc -b && vite build
npm run lint             # ESLint (--cache: only changed files are re-linted)
npm test -- --run        # Vitest, single run (plain `npm test` = watch mode)
npm test -- path/to/file # Single test file
npm run test:guardie     # guard tests that scan the whole codebase (i18n parity, glossary, duplicate names, import cycles, storage/raw-feat scans, QA fixtures, coverage ratchets; main+audit+isolated configs, maxForks=2; -- --skip-audit); delegates run it before opening the PR (docs/DELEGA.md, «Prima di aprire la PR»)
npm run test:shuffle     # main suite in singleFork with shuffled files, seeds 1/42/1234 (12 GB heap; -- --seeds 7,99, -- --heap N); fails on red tests, OOM, crashed worker or missing files (~7 min per seed)
npm run validate:data    # node .claude/validate.js — validates src/data/pf2e JSON
npm run audit:effects    # effect audit (src/audit): known-case lists (*.known.ts, KNOWN_BUGS), baselines and ruleCoverage turn it red; class/classfeats/classgrants/situational/suboptions/sweep only write raw JSON in audit-out/; tracker: docs/EFFECTS-AUDIT.md
npm run deploy           # npm run build && firebase deploy (Hosting + Firestore rules)
npm run deploy:hosting   # npm run build && firebase deploy --only hosting
npm run qa:lingua-layout # browser QA before every deploy: ~200 screens at 1440 and 375, the main ones also at 768 (player + GM, fake session, no cloud), language and layout vs docs/audit/lingua-layout-noti.json, plus the fixed-notice guard (`-- --solo avvisi`: ~11 min alone, production build); ~30 min (the three widths run in parallel), alone on the PC; Playwright once: npm install --prefix "$HOME\.pf2e-qa" playwright@1.64.1
npm run qa:flussi        # 11 full flows in the browser (levels, JSON, inventory, inventory states, runes, rest, werecreature, werecreature types, GM, GM scrolling, strike) vs their known list; ~5 min (AUDIT_FULL=1: ~6 min) with 3 flows in parallel, alone on the PC; `-- --riusa-build` right after qa:lingua-layout reuses its build; after fixing a known defect run it with -- --abbassa
npm run pulizia:temp     # leftovers of interrupted QA and test runs: LISTS count and size only (`-- --dettagli`: one line per folder), deletes only with `-- --esegui`; Chromium profiles under Temp\claude idle for 6 h, vitest caches in Temp idle for 24 h; skips anything in use, with links or with other files inside (a TIENI.txt keeps a profile); can take minutes on a full disk
npm run obsidian:esporta # generated Obsidian view of the repo in E:\Cervello\Pathfinder 2e\ (-- --vault <dir> for another); sources stay in the repo, edits made in the vault are overwritten (docs/report/obsidian-export.md)
```

## Test

Per il banco vedi [Giro intero del banco nella CI pubblica](#giro-intero-del-banco-nella-ci-pubblica). Sul PC si provano solo i PG mirati. Con `CERT_PROGRESSO` su una cartella nuova per ogni giro, `node scripts/progresso-banco.mjs` mostra una riga per strato e parte con orari locali e scarti residui dopo le eccezioni note. Senza variabile il banco non scrive avanzamenti.

Tests live as `*.test.ts` next to the source file. `vitest.config.ts` runs them with `isolate: false` (the game dataset is imported once per worker instead of once per file: far faster than isolating each file), so tests must not depend on fresh module state: reset caches, globals and stubs in `beforeEach`/`afterEach`. Real timings: the main suite takes **~6 min locally with 3 forks**, but it now runs in CI; locally the cap for test files is **2 forks** (`--poolOptions.forks.maxForks=2`, see [AGENTS.md](../AGENTS.md); the config allows up to 6 forks, fewer on small runners). While working, run just the relevant test files (`npm test -- --run src/utils/x.test.ts`); `vitest related` is slower than the full suite here (it walks the whole import graph). Full suite: see Verifiche under Regole di lavoro in [AGENTS.md](../AGENTS.md).

Prove a sequenze casuali (fast-check, solo nei test: `src/utils/grantOwnership.sequenze.test.ts`, `src/components/desktop/RestModal.risorse.dom.test.tsx`): in CI seme fisso e pochi casi. Per un giro lungo imposta `FC_CASI` (casi per prova) e `FC_SEME` (un altro seme), per esempio in Bash `FC_CASI=700 FC_SEME=3 npm test -- --run src/utils/grantOwnership.sequenze.test.ts --poolOptions.forks.maxForks=2`, in PowerShell `$env:FC_CASI=700; $env:FC_SEME=3; npm test -- --run src/utils/grantOwnership.sequenze.test.ts --poolOptions.forks.maxForks=2; Remove-Item Env:FC_CASI, Env:FC_SEME`; un rosso stampa la sequenza ridotta e il seme per rifarla ([fast-check.md](report/fast-check.md)).

Excluded from the main suite (`vitest.config.ts`, `exclude`) and run by `npm run test:isolated` (`vitest.isolated.config.ts`, `isolate: true`; both suites with `npm run test:all`): `src/services/gmItemLibraryCloud.test.ts`, `gmMonstersCloud.test.ts`, `gmSessionRemoved.test.ts`, `gmSessionCoinGifts.test.ts`, `src/utils/foundryCreatureToGMMonster.test.ts`, `src/utils/summonTexts.orphans.test.ts` (loads all 388 summon creatures, ~15 s), `src/utils/bestiaryTexts.orphans.test.ts`, `src/utils/creatureDescriptions.orphans.test.ts`, `src/utils/monsterRowsItScan.test.ts` (~1,100 Tranche 1 creatures), `src/hooks/useDiceRollerOutcome.test.tsx`, `src/data/i18n/index.test.ts`, `src/data/gameDataStore.loader.test.ts`, `src/App.gameDataGate.test.tsx`, `src/gameDataModuleScan.test.ts`. `src/audit/**` is also excluded: it has its own config (`npm run audit:effects`).

## Controlli pesanti in CI

- **Controlli pesanti in CI, non sul PC** (decisione utente 2026-11-21, dopo un blocco del PC): suite completa, `test:isolated`, audit degli effetti, build e `tsc -b` completo girano nella CI di GitHub sulla PR in bozza. In locale solo i singoli file di test pertinenti (`--poolOptions.forks.maxForks=2`) e `check:delegato` **senza** `--audit`; la chiusura del delegato è «PR in bozza aperta» (link nel report). Dal 2026-11-22 la CI parte solo a mano (`workflow_dispatch`, minuti di Actions esauriti): la lancia il coordinatore una volta per PR prima del merge, e finché è bloccata fa lui i controlli completi sul PC, uno alla volta. Dal 2026-12-12 c'è anche un repo pubblico solo per la CI, `Sacrifar/pathfinder-2e-app-ita-ci` (minuti gratuiti): `bash scripts/ci-pubblica.sh <ref>` vi manda l'albero del ramo senza storia e senza `reference/`, e il push su `ci/<nome>` avvia la CI completa (suite, isolati, audit, build). Con `ATTENDI=1`, lanciato in background, il comando finisce con l'esito del run (verde o rosso): è il segnale da aspettare, perché un run verde non manda altre notifiche. Mai due comandi pesanti contemporanei sul PC. **Eccezione (approvata dall'utente il 2026-11-23):** `npm run test:guardie` (circa 3,5-5 minuti, `maxForks=2`, rigenera i dati) è leggero e i delegati lo lanciano in locale prima di aprire la PR, mai insieme ad altri comandi pesanti ([DELEGA.md](DELEGA.md), «Prima di aprire la PR»).

### CI normale e nightly

Per la CI pubblica, da Git Bash, su una punta già registrata in Git e in background:

```bash
ATTENDI=1 bash scripts/ci-pubblica.sh origin/lavoro/migliorie-6 lavoro
# Prima dell'integrazione, usare come CI_BASE il commit con i workflow e gli strumenti nuovi.
CI_BASE=claude/ci-matrice-2 ATTENDI=1 bash scripts/ci-pubblica.sh e5483cbcc confronto-ci
```

Il push su `ci/**` avvia **CI**. Lo script risolve `CI_BASE` una volta e prende i workflow da quel commit (predefinito `origin/lavoro/migliorie-6`). Se la punta non ha ancora `scripts/ci-matrice/`, lo aggiunge da quella base nel solo indice temporaneo. Per provare modifiche agli strumenti già presenti usa la versione della punta. Il commit pubblico e il riepilogo riportano `CI-Punta`, `CI-Base` e `CI-Strumenti` (`originale` o `innestato`). Con `ATTENDI=1` cerca il run per ramo e commit pubblico e restituisce 0 solo per `completed success`, 1 per ogni altra conclusione, 2 se non trova il run, 3 se dopo 100 minuti non è terminato.

**Nightly** parte alle 02:00 UTC e a richiesta. Il lavoro `piano` estrae un solo seme casuale per tutti gli shard della suite mescolata. Il seme compare nel log, negli artefatti e nel riepilogo del run. A parità di punta e shard, il seme fissa l'ordinamento dei file in ogni shard. Con `isolate: false` e più fork, i tempi decidono quali file vede ogni processo e in quale sequenza. Un errore può quindi non ripresentarsi. Anche `test:shuffle` sul PC usa un solo fork e nessuna partizione. Per riprovare in CI imposta `seed` all'avvio manuale, ad esempio `gh workflow run Nightly --ref <branch> -f seed=42`. Per entrambi i workflow avvia sempre **un nuovo run**. Rilanciare i lavori falliti o il run intero dà rosso dal secondo tentativo.

La matrice esegue quattro shard della suite principale, quattro degli audit degli effetti, K9 e K10 separati con un fork ciascuno e i test isolati. Altri quattro lavori usano Vitest per elencare i file e raccogliere le prove senza eseguirle (due metà della suite, audit intero, isolati). In parallelo la CI valida i dati, controlla tipi e lint, costruisce l'app, verifica gli asset e prova che ogni script si carichi con `node` (`scripts/caricamento.test.mjs`; i dizionari dell'app si leggono solo da `scripts/qa/testi-app.mjs`). Solo nella CI il lavoro `emulatore` esegue i `*.emulator.test.ts` (mazzo dei critici del tavolo, eliminazione della sessione) sull'emulatore di Firestore, con Java 25, un progetto finto e nessuna credenziale. La nightly esegue QA lingua, smoke e hook.

I workflow confrontano la matrice e i pacchetti ricevuti con l'elenco dei 15 lavori nello YAML. **Una PR che modifica `scripts/ci-matrice/` o i workflow si giudica dal diff e dalle prove sintetiche** (`node --test scripts/ci-matrice/finale.test.mjs` e `node --test scripts/ci-matrice/pubblicazione.test.mjs`). Il secondo comando verifica localmente lo script che pubblica il ramo. Sulle punte storiche il checkout su Actions può contenere una versione diversa di `ci-pubblica.sh`. Il verde da solo non garantisce che gli strumenti della punta abbiano mantenuto tutti i controlli.

Apri il riepilogo **CI** o **Nightly** per vedere file e prove superate rispetto agli attesi, skip e motivi di errore. Per ogni configurazione sono necessari tutti i file una volta sola e le stesse prove con gli stessi titoli e stati previsti, inclusi gli skip. Ogni file deve superare almeno una prova. Le suite pendenti devono coincidere in numero con i `describe.todo` raccolti nello shard. Un totale `?` indica che il piano non consente di verificare la copertura. Ogni lavoro deve aver avuto successo. Gli artefatti `ci-piano-*` contengono l'elenco atteso, gli altri `ci-*` il JSON Vitest e il codice di uscita in `esito.json`. Per provare solo il finale e leggere gli YAML usa `node --test scripts/ci-matrice/finale.test.mjs`.

Con `isolate: false` il raggruppamento dei file nei processi cambia. I conteggi non garantiscono che un difetto legato all'ordine o a una cache condivisa si manifesti negli stessi file. Per il confronto col run sequenziale e i limiti vedi [ci-matrice.md](report/ci-matrice.md#ci-normale-e-nightly).

### Copertura dei test

Fotografia delle righe che suite, isolati e audit eseguono. Non è una soglia, non fa parte della CI ordinaria e si lancia a mano, solo in CI. Prima serve un giro **verde** della CI normale sullo stesso codice: il suo numero va in `RIFERIMENTO`, e il giro dà rosso se il codice è diverso o se le prove non sono le stesse.

```bash
GIRO=copertura RIFERIMENTO=<numero del run verde> ATTENDI=1 bash scripts/ci-pubblica.sh origin/lavoro/migliorie-6 lavoro
# Una parte sola, per provare gli strumenti: il nome del ramo è la parte. Non fa l'unione.
GIRO=copertura-prova ATTENDI=1 bash scripts/ci-pubblica.sh origin/lavoro/migliorie-6 suite-2
gh run download <run> -R Sacrifar/pathfinder-2e-app-ita-ci -n esito-copertura -D <cartella>
```

L'artefatto `esito-copertura` contiene `riepilogo.txt` e `copertura.json` (per file: righe, rami, funzioni, righe e funzioni scoperte, con e senza audit). File contati ed esclusi in `scripts/copertura/aree.mjs`. Un file nuovo di appoggio alle prove va aggiunto lì. Perché serve un raccoglitore nostro (`scripts/copertura/fornitore.mjs`), risultati e limiti: [copertura-test.md](report/copertura-test.md).

### Giro intero del banco nella CI pubblica

**Il giro comprende Chromium ed è obbligatorio prima di ogni deploy e prima di dichiarare certificata una classe.** Il coordinatore lo avvia a mano. La CI ordinaria e la nightly restano separate. Vedi [copertura del banco](audit/INVENTARIO-COPERTURA.md#banco-di-certificazione).

Da Git Bash, con una revisione già registrata in Git. Il comando pubblica l'albero su `Sacrifar/pathfinder-2e-app-ita-ci`, senza storia privata e senza `reference/`. Per attendere la fine, lanciarlo in background.

```bash
GIRO=banco ATTENDI=1 bash scripts/ci-pubblica.sh origin/lavoro/migliorie-6 banco
# Prima dell'integrazione, dopo il commit di L11, usare la stessa revisione per workflow e codice.
CI_BASE=claude/cert-l11 GIRO=banco ATTENDI=1 bash scripts/ci-pubblica.sh claude/cert-l11 banco-l11
```

Il secondo argomento sceglie il nome dopo `ci-banco/`. Senza `ATTENDI=1` il comando termina dopo il push. Senza `GIRO=banco` resta la CI ordinaria su `ci/**`. Il workflow **Giro banco** accetta anche `workflow_dispatch`. Per confrontare due giri usare la stessa punta e lo stesso `CI_BASE` (predefinito `origin/lavoro/migliorie-6`). Quest'ultimo fornisce i workflow. Gli script in `scripts/giro-banco/` restano quelli della punta. Solo se la cartella manca, la pubblicazione innesta da `CI_BASE` sia gli script sia `progresso.ts`.

Per ripetere una prova avviare un **nuovo run**. Il secondo tentativo dello stesso run dà rosso anche se si rilanciano solo i lavori falliti. Il riepilogo e gli esiti registrano tentativo, punta, SHA pubblico (`GITHUB_SHA`), SHA di `CI_BASE` e innesto di `progresso.ts`. Due pubblicazioni possono avere SHA pubblici diversi. Confrontare piano, risultati per PG, righe, errori e colore a parità di punta, base e innesto.

**Prima del giro, unire `lavoro/migliorie-6` nel ramo.** Il workflow viene da `CI_BASE`, gli script dalla punta: un ramo con gli script di prima del 24 dicembre e il workflow nuovo dà rosso subito, nel lavoro `piano`.

Usare una punta con gli script L11 e i copioni L10. Per riprodurre un giro storico serve il workflow compatibile con quella punta. Il solo innesto di `progresso.ts` e degli strumenti del giro non fornisce i copioni.

Il piano distribuisce gli strati Vitest: quelli di `src/certificazione/strati/` e i [contratti](certificazione/contratti.md) di `src/certificazione/contratti/` (`rimozione`, `stato`, `offerta`, `apertura`, `copie`, `oggetti`, più `scenari`, `catalogo` e `offertaVersi`, che usano schede proprie e non hanno una riga per PG). Gruppi e numero di parti stanno in `scripts/giro-banco/matrice.mjs`, i nomi delle prove in `scripts/giro-banco/prove.json`.

Ogni parte è un **pacchetto**: un processo Vitest con la sua cartella e il suo `esito.json`. Nei gruppi divisi le parti eseguono solo le prove sui PG. Difetti sintetici, regressioni e file di supporto girano **una volta per giro** nel pacchetto `parte-<gruppo>-difetti`, che crede di essere la parte 0 di 42 e vede due soli PG.

**Aggiungere, rinominare o togliere una prova del banco** vuol dire aggiornare anche `prove.json`, con il nome intero (`describe`, spazio, titolo). Una prova che scorre i PG della parte (`gruppo`, `campionePer`, `parte(…)`) va in `suiPG`, le altre in `difetti`. Un nome che manca dall'elenco, o che l'elenco ha e il file non registra, dà rosso: subito nel lavoro `piano`, che legge il sorgente, e poi nel pacchetto e nel finale sulle prove registrate davvero. Il `piano` dà rosso anche se una prova che usa i PG della parte sta fra i `difetti`, dove ne vedrebbe due soli: segue `CERT_PARTE`, `parte(…)` e `campionePer` attraverso gli aiutanti e le variabili. È un controllo sul testo: riconosce le forme provate in `finale.test.mjs` («il controllo delle prove sui PG riconosce queste forme»), non tutte quelle possibili. **Per una prova scritta in un'altra forma, chi revisiona rilegge la classificazione in `prove.json`.**

I lavori **`macchina N`** eseguono i pacchetti con `macchina.mjs`, due processi per volta. Non aumentare `processi` senza misurare: con tre `comandi` insieme il runner si spegne, quasi certamente per memoria ([misure](report/banco-veloce.md)). Un processo arriva a 5,3 GB, e nei giri verdi restano liberi almeno 2,4 GB su 16. Con due processi al picco insieme ne resterebbero circa 1,2. **Se una macchina scende sotto 1.500 MB liberi, intervenire prima del giro successivo**: capire che cosa è cresciuto, oppure non mettere due `comandi` sulla stessa macchina. L'heap di 6 GB per processo non protegge il runner. La misura è nella riga `RISORSE` di ogni macchina: `gh run view <run> -R Sacrifar/pathfinder-2e-app-ita-ci --log | grep "RISORSE"`. La divisione fra le macchine è deterministica e segue i secondi di `costi.json`, che decidono solo dove gira un pacchetto. Se le macchine finiscono a tempi molto diversi, rigenerarli da un giro verde, sulla sua stessa revisione, con `node scripts/giro-banco/costi.mjs <esito.json di esito-banco>`. I runner di GitHub hanno processori diversi, anche di due volte: qualche minuto di differenza fra due giri è normale.

Le **10 parti di salvataggio** partono insieme alle prime 30 macchine: sono i 40 lavori che GitHub esegue contemporaneamente. Le altre 6 macchine entrano quando finiscono i salvataggi, insieme ai primi lavori del browser. Il resto del browser prende i primi posti liberi. Durata misurata il 23 dicembre: 28 minuti.

Appena le parti di salvataggio sono tutte verdi partono le **10 parti browser**, con gli stessi indici da 0 a 9. Ogni runner scarica `parte-salvataggio-N` del proprio run, installa Playwright e Chromium, esegue `vite build` e avvia `scripts/qa/certificazione.mjs` tramite `pacchetto.mjs`. Lo script rigenera il copione per verificarlo e avvia `vite preview` sulla build appena creata (`QA_BUILD=dist`). Usa un contesto vuoto per PG. Il file del copione contiene lo SHA del checkout pubblico. Il suo `esito.json` contiene anche la punta originale e l'identificativo del run.

Il lavoro `finale` stampa una riga per strato con PG, più `browser`. L'artefatto `esito-banco` contiene `riepilogo.txt` e `esito.json` con punta, piano, risultati per PG, numero di prove distinte superate, tempi di esecuzione dei processi (esclusi installazione e build) e motivi di errore. Con `ATTENDI=1` lo script stampa il riepilogo anche in caso di rosso e restituisce 0 per il verde, 1 per il rosso, 2 se manca il run o il riepilogo di un run verde, 3 dopo 180 minuti di attesa. Se manca un PG o c'è uno scarto, il riepilogo dice su quale `macchina N` sta il pacchetto `parte-<gruppo>-<indice>`: aprire il suo gruppo nel log di quel lavoro, o la sua cartella nell'artefatto `macchina-N`. Salvataggio e browser hanno un artefatto per parte. Per `parte-browser-N` confrontare anche il copione in `parte-salvataggio-N`.

Per il verde servono tutte le matrici riuscite, tutti i pacchetti dello stesso giro, ogni PG del piano una volta per riga nella parte giusta, zero scarti residui, tutti i tipi di gesto e il confronto globale delle scelte. Le eccezioni superate dei contratti si vedono solo nel passo finale, sull'unione delle parti. Anche con tutte le righe da 65/65 un errore di processo o un confronto globale saltato rende rosso il giro. Le [prove di equivalenza del 18 dicembre](report/ci-matrice.md) riguardano il giro precedente all'aggiunta del browser.

La matrice controlla che tutti i file di prova di `strati/` e `contratti/` abbiano un pacchetto. Ogni file richiesto deve esistere. Ogni `esito.json` porta tutte le prove registrate dal file, una per una: il finale dà rosso se una prova richiesta non è superata, o se l'elenco è diverso da quello di `prove.json`. Riporta anche le `mancanze` scritte dal pacchetto, con la macchina. Se il piano manca o è invalido, il finale conserva i risultati ricevuti e indica «copertura non verificabile».

**Limite di equivalenza.** Con `isolate: false` cambia il raggruppamento di file e PG nei processi. Lo stato accumulato in cache, moduli o `localStorage` può rendere rosso il giro sul PC e verde la matrice, o viceversa. L'equivalenza vale per difetti indipendenti dall'ordine e dallo stato condiviso. La prova proposta nel report confronta anche un giro senza partizioni.

#### Prove mirate sul PC

Con Node 24, per provare raccolta, YAML e controlli dello script senza Chromium usare `node --test --test-concurrency=1 scripts/giro-banco/*.test.mjs scripts/qa/certificazione.test.mjs`. Le guardie locali verificano anche piano e inventario del banco. Il giro intero e la build restano in CI.

Per riprodurre il salvataggio di un solo PG, in una sessione Git Bash dedicata, usare il suo indice nel piano a partire da zero e il numero totale dei PG come divisore. Per esempio, per `rogue-01` sul piano da 65 PG (i 57 della copertura e gli 8 vari di `banco/vari.ts`), con una build di produzione già disponibile della stessa punta e Playwright 1.64.1 con Chromium installati come per la QA:

```bash
export CERT_PARTI=65 CERT_PARTE=0
export CERT_BROWSER="$(mktemp -d)" CERT_PROGRESSO="$(mktemp -d)"
npm run test:cert -- src/certificazione/strati/salvataggio.cert.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 &&
  QA_BUILD=dist QA_PORT=5310 node scripts/qa/certificazione.mjs
```

Indicare in `QA_BUILD` il percorso effettivo della build pronta e usare una porta QA libera. Conservare le stesse variabili e lo stesso checkout tra le due prove. Le cartelle devono essere nuove e distinte. Per riprodurre una parte della CI impostare `CERT_PARTI=10` e `CERT_PARTE=N` prima del test. La parte contiene i PG per cui `indice % CERT_PARTI === CERT_PARTE`.

## Deployment & Hosting ([firebase.json](../firebase.json))

- **Platform**: Firebase Hosting on project `pathfinder2e-ita`.
- **Live URLs**: [https://pathfinder2e-ita.web.app](https://pathfinder2e-ita.web.app) / [https://pathfinder2e-ita.firebaseapp.com](https://pathfinder2e-ita.firebaseapp.com).
- **Configuration**:
  - [.firebaserc](../.firebaserc): project default `pathfinder2e-ita`.
  - [firebase.json](../firebase.json): static root `dist`, SPA rewrite (`**` -> `/index.html`), PWA cache headers (no-cache for `sw.js` and `manifest.webmanifest`, immutable 1-year cache for `/assets/**`), and [firestore.rules](../firestore.rules).
