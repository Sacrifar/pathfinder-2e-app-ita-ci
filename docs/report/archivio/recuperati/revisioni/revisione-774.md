# Revisione 774: PR #774 (claude/snellire-istruzioni), sola documentazione

Diff `origin/lavoro/migliorie-6...origin/claude/snellire-istruzioni` (merge-base `2838763d9`, 3 commit, fino a `62e494b29`). File toccati:
- cambiati: AGENTS.md, docs/DELEGA.md, COORDINATORE.md, MAPPA-APP.md, CODEX.md;
- nuovi: docs/ARCHITETTURA.md, COMANDI.md, DELEGA-RIFERIMENTI.md;
- in più il report del delegato.

## Esito

**0 alte, 0 medie, 0 basse, 1 cosmetica.**

- Nessuna regola persa o cambiata di senso.
- Ciò che vale per tutte le sessioni a ogni compito è rimasto in AGENTS.md.
- Ogni regola spostata sta in un documento che AGENTS.md o DELEGA.md dicono quando leggere.
- Nessun link rotto.
- Hook, script e commenti del codice citano titoli che esistono ancora.

## Metodo

1. Ho estratto i file vecchi (merge-base) e nuovi, senza CR.
2. Ho fatto un `diff` riga per riga di DELEGA, COORDINATORE, MAPPA-APP e CODEX.
3. Per AGENTS.md ho cercato ogni riga vecchia (i primi 60 caratteri) in tutti i file nuovi insieme. Le 34 righe non ritrovate alla lettera le ho lette una a una: sono tutte riformulate con lo stesso senso, oppure spostate (vedi sotto).
4. Ho controllato i link relativi di tutti gli 8 file sull'albero del branch.
5. `git grep` su `.claude`, `scripts`, `src` per i riferimenti a questi file e ai loro titoli.
6. Il report del delegato l'ho letto solo alla fine.

## Righe tolte e dove sono finite

### AGENTS.md

