# Inventario della copertura (analisi con strumento)

Richiesta del coordinatore dopo la decisione dell'utente del 2026-11-27: gli errori li devono trovare i controlli automatici. Branch `claude/inventario-copertura` da `origin/lavoro/migliorie-6` (`16ebe25c6`). **Nessun audit è stato costruito**: qui ci sono l'inventario e le proposte.

## Esito

- `scripts/audit/inventario-copertura.mjs` (Node, sola lettura, nessuna rete) scrive `docs/audit/INVENTARIO-COPERTURA.md`: zone per rischio, proposte di audit, stato di K9/K10/K12/K14 e le quattro tabelle (119 righe di dati, 230 coppie categoria×regola, 156 schermate, 740 bug). Due esecuzioni di fila danno lo stesso testo.
- `src/audit/inventarioCopertura.audit.test.ts` fallisce se qualcosa di nuovo resta **non mappato** (categoria di dati, tipo di regola, file di una mappa, bug citato, riga del registro illeggibile).

### Le sei cose emerse

1. **Oggi di programmato non gira niente.** La CI parte solo a mano. Il flusso notturno (`audit:effects`, QA lingua, smoke, suite mescolata) è programmato, ma le ultime 6 esecuzioni sono «failure» e per l'ultima **GitHub Actions non ha avviato il job** (`gh run view`, 2026-11-27; il motivo è nel messaggio al coordinatore). Restano `test:guardie` prima delle PR e i controlli completi lanciati a mano.
2. **K16 è verde con «0 non coperte» ma 2831 regole non le verifica**: 2578 hanno un lettore «dedicato» (privilegi di classe 2263, forme di battaglia 252, condizioni 49, classi 14) e 253 stanno in categorie non lette (azioni 162, privilegi di stirpe 66, incantesimi 25). I numeri dell'inventario coincidono con quelli dell'audit K16 lanciato oggi.
3. **Una voce di K16 è rimasta indietro:** per i privilegi di stirpe `ruleCoverage.json` dichiara letti solo i quattro tipi difensivi (gli stessi di `ANCESTRY_FEATURE_RULE_KEYS`), ma `activeRules.ts` legge anche le `Strike` e le `ItemAlteration` `other-tags`.
4. **363 bug su 740 non hanno nessun controllo della loro specie che giri prima di una PR** (`test:guardie`); 279 non ne hanno nessuno in nessun modo: `ui-flusso` 78, `regola-sbagliata` 71, `interazione-sistemi` 54, `calcolato-non-mostrato` 37, `altro` 21, `testo-non-regole` 18. Fra i primi ci sono anche tutto il layout (62, solo script a mano), i prerequisiti (14) e le scelte nel testo, i cui audit stanno fuori dalle guardie.
5. **Fra 55 e 233 bug sono stati trovati a mano quando un controllo della loro specie esisteva già.** La forbice è larga perché molti controlli sono fatti di più file nati in giorni diversi (limite basso: c'erano tutti; alto: almeno il primo): per il testo italiano va da 1 a 99, per il salvataggio da 3 a 40. Da sola non dice quanto i controlli «bucano»; il layout è l'unico dove è stretta (33-34).
6. **Registro:** 9 righe usano `build-tooling` come area e una `ui-flusso` (sono classi). L'elenco è nel file generato; non ho modificato il registro.

### Prime 8 zone per rischio

Rischio = bug storici × righe senza controllo (la formula è nel file generato).

| # | Zona | Bug | senza controllo | senza controllo prima di una PR | Righe scoperte | Rischio |
|---|---|---|---|---|---|---|
| 1 | Testo italiano a schermo | 136 | 6 | 6 | 79 schermate | 10744 |
| 2 | Layout desktop e mobile | 91 | 28 | 89 | 116 schermate | 10556 |
| 3 | Difese, condizioni, buff ed effetti | 73 | 39 | 39 | 25 | 1825 |
| 4 | Privilegi e sistemi di classe | 34 | 19 | 19 | 52 | 1768 |
| 5 | Talenti e archetipi | 103 | 40 | 62 | 15 | 1545 |
| 6 | Builder, livelli, ricalcolo, abilità | 47 | 21 | 21 | 24 | 1128 |
| 7 | Background, eredità, stirpi | 19 | 6 | 9 | 42 | 798 |
| 8 | Incantesimi | 52 | 29 | 30 | 11 | 572 |

La formula ha due difetti, detti anche nel file: le zone delle schermate (1 e 2) pesano molto perché ogni schermata è una riga; le zone senza righe da contare valgono 0 o poco. **L'ordine fra la 1 e la 2 non è un risultato** (distano il 2% e dipendono dall'euristica delle schermate). Per questo c'è la **seconda classifica**, sui bug senza controllo: armi, danni e dadi 46; talenti 40; difese, condizioni e buff 39; incantesimi 29; layout 28.

