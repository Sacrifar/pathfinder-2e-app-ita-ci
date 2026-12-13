# Deleghe: regole comuni e modello di brief

Le regole stabili stanno in [AGENTS.md](../AGENTS.md). Questo file evita di riscriverle in ogni brief: il coordinatore scrive solo la parte specifica e rimanda qui; il delegato legge questo file per intero prima di iniziare.

## A cosa serve l'app (leggilo prima di fare domande)

L'app è la **scheda del personaggio avanzata da usare a un tavolo da gioco fisico, reale**: sostituisce la scheda di carta (e fa meglio di Pathbuilder 2e). Non è un tavolo virtuale come Foundry.
- Il **giocatore** la tiene davanti durante la partita: deve trovare in un colpo d'occhio il numero giusto e tirare con un clic (dadi dell'app o dadi veri). Tutto quello che si può calcolare dalla scheda si calcola e si applica da solo.
- Il **GM** gestisce mostri, bersagli, condizioni dei nemici e iniziativa (sessione GM). La scheda non sa chi è il bersaglio né in che stato è: ciò che dipende dal bersaglio o dalla situazione al tavolo è una **spunta che il giocatore accende** quando il GM lo dice (o una nota sul tiro), mai un effetto sempre attivo e mai un modello dello stato del nemico.
- Un effetto che al tavolo si tira (danno, danno persistente, cura) diventa un **tiro con un pulsante**, separato dal tiro base quando la regola lo separa (persistente, splash, extra non moltiplicati), come già fanno incantesimi e Colpi.
- Un effetto che il giocatore deve solo ricordare (durata, frequenza, «una volta al giorno») diventa un promemoria breve vicino a dove serve, non una riga del pannello situazionale.

**Prima di scrivere una domanda nelle «Decisioni richieste», chiediti cosa farebbe comodo a un giocatore seduto al tavolo con questa scheda.** Se la risposta segue da qui o dalle regole del manuale, **decidi tu, implementalo e scrivi nel report la scelta e il motivo**. Le domande restano solo per: termini italiani nuovi, effetti visibili che cambiano numeri già noti ai giocatori, o casi in cui il manuale e questa sezione non bastano davvero. **Se hai un dubbio di design, consulta prima l'advisor (strumento `advisor`, sempre disponibile)**: decidi con il suo parere e scrivi nel report la scelta; una domanda al coordinatore solo se resta aperta anche dopo.

## Regole comuni per ogni delegato (non vanno ripetute nel brief)

