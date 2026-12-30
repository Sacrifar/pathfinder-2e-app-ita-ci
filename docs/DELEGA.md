# Deleghe: regole comuni e modello di brief

Le regole stabili stanno in [AGENTS.md](../AGENTS.md). Questo file evita di riscriverle in ogni brief: il coordinatore scrive solo la parte specifica e rimanda qui; il delegato legge questo file per intero prima di iniziare. I casi rari e gli esempi stanno in [DELEGA-RIFERIMENTI.md](DELEGA-RIFERIMENTI.md): si legge solo la sezione richiamata qui, quando serve.

## A cosa serve l'app (leggilo prima di fare domande)

L'app è la **scheda del personaggio avanzata da usare a un tavolo da gioco fisico, reale**: sostituisce la scheda di carta (e fa meglio di Pathbuilder 2e). Non è un tavolo virtuale come Foundry.
- Il **giocatore** la tiene davanti durante la partita: deve trovare in un colpo d'occhio il numero giusto e tirare con un clic (dadi dell'app o dadi veri). Tutto quello che si può calcolare dalla scheda si calcola e si applica da solo.
- Il **GM** gestisce mostri, bersagli, condizioni dei nemici e iniziativa (sessione GM). La scheda non sa chi è il bersaglio né in che stato è: ciò che dipende dal bersaglio o dalla situazione al tavolo è una **spunta che il giocatore accende** quando il GM lo dice (o una nota sul tiro), mai un effetto sempre attivo e mai un modello dello stato del nemico.
- Un effetto che al tavolo si tira (danno, danno persistente, cura) diventa un **tiro con un pulsante**, separato dal tiro base quando la regola lo separa (persistente, splash, extra non moltiplicati), come già fanno incantesimi e Colpi.
- Un effetto che il giocatore deve solo ricordare (durata, frequenza, «una volta al giorno») diventa un promemoria breve vicino a dove serve, non una riga del pannello situazionale.

**Prima di scrivere una domanda nelle «Decisioni richieste», chiediti cosa farebbe comodo a un giocatore seduto al tavolo con questa scheda.** Se la risposta segue da qui o dalle regole del manuale, **decidi tu, implementalo e scrivi nel report la scelta e il motivo**. Le domande restano solo per: termini italiani nuovi, effetti visibili che cambiano numeri già noti ai giocatori, o casi in cui il manuale e questa sezione non bastano davvero. Un dubbio di design si scioglie con questa sezione, [DECISIONI-UTENTE.md](DECISIONI-UTENTE.md) e il manuale; una domanda al coordinatore solo se resta aperto anche dopo.

## Regole comuni per ogni delegato (non vanno ripetute nel brief)

**Ambiente e file**
- Leggi `AGENTS.md` (regole comuni + «Se sei un agente delegato») e tutta [LEZIONI-AGENTI.md](LEZIONI-AGENTI.md) con un solo Read; lezioni nuove o ripetute si segnalano come dice lì («Come si aggiorna»). Rispondi in italiano.
- Se un hook di `.claude/hooks/` blocca un comando, leggi il rimedio nel messaggio invece di riprovarlo (DELEGA-RIFERIMENTI, «Hook»). Se un comando fallisce due volte allo stesso modo, cambia approccio.
- Stesso worktree di altre sessioni: c'è lavoro non committato altrui. Non annullarlo e non riformattarlo. Niente git che modifica (commit, stash, reset, checkout, add).
- Modifica solo i file della tua area; le letture delle dipendenze sono consentite entro i permessi dell'ambiente. Se serve un file fuori area: completa il lavoro indipendente e riporta al coordinatore percorso, motivo e dipendenza, senza toccarlo. `src/i18n/en.ts` e `it.ts`: solo piccoli Edit di inserimento, rileggendo la zona prima.