### Zone che si pensavano note

| Zona | Confermata? | Numeri |
|---|---|---|
| Background ed eredità | **Sì come buco, no come priorità di bug** | 19 bug (7ª); 33 coppie categoria×regola su 55 senza verifica per occorrenza (K16 sa solo che il tipo è gestito); 6 schermate su 7 senza controllo sull'italiano |
| Compagni, famigli, eidolon, forme di battaglia | **Sì** | 23 bug (9ª); le 252 regole delle forme di battaglia non le verifica nessun audit; la categoria ha solo test della suite |
| Lato GM | **Sì, soprattutto il layout** | 35 bug; 0 schermate GM su 17 nel QA di layout; 8 su 17 senza test in italiano |
| Testo italiano a schermo | **Sì, per le schermate** | fra le prime due; 79 schermate su 156 senza test in italiano né QA di lingua. Le guardie leggono dizionari e sorgenti, non lo schermo: per questo «solo 6 bug senza controllo» va letto come «c'è un controllo, parziale» |
| K9 parità | **Non esiste** come controllo generale | casi singoli (stampa e pannello degli incantesimi, blocco statistiche, carte delle armi), nessuna tabella di coppie |
| K10 modificatori × tiri | **Non esiste** | |
| K12 livello su opzioni e scelte | **Parziale** | `featLevelGate` e `grantedFeatLevels`; `sweep.audit` è solo un rapporto |
| K14 percorsi E2E | **Non esiste come controllo automatico** | script Playwright per schermate; nessun flusso intero |

### Proposte di audit (nel file, con dati e bug dello stesso difetto)

| Id | Cosa | Lotti |
|---|---|---|
| P1 | Campi delle regole che nessuno legge (`force`, `value` di partenza…) | 1 |
| P2 | K16 per occorrenza su privilegi di classe, privilegi di stirpe, forme di battaglia | 2-3 |
| P3 | Tutte le schermate montate in italiano, con le regole di `lingua-regole` | 2 |
| P4 | QA di lingua e layout lanciato prima di ogni deploy, con le schermate GM | 1 + 1 |
| P5 | K10 | 3-4 |
| P6 | K9 | 3 |
| P7 | Sweep di background ed eredità | 1 |
| P8 | K14 | 4 |

**Ordine che consiglio:** P4 (il comando, subito: oggi nessuno lancia lingua e layout), poi P1, P3, P7, P2, P6, P5, P8.

## Dopo la revisione (1 bassa)