- Leggi `AGENTS.md` (regole comuni + "Se sei un agente delegato") e [LEZIONI-AGENTI.md](LEZIONI-AGENTI.md), che ora è una lista breve (~50 righe, da leggere TUTTA con un solo Read); il dettaglio storico sta in `docs/lezioni/` (solo grep). Lezioni: prima fai grep. (1) Lezione nuova (assente dopo grep): aggiungi UNA riga nel file per argomento giusto in `docs/lezioni/<argomento>.md` (mai nella lista breve) e metti nel report finale una riga «Lezione nuova: <file> — <testo>». (2) Lezione già scritta ma l'errore si è ripetuto: nessuna riga nuova; nel report «Candidato hook: <comando sbagliato> → <rimedio>». (3) La lista breve `LEZIONI-AGENTI.md` la modifica solo il coordinatore. Gli hook in `.claude/hooks/` (`shell-pitfalls`, `slow-search-warn`, `block-shell-edits`) bloccano o avvisano sugli errori più ripetuti (avvisi W6: `cd <cartella> && cmd` sposta la cartella di lavoro anche per le chiamate seguenti, usa percorsi assoluti o una subshell; W7: i file di `src/audit/` si lanciano con `--config vitest.audit.config.ts`): se un comando viene bloccato, leggi il rimedio nel messaggio invece di riprovarlo. Rispondi in italiano.
- Stesso worktree di altre sessioni: c'è lavoro non committato altrui. Non annullarlo e non riformattarlo. Niente git che modifica (commit, stash, reset, checkout, add).
- Modifica solo i file della tua area. Se serve un file fuori area: finisci il resto e scrivi al coordinatore percorso e motivo. `src/i18n/en.ts` e `it.ts`: solo piccoli Edit di inserimento, rileggendo la zona prima.
- File solo con Edit/Write. Se un comando fallisce due volte allo stesso modo, cambia approccio.
- **Prima di scrivere codice leggi in [MAPPA-APP.md](MAPPA-APP.md) la sezione 1 (percorso di una regola) e la sezione della tua area**: dice chi produce ogni dato e tutti i lettori da controllare.
- **Nel report va la riga «Altri lettori controllati: …»** (i lettori dello stesso dato che hai verificato, o «nessuno: dato nuovo»). Se scopri un lettore o un percorso che nella mappa manca, aggiorni `MAPPA-APP.md` nello stesso lotto (anche se non è tra i file del brief).
- Dati: mai editare i JSON in `src/data/pf2e/`; leggi la `description` completa prima di implementare.
- Per ogni fix su un talento, privilegio, incantesimo o oggetto: copia nel report la frase della `description` che il fix implementa. Un effetto che sta solo nel testo (non in `system.rules`) è comunque da implementare.
- **Regole di gioco** (condizioni, manovre, danni, prove, controbilanciare, tracker): prima del codice cerca la regola nei manuali .txt (Player Core / GM Core, grep + lettura parziale), riportane nel report libro, pagina e parafrasi, ed elenca i casi limite (cumulo dello stesso tipo, «resta il più alto», durata e momento in cui scade o cala, condizioni che cambiano le CD, gradi di successo, campo vuoto o zero). Ogni caso limite diventa un test scritto prima del fix (decisione utente 2026-11-16, dagli insights: i rimbalzi più costosi erano regole sbagliate, non codice rotto).
- Un punto alla volta: test scritto prima del fix, poi test mirato verde e `npx tsc -b` pulito prima di passare al punto successivo. In un worktree dedicato committa a ogni punto chiuso: se il budget finisce, il lavoro fatto resta sul branch e non solo nel report.
- **Se tocchi un CSS, un `className` o il layout di un componente**: leggi prima [CSS-MAPPA.md](CSS-MAPPA.md) (almeno la lista finale "Prima di toccare un CSS") e scrivi nel report in quale file hai messo la regola e perché lì. Se il diff tocca un `.css` il report ha la sezione fissa «Misure CSS» (sotto, «Modello di report»): senza, `check:delegato` è rosso. Niente `!important`, niente `style={{}}` per valori statici. Se il brief ti autorizza il browser, lancia gli scatti prima/dopo ([QA-PLAYBOOK.md](QA-PLAYBOOK.md), sezione "Scatti prima/dopo") a 1440 e 375 px e riporta l'esito; altrimenti elenca ogni schermata toccata in "Da ricontrollare nel browser" con le due larghezze.
- Non decidi tu terminologia italiana nuova né aspettative di test esistenti: su quel punto ti fermi e chiedi.
- **Dal 2026-11-22 la CI parte solo a mano** (minuti di Actions esauriti, decisione utente): a fine lavoro `git push -u origin <tuo branch>` e `gh pr create --draft --base <branch base del brief> --head <tuo branch>`, poi chiudi il turno con il link. **Non** lanciare né aspettare la CI: i controlli completi (dati, tipi, lint, suite, test isolati, audit, build) li fa il coordinatore, una volta per PR prima del merge (in CI con `gh workflow run`, o sul PC finché la CI è bloccata). Le regole sotto sui watch valgono solo se il brief ti chiede di seguire una CI. Il limite di GitHub (5.000 richieste/ora) è condiviso da tutte le sessioni: niente watch paralleli, niente intervalli brevi, niente `gh` in loop (mai `until gh …; do :; done` senza `sleep`: un ciclo così, rimasto vivo dopo la fine della sessione, ha esaurito il limite da solo); chiudi ogni watch prima di finire il lavoro; se risponde «rate limit exceeded» fermati e avvisa il coordinatore (incidente 2026-11-21). Se è rossa leggi il log (`gh run view <id> --log-failed`), correggi e ripusha. In locale niente suite completa né `--audit`: solo i file di test pertinenti con `--poolOptions.forks.maxForks=2` e `check:delegato` senza `--audit`. Mai merge della PR: la unisce il coordinatore.
- Chiusura: `npm run check:delegato -- --allow "<file del brief>"` verde (`--shared` nel worktree condiviso, `--base <branch>` in un worktree dedicato). Controlla area, residui (`it.skip`, `.only`, file sonda), parità `en.ts`/`it.ts`, tipi, lint e `src/utils/qaFixtures.test.ts` (fixture QA, sempre eseguito).
- **`--audit`: i delegati NON lo usano in locale** (regola della riga «Dal 2026-11-22» qui sopra: gli audit sono tra i controlli completi del coordinatore). Quello che segue descrive lo strumento, per chi lo lancia (coordinatore) o per un brief che lo chiede espressamente (solo con `--base`, alcuni minuti; **solo su Windows**: altrove esce subito con un errore senza creare nulla, e lì si lancia `npm run audit:effects` a mano): `npm run check:delegato -- --base <branch> --allow "<elenco>" --audit` lancia anche `audit:effects` (tutto `src/audit`) e i `*.audit.test.ts` di `src/utils`, che un delegato di solito non esegue mai e che in questa fase sono risultati rossi solo dopo l'unione (`__fixtures__`, `featSlugOnly`, testmatrix). **Lancialo con un timeout di almeno 10 minuti o in background** (`run_in_background`): il timeout di 2 minuti di default lo interrompe a metà. Se qualcosa è rosso, rilancia **solo i file rossi** su una copia temporanea della base (merge-base di `--base` e HEAD, la stessa base del diff; `git worktree add --detach` in `<tmpdir>/cdelegato-<pid>-*`; `node_modules` collegato con una junction FUORI da quel worktree; nel tuo worktree niente checkout né stash e la copia sparisce a fine comando; però, come `npm run audit:effects`, il comando **rigenera i dati** (`src/data/generated`, gitignorato) prima di partire e gli audit **riscrivono `docs/audit/archetype-testmatrix.md`**: se `git status` cambia durante il giro, lo avvisa con un AVV (controlla con `git diff`, non committare quel file se non è tuo); i JSON grezzi degli audit vanno nella cartella temporanea e non in `audit-out/`) e ti dice: `KO … SOLO nel branch` = verde sulla base, l'hai rotto tu (correggi o spiega); `KO … errore DIVERSO` = rosso anche sulla base ma per un altro motivo (il tuo diff ha cambiato cosa fallisce, tipico degli audit con un solo test aggregato): è tuo; `KO … file nuovi del branch` = è un tuo file; `AVV … ANCHE sulla base … stesso errore` = già rosso prima di te (non è tuo: segnalalo nel report, non correggerlo se fuori area; non rende rosso il controllo). Se il confronto con la base non riesce, tutti i rossi restano KO (nel dubbio sono tuoi). Il confronto è per nome di test **e messaggio d'errore** (senza stack e percorsi), dentro lo stesso file, con le rinomine (`git mv`) seguite; i dati generati del tuo worktree sono rigenerati prima del giro sul branch (così riflettono il tuo diff, per esempio un `effect-library.json` cambiato) e agganciati alla copia della base, dove invece si **rigenerano** se il diff dal merge-base tocca `scripts/generate-*`, `src/data/custom-items/`, `src/data/*.json` o `src/data/pf2e/`. **Se interrompi il comando** (Ctrl-C, timeout dello strumento) la copia può restare: la prossima esecuzione di `--audit` la toglie da sola, in modo sicuro (prima la junction, mai `git worktree remove` o `rm -r` finché la junction c'è). Se vedi un KO «pulizia NON completata», segui le istruzioni stampate (`cmd /c rmdir "<junction>"` SENZA `/s`) e non cancellare la cartella a mano: su questa macchina attraversare la junction cancella il `node_modules` vero. `--audit-only "a.audit.test.ts,b.audit.test.ts"` limita l'esecuzione a quei file (prove rapide).
- Verifiche tue: test mirati dei file toccati, un test per ogni fix di logica, poi `npx tsc -b` e `npx eslint <file toccati>`. Non lanciare la suite completa e non aprire browser o dev server, salvo che il brief lo chieda.
- **Advisor (Fable, se lo strumento `advisor` è disponibile; utente 2026-11-19):** consultalo prima di scegliere l'approccio di un compito con più passi, quando lo stesso errore torna due volte, e prima di dichiarare finito. Non per ritocchi piccoli. Nel report, sezione «Advisor»: quante consultazioni e in una riga cosa ha cambiato ciascuna (o «nessuna»).
- Lista dei passi (`update_plan`): piano completo col primo tool call, avanzamento a ogni passo.
- Report su file fin dal primo punto chiuso, aggiornato a ogni punto (se il budget finisce, il lavoro fatto resta leggibile). A fine compito, o appena il budget sta finendo: SendMessage all'id del coordinatore scritto nel brief.
- Per dire «markup invariato» in un QA o in un fix di aspetto non scrivere una cattura a mano: `scripts/qa/confronta-html.mjs` confronta l'HTML ripulito dei pannelli tra due porte e produce un `.md`/`.diff` da allegare ([QA-PLAYBOOK.md](QA-PLAYBOOK.md), «Confronto HTML tra due basi»). Una fixture QA deve contenere ciò che dichiara (stirpe, talenti, oggetti, incantesimi): lo controlla `qaFixtures.test.ts`, con lista chiusa `KNOWN_INCOMPLETE`.
- Ogni fix che non si può provare con un test (layout, flusso a più passi, testo a schermo) va in una sezione del report "Da ricontrollare nel browser", una riga per voce: dove si apre, cosa fare, cosa ci si aspetta. Il coordinatore costruisce da lì la lista del QA.
- **Ogni riga è una ricetta che il QA esegue senza inventare nulla** (utente 2026-12-02: QA con righe non provate o provate a metà sono inutili):
  - **Personaggio:** una fixture di `scripts/qa/fixtures` che esiste già, oppure una nuova scritta da te nello stesso branch (la controlla `qaFixtures.test.ts`), con tutto ciò che serve alla riga: classe, livello, talenti, scelte, oggetti e stato dell'oggetto. «Costruisci un Magus con…» non è una ricetta.
  - **Passi:** solo dalla UI, a partire dalla scheda aperta: linguetta, pulsante, voce, nell'ordine in cui li fa un giocatore. Lo stato da provare (impugnare, accendere, scegliere) si crea con i comandi dell'app, mai scrivendo nei dati salvati.
  - **Atteso:** numeri e testi esatti. Se c'è un confronto, va scritto il riferimento esatto, presente nella fixture: «+8 contro +10 del Randello della fixture», non «2 in meno».
