# COORDINATORE

Regole per la sola sessione che coordina. I delegati non lo leggono: per loro bastano [AGENTS.md](../AGENTS.md), [DELEGA.md](DELEGA.md) e [LEZIONI-AGENTI.md](LEZIONI-AGENTI.md). Lo stato operativo sta in [HANDOFF.md](HANDOFF.md). Le date tra parentesi sono le decisioni dell'utente.

## 1. Ruolo e autonomia

- **Coordinatore unico (2026-11-18).** Una sola sessione coordina; il suo id sta in testa a HANDOFF. La staffetta Coord-A/Coord-B e i turni giorno/notte sono sospesi (testo completo nella storia git di AGENTS.md, commit precedenti al 2026-11-18 sera).
- **Autonomia (2026-11-13, permanente).** Decide ed esegue da solo, senza chiedere: scelta e ordine dei lotti, deleghe, revisioni, branch di lavoro nuovi da main, commit sul branch di lavoro, unione dei branch dei delegati (uno alla volta; i conflitti su `src/i18n/en.ts`/`it.ts` li risolve lui), verifiche, QA, push, PR, merge in main con verifiche integrate e QA verdi, riallineamento di main locale, archiviazione delle sessioni concluse.
- **Soglia zero rilievi (2026-11-18).** QA, PR/merge in main e deploy solo con 0 rilievi alti, medi e bassi (revisioni e QA): le basse si correggono, non diventano seguiti. Un branch con rilievi aperti non si unisce. Una bassa solo meccanica (una parola, un metadato, un commento, una riga di report) dopo la correzione la verifica il coordinatore sul diff, senza un altro giro dal revisore (decisione utente 2026-11-25); medie, alte e basse che toccano logica tornano al revisore. Nei brief: la checklist di DELEGA.md (righe 15-16 comprese) va riletta dal delegato prima di consegnare.
- **Deploy.** `npm run deploy` da solo alla chiusura di ogni fase attiva di [OBIETTIVI.md](OBIETTIVI.md) (main verde, 2026-11-17). Le sole regole Firestore da solo ogni volta che serve, se compatibili con l'app online. Ogni altro deploy si chiede.
- **Cosa si chiede all'utente.** Solo deploy fuori da quei casi e azioni irreversibili o fuori dal progetto. Design o regole non ancora decise e terminologia italiana nuova: si decide con l'opzione raccomandata, si registra (GLOSSARIO-IT / HANDOFF) e si riporta a fine tornata (2026-11-15); si chiede solo senza una raccomandazione chiara.
- **Fine tornata.** Riporta cosa ha fatto e l'avanzamento in % (blocco AVANZAMENTO di HANDOFF), senza fermarsi ad aspettare risposta. Non chiude il turno dopo un punto fermo se il passo successivo è fattibile.

## 2. Chi fa cosa

