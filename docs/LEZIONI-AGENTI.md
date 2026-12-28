# Lezioni operative per gli agenti (lista breve, obbligatoria)

Errori di comando/ambiente già visti su questa macchina (Windows 11, Git Bash + PowerShell), in ordine di frequenza (transcript dal 2026-11-13). Leggila TUTTA prima di iniziare: sono ~40 righe. Dettagli e storico: indice in fondo.

**Come si aggiorna.**
1. Prima di scrivere: `grep -i <parola> docs/LEZIONI-AGENTI.md docs/lezioni/*.md`.
2. Lezione NUOVA (assente dopo grep): il delegato aggiunge UNA riga nel file per argomento giusto in `docs/lezioni/<argomento>.md` (mai qui) e scrive nel report finale «Lezione nuova: <file> — <testo>».
3. Lezione già scritta ma l'errore si è ripetuto: nessuna riga nuova; nel report «Candidato hook: <comando sbagliato> → <rimedio>».
4. Questa lista breve la modifica solo il coordinatore (promuove le lezioni servite più volte o costose; tetto 40 righe di voce: la meno utile scende in `docs/lezioni/`).
5. Edit di sola aggiunta nei file per argomento; rileggi la zona subito prima.

## Da evitare (ogni riga è costata tentativi a vuoto a più sessioni)
- `sed -i`, `perl -i`, `awk -i inplace`, `cat >> file <<EOF`, `printf`/`echo >>`, `> file`, `tee` (hook B6), `python - <<EOF`, `node -e` su file del repo: bloccati/negati. Usa SEMPRE Edit/Write (heredoc solo nello scratchpad).
- Un hook blocca `sed -i`/`perl -i` come comando (non più come testo tra apici). Per provarlo scrivi il comando in un file di test, non nel comando Bash.
- `sleep N` (N≥2) viene rifiutato: avvia il comando con `run_in_background` e aspetta la notifica di fine; mai attese a sleep.
- Grep/Glob su `src` senza esclusioni vanno in timeout (20 s): restringi il path (`src/utils`…) o aggiungi glob `!**/pf2e/**` / `type`. Un privilegio per nome: `find src/data/pf2e -iname "<slug>*"`.
- Read oltre ~25k token fallisce: usa `offset`/`limit` o Grep; non leggere per intero file di log/report lunghi (taglia con `tail`/`head` prima).
- Grep/Read con percorso inesistente: prima `Glob`/`find src -name "X.tsx"`; i componenti stanno in `components/{desktop,common,browse}`.
- Tool "deferred" (Monitor, SendMessage, mcp__…): prima `ToolSearch select:<nome>`, poi la chiamata (altrimenti "schema was not sent").
- Subagenti: NON chiamare `update_plan`/`wrap_up` (l'hook li rifiuta). Sessioni delegate: `update_plan` con `scope` ("first_task"/"continuation"/"new_task") quando mandi `items`.
- `clear_session self`: rifiutato se Remote Control è acceso, se c'è un messaggio utente in coda o una sessione figlia ancora al lavoro: chiudi/aspetta e riprova.
- `archive_session`: la prima chiamata viene respinta da un hook che aggiunge il campo `session`: ripeti identica con quel campo, da sola.
- **Risorse del PC (utente 2026-11-19, il PC quasi si bloccava con ~45 worker vitest e 20 GB di RAM):** ogni vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` (alzato a 3 il 2026-11-19, riportato a 2 con i controlli pesanti in CI: vale AGENTS.md) (vale per entrambe le config, anche `--config vitest.audit.config.ts`; `--maxWorkers=2` può dare RangeError minThreads/maxThreads), un solo comando di test alla volta, mai test in parallelo a `tsc -b`; suite completa solo il coordinatore e solo con le riserve ferme.
- `npm test` senza `--run` = watch che non termina: `npm test -- --run <file>` o `npx vitest run <file>`; mai `vitest related` (più lento della suite). Suite completa solo il coordinatore.
- `npx eslint` con UN percorso inesistente non controlla nulla ("No files matching the pattern"): verifica i percorsi prima (hook B4).
- Edit "uguali" / "più corrispondenze": rileggi il tratto, più contesto o `replace_all`; "String not found": spazi non separabili (U+00A0) o CRLF.
- Edit/Write su un ALTRO worktree sono rifiutati ("belongs to a different worktree"): `EnterWorktree` con `path` o cartella note condivisa; non aggirare con la shell.
- Un `cd` in Bash può spostare la cartella di lavoro anche per le chiamate dopo: percorsi assoluti o subshell `( cd dir && cmd )`.
- Processo con `&` finale: ucciso a fine comando; i processi lunghi (dev server) con `run_in_background`, una porta per sessione, `vite --port N --strictPort`.
- Porta occupata ("already in use"): è di un altro Vite (anche di altro worktree, con codice diverso dal tuo): scegli un'altra porta; non collegarti al server altrui.
- Vite in un worktree può servire CSS/`.ts` vecchi: dopo modifiche riavvialo e verifica con `curl localhost:<porta>/src/styles/desktop.css | grep "<testo>"`.
- Chi avvia un dev server lo ferma a fine lavoro (`TaskStop` da solo può non uccidere il `node.exe`); Stop-Process/taskkill possono essere negati: segnala porta e PID al coordinatore.
- Bash = Git Bash (POSIX, `/dev/null`, `&&`); PowerShell = altro strumento: niente cmdlet, `$env:`, `2>$null` in Bash né `/dev/null`, heredoc o `export` in PowerShell (hook B3/P1).
- Il percorso del repo contiene spazi (`C:\Pathbuilder2e Ita\…`): sempre tra virgolette.
- `src/i18n/en.ts` e `it.ts`: solo piccoli Edit di inserimento, rileggendo la zona prima; ogni chiave in ENTRAMBI i dizionari (test `archetypeLabels`).
- Stringhe lunghe nei JSON i18n (`*.it.json`): Edit con `replace_all` per frase, non script Node (negato dal classifier); `node -e "…\b…"` scrive 0x08: script `.cjs` con Write.
- Tipi: `npx tsc -b` (non `tsc --noEmit`); lint mirato `npx eslint <file toccati>`; `npm run check:delegato -- --allow "a.ts,b.ts"` (UN solo `--allow`, virgole).
- A fine lavoro `npm run check:delegato -- --base <ref> --allow "…"`, in locale senza `--audit` (DELEGA.md; solo Windows, in background, mai interrompere): i rossi «solo nel branch» sono tuoi, quelli «anche sulla base» preesistenti.
- Vitest `isolate: false`: i test non dipendono da stato fresco; azzera cache/globali/stub in `beforeEach`/`afterEach`. Test lunghi: `npx vitest run <file> > file 2>&1` in background.
- Nei file usati come prova positiva in `eccezioni.json` è vietato `it.each` anche per un solo caso. Usa un `it` con titolo fisso per caso. `test:guardie` non rileva la violazione, mentre `src/certificazione/eccezioni.test.ts` scarta l’intero file.
- **Giri lunghi (> 15 min), sempre con un controllo d'avvio (utente 2026-12-17; il 17/12 un giro «di 2 ore» era a vuoto, sui PG sbagliati e senza processo):** accanto al comando, un Monitor che avvisa (1) se entro 10 minuti non compare la prima riga di risultato col soggetto atteso, poi controlla che sia quello giusto; (2) se il file d'uscita non cresce da 15 minuti; (3) se una parte esce con un codice diverso da 0 o con errori d'avvio. In Git Bash `npx.cmd` si rompe sugli spazi del percorso: `node node_modules/vitest/vitest.mjs run …`. `CERT_PARTE`/`CERT_PARTI` dividono per resto (`i % parti`), non a fette contigue. Dopo un clear o un riavvio ricontrolla sempre processo e file d'uscita (il 17/12 il file era vuoto e senza processo: causa non accertata, npx.cmd o clear).
- **Clear o reset della sessione uccide i suoi processi in background (18/12 00:33: catene Codex e giro intero morti insieme al coordinatore azzerato):** lucchetti (`*.blocco`) e righe «parto» nel log restano e sembrano vivi. Dopo un clear controlla i processi (`kill -0 $(cat coda-X.blocco)`, `Get-Process node,codex`), mai solo file e log. Catene e giri che devono sopravvivere vanno lanciati staccati: `powershell -c "Start-Process -WindowStyle Hidden -FilePath 'C:\Program Files\Git\usr\bin\bash.exe' -ArgumentList '-lc','\"<comando>\"'"`; in background nella sessione resta solo l'attesa. Mai un Codex nel worktree di un giro in corso. Al contrario, un Monitor scaduto NON chiude il suo comando: ogni riarmo lascia una guardia viva (18/12: 16 orfane); per le attese lunghe usa Bash in background che esce al primo allarme o alla fine.
- **PR del banco (#810, 15 correttivi):** CI subito dopo il primo correttivo, non solo alla fine (le «guardie verdi» di Codex non coprono suite e tsc); un controllo nuovo del banco non è chiuso finché non passa un giro intero (R35 era rosso solo lì); lo strato comandi va diviso (`CERT_PARTI=2`, 1 fork per parte: circa 3,5 ore invece di 7).
- Chi rinomina prove del banco (`*.cert.test.ts`) o chiude voci di `eccezioni.json` aggiorna `scripts/giro-banco/prove.json` e, prima di consegnare, lancia `node --test scripts/giro-banco/*.test.mjs` (circa 4 minuti; con la sola cartella Node 24 su Windows non parte): altrimenti il giro si ferma nel lavoro `piano`. Niente commit mentre gira: le prove leggono la punta del ramo, e se cambia ne falliscono 42 con «Punta diversa dal piano» (28/12).
- Un test può fallire una volta se un'altra sessione scrive in `src/data/i18n/`: rilancia dopo un minuto. Worktree nuovo, e dopo ogni merge o modifica che tocca `effect-library.json`, `custom-items` o i dati: `npm run generate:pf2e-data` prima di audit/test (`npx vitest` salta il `pretest`).
- `test:all` rosso con timeout di `fetch`/«is not a function» su file diversi a ogni giro: prima cerca processi vitest appesi di altri worktree (`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`, CommandLine con `vitest`); 2026-11-17 erano 14, vecchi di 2 giorni.
- Nomi italiani bulk (`spells.it.json`) vuoti finché non `await loadContentTranslations()`; i JSON in `src/data/pf2e/` e `custom-items/` non sono osservati da Vite: riavvia il dev server.
- Dati di gioco caricati a parte (`loadGameData()`, fase 8): niente getter del loader a livello di modulo (si riempie con `whenGameDataReady`); un componente lazy aperto fuori dal gate (home, 404) va in `<GameDataGate overlay>`. In DEV il bootstrap precarica i dati: le prove «senza dati» vanno fatte su build di PROD (`vite preview`).
- Report: i report automatici di fine turno vanno a chi ha AVVIATO la sessione: manda anche un `SendMessage` esplicito all'id del coordinatore del brief e salva il report su file.
- `SendMessage` verso una sessione al lavoro resta in coda: non aspettare la risposta. Il budget finisce senza preavviso: salva il report a ogni tappa e fermati su uno stato compilabile.
- Se il diff tocca un `.css`, il report deve avere la sezione «Misure CSS» (larghezze/altezze prima e dopo a 1440 e 375 px + conferma di aver letto CSS-MAPPA.md; modello in DELEGA.md): altrimenti `check:delegato` è rosso. Regressioni CSS = la voce più cara del registro (colonna «Causato da»).
- Playwright/QA: script `.mjs` con Write (mai heredoc), `page.goto` una volta, browser chiuso in `finally`, `QA_PORT` da riga di comando; dettagli in `lezioni/qa-browser-*.md` e QA-PLAYBOOK.md. Gesto Indietro: serve Chromium completo, vedi `lezioni/dev-server-browser.md`.

## Indice (storico completo, testo invariato: cerca con `grep -i <parola> docs/lezioni/*.md`)
- [premessa-originale.md](lezioni/premessa-originale.md): premessa e regole di aggiornamento del vecchio file unico.
- [modificare-file.md](lezioni/modificare-file.md): Edit/Write, i18n lunghi, script che riscrivono file.
- [shell-comandi.md](lezioni/shell-comandi.md): Bash vs PowerShell, `&`, `cd`, Stop-Process, eslint.
- [test-tipi-lint.md](lezioni/test-tipi-lint.md): Vitest, tsc, lint, check:delegato, particolarità di test per area.
- [dev-server-browser.md](lezioni/dev-server-browser.md): Vite, porte, browser integrato, Playwright, CSS mobile.
- [sessioni-messaggi.md](lezioni/sessioni-messaggi.md): report, SendMessage, worktree, effort, archiviazione.
- [qa-browser-1.md … qa-browser-5.md](lezioni/qa-browser-1.md): lezioni per area (QA, audit, effetti, GM, stampa, K16…), cronologiche; sono grandi (35-55 KB): usa grep.