- Lezioni nel report finale, una riga ciascuna: «Lezione nuova: <file di docs/lezioni/> — <testo>» (già aggiunta da te in quel file, dopo grep) oppure «Candidato hook: <comando sbagliato> → <rimedio>» (errore già scritto che si è ripetuto, nessuna riga nuova). Il coordinatore le rilegge a chiusura fase e promuove nella lista breve (tetto 40-50 righe, la meno utile scende).
- «Candidato strumento: <cosa non torna> → <che controllo (test, audit, script, hook) lo vedrebbe>». Lo SEGNALI, non lo costruisci (fuori ambito). Scrivilo anche quando il compito è finito bene, se durante il lavoro qualcosa sembrava ripetersi (stesso tipo di difetto già visto altrove, stessa verifica fatta a mano più volte) o se un controllo automatico ti avrebbe risparmiato tempo. Il coordinatore rilegge le segnalazioni a chiusura fase insieme ai bug nuovi del registro e, se lo schema si ripete (≥2 bug o ≥2 segnalazioni), delega lo strumento.

## Dimensione di un compito

- Al massimo 2-3 punti per sessione, tutti nella stessa area di file. I lotti più grossi finiscono il budget a metà e costano una seconda sessione che deve rileggere tutto.
- Un punto che richiede prima di capire dove sta il problema vale doppio.
- Analisi e implementazione nella stessa sessione solo se l'analisi è breve; altrimenti la prima sessione consegna un file di analisi e la seconda implementa.
- Un solo scrittore per file. I punti che toccano lo stesso file vanno nella stessa sessione o in sequenza.