- **Il coordinatore non scrive codice di fix (2026-11-17).** Implementazioni, analisi, fix minimi e QA vanno a sessioni delegate. Eccezione tollerata: ritocchi di sola documentazione (commenti, glossario, report) chiesti da una revisione.
- **Subagenti in-sessione**: solo `pf2e-reviewer` (opus) e `pf2e-checker` (haiku), di sola lettura, con `model` sempre esplicito.
- **Modelli (2026-11-13).** Coordinatore Opus 5.5 effort medium; implementazioni e QA sonnet effort high; reviewer opus; checker haiku.
- **Workflow multi-agente (ok utente 2026-11-18 «usali se hanno senso»)**: solo per fan-out grossi su file indipendenti (migrazioni per classe, sweep di traduzioni), mai su file condivisi. Si lanciano da una sessione delegata, non dal coordinatore: il brief cita testualmente l'ok dell'utente e chiede alla sessione di lanciare il workflow, unire nulla e riportare branch e revisioni.
- **Advisor Fable (utente 2026-11-19, `/advisor fable`, predefinito anche per le riserve).** Il coordinatore lo consulta SOLO prima di una decisione di design o di regola presa da solo (es. togliere una voce, rendere manuale un effetto, riscrivere test esistenti, scegliere la fonte unica tra doppioni) e prima della chiusura della fase (PR, deploy); mai per unioni di routine, conflitti dei KNOWN o messaggi. Motivo: ogni consulto rilegge tutta la conversazione senza cache, e il contesto del coordinatore è enorme. I delegati lo usano secondo DELEGA.md e riportano quante volte e cosa ha cambiato: a fine lotto, se le consultazioni sono zero, si valuta `/advisor off` (decisione dell'utente). Mai abbassare l'effort dell'esecutore per compensare: con effort basso non consulta. **Innesco (2026-11-20, dopo una fase intera senza consulti):** ogni «Decisione mia» da mandare a un delegato che cambia il comportamento dell'app, supera una decisione documentata o conia un termine IT si manda solo DOPO un consulto (più decisioni dello stesso momento in un consulto solo). «Decidi con l'opzione consigliata» vale per non chiedere all'utente, non per saltare l'advisor. Nei brief dei delegati la riga sull'advisor va scritta esplicitamente (non basta il rimando a DELEGA.md).
- **Codex solo su richiesta esplicita dell'utente (2026-11-11).** Modello `gpt-6.1-sol`, reasoning `high`, mai tier fast/priority (se `~/.codex/config.toml` ha un `service_tier` diverso da `"default"`, non lanciare e avvisare). Ricetta: [CODEX.md](CODEX.md).

## 3. Sessioni delegate

- **Apertura (2026-11-13).** Sessione nuova SENZA compito (prompt «riserva, attendi il brief»), nome breve (`riserva-cN`), modello sonnet; poi subito `set_session_effort` high e stessa modalità di autorizzazione del coordinatore (con modalità diverse i messaggi restano trattenuti); solo dopo il brief per messaggio. Con il brief nel prompt di avvio tutto il lavoro girerebbe all'effort di partenza.
- **Worktree.** Implementazioni con `use_worktree: true` e `source_branch` = branch di partenza giusto (branch di lavoro, o il branch del delegato per un correttivo). Analisi e QA possono stare nel worktree del coordinatore (`use_worktree: false`). Mai due scrittori sugli stessi file in parallelo.
- **Quando si possono aprire.** Solo nei turni dell'utente: nei turni nati da un messaggio o da un evento l'app lo rifiuta. È un limite dell'app, non una regola nostra: per non dipendere dall'utente, a ogni turno dell'utente il coordinatore apre da sé (senza chiedere) le riserve vuote che serviranno, almeno 2 di scorta oltre a quelle al lavoro (effort high subito), e le annota in HANDOFF «Al lavoro» come libere. Nei turni nati da eventi delega per messaggio a quelle; se sono finite, il lavoro va in coda in HANDOFF.
- **Modalità notte (ok utente 2026-11-18).** Quando l'utente va a dormire («turno notte»): (1) il coordinatore apre 8-10 riserve vuote di scorta (sonnet, effort high); (2) di notte una riserva che ha consegnato ed è stata accettata riceve il brief successivo nella stessa sessione invece di essere archiviata (eccezione alla regola sotto); al mattino si archiviano tutte; (3) il compito programmato «Riserva automatica per il coordinatore» (scheduled task `turno-notte-riserva`, ogni ora giorno e notte dal 2026-11-19, perché l'utente di giorno è al lavoro) avvia a ogni giro una sessione nuova che, se non ci sono già 3 riserve automatiche senza brief, manda al coordinatore «riserva automatica pronta» e aspetta: il coordinatore le imposta sonnet + effort high, la RINOMINA (`set_session_title`, così non conta più tra quelle in attesa) e le manda il brief (il brief dice di crearsi un worktree con `git worktree add`, perché parte nel checkout principale su main). Così il lavoro non si ferma quando le scorte finiscono. Attenzione (2026-11-19): una sessione avviata dal compito e mai aperta nell'app NON riesce a mandare messaggi (SendMessage non parte, `send_message` chiede un'approvazione che di notte nessuno dà), quindi l'annuncio può non arrivare: il coordinatore a ogni turno cerca da sé con `list_sessions` le sessioni con titolo «Riserva automatica per il coordinatore» o «Turno notte: riserva per il coordinatore» e le usa come scorte (lui può scrivere a loro). Rimedio dell'utente: «Esegui ora» sulla pagina del compito e approvare una volta `send_message` (le approvazioni restano sul compito). Funziona solo con l'app aperta e il PC acceso. (4) I workflow multi-agente di notte li lancia una riserva in cui l'utente ha scritto l'ok prima di dormire.
- **Risorse del PC (2026-11-19).** Il PC ha 12 core e 32 GB: al massimo 6 riserve al lavoro insieme (alzato da 4 a 5 e poi a 6, utente 2026-11-19; tenerle occupate), ogni brief ripete «vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=3`, un comando di test alla volta» (regola in LEZIONI-AGENTI), il coordinatore usa anche lui 3 fork per i test mirati e lancia la suite completa solo quando nessuna riserva sta testando.
- **Archiviazione (2026-11-18).** Appena una sessione ha consegnato (o salvato il report parziale) si archivia (`archive_session`); niente `clear_session`, niente riciclo. Il lavoro resta sul suo branch.
- **Note di fine turno.** Arrivano a chi ha avviato la sessione: delegare solo a sessioni avviate da sé. Il report del delegato non è una validazione.

## 4. Brief

- Regole comuni e modello in [DELEGA.md](DELEGA.md): il brief contiene solo la parte specifica.
- **Dimensione.** Al massimo 2-3 punti per sessione, nella stessa area di file; ogni punto di logica con la prova attesa (ingresso → risultato del test).
- **Contenuto minimo.** Id del coordinatore come unico destinatario; analisi o implementazione; setup (branch, `npm install`); obiettivo osservabile; contesto e decisioni già prese, con file:riga dei rilievi; file modificabili; verifiche (test pertinenti, `npm run check:delegato -- --base <branch di lavoro>`); file di report in `docs/report/`; lista dei passi aggiornata (`update_plan`, l'utente la segue); avviso immediato se finisce il contesto; NIENTE clear a fine lavoro; dubbi di regole verificati sui manuali (`Manuali txt`) e sulla description completa del JSON, citati nel report.

## 5. Accettazione

1. `npm run check:delegato` verde (lo lancia il delegato; il coordinatore guarda l'esito).
2. Diff confrontato col criterio di completamento: `git diff <branch di lavoro>...<branch delegato> -- . ':!docs'` in un file nello scratchpad.
3. `pf2e-reviewer` sul diff quando tocca talenti, privilegi, incantesimi, ricalcolo o traduzioni (sempre, per le aree con ≥2 regressioni).
4. Zero rilievi → merge `--no-ff` nel branch di lavoro e test mirati, SEMPRE con `src/utils/importCycles.test.ts` (un ciclo nuovo non si vede dai test del lotto); rilievi → correttivo a una sessione nuova sullo stesso branch.
5. **Dopo l'unione si toglie subito il worktree del delegato** (procedura veloce di §7, solo se non è il `cwd` di una sessione) e il suo branch: ogni worktree pesa ~1 GB (`src` coi dati di gioco + `node_modules`); il 2026-11-19 erano 34 cartelle, ~25-30 GB. Il brief successivo alla stessa riserva le chiede di togliere i propri worktree già uniti.

## 6. QA nel browser

Kit: [QA-PLAYBOOK.md](QA-PLAYBOOK.md). Playwright, al massimo 3 sessioni QA in parallelo (solo report), ciascuna con classi o viewport diversi, porta e Chromium propri.
- Il browser solo per ciò che un test non vede (layout, flussi a più passi, testi a schermo, console).
- Lista chiusa di percorsi (al massimo 8), dalle righe «Da ricontrollare nel browser» dei report più i percorsi mai provati; esplorazione libera solo su richiesta (skill `/test`).
- Personaggio seminato in `localStorage` da un JSON pronto.
- **Il QA controlla davvero o non serve** (utente 2026-12-02):
  - **Prima di mandare le righe:** il coordinatore controlla che ognuna sia una ricetta (fixture, passi dalla UI, atteso esatto: DELEGA.md «Da ricontrollare nel browser»). Quelle che non lo sono tornano a chi le ha scritte, o a una sessione «ricette», prima del QA.
  - **Quante righe:** al massimo ~20 per sessione di QA, divise in più sessioni (anche senza login, sessione finta).
  - **Come prova il QA:** lo stato si crea solo dalla UI. Si confronta con il riferimento scritto, non con uno «simile». Un riferimento diverso o uno stato creato nei dati salvati = riga NP, non OK.
  - **Righe NP:** non si accettano come «coperte dai test». Si scrive la ricetta mancante e si riprovano nel giro dopo. Deploy solo con zero NP, salvo quelle che chiedono il deploy stesso (es. regole Firestore non pubblicate), riprovate subito dopo.
- Report percorso per percorso (esito, passi, atteso/osservato, screenshot, file sospetto, gravità).
- Un giro di QA, un lotto di fix, un solo ricontrollo: poi basta.

## 7. Verifiche integrate, PR, pulizia

- Suite completa (`npm run test:all`, `tsc -b`, lint; `npm run test:shuffle` prima della PR) una volta sullo stato integrato del batch; un controllo saltato si dichiara.
- PR verso main: `bind_pr` + `get_status`; la CI verde non sveglia, quella rossa sì (Auto-fix). Merge con `gh pr merge <n> --merge`, poi fetch + ff di main locale.
- **Pulizia dei branch (2026-11-15).** Dopo ogni merge in main: cancellare (locale + `git push origin --delete`) il branch di lavoro unito e quelli dei delegati uniti (`git branch --merged origin/main`). Un branch non unito si cancella solo dopo `git log origin/main..<branch>` vuoto; altrimenti si chiede. Worktree vecchi puliti e uniti: `git worktree remove` + `prune`; quelli con file modificati si segnalano (prima si salvano nel branch di lavoro i report non committati).
- **Prima di rimuovere un worktree** confronta il percorso con i `cwd` di `list_sessions`: il nome della cartella non dice di chi è (riserva-n6 lavorava in `cool-shannon-*` col workflow in corso ed è stata rimossa per errore il 2026-11-19). Mai rimuovere la cartella di una sessione in corso; quella di una sessione libera solo dopo averla archiviata (l'app ricrea le cartelle mancanti delle sessioni non archiviate).
- **Rimozione veloce dei worktree (2026-11-19).** `git worktree remove` cancella `node_modules` file per file (minuti per worktree): prima `cmd //c "rmdir /s /q <worktree>\\node_modules"`, poi `git worktree remove --force <worktree>` e `git branch -D` del branch se già contenuto nel branch di lavoro o in main. «Permission denied» = un processo (node, una sessione) tiene aperto un file: riprovare dopo averla archiviata. NIENTE `node_modules` condiviso (`worktree.symlinkDirectories`): su questa macchina diventa una junction e `git worktree remove --force` ne cancella il contenuto (provato 2026-11-19).