- **Il difetto:** «zona fra le prime 8 senza una proposta» stava fra i problemi: bastava che un'altra PR aggiungesse bug al registro per far diventare rosso `audit:effects`.
- **Correzione:** il controllo ora scrive una riga nel file, sotto le proposte (`zonesWithoutProposal`), e non è più un problema. Aggiunte **P9** (equipaggiamento: oggetti specifici e flussi dell'inventario; B164, B493, B731, B681; 2 lotti) e **P10** (dati e strumenti: controlli incrociati su dati, testi ed elenchi a mano; B255, B221, B069; 1-2 lotti). L'ordine consigliato qui sopra riguarda P1-P8.
- **Colonna nuova** nella tabella delle zone: «senza controllo né test che nomina il bug».
- **Prova:** tolta per un momento la zona `background-eredita` da P1, P2 e P7, lo script esce con 0 e scrive «Zone fra le prime 8 per rischio senza una proposta: background-eredita»; rimesse le zone, la riga sparisce. Test nuovo di `zonesWithoutProposal` nel file di audit.
- I numeri del registro non cambiano (740 bug, 279 senza controllo).
- **Strike dei privilegi di stirpe:** la frase della tabella (b) e la nota di P2 ora dicono che l'app le legge per i privilegi concessi. La frase segue il codice: «K16 la conta ancora non letta» finché `ruleCoverage.ts` non ha `isPartiallyReadRule` (#343), dopo diventa «K16 la conta letta» alla prima rigenerazione (non provato su quel codice da questo branch).

## Comandi eseguiti

| Comando | Risultato |
|---|---|
| `npm ci`, `npm run generate:pf2e-data` | 0 |
| `node scripts/audit/inventario-copertura.mjs` (più volte, e due di fila con confronto) | nessun problema; uscita identica |
| Vitest, config audit: `inventarioCopertura.audit.test.ts` + `ruleCoverage.audit.test.ts` (`maxForks=2`) | primo giro: K16 verde, il test nuovo rosso (`import()` di un percorso con spazi sotto Vite); dopo la correzione il test nuovo è verde |
| `npx tsc -b` | 0 errori |
| ESLint sui file nuovi | 0 errori (`scripts/` è escluso dalla configurazione) |
| `npm run test:guardie` | **test:guardie: esito** tutto verde in 251 s (63 file, 3694 passati e 11 saltati; audit 9 file, 78; isolati 1 file, 2) |
| `npm run check:delegato -- --base origin/lavoro/migliorie-6` | VERDE (5 file cambiati, `tsc -b` 0) |
| `gh run list` / `gh run view` sul flusso notturno | 6 su 6 «failure»; per l'ultima il job non è stato avviato |
| `git log --diff-filter=A --follow` sui file dei controlli | le date della mappa `CONTROLS` |
| Dopo le correzioni chieste dall'advisor | script rilanciato e test di allineamento verde (vedi sotto) |

## Limiti dell'euristica

- **«Controllato» vuol dire che esiste un controllo di quel genere**, non che sia corretto o completo.
- **Dati pf2e:** conta un test che percorre tutta la categoria, riconosciuto dal testo (getter seguito da `filter`/`map`/…, ciclo, spread, assegnazione intera, o cartella letta). Un test può percorrere una categoria per un solo aspetto (per esempio i nomi italiani) e la riga risulta coperta: per questo molte categorie enormi hanno «guardia».
- **Tabelle a mano e JSON italiani:** più debole. Basta che un test importi il file o uno dei suoi export; per le traduzioni le scansioni di famiglia sono dichiarate nello script (`I18N_SCANS`).
- **Regole:** conteggi dal blob senza errata e regole aggiunte dall'app (12451 contro le 12781 di K16).
- **Schermate:** elenco per nome del file. «Test in italiano» = importa il componente, renderizza, contiene `'it'` e usa il contesto della lingua (o il dizionario). Non dice quanti testi il test guarda. Un componente montato solo dentro un altro risulta scoperto. Ho controllato a mano pochi casi: la prima stesura ne perdeva 12 su 139 (lingua scelta con una variabile); dopo averla allargata, 5 «sì» hanno un `'it'` che può essere solo un tipo.
- **Dati:** oltre al blob l'app legge `ancestry-features` e i file del bestiario (il controllo dello script segnala un `import.meta.glob` su un'altra cartella `pf2e/`). **Compagni, famigli ed eidolon** sono tabelle scritte a mano senza regole Foundry, in parte in `src/utils`, che la tabella (a) non elenca.
- **Layout:** un test con happy-dom non lo misura; «CSS» vuol dire che un test legge il foglio del componente.
- **Registro (tabella d):** l'abbinamento bug → controllo è per classe, area e parole della riga, con mappa e forza dichiarate nello script (`CONTROLS`). **Non prova che il controllo avrebbe visto quel bug.** I «buchi» confrontano la data del bug con le date in cui i file del controllo sono stati creati (da `git log`), non con la versione che girava quel giorno.
- **Zone:** si sovrappongono; la selezione per parole (background, compagni, GM) può prendere o perdere righe.
- **Proposte:** i «bug dello stesso difetto» e i costi sono stime mie.