| Regola vecchia | Dove sta | Chi la legge |
| --- | --- | --- |
| Regola d'apertura Edit/Write per esteso (heredoc `cat > file <<EOF`, «bypass permissions», hook B6, scratchpad libero) | AGENTS: apertura e «Gotchas» (divieto, elenco dei comandi, «solo nello scratchpad», hook, `src/data/pf2e/`); dettaglio e motivi in DELEGA-RIFERIMENTI «Hook» | tutti |
| Elenco completo dei comandi, test isolati, tempi della suite, deploy | COMANDI (alla lettera; MAPPA-APP:566 ora rimanda lì) | AGENTS: «prima di comandi oltre i test mirati, CI o deploy» |
| Test: accanto al sorgente, `isolate: false` (azzerare cache e stub), `vitest related` più lento | AGENTS «Test» | tutti |
| Controlli pesanti: CI a mano dal 2026-11-22, repo pubblico `ci-pubblica.sh`, `ATTENDI=1` | COMANDI «Controlli pesanti in CI» (alla lettera); in AGENTS restano il divieto, i fork, `check:delegato` senza `--audit`, l'eccezione `test:guardie`, «mai due comandi pesanti» | AGENTS: «Dettagli in COMANDI» |
| Routing, pipeline, ricalcolo, classi e talenti, validazione in DEV, localizzazione, heightening, pattern di UI | ARCHITETTURA (alla lettera, link corretti con `../`) | AGENTS e DELEGA: «prima di toccare routing, pipeline…» (stessa frase in tutti e due) |
| Brevi regole di codice: slug/`_id`, registri, ID di classe, builder-mode, `recalculateCharacter`, `getProgressionValue`, `formulaEvaluator`, `migrateCharacter`, errata, pf2e-json-slim, console, `src/data`, lettura dentro funzioni + `test:isolated`, riavvio del dev, Remaster, description, `@/`, tsconfig, console.log in produzione | AGENTS (riassunte, stesso senso) | tutti |
| Trappole rare: `_folders.json`, `prebuild-data.ts`, `reference/` | ARCHITETTURA «Altre trappole» | chi tocca la pipeline |
| Delegato: letture consentite, fuori area con percorso/motivo/dipendenza | DELEGA:21 | delegato |
| Delegato: lezioni (grep, una riga in `docs/lezioni/`, «Lezione nuova», «Candidato hook», lista breve solo del coordinatore) | LEZIONI-AGENTI «Come si aggiorna» (c'era già), DELEGA:18 rimanda lì | delegato (legge LEZIONI per intero) |
| Delegato: `update_plan` «anche se il brief non lo chiede», niente `clear_session`, contenuto del report finale | DELEGA:39-40, modello di report (aggiunta la riga «## Decisioni richieste», che AGENTS chiedeva) | delegato |
| «Other docs» | AGENTS «Da leggere quando serve», righe brevi; nessun documento perso | tutti |

La regola dei manuali con Archives of Nethys (2026-12-12), che sta nella base e non nella mia copia locale di AGENTS, è rimasta intera.

### DELEGA.md

| Regola vecchia | Dove sta |
| --- | --- |
| Hook, avvisi W6/W7 | DELEGA-RIFERIMENTI «Hook»; in DELEGA:19 «leggi il rimedio, non riprovare» con il rimando |
| CI a mano, limite GitHub, niente `gh` in loop, rate limit, log rosso | DELEGA:36 (PR in bozza, non lanciare né aspettare la CI, mai merge); il resto in DELEGA-RIFERIMENTI «Seguire una CI», che va letto «se il brief ti chiede di seguire una CI», l'unico caso in cui serve |
| Paragrafo `--audit` | DELEGA-RIFERIMENTI (stesso testo in punti); in DELEGA resta «NON lo usano» |
| Misure CSS: motivo e limiti del controllo | DELEGA-RIFERIMENTI «Misure CSS: perché»; regola e modello restano in DELEGA |
| `test:guardie`: storia, cosa lancia | DELEGA-RIFERIMENTI; in DELEGA restano tutte le regole operative (da solo, `maxForks=2`, controllo dei processi, rossi già sulla base, aggiungere all'elenco) |
| Esempi delle righe della checklist | DELEGA-RIFERIMENTI, numerazione 1-16 invariata; le 16 righe restano in DELEGA con lo stesso senso |
| «Candidato strumento»: il coordinatore rilegge e delega a ≥2 | COORDINATORE:77 punto 5 (c'era già) |
| Tetto della lista breve | LEZIONI (40 righe), COORDINATORE (40 voci): il vecchio «40-50» di DELEGA non c'è più, quindi un'incoerenza in meno |
| «Dimensione di un compito» | COORDINATORE:36 (alla lettera) |
| «Chi avvia le sessioni» | COORDINATORE:31 e :79 |
| «Verifiche integrate» (pf2e-checker, rossi per area) | COORDINATORE:63, insieme a `validate:data` e `test:shuffle` |

## Link, hook e script

- **Link relativi:** tutti presenti sull'albero del branch. L'unica segnalazione, `qa|audit`, è un pezzo di espressione regolare nel comando PowerShell di DELEGA, non un link.
- **Hook:**
  - `block-shell-edits.cjs:3,43` cita AGENTS «Gotchas», che c'è;
  - `block-pf2e-data-edits.cjs:5` dice che gli oggetti mancanti vanno in custom-items, e AGENTS lo dice;
  - `shell-pitfalls` e `slow-search-warn` citano LEZIONI-AGENTI (non toccato);
  - `hooks.test.cjs` legge DELEGA.md e scrive su AGENTS.md solo come caso da bloccare.
- **Script:**
  - `check-delegato-lib.mjs` cerca «Misure CSS» e «Prima di aprire la PR» nei report e rimanda al «modello in docs/DELEGA.md»: le due sezioni e il modello sono ancora in DELEGA (righe 87-103), con le 16 righe della checklist;
  - `delegateCheck.test.ts:116` si aspetta il testo «docs/DELEGA.md» nel messaggio, che non cambia;
  - `test-guardie.mjs:179` cita AGENTS per `gameDataModuleScan`, che c'è (riga «Dati e regole di gioco»);
  - `qa/flussi/json.mjs:2` e `livelli.mjs:2` citano il builder-mode di AGENTS, che c'è.
- **Commenti in `src/`:** citano «Feat / item identifiers», «Builder-mode invariant», «Effetti situazionali», «never hard-code class Foundry IDs». Tutti i titoli esistono ancora in AGENTS.

## Rilievi

### C1, cosmetica: COORDINATORE non rimanda a COMANDI per la CI pubblica

`docs/COORDINATORE.md`: zero occorrenze di «ci-pubblica» o «COMANDI».

- Le istruzioni sul repo pubblico della CI (`bash scripts/ci-pubblica.sh <ref>`, `ATTENDI=1` in background come unico segnale di un run verde) prima erano in AGENTS, quindi in ogni sessione. Ora stanno solo in COMANDI.
- Servono di fatto solo al coordinatore, che le trova tramite la riga di AGENTS «COMANDI: prima di comandi oltre i test mirati, CI o deploy». Il requisito quindi è rispettato.
- **Proposta:** una riga in COORDINATORE (dove parla dei controlli completi, :63) che rimandi a COMANDI «Controlli pesanti in CI», così chi coordina non dipende dal ricordarsi di quella riga.

## Già presenti, non introdotti dalla PR

- **Commento di `scripts/test-guardie.mjs:11`:** dice di tenere la nuova scansione «nell'elenco di docs/DELEGA.md». Ma DELEGA, prima e dopo, rimanda all'elenco dello script stesso: era già così.
- **Altre incoerenze:** le sei elencate dal delegato (tsc, fork 2/3, porte, tetto, tempi QA, due riferimenti già rotti in QA-PLAYBOOK:3 e CODEX:16). Le ho verificate: non nascono da questa PR.

## Confronto con il report del delegato (letto alla fine)

- **Tabella «tolto → ora»:** coincide con quello che ho trovato, riga per riga.
- **Doppioni dichiarati:** lezioni, promozione e tetto, strumenti, Edit/Write, `src/data/pf2e/`, confronto HTML, fixture. Ognuno esiste davvero dove il report dice.
- **Rilievi di Gemini:** le sette correzioni sono nel testo finale. Fra queste: la sezione «Test» di AGENTS, LEZIONI nell'elenco, «Dati e regole di gioco», il rimando di Misure CSS, «solo» nelle note di fine turno, lo stesso innesco di ARCHITETTURA in AGENTS e DELEGA.
- **Una sola differenza col report:** il report non nomina la CI pubblica tra ciò che il coordinatore deve sapere (C1).

## Non verificato

- Che una sessione nuova apra davvero COMANDI, ARCHITETTURA e DELEGA-RIFERIMENTI quando serve: è un comportamento, non verificabile dal testo.
- Test e controlli: nessuno lanciato (sola documentazione; gli hook non sono cambiati).