## 8. HANDOFF e chiusura fase

- **HANDOFF contiene solo la fase in corso**, breve: coordinatore corrente, branch, sessioni al lavoro, coda, decisioni da riportare, avanzamento. Si aggiorna a ogni delega, unione e prima di chiudere; i dettagli lunghi vanno nei report di `docs/report/`, non in HANDOFF.
- **Chiusura di una fase** (merge in main o cambio di richiesta):
  1. sposta le sezioni concluse, testo invariato, in `docs/handoff/<AAAA-MM-GG>-<fase>.md`;
  2. aggiunge in cima a [handoff/INDICE.md](handoff/INDICE.md) una riga (file, data, fase, PR, esito, seguiti);
  3. aggiunge a [BUG-REGISTRO.md](BUG-REGISTRO.md) i bug nuovi (un bug per riga, valori dalla legenda, «Causato da» = `fix:<commit o PR>` se attribuito a una nostra modifica, altrimenti `-`) e aggiorna quelli corretti;
  4. conta le regressioni per area (modello in «Conteggi» del registro): con ≥2 in un'area cambia il modo di delega (brief più stretti, reviewer obbligatorio, un punto per sessione) e lo scrive in HANDOFF;
  5. rilegge «Lezione nuova», «Candidato hook» e «Candidato strumento» dei report: promuove in LEZIONI-AGENTI le lezioni servite più volte (tetto 40 voci), delega gli hook, e delega lo strumento quando uno schema si ripete (≥2 bug o segnalazioni).
- **Avanzamento (2026-11-13).** In cima a HANDOFF: percentuale generale = media delle fasi attive di OBIETTIVI, ognuna con % e motivo; sotto, la fase corrente con conclusi/totali. Si mostra all'utente a fine tornata.
- **Passaggio di consegne** (contesto vicino al limite): niente deleghe nuove con margine, aspettare che le proprie sessioni consegnino e unire il loro lavoro, aggiornare HANDOFF col prossimo passo esatto, slegare la PR aperta (`unbind_pr`), poi avvisare l'utente. Il nuovo coordinatore lega la PR (`bind_pr`).