## Modello di brief (parte specifica)

```
Compito: <titolo>. Coordinatore: "<nome>", id <local_…>: report e domande solo a questo id.
Tipo: analisi | implementazione | QA (solo report).
Regole comuni: docs/DELEGA.md (leggilo per intero).
Obiettivo osservabile: <cosa si deve vedere a lavoro finito>.
Contesto e decisioni già prese: <solo ciò che serve; rimando a file per i dettagli>.
Punti (max 2-3):
1. <punto, con file e riga se noti, e passi di riproduzione o rimando al report QA>
   Prova attesa: <ingresso e risultato del test che deve passare; per una regola di gioco anche i casi limite>
File modificabili: <elenco, in forma di glob riusabile in --allow>. Esclusi: <elenco>.
Chiusura: npm run check:delegato -- --base <branch> --allow "<stesso elenco, separato da virgole>"   (OBBLIGATORIO: senza --allow il controllo d'area salta; in locale senza `--audit`, vedi «Regole comuni» sopra)
Worktree: condiviso | dedicato (branch di base: <nome>; `npm install` all'inizio).
Baseline: <tsc / lint / test noti>.
Verifiche richieste oltre a quelle comuni: <se ce ne sono>.
Report: <percorso del file>.
Fatto = <criterio di completamento>.
```

