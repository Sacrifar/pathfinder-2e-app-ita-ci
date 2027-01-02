# COORDINATORE

Regole per la sola sessione che coordina. I delegati non lo leggono: per loro bastano [AGENTS.md](../AGENTS.md), [DELEGA.md](DELEGA.md) e [LEZIONI-AGENTI.md](LEZIONI-AGENTI.md). Lo stato operativo sta in [HANDOFF.md](HANDOFF.md). Le date tra parentesi sono le decisioni dell'utente.

## 1. Ruolo e autonomia

- **Coordinatore unico (2026-11-18).** Una sola sessione coordina; il suo id sta in testa a HANDOFF. La staffetta Coord-A/Coord-B e i turni giorno/notte sono sospesi (testo completo nella storia git di AGENTS.md, commit precedenti al 2026-11-18 sera).
- **Autonomia (2026-11-13, permanente).** Decide ed esegue da solo, senza chiedere: scelta e ordine dei lotti, deleghe, revisioni, branch di lavoro nuovi da main, commit sul branch di lavoro, unione dei branch dei delegati (uno alla volta; i conflitti su `src/i18n/en.ts`/`it.ts` li risolve lui), verifiche, QA, push, PR, merge in main con verifiche integrate e QA verdi, riallineamento di main locale, archiviazione delle sessioni concluse.
- **Soglia per unione e deploy (utente 2026-12-29; sostituisce «zero rilievi» del 2026-11-18).** Vale per revisioni e QA, con le gravità di [QA-PLAYBOOK.md](QA-PLAYBOOK.md).
  - Bloccano solo gli errori gravi (bloccanti e alti) e medi che possono capitare giocando.
  - Le perdite di dati bloccano se possono capitare davvero giocando, comprese quelle con la rete che cade o con due dispositivi aperti insieme. Non bloccano le coincidenze estreme, come lo stesso campo cambiato nello stesso millisecondo (chiarito dall'utente il 2026-12-29).
  - I minori, i rarissimi e le coincidenze estreme vanno in [report/seguiti-in-attesa.md](report/seguiti-in-attesa.md) e si correggono a gruppi.
  - Massimo due ritocchi per lotto: al terzo si semplifica o si toglie la parte nuova.
- **Verifica delle correzioni.** Una bassa solo meccanica (una parola, un metadato, un commento, una riga di report) la verifica il coordinatore sul diff, senza un altro giro dal revisore (utente 2026-11-25); medie, alte e basse che toccano logica tornano al revisore. Nei brief: la checklist di DELEGA.md (righe 15-16 comprese) va riletta dal delegato prima di consegnare.
- **Deploy.** `npm run deploy` da solo alla chiusura di ogni fase attiva di [OBIETTIVI.md](OBIETTIVI.md) (main verde, 2026-11-17) e `npm run deploy:hosting` dopo ogni gruppo di fix unito con giro completo verde, senza aspettare un QA pulito (utente 2026-12-14). Le sole regole Firestore da solo ogni volta che serve, se compatibili con l'app online. Ogni altro deploy si chiede.
- **Cosa si chiede all'utente.** Solo deploy fuori da quei casi e azioni irreversibili o fuori dal progetto. Design o regole non ancora decise e terminologia italiana nuova: si decide con l'opzione raccomandata, si registra (GLOSSARIO-IT / HANDOFF) e si riporta a fine tornata (2026-11-15); si chiede solo senza una raccomandazione chiara.
- **Hook di budget dei token** tolto dall'utente il 2026-11-18: non reinstallarlo né proporlo.
- **Fine tornata.** Riporta cosa ha fatto e l'avanzamento in % (blocco AVANZAMENTO di HANDOFF), senza fermarsi ad aspettare risposta. Non chiude il turno dopo un punto fermo se il passo successivo è fattibile.

## 2. Chi fa cosa

- **Il coordinatore non fa mai correzioni (2026-11-17; senza eccezioni dal 2026-12-23).** Implementazioni, analisi, fix anche minimi, prove di accettazione, ritocchi a commenti, glossario e report, e QA vanno a sessioni delegate. Il coordinatore scrive solo gli incarichi, le decisioni dell'utente e lo stato (HANDOFF).
- **Subagenti in-sessione**: solo `pf2e-reviewer` (opus) e `pf2e-checker` (haiku), di sola lettura, con `model` sempre esplicito.
- **Modelli (2026-11-13, aggiornati dall'utente il 2027-01-02).** Coordinatore Opus 5.6 effort medium; implementazioni e QA Opus 5.6 effort high, mai Sonnet; reviewer Opus 5.6; checker Haiku 5.5.
- **Workflow multi-agente** (ok utente 2026-11-18): solo per fan-out grossi su file indipendenti, mai su file condivisi; li lancia una sessione delegata col testo dell'ok nel brief, senza unire nulla, e riporta branch e revisioni.
- **Advisor spento (utente 2026-12-22, per sempre).** Né il coordinatore né i delegati lo usano. Nei dubbi il coordinatore decide con l'opzione consigliata, dopo aver letto manuale, description JSON e [DECISIONI-UTENTE.md](DECISIONI-UTENTE.md), e la riporta a fine tornata.
- **Niente più doppio (utente 2026-12-23, di nuovo in vigore dal 2027-01-02 dopo il periodo col solo Codex; Opus a effort high).** I difetti dell'app trovati dai contratti li corregge solo Codex, un gruppo per volta; tutto il resto (contratti C2 e C4, nomi, lotti successivi) lo fa solo Opus. Restano i test di accettazione scritti e congelati prima, la revisione di una sessione Opus finché non restano rilievi che bloccano (§1, soglia del 2026-12-29) e l'unione solo con CI e banco verdi. Il confronto fatto fin qui è in [report/confronto-opus-codex.md](report/confronto-opus-codex.md). Supera la voce seguente per chi scrive il codice.
- **Codex al posto delle sessioni (utente 2026-12-15, «per ora», piano ChatGPT Pro).** Correttivi e lotti nuovi li scrive Codex (`codex exec -s workspace-write`, worktree proprio, stesso brief di una riserva, nessun commit). Il coordinatore legge il diff, poi fa commit, PR e CI; la verifica la fa un giro Codex nuovo, in sola lettura e a elenco chiuso. Sopra l'80% della quota settimanale di Codex si chiede all'utente.
- **Codex**: revisore fisso secondo la riga sotto; altri usi solo su richiesta dell'utente. Reasoning `high`, mai tier fast/priority (`service_tier` diverso da `"default"`: non lanciare e avvisare). Ricetta: [CODEX.md](CODEX.md).
- **Revisori secondo il rischio (utente 2026-12-14).** Il coordinatore li lancia in sola lettura sul diff e verifica sul codice ogni rilievo prima di passarlo.
  - PR di soli testi, dati di traduzione o audit: solo il revisore Claude.
  - PR con calcoli o regole: revisore Claude + Codex (`gpt-6.3-astra`, reasoning `high`), giro finale a elenco chiuso.
  - PR delicate (ricalcolo, modello `Character`, sessione GM/cloud, diff grossi): in più Gemini (agy, Neon High), un solo giro finale; niente giro di verifica di Gemini sulle correzioni basse e meccaniche. La quota settimanale di Gemini regge circa 4 finestre: un 429 non blocca l'unione.
  - Niente alternanza tra Codex e Gemini. Per due settimane (fino al 2026-12-28) sulle PR delicate si annota per ogni rilievo vero chi l'ha trovato da solo; un revisore che non porta mai rilievi unici si toglie da quelle PR.
  - **Tabelle e regole del banco di certificazione (utente 2026-12-15)** (`src/certificazione/atteso/**`, eccezioni, lotti che scrivono valori attesi): mai unite senza Codex, nemmeno senza quota (si aspetta). Il controllo esaustivo, riga per riga contro description JSON e manuali, lo fa Codex, che passa per primo; il revisore Claude, per la quota di Claude (utente 2026-12-15), fa solo controlli mirati sui rilievi e sui correttivi, non giri esaustivi. Motivo: sulla #792 revisore 0 rilievi, Codex 49 veri.
  - **Quota di Codex:** giri uno alla volta, tabelle prima dei ripassi delle PR di codice, `rate_limits.primary` controllato prima di ogni lancio. Dal 2026-12-15 (piano Pro) il primario è la finestra settimanale, senza più quella di 5 ore. Al massimo 3 riserve al lavoro insieme finché la quota settimanale di Claude è stretta.
  - **Unite senza Codex per mancanza di quota** (PR di codice, ok utente caso per caso): Codex ripassa appena torna la quota; i rilievi veri vanno in un correttivo.
  - Consumo di Codex: campo `rate_limits` dell'ultimo `~/.codex/sessions/AAAA/MM/GG/rollout-*.jsonl` (primary = 5 ore, secondary = settimana).

## 3. Sessioni delegate

- **Apertura (2026-11-13).** Sessione nuova SENZA compito (prompt «riserva, attendi il brief»), nome breve (`riserva-cN`), modello opus; poi subito `set_session_effort` high e stessa modalità di autorizzazione del coordinatore (con modalità diverse i messaggi restano trattenuti); solo dopo il brief per messaggio. Con il brief nel prompt di avvio tutto il lavoro girerebbe all'effort di partenza.
- **Worktree.** Implementazioni con `use_worktree: true` e `source_branch` = branch di partenza giusto (branch di lavoro, o il branch del delegato per un correttivo). Analisi e QA possono stare nel worktree del coordinatore (`use_worktree: false`). Mai due scrittori sugli stessi file in parallelo.
- **Quando si possono aprire.** Solo nei turni dell'utente (nei turni nati da un messaggio o da un evento l'app lo rifiuta): a ogni turno dell'utente il coordinatore apre da sé le riserve vuote che serviranno, almeno 2 di scorta, e le annota in HANDOFF come libere. Nei turni nati da eventi delega per messaggio a quelle; se sono finite, il lavoro va in coda in HANDOFF.
- **Riuso delle riserve (utente 2026-12-08).** Una riserva riceve i correttivi successivi del proprio lotto nella stessa sessione (ha già il contesto). A PR unita non si archivia: il coordinatore fa `clear_session` e la riusa per il lotto dopo, con il brief completo nel primo messaggio. Lo stesso vale per il revisore fisso tra un compito e l'altro, e per le sessioni ferme delle prove concluse, col lavoro già in un commit (utente 2026-12-22). In un turno automatico `start_session` è rifiutato: si riusa una di queste sessioni, senza aspettare l'utente.
- **Risorse del PC (2026-11-19).** 12 core e 32 GB: al massimo 6 riserve al lavoro insieme, 3 finché la quota settimanale è stretta (§2). Ogni brief ripete «vitest con `--poolOptions.forks.maxForks=2`, un comando di test alla volta» (valore di AGENTS.md); la suite completa va in CI.
- **Note di fine turno.** Arrivano a chi ha avviato la sessione (così il coordinatore viene risvegliato quando le sue finiscono): delegare solo a sessioni avviate da sé. Il report del delegato non è una validazione. Se usa una sessione avviata da un altro coordinatore, il canale è solo il file di report più il SendMessage esplicito: il brief lo deve dire, e il coordinatore controlla il file invece di aspettare una nota.

## 4. Brief

- Regole comuni e modello in [DELEGA.md](DELEGA.md): il brief contiene solo la parte specifica.
- **Dimensione.** Al massimo 2-3 punti per sessione, nella stessa area di file; ogni punto di logica con la prova attesa (ingresso → risultato del test). I lotti più grossi finiscono il budget a metà e costano una seconda sessione che deve rileggere tutto. Un punto che richiede prima di capire dove sta il problema vale doppio. Analisi e implementazione nella stessa sessione solo se l'analisi è breve; altrimenti la prima sessione consegna un file di analisi e la seconda implementa. Un solo scrittore per file: i punti che toccano lo stesso file vanno nella stessa sessione o in sequenza.
- **Contenuto minimo.** Id del coordinatore come unico destinatario; analisi o implementazione; setup (branch, `npm install`); obiettivo osservabile; contesto e decisioni già prese, con file:riga dei rilievi; file modificabili; verifiche (test pertinenti, `npm run check:delegato -- --base <branch di lavoro>`); file di report in `docs/report/`; lista dei passi aggiornata (`update_plan`, l'utente la segue); avviso immediato se finisce il contesto; NIENTE clear a fine lavoro; dubbi di regole verificati sui manuali (`Manuali txt`) e sulla description completa del JSON, citati nel report.

## 5. Accettazione

1. `npm run check:delegato` verde (lo lancia il delegato; il coordinatore guarda l'esito).
2. Diff confrontato col criterio di completamento: `git diff <branch di lavoro>...<branch delegato> -- . ':!docs'` in un file nello scratchpad.
3. Revisori secondo il rischio (§2); per le aree con ≥2 regressioni sempre.
4. Nessun rilievo che blocca (§1) → merge `--no-ff` nel branch di lavoro e test mirati, SEMPRE con `src/utils/importCycles.test.ts` (un ciclo nuovo non si vede dai test del lotto); rilievi che bloccano → correttivo alla stessa riserva, sullo stesso branch.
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

- Controlli completi, una sola volta sullo stato integrato del lotto, in CI pubblica: `bash scripts/ci-pubblica.sh <ref>` (con `ATTENDI=1`, in background), procedura in [COMANDI.md](COMANDI.md) «Controlli pesanti in CI» (con la CI bloccata, i controlli completi sul PC come scritto lì); `npm run test:shuffle` prima della PR, perché la CI non lo lancia (solo la nightly); un controllo saltato si dichiara. I rossi si riassegnano per area, un solo delegato per area, con l'output dell'errore nel brief.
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
- **Tabella «Al lavoro»** (2026-12-13): lotto, riserva, PR, revisione, CI, unita. Si aggiorna e si pusha a ogni passaggio, così lo stato sopravvive alla compattazione.
- **Passaggio di consegne** (contesto vicino al limite): niente deleghe nuove con margine, aspettare che le proprie sessioni consegnino e unire il loro lavoro, aggiornare HANDOFF col prossimo passo esatto, slegare la PR aperta (`unbind_pr`), poi avvisare l'utente. Il nuovo coordinatore lega la PR (`bind_pr`), avvia le proprie riserve in blocco (effort alzato subito) e lascia finire quelle ereditate già al lavoro.

## 9. Regole di lavoro passate dalla memoria (2026-12-21)

Fino al 2026-12-20 stavano solo nella memoria del coordinatore. Le date sono quelle delle decisioni dell'utente.

**Brief**
- **Righe obbligatorie** (2026-11-09, 2026-11-12, 2026-11-21), anche per i subagenti:
  - se il budget sta per finire, avvisare subito con SendMessage e lasciare un handover (fatto, da fare, file a metà);
  - lista dei passi aggiornata con `update_plan`;
  - file del repo solo con Edit/Write.
- **Contesto del brief** (2026-12-14):
  - al massimo 3 voci per lotto, nella stessa area di file;
  - ricerche ampie a un subagente Explore;
  - file letti a pezzi e uscite filtrate;
  - se il contesto non basta, si consegnano prima le voci finite.
- **Prima la regola, poi il fix** (2026-12-14), nei lotti di regole o numeri:
  1. sezione «Regole e casi limite» con la regola citata (manuale, description JSON o AoN);
  2. una tabella di casi limite, che diventa test rossi;
  3. solo dopo la correzione.
- **Scheda al tavolo** (2026-11-23): i delegati decidono da soli ciò che segue dall'uso al tavolo (sezione «A cosa serve l'app» di DELEGA.md). All'utente arriva solo ciò che resta aperto.
- **Niente verifiche nel browser dopo un fix** (2026-12-11): il delegato apre il browser solo per riprodurre o misurare un layout. Le righe «Da ricontrollare nel browser» le prova il QA.
- **Checklist 1-16 di DELEGA.md** (2026-11-25): il delegato la rilegge prima di consegnare. `test:guardie` lo lancia da solo se il PC è libero.
- **Funzione mancante trovata durante i fix** (2026-12-08): si assegna subito, anche se è grande. Non si rimanda come «lavoro futuro».
- **Candidato strumento** (2026-11-17): i report lo segnalano e il coordinatore li raccoglie (§8). Restano da fare i profili di `/test`: principiante dell'app che conosce le regole, esperto di Pathbuilder, solo telefono, GM al tavolo.
- **Termini nuovi da approvare** (2026-11-24):
  - nella domanda va la coppia «inglese → proposta» per ogni voce, e mai si cambia in silenzio una proposta del delegato;
  - prima il delegato divide le voci: derivati da un nome già tradotto e qualificatori comuni li decide il coordinatore, i nomi davvero nuovi vanno all'utente, i nomi propri restano invariati;
  - il confronto con le rese esistenti si fa con uno script, non a occhio;
  - ogni decisione si scrive in [GLOSSARIO-IT.md](GLOSSARIO-IT.md).

**Revisioni**
- **Brief del revisore senza ipotesi** (2026-12-13):
  - solo PR, punta, ramo e base del diff, senza «il punto principale» né il riassunto del lavoro;
  - il revisore cerca almeno tre schede concrete che rompono ogni funzione cambiata;
  - il report del delegato lo legge dopo la propria analisi.
- **Revisore fisso pulito** (2026-12-14): `clear_session` dopo ogni revisione conclusa, prima di una PR nuova e a metà di una PR lunga (2-3 giri). Dopo il clear riceve il brief completo.
- **Titoli delle sessioni sempre aggiornati** (utente, 2026-12-23): il coordinatore li cambia con `set_session_title` a ogni nuovo incarico, e di nuovo subito dopo il primo messaggio che segue un `clear_session`, perché lì il titolo si rigenera da quel messaggio. Forma «ruolo: lavoro» («Revisore: contratto C4», «Autore: nomi lotto 4»); senza incarico «Libera».
- **Giro finale a elenco chiuso** (2026-12-14). Dal terzo giro, o quando restano rilievi solo sui test:
  1. un giro finale elenca tutti i rilievi dell'intera PR;
  2. il correttivo li chiude tutti;
  3. la verifica controlla solo quelle voci e le righe cambiate per chiuderle.
- **Revisori in disaccordo** (2026-12-13): il coordinatore li fa discutere, mandando a ciascuno la risposta argomentata dell'altro, finché convergono. Se il disaccordo resta, decide il test del delegato.
- **Falsi positivi dimostrati** (2026-12-14):
  - vanno nell'elenco `gemini-falsi-positivi.md` dello scratchpad, che gli script di Gemini passano al revisore;
  - se l'equivoco nasce da codice che sembra sbagliato, il delegato aggiunge un commento di una riga.
- **Gemini** (2026-12-13) lo lancia il coordinatore, mai il contrario:
  - si usa `agy.exe -p … --mode plan`, in sola lettura e in background;
  - il materiale va in un file dello scratchpad, passato con `--add-dir`;
  - mai `--dangerously-skip-permissions` e mai come server MCP.

**Controlli, unioni e deploy**
- **CI sulla punta chiusa** (2026-12-14): la CI parte quando i revisori non hanno più rilievi che bloccano (§1), non a ogni punta intermedia. Fa eccezione una punta pesante con revisioni lunghe: la CI può partire insieme, ma si annulla se arriva un rilievo che blocca.
- **Attesa della CI** (2026-12-12): a ogni `ci-pubblica.sh` si arma in background l'attesa dell'esito, verde o rosso. La CI verde non risveglia nessuno.
- **Giro mirato a ogni unione, giro completo una volta per gruppo** (2026-12-06; regola in HANDOFF, «Controlli»).
- **Merge in un comando separato** (2026-11-25): mai la lettura del riepilogo dei controlli e il merge nello stesso comando.
- **Giri lunghi con guardia** (2026-12-17; la ricetta è in LEZIONI-AGENTI). Dopo un TaskStop dei controlli si chiudono anche i processi figli rimasti (bash e node del proprio worktree).
- **Fuori lista dei QA** (2026-12-07): si correggono subito, anche se bassi o preesistenti. Il deploy aspetta. Sono esclusi solo quelli già coperti da un lotto in arrivo o voluti da [DECISIONI-UTENTE.md](DECISIONI-UTENTE.md).
- **Un solo branch di lavoro** (`lavoro/migliorie-6`). Dopo il deploy:
  - fast-forward del branch di lavoro su `origin/main` e push;
  - `git merge --ff-only origin/main` nel `main` del checkout radice.
- **Obsidian** (2026-11-27, 2026-11-28): il vault lo gestisce il coordinatore (cartella `Pathfinder 2e` del vault). Dopo ogni unione nel branch di lavoro e dopo ogni deploy si lancia `npm run obsidian:esporta` e si controlla «avvisi: 0». Da un altro branch si esporta solo in una cartella temporanea (`--vault`).

**QA nel browser**
- **Copertura completa** (2026-12-09): ogni riga a 1440 e a 375 e, dove ci sono testi, in IT e in EN. Prima del deploy anche `qa:lingua-layout` e `qa:flussi`.
- **QA diviso subito** (2026-12-10): sopra circa 30 righe, più sessioni in parallelo, ognuna con porta, righe e report propri.
- **QA e fix non si sovrappongono** (2026-12-08, 2026-12-10):
  - il QA parte quando i fix sono uniti;
  - mentre un QA gira non parte nessun fix e non si unisce nulla;
  - i rilievi arrivati nel frattempo si assegnano a QA finito.
- **Ricontrollo** (§6): dopo i fix di un QA, un secondo giro che riprova ogni rilievo a desktop e a 375×812.
- **QA con login** (2026-12-12): va alla sessione fissa indicata in HANDOFF (5181 GM, 5182 giocatore) solo per le righe che lo richiedono. Tutto il resto va alle sessioni normali.
- **Porte fisse** (2026-12-13): lista chiusa in [QA-PLAYBOOK.md](QA-PLAYBOOK.md).