## Non verificato

- Le tabelle riga per riga: ho controllato campioni.
- Perché le cinque esecuzioni notturne precedenti sono fallite (ho letto il motivo solo dell'ultima).
- `audit:effects` completo, suite completa, build.

## Decisioni richieste

1. **Test di allineamento:** non confronta il testo del file (diventerebbe rosso a ogni test o bug aggiunto da altre PR) e **non l'ho aggiunto a `test:guardie`**: sta fra gli audit, quindi oggi gira solo con `audit:effects`. Aggiungerlo costa circa 5 secondi.
2. **Il file generato va rigenerato** quando serve una fotografia nuova: nessun controllo lo tiene aggiornato nel testo.
3. **GitHub Actions** non avvia i job: se e come riattivarla lo decide l'utente (il motivo è nel messaggio al coordinatore).

## Nota sull'area di lavoro

All'avvio la cartella del mio worktree (`fix-qa-e1-8-inventore`) esisteva ma era vuota, senza `.git`: i primi comandi git hanno agito sul **repository principale** e il mio `checkout` l'ha spostato da `main` a `claude/inventario-copertura` per circa 30 secondi (reflog: 19:43:07 → 19:43:35). Non c'erano modifiche a file tracciati; ho rimesso `main` (`9faa6809f`, allineato a `origin/main`) e ricreato il worktree. I file non tracciati nella radice (`.tmp-c6-suite.txt`, `scratch-audit.txt`, `docs/audit/STATO-FIX.md`, `docs/ux-reports/UX-2026-11-04-…`) c'erano già e non li ho toccati. Prima del commit ho controllato la radice del worktree.

## Checklist

1. **Test rosso prima del fix:** non applicabile (nessuna correzione): vedi sotto.
2. **Stringhe in entrambe le lingue:** non applicabile (nessun testo dell'app).
3. **Nomi inglesi nell'interfaccia italiana:** non applicabile.
4. **Slug e `_id`:** non applicabile.
5. **Livello:** non applicabile.
6. **Righe inerti nel pannello situazionale:** non applicabile.
7. **Dati calcolati non salvati nell'inventario:** non applicabile.
8. **Desktop e mobile:** non applicabile (nessuna modifica all'app).
9. **Doppia applicazione:** non applicabile.
10. **Il report dice quello che fa il codice:** sì, numeri presi dall'uscita dello script e di K16.
11. **Regola dal manuale:** non applicabile.
12. **Advisor:** sì (vedi «Advisor»).
13. **Estensione ad altri oggetti:** non applicabile.
14. **Test di tutta l'area:** sì per ciò che ho aggiunto (il test nuovo e `ruleCoverage.audit`).
15. **Tutte le strade dello stesso dato:** non applicabile.
16. **Collisioni e doppioni:** non applicabile.

## Test visti rossi prima del fix

Nessuna correzione di comportamento. `inventarioCopertura.audit.test.ts` è nato insieme allo script; l'ho visto rosso una volta per un errore tecnico (caricamento del blob sotto Vite), non perché qualcosa fosse non mappato. La stessa lista di problemi è stata non vuota durante lo sviluppo (10 righe del registro fuori legenda, poi spostate fra le note).

## Advisor

Consultato **due volte** per questo lavoro.
1. **Prima di scrivere lo script:** partire dalle zone con una chiave comune alle quattro tabelle; una sola mappa dei giudizi; unire `ruleCoverage.json` invece di ridedurre «gestita»; tenere separati i controlli automatici da quelli a mano; test di allineamento senza confronto del testo.
2. **A lavoro committato:** le date dei controlli erano scritte a stima (sostituite con quelle di `git log`; i «184 buchi» della prima stesura erano sbagliati); mancava il numero dei bug senza controllo prima di una PR; controllare le letture di dati fuori dal blob e le chiavi dei privilegi di stirpe; proposta per gli incantesimi; formulazione di K9; togliere dai file il motivo del blocco di Actions (resta nella storia dei commit intermedi, non in quello che spingo: vedi sotto).

**Commit:** spingo un solo commit con lo stato finale, così le stesure intermedie non entrano nella storia del branch remoto.