## Modello di report (sezioni fisse)

Il report sta in `docs/report/<nome>.md` (percorso scritto nel brief) e ha queste sezioni:

```
# <compito>
## Esito            (fatto / parziale / non fatto; commit e branch)
## File e comportamento
## Comandi eseguiti (con risultato)
                      (includi la riga «test:guardie: esito» con durata; vedi «Prima di aprire la PR»)
## Checklist         (le 16 righe di «Prima di aprire la PR», sì / no / n.a. + una frase)
## Test visti rossi prima del fix   («<file> › <test>» per ogni correzione; oppure perché non è stato rosso)
## Misure CSS       (OBBLIGATORIA se il diff tocca un .css, vedi sotto; altrimenti scrivi "nessun CSS toccato" o omettila)
## Da ricontrollare nel browser
## Non verificato
## Lezione nuova / Candidato hook / Candidato strumento   (se ce ne sono)
```

### Misure CSS (obbligatoria se il diff tocca un `.css`)

Dal 2026-11-17 `npm run check:delegato` diventa ROSSO se il diff contro `--base` (o il worktree) contiene un `.css` e nessun `docs/report/*.md` modificato nello stesso diff ha l'intestazione «Misure CSS» con le due larghezze (`1440` e `375`) e la conferma di lettura di `CSS-MAPPA`. Motivo: i fix CSS sono tra le regressioni più costose (vedi la colonna «Causato da» di [BUG-REGISTRO.md](BUG-REGISTRO.md), es. B430): la prova sta nel report, non nella memoria dell'agente.

```
## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in <file.css> perché <motivo>.
- Elementi toccati: `.selettore-a`, `.selettore-b` (schermata/modale dove compaiono).
| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .selettore-a | 320×40 | 320×40 | 335×64 | 335×40 |
```

- Le misure vengono dagli scatti prima/dopo del kit ([QA-PLAYBOOK.md](QA-PLAYBOOK.md), sezione «Scatti prima/dopo», `scripts/qa`), con `getBoundingClientRect()` sugli elementi toccati e sui loro contenitori; se il brief non ti autorizza il browser, scrivi «non misurato: nessun browser» per ogni riga e metti la schermata in «Da ricontrollare nel browser»: il controllo resta soddisfatto, ma la lacuna è dichiarata e il coordinatore la copre col QA.
- Una modifica che non cambia nulla di visibile a una delle due larghezze lo dice (prima = dopo), non omette la riga.
- Il controllo verifica solo la presenza della sezione, delle due larghezze e di CSS-MAPPA: la veridicità delle misure la guarda il coordinatore (e `pf2e-reviewer` sul diff).

## Prima di aprire la PR

Nei giri D-F molti rossi della suite completa venivano da test «di guardia» (scansioni, ratchet, cicli di import, parità IT/EN, glossario, nomi duplicati, fixture QA, copertura delle regole) che i delegati non lanciavano e che diventavano rossi solo dopo l'unione. Questa sezione vale per ogni lavoro che modifica codice o dati.

### 1. Comando

```
npm run test:guardie
```

