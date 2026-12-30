# Proposta di tagli alle istruzioni (2026-12-15)

Questo documento è solo una proposta: nessun file è stato toccato. Riguarda tre file:
- `AGENTS.md`: 11,0 KB, letto da tutte le sessioni;
- `docs/COORDINATORE.md`: 19,1 KB, letto dal coordinatore;
- `MEMORY.md`: 3,9 KB, l'indice della memoria, caricato in **tutte** le sessioni del progetto, delegati compresi.

Ho guardato anche gli hook in `.claude/hooks/`, per sapere quali regole sono già imposte da uno strumento.

## Il criterio

Una regola resta se vale almeno una di queste tre condizioni:
- **(a)** nessuno strumento la impone, e gli agenti la violano ancora o la violerebbero;
- **(b)** è una regola del dominio, che il modello non può ricavare dal codice: regole di gioco, id dei talenti, invariante del builder;
- **(c)** è una decisione dell'utente ancora valida.

Va tagliata, o ridotta a una riga, se:
- è già imposta da un hook o da un test;
- è stata superata da una decisione più recente;
- ripete un altro file;
- serve solo a un caso finito.

**Limite:** «gli agenti la violano ancora» l'ho giudicato da ciò che ho visto in questa sessione e dalle lezioni. Non ho contato i transcript. Due esempi di regole ancora violate oggi: Y ha usato `rm` e `git apply` sui file; Fable ha usato la sua cartella Temp.

## 1. AGENTS.md (−1,5 KB circa, 14%)

| Dove | Proposta | Motivo |
|---|---|---|
| Riquadro iniziale «File: solo Edit/Write» + Gotchas, primo punto | Una riga sola, in cima. Togliere l'elenco `sed -i, awk, perl -i, heredoc, tee…` | `block-shell-edits` e `shell-pitfalls` (B5, B6, W3-W5) bloccano o avvisano già. La regola resta, perché la violano ancora (`rm`, `git apply`), ma l'elenco dei comandi lo conosce l'hook |
| Test: «`vitest related` qui è più lento della suite completa» | Togliere | `shell-pitfalls` W2 avvisa già |
| «Dove sta cosa» (tabella delle cartelle) | Togliere | Il modello lo vede da `ls src` in un comando; non è un dato del dominio |
| «Read class features and deities only INSIDE functions; … `npm run test:isolated` (`gameDataModuleScan`)» | Ridurre a «Dati di gioco solo dentro le funzioni (guardia: `gameDataModuleScan` in CI)» | Il test lo impone in CI; basta sapere che esiste |
| «Restart the dev server after editing JSON data» e «After changing rules data, check the browser console» | Spostare in COMANDI.md o QA-PLAYBOOK | Sono istruzioni operative del dev server, non regole comuni |
| Tutto il resto (id dei talenti, invariante del builder, dati pf2e, glossario, manuali e AoN, Git, controlli pesanti, effetti situazionali) | **Tenere** | Criteri (b) o (c) |

## 2. COORDINATORE.md (−6 KB circa, 30%): qui c'è il grosso

Molte regole sono superate da decisioni più recenti, e alcune contraddicono ciò che faccio oggi.

| § | Regola | Proposta | Motivo |
|---|---|---|---|
| 3 | **Modalità notte** (il paragrafo più lungo: 8-10 riserve, compito programmato `turno-notte-riserva`, sessioni che non riescono a mandare messaggi…) | **Togliere** | Ritirata il 2026-11-24 (memoria `coord-a-sole-coordinator`: «niente turno notte»). Sostituita da `user-away-mode`. È circa 1,9 KB di istruzioni morte |
| 3 | Risorse del PC: «al massimo 6 riserve», «`maxForks=3`» | Correggere: al massimo **3** riserve mentre la quota settimanale è stretta, `maxForks=2` | Contraddice §2 (riga 28) e AGENTS.md (`maxForks=2`): oggi due numeri diversi nello stesso file |
| 3 | Archiviazione: «niente `clear_session`, niente riciclo» | Riscrivere: le riserve ricevono più correttivi dello stesso lotto; il revisore si pulisce con `clear_session` tra un compito e l'altro | È quello che faccio da giorni (X e Y al quinto correttivo); la regola scritta dice il contrario |
| 2 | «Codex solo su richiesta esplicita dell'utente (2026-11-11)» | Togliere la prima metà; tenere la ricetta (effort `high`, `service_tier`) | Superata dai «Revisori secondo il rischio» del 2026-12-14: Codex è un revisore fisso |
| 2 | Advisor Fable (circa 1,3 KB: storia, innesco, `/advisor off`) | Ridurre a 2 righe: quando consultarlo, e che va scritto nei brief | La storia delle decisioni sta in git; la memoria `advisor-fable` ripete la stessa cosa |
| 2 | Workflow multi-agente | Ridurre a una riga | Non usati nelle ultime fasi |
| 5.3 | «`pf2e-reviewer` sul diff quando tocca …» | Togliere | Coperto da §2 «Revisori secondo il rischio», più preciso |
| 7 | «Controlli completi … `npm run test:all` (tramite `pf2e-checker`)» | Sostituire con «la CI pubblica» | Contraddice AGENTS.md «Controlli pesanti non sul PC»: oggi la suite gira in CI |
| 3 | Apertura e worktree delle riserve, note di fine turno | Tenere, ma accorciare | Ancora validi; con meno storia |
| 1, 4, 6, 8 | Autonomia, soglia zero rilievi, brief, QA, HANDOFF | **Tenere** | Decisioni attive dell'utente |

## 3. MEMORY.md (−1,2 KB circa, 30%)

Il problema principale è che l'indice si carica anche nelle sessioni delegate. Lì le voci di coordinamento sono solo rumore, e in più ripetono COORDINATORE.md, contro la regola della memoria di non salvare ciò che il repo già registra.

| Voce | Proposta | Motivo |
|---|---|---|
| Modelli, Autonomia, Advisor Fable, Coordinatore unico, Tabelle del banco: sempre Codex, Codex un giro alla volta | Togliere dall'indice e dalla memoria; il contenuto vive in COORDINATORE.md §1-2 | Ripetono il repo, e i delegati li leggono senza che servano |
| Budget hook removed | Togliere | Caso chiuso il 2026-11-18; nessuno propone più quell'hook |
| Prova unslop, Inventario poi audit (2026-11-27) | Chiedere all'utente se sono ancora voluti; altrimenti togliere | Approvati 3 settimane fa «dopo il deploy del lotto E1», mai partiti |
| Sempre in italiano, Obiettivo, Mai bloccarsi, Utente via, Deploy frequente, Quota, Nomi e termini approvati, Regole dell'app, QA, Controlli | **Tenere** | Preferenze dell'utente e decisioni di dominio |

## Cosa NON proporrei di tagliare

- **Le regole di dominio di AGENTS.md.** Sono i bug che si ripetono di più (slug contro `_id`, livello): il modello più bravo non le può indovinare.
- **DELEGA.md e LEZIONI-AGENTI.md (28 KB).** Non le ho passate qui. LEZIONI ha già un tetto di 40 voci. DELEGA meriterebbe lo stesso esame: per esempio, se la checklist ripete controlli che `check:delegato` fa già.

## Se approvi

- Faccio i tagli di AGENTS.md e COORDINATORE.md in un solo commit di sola documentazione, sul branch di lavoro.
- Faccio la pulizia della memoria (file e indice) a parte.
- Prima di unire, un revisore controlla che nessuna regola ancora attiva sia sparita (per esempio confrontando le regole tolte con i report delle ultime due settimane).