**Prima e durante il codice**
- **Fughe.** Un bug trovato dopo in una classe certificata si segna «fuga» in [BUG-REGISTRO.md](BUG-REGISTRO.md#legenda-elenchi-chiusi). Chi lo corregge aggiunge nello stesso lotto il controllo del banco che lo avrebbe visto, per **tutte** le classi certificate, e il coordinatore lo verifica in revisione.
- **Leggi in [MAPPA-APP.md](MAPPA-APP.md) la sezione 1 (percorso di una regola) e la sezione della tua area** prima di scrivere codice: dice chi produce ogni dato e tutti i lettori da controllare. Leggi [ARCHITETTURA.md](ARCHITETTURA.md) prima di toccare routing, pipeline dei dati, ricalcolo, sistemi di classe e talento, heightening, modali e pannelli, traduzioni.
- **Nel report va la riga «Altri lettori controllati: …»** (i lettori dello stesso dato che hai verificato, o «nessuno: dato nuovo»). Se scopri un lettore o un percorso che nella mappa manca, aggiorni `MAPPA-APP.md` nello stesso lotto (anche se non è tra i file del brief).
- Per ogni fix su un talento, privilegio, incantesimo o oggetto: copia nel report la frase della `description` che il fix implementa. Un effetto che sta solo nel testo (non in `system.rules`) è comunque da implementare.
- **Regole di gioco** (condizioni, manovre, danni, prove, controbilanciare, tracker): prima del codice cerca la regola nei manuali .txt (Player Core / GM Core, grep + lettura parziale), riportane nel report libro, pagina e parafrasi, ed elenca i casi limite (cumulo dello stesso tipo, «resta il più alto», durata e momento in cui scade o cala, condizioni che cambiano le CD, gradi di successo, campo vuoto o zero). Ogni caso limite diventa un test scritto prima del fix (decisione utente 2026-11-16).
- Un punto alla volta: test scritto prima del fix, poi test mirato verde e `npx tsc -b` pulito prima di passare al punto successivo. In un worktree dedicato committa a ogni punto chiuso: se il budget finisce, il lavoro resta sul branch e non solo nel report.
- **Se tocchi un CSS, un `className` o il layout di un componente**: leggi prima [CSS-MAPPA.md](CSS-MAPPA.md) (almeno la lista finale "Prima di toccare un CSS") e scrivi nel report in quale file hai messo la regola e perché lì. Se il diff tocca un `.css` il report ha la sezione fissa «Misure CSS» (sotto, «Modello di report»): senza, `check:delegato` è rosso. Niente `!important`, niente `style={{}}` per valori statici. Se il brief ti autorizza il browser, lancia gli scatti prima/dopo ([QA-PLAYBOOK.md](QA-PLAYBOOK.md), sezione "Scatti prima/dopo") a 1440 e 375 px e riporta l'esito; altrimenti elenca ogni schermata toccata in "Da ricontrollare nel browser" con le due larghezze.
- Non decidi tu terminologia italiana nuova né aspettative di test esistenti: su quel punto ti fermi e chiedi.

**Verifiche e consegna**
- Verifiche tue: test mirati dei file toccati, un test per ogni fix di logica, poi `npx tsc -b` e `npx eslint <file toccati>`. Non lanciare la suite completa e non aprire browser o dev server, salvo che il brief lo chieda. In locale solo i file di test pertinenti con `--poolOptions.forks.maxForks=2` e `check:delegato` senza `--audit`.
- Chiusura: `npm run check:delegato -- --allow "<file del brief>"` verde (`--shared` nel worktree condiviso, `--base <branch>` in un worktree dedicato). Controlla area, residui (`it.skip`, `.only`, file sonda), parità `en.ts`/`it.ts`, tipi, lint (errori, e avvisi in più rispetto alla base) e `src/utils/qaFixtures.test.ts` (fixture QA, sempre eseguito). I `*.cert.test.ts` cambiati li lancia solo con `--cert`, in un processo; senza, li elenca come saltati. La riga finale dice quante prove del banco e dell'emulatore non sono state lanciate: riportala intera.
- **`--audit`: i delegati NON lo usano in locale** (gli audit sono tra i controlli completi del coordinatore); come funziona, per chi lo lancia o per un brief che lo chiede espressamente: DELEGA-RIFERIMENTI, «`check:delegato --audit`».
- **PR**: a fine lavoro `git push -u origin <tuo branch>` e `gh pr create --draft --base <branch base del brief> --head <tuo branch>`, poi chiudi il turno con il link. **Non** lanciare né aspettare la CI (parte solo a mano): i controlli completi li fa il coordinatore. Mai merge della PR: la unisce il coordinatore. Se il brief ti chiede di seguire una CI: prima leggi DELEGA-RIFERIMENTI, «Seguire una CI».
- **Prova a rompere la tua soluzione (dal confronto Opus/Codex, 2026-12-22):** a test verdi fai un giro di critica come se il codice fosse di un altro, al massimo due. Prova sequenze di più passi (scegliere, confermare, riaprire, tornare indietro; scelta cambiata e rimessa, anche con la finestra aperta), schede già salvate e gli altri modi di arrivare allo stesso dato. Ogni rottura diventa un test rosso e poi una correzione. Un difetto che tocca il risultato atteso si corregge, non si segnala soltanto. Niente advisor (utente 2026-12-22: spento).
- **Disco pulito (utente 2026-12-29):** nelle prove col browser un solo profilo di Chromium, riusato oppure eliminato a fine prova (`fresh: true` del kit lo fa da solo). Prima della consegna togli dallo scratchpad profili, cache e build temporanee; restano gli scatti citati nel report, le fixture e i file della consegna. Non interrompere vitest a metà senza motivo: ogni processo ucciso lascia la sua cache in Temp.
- Lista dei passi (`update_plan`, sessioni Claude), anche se il brief non lo chiede: piano completo col primo tool call, avanzamento a ogni passo; l'utente la usa per vedere a che punto sei.
- Report su file fin dal primo punto chiuso, aggiornato a ogni punto (se il budget finisce, il lavoro fatto resta leggibile). A fine compito, o appena il budget sta finendo: SendMessage all'id del coordinatore scritto nel brief, poi chiudi il turno. Niente `clear_session` (il coordinatore archivia la sessione).
- Ogni fix che non si può provare con un test (layout, flusso a più passi, testo a schermo) va in una sezione del report "Da ricontrollare nel browser", una riga per voce: dove si apre, cosa fare, cosa ci si aspetta. Il coordinatore costruisce da lì la lista del QA.
- **Ogni riga è una ricetta che il QA esegue senza inventare nulla** (utente 2026-12-02: QA con righe non provate o provate a metà sono inutili):
  - **Personaggio:** una fixture di `scripts/qa/fixtures` che esiste già, oppure una nuova scritta da te nello stesso branch, con tutto ciò che serve alla riga: classe, livello, talenti, scelte, oggetti e stato dell'oggetto. Deve contenere ciò che dichiara (stirpe, talenti, oggetti, incantesimi): la controlla `qaFixtures.test.ts`, con lista chiusa `KNOWN_INCOMPLETE`. «Costruisci un Magus con…» non è una ricetta.
  - **Passi:** solo dalla UI, a partire dalla scheda aperta: linguetta, pulsante, voce, nell'ordine in cui li fa un giocatore. Lo stato da provare (impugnare, accendere, scegliere) si crea con i comandi dell'app, mai scrivendo nei dati salvati.
  - **Atteso:** numeri e testi esatti. Se c'è un confronto, va scritto il riferimento esatto, presente nella fixture: «+8 contro +10 del Randello della fixture», non «2 in meno».
- Per dire «markup invariato» (QA o fix di aspetto) non scrivere una cattura a mano: usa `scripts/qa/confronta-html.mjs` ([QA-PLAYBOOK.md](QA-PLAYBOOK.md), «Confronto HTML tra due basi»).
- «Candidato strumento: <cosa non torna> → <che controllo (test, audit, script, hook) lo vedrebbe>». Lo SEGNALI, non lo costruisci. Scrivilo anche a compito finito bene, se qualcosa sembrava ripetersi (stesso tipo di difetto, stessa verifica fatta a mano più volte) o se un controllo automatico ti avrebbe risparmiato tempo.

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
## Decisioni richieste
## Lezione nuova / Candidato hook / Candidato strumento   (se ce ne sono)
```

### Misure CSS (obbligatoria se il diff tocca un `.css`)

`npm run check:delegato` diventa ROSSO se il diff contro `--base` (o il worktree) contiene un `.css` e nessun `docs/report/*.md` modificato nello stesso diff ha l'intestazione «Misure CSS» con le due larghezze (`1440` e `375`) e la conferma di lettura di `CSS-MAPPA`. Perché il controllo esiste e cosa non verifica: DELEGA-RIFERIMENTI, «Misure CSS: perché».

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

## Prima di aprire la PR

Vale per ogni lavoro che modifica codice o dati.

### 1. Comando

```
npm run test:guardie
```

`test:guardie` (oggi circa 3,5-5 minuti, più circa 2 per il giro a schermo del testo italiano) è l'unico controllo largo ammesso in locale: con `maxForks=2` (già nello script), mai insieme ad altri comandi pesanti (suite, audit, `tsc -b`, un altro vitest). Rigenera prima i dati di gioco. Durata e variante rapida `-- --skip-audit` nel report del comando; esito nel report finale («test:guardie: esito»). **Lancialo da solo, senza aspettare il via del coordinatore** (decisione utente 2026-11-25): appena il codice è finito e i test pertinenti sono verdi, controlla che sul PC non giri un altro vitest, tsc o build (`powershell -NoProfile -Command "Get-CimInstance Win32_Process -Filter \"Name='node.exe'\" | Where-Object { $_.CommandLine -match 'vitest|test-guardie|tsc|vite build|scripts[\\/](qa|audit)[\\/]' } | Measure-Object | Select-Object -ExpandProperty Count"` deve dare 0); se gira qualcosa aspetta e riprova, poi lancialo. Un rosso che c'era già sulla base non è tuo: dichiaralo con il nome del test, senza correggerlo se fuori area. Se aggiungi una scansione o un ratchet di tutta la base, aggiungilo anche all'elenco di `scripts/test-guardie.mjs`. Cosa lancia e storia: DELEGA-RIFERIMENTI, «test:guardie».

### 2. Checklist di consegna (da spuntare nel report)

Nel report, sezione «Checklist»: ripeti le righe con sì / no / non applicabile e una frase. Il caso vero dietro ogni riga: DELEGA-RIFERIMENTI, «Esempi della checklist».

1. **Test rosso prima del fix**: ogni test nuovo è stato visto fallire senza la correzione (un test che passa anche senza il fix non prova nulla).
2. **Stringhe in entrambe le lingue**: ogni testo nuovo ha EN e IT (`en.ts`/`it.ts`, `nameIt`/`descriptionIt`, `sourceIt`); provata la riga in italiano, non solo in inglese.
3. **Nomi inglesi nell'interfaccia italiana**: niente slug umanizzati, chiavi Foundry (`PF2E.SpecificRule…`) o atomi grezzi a schermo; unità in metri.
4. **Slug e `_id`**: ogni rilevatore o registro di talento/oggetto è provato con lo slug e con il `_id` Foundry (e con l'apostrofo degli id del loader: `cat's-luck` contro `cats-luck`).
5. **Livello**: provato sotto e sopra la soglia (talento al 9° e al 10°, effetto sopra il livello corrente ignorato, e il livello che risale lo ripristina: invariante del builder).
6. **Righe inerti nel pannello situazionale**: ogni riga attivabile cambia davvero un numero e non esiste altrove; niente voci informative, duplicate o che non producono nulla.
7. **Dati calcolati non salvati nell'inventario**: un valore derivato dalla regola (danno fisso dell'arma magica, rune virtuali, condizioni derivate) non finisce in `customization` o nell'oggetto salvato: altrimenti si raddoppia al salvataggio o resta dopo aver tolto l'oggetto (campo separato come `ruleExtraDamage`).
8. **Desktop e mobile**: la modifica compare in entrambe le schede (`MobileCharacterSheet` e desktop) senza righe duplicate; le schermate toccate sono in «Da ricontrollare nel browser» a 1440 e 375.
9. **Doppia applicazione**: se un modulo dedicato (Follow-Up Assault, Agile Shield Grip, Dual-Handed Assault, …) applica già l'effetto, il lettore comune non lo applica una seconda volta: elencati i moduli dedicati e provato il non-raddoppio.
10. **Il report dice quello che fa il codice**: conteggi, elenco dei file, casi coperti e non coperti controllati con grep/test sul codice consegnato, non copiati dal piano; ciò che non copri è scritto in «Non verificato».
11. **Regola dal manuale**: libro, pagina e frase della `description` copiate nel report; i casi limite (cumulo, durata, critico, successo) hanno un test.
12. **Giro di critica**: fatto con questa checklist davanti prima di dichiarare finito; nel report cosa hai provato e cosa si è rotto.
13. **Estensione ad altri oggetti**: se allarghi una correzione ad altri oggetti/talenti con lo stesso meccanismo («stesso buco in N armi»), il report ha una riga per ognuno: nome, atomo o slug, la frase della `description` che giustifica il comportamento scelto (durata: un Colpo / fine turno / finché lo spegni; tipo di danno; cosa cambia) e il test che lo copre. Niente estensioni in blocco senza averle lette una a una.
14. **Test di tutta l'area, non solo i tuoi**: prima della PR cerca con grep nei `*.test.ts(x)` gli slug, gli atomi e i nomi degli oggetti toccati e lancia tutti quei file (oltre ai tuoi). Un test che si aspettava il vecchio comportamento va riscritto sulla regola, non solo per avere verde, e dichiarato nel report.
15. **Tutte le strade dello stesso dato**: se cambi un valore (tipo di danno, dadi, testo), segui ogni lettore fino allo schermo e al tiro: potenziamento (`heightening.levels`), persistente del critico, testo della `description`, tiro, versione con e senza livello del personaggio, inglese. Elenca nel report i lettori seguiti.
16. **Collisioni e doppioni**: quando una riga, un tiro o una chiave cambia, controlla deduplica, chiavi React, chiavi dei testi tradotti (bestiario, evocazioni) e spazi condivisi (localStorage tra schede, stessa fonte da due vie).

`npm run check:delegato` controlla che, se il diff cambia codice di `src/`, un report del diff abbia le sezioni «Checklist» e «Test visti rossi prima del fix» e nomini `test:guardie`; la veridicità la guarda il coordinatore.

### 3. Test sul risultato finale

Ogni correzione ha almeno un test su **ciò che il giocatore vede**: la riga del Colpo (`getStrikeLine`), la formula effettivamente tirata, la riga del pannello (o del modale) renderizzata, oppure il valore dopo `recalculateCharacter`. Un test solo sul classificatore, sul lettore o sul dato intermedio non basta. Quel test va **visto rosso prima del fix** e il report lo dichiara («Test visti rossi prima del fix: <file> › <nome del test>»); se un test è nato insieme al codice e non è mai stato rosso, lo dici e spieghi perché.

### 4. Lotti piccoli

Se il compito tocca più di un percorso di dati (per esempio lettura delle regole + inventario + pannello + stampa + mobile), spezzalo e dillo al coordinatore prima di scrivere codice: un lotto per percorso, ciascuno con il suo test sul risultato finale.