**Eccezione alla regola «controlli pesanti in CI» (approvata dall'utente il 2026-11-23):** `test:guardie` è l'unico controllo largo ammesso in locale (circa 2 minuti all'approvazione; oggi circa 3,5-5, misura in `docs/report/misura-test.md`, più circa 2 minuti dal 2026-12-11 per il giro a schermo del testo italiano, `testoIt.audit.test.ts`) e i delegati lo lanciano in locale, sempre con `maxForks=2` (già nello script) e mai insieme ad altri comandi pesanti (suite, audit, `tsc -b`, un altro vitest). Rigenera prima i dati di gioco (`pretest:guardie`). Lancia in sequenza, con `maxForks=2`, i test che controllano l'intera base di codice (elenco in `scripts/test-guardie.mjs`: config principale, config audit per i ratchet di `src/audit`, config isolata per `gameDataModuleScan`). Durata e variante rapida `-- --skip-audit` nel report del comando; esito nel report finale («test:guardie: esito»). **Lancialo da solo, senza aspettare il via del coordinatore** (decisione utente 2026-11-25, per non perdere tempo in messaggi): appena il codice è finito e i test pertinenti sono verdi, controlla che sul PC non giri un altro vitest, tsc o build (`powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -match 'vitest|test-guardie|tsc|vite build|scripts[\\/](qa|audit)[\\/]' } | Measure-Object | Select-Object -ExpandProperty Count"` deve dare 0); se gira qualcosa aspetta e riprova, poi lancialo. Un rosso che c'era già sulla base non è tuo: dichiaralo con il nome del test, senza correggerlo se fuori area. Se aggiungi una scansione o un ratchet di tutta la base, aggiungilo anche a quell'elenco.

### 2. Checklist di consegna (da spuntare nel report)

Ogni riga viene da un rilievo vero delle revisioni dei giri D, E, F (`docs/report/lotto-d*`, `lotto-e*`, `lotto-f*`, `fix-*`, `qa-*`). Nel report, sezione «Checklist»: ripeti le righe con sì / no / non applicabile e una frase.

1. **Test rosso prima del fix**: ogni test nuovo è stato visto fallire senza la correzione (un test che passa anche senza il fix non prova nulla: successo con i persistenti sul critico e con i test sul solo classificatore).
2. **Stringhe in entrambe le lingue**: ogni testo nuovo ha EN e IT (`en.ts`/`it.ts`, `nameIt`/`descriptionIt`, `sourceIt`); provata la riga in italiano, non solo in inglese (Magia del Sangue senza `sourceIt`, tratti `thrown-20` / `versatile-s` / `scatter-10` resi in inglese).
3. **Nomi inglesi nell'interfaccia italiana**: niente slug umanizzati, chiavi Foundry (`PF2E.SpecificRule…`) o atomi grezzi a schermo; unità in metri.
4. **Slug e `_id`**: ogni rilevatore o registro di talento/oggetto è provato con lo slug e con il `_id` Foundry (e con l'apostrofo degli id del loader: `cat's-luck` contro `cats-luck`).
5. **Livello**: provato sotto e sopra la soglia (talento al 9° e al 10°, effetto sopra il livello corrente ignorato, e il livello che risale lo ripristina: invariante del builder).
6. **Righe inerti nel pannello situazionale**: ogni riga attivabile cambia davvero un numero e non esiste altrove; niente voci informative, duplicate o che non producono nulla (Perfect Finisher, persistenti nel pannello generale).
7. **Dati calcolati non salvati nell'inventario**: un valore derivato dalla regola (danno fisso dell'arma magica, rune virtuali, condizioni derivate) non finisce in `customization` o nell'oggetto salvato: altrimenti si raddoppia al salvataggio o resta dopo aver tolto l'oggetto (campo separato come `ruleExtraDamage`).
8. **Desktop e mobile**: la modifica compare in entrambe le schede (`MobileCharacterSheet` e desktop) senza righe duplicate (condizioni derivate doppie sul mobile); le schermate toccate sono in «Da ricontrollare nel browser» a 1440 e 375.
9. **Doppia applicazione**: se un modulo dedicato (Follow-Up Assault, Agile Shield Grip, Dual-Handed Assault, …) applica già l'effetto, il lettore comune non lo applica una seconda volta: elencati i moduli dedicati e provato il non-raddoppio.
10. **Il report dice quello che fa il codice**: conteggi, elenco dei file, casi coperti e non coperti controllati con grep/test sul codice consegnato, non copiati dal piano; ciò che non copri è scritto in «Non verificato».
11. **Regola dal manuale**: libro, pagina e frase della `description` copiate nel report; i casi limite (cumulo, durata, critico, successo) hanno un test.
12. **Advisor**: consultato con questa checklist davanti prima di dichiarare finito, se disponibile; altrimenti n.a. (righe e «Advisor» nel report).
13. **Estensione ad altri oggetti**: se allarghi una correzione ad altri oggetti/talenti con lo stesso meccanismo («stesso buco in N armi»), il report ha una riga per ognuno: nome, atomo o slug, la frase della `description` che giustifica il comportamento scelto (durata: un Colpo / fine turno / finché lo spegni; tipo di danno; cosa cambia) e il test che lo copre. Niente estensioni in blocco senza averle lette una a una (giro I, #210: cinque revisioni per armi da un solo Colpo rimaste accese, spunte doppie, dado armato solo al primo attacco, tipo di danno sbagliato nei dati).
14. **Test di tutta l'area, non solo i tuoi**: prima della PR cerca con grep nei `*.test.ts(x)` gli slug, gli atomi e i nomi degli oggetti toccati e lancia tutti quei file (oltre ai tuoi). Un test che si aspettava il vecchio comportamento va riscritto sulla regola, non solo per avere verde, e dichiarato nel report (giro I: `h5SpunteColpo` rosso visto solo nei controlli completi del coordinatore).
15. **Tutte le strade dello stesso dato**: se cambi un valore (tipo di danno, dadi, testo), segui ogni lettore fino allo schermo e al tiro: potenziamento (`heightening.levels`), persistente del critico, testo della `description`, tiro, versione con e senza livello del personaggio, inglese (giro R: Elemental Wrath giusto solo ai livelli 1-4, ternary al valore base anche con il PG aperto). Elenca nel report i lettori seguiti.
16. **Collisioni e doppioni**: quando una riga, un tiro o una chiave cambia, controlla deduplica, chiavi React, chiavi dei testi tradotti (bestiario, evocazioni) e spazi condivisi (localStorage tra schede, stessa fonte da due vie): giro R, righe innate fuse per `spell.id`, chiavi orfane dei testi creatura, tiri in attesa condivisi tra schede.

`npm run check:delegato` controlla che, se il diff cambia codice di `src/`, un report del diff abbia le sezioni «Checklist» e «Test visti rossi prima del fix» e nomini `test:guardie`; la veridicità la guarda il coordinatore.

### 3. Test sul risultato finale

Ogni correzione ha almeno un test su **ciò che il giocatore vede**: la riga del Colpo (`getStrikeLine`), la formula effettivamente tirata, la riga del pannello (o del modale) renderizzata, oppure il valore dopo `recalculateCharacter`. Un test solo sul classificatore, sul lettore o sul dato intermedio non basta. Quel test va **visto rosso prima del fix** e il report lo dichiara («Test visti rossi prima del fix: <file> › <nome del test>»); se un test è nato insieme al codice e non è mai stato rosso, lo dici e spieghi perché.

### 4. Lotti piccoli

Se il compito tocca più di un percorso di dati (per esempio lettura delle regole + inventario + pannello + stampa + mobile), spezzalo e dillo al coordinatore prima di scrivere codice: un lotto per percorso, ciascuno con il suo test sul risultato finale. Un lotto grande ha prodotto i rilievi più costosi dei giri D-F (lettori che si pestano, doppia applicazione, moduli lasciati a metà).

## Chi avvia le sessioni

- Le note automatiche di fine turno arrivano a chi ha avviato la sessione. Per questo il coordinatore delega di preferenza a sessioni avviate da lui: viene risvegliato quando finiscono.
- Se usa una sessione avviata da un altro coordinatore, il canale è solo il file di report più il SendMessage esplicito: il brief lo deve dire, e il coordinatore controlla il file invece di aspettare una nota.
- Al passaggio di consegne il nuovo coordinatore avvia le proprie riserve in blocco (effort alzato subito) e lascia finire quelle ereditate già al lavoro.

## Verifiche integrate

- Una sola volta sullo stato integrato del lotto, tramite `pf2e-checker` (haiku): `validate:data`, `tsc -b`, lint, `test:all`.
- I rossi si riassegnano per area, un solo delegato per area, con l'output dell'errore nel brief.
