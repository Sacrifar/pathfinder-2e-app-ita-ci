# QA 29 — regole, effetti e stampa

## Esito
Ramo `claude/codex-qa29-regole`, senza commit. Riprodotte e corrette le 13 voci del brief, B1590–B1602. Per il coordinatore sono chiusi D2 e D3 del blocco 1, D4, D5, D7–D10 del blocco 2 e i cinque rilievi fuori lista (classi, intestazioni, tattiche, PF e scudo). Nessuna rimozione in seguiti-in-attesa. Nessun campo nuovo di Character. Il piano dei dadi dell'incantesimo appartiene solo al tiro locale.

## Folio dopo 6c286c497 — B1604

### Regola e prove corrette

Battlecry! pp. 24–25 e le descrizioni complete di `expert-tactician`, `master-tactician` e `legendary-tactician` concordano. Entrambe le nuove tattiche al 7°, 15° e 19° possono essere di mobilità o offensive di base. Il grado stabilisce da quando una tattica è disponibile. Si può impararla anche più tardi.

Il controllo del commit 6c286c497 applicava anche le capienze passate. Ho quindi corretto tre attese in `CommanderArchetype.test.tsx`. Con quattro base, tre esperte e una leggendaria, la quinta base resta bloccata al 1° e al 7° ma entra dal 15°. La prova dal 1° al 20° e ritorno ora usa i posti del livello esaminato. Il confronto delle combinazioni verifica la capienza a quel livello e a tutte le soglie successive, conservando i controlli sul grado, sui posti futuri e sulle scelte salvate.

### Test visti rossi prima del fix

Nove fallimenti su nove prove nuove. In `CommanderArchetype.test.tsx` le aggiunte dalle righe del 7°, 15° e 19° e dal personaggio di 20° si fermavano tutte a cinque base. In `CharacterSheetPage.scelte.dom.test.tsx` il pulsante consentiva di scegliere ma il contatore restava fermo a 5/7, 7/9 o 9/11. Con sette base al 1°, il piano mostrava 5/5 e la finestra 7/7, poi 6/6 dopo una rimozione.

### Correzione e verifiche

La finestra e il salvataggio leggono da `getTacticsFolioChoice` lo stesso livello, il numero di posti occupati e la capienza reale. Il Comandante usa il maggiore tra riga e livello attuale. La sola Dedizione mantiene il livello della riga. `canLearnCommanderTactic` verifica il grado e lo spazio a quel livello, tenendo conto dei posti già impegnati a ogni soglia futura. Sul piano le tappe già superate mostrano il loro avanzamento. Se la capienza attuale viene superata scendendo di livello, piano e finestra mostrano anche 7/5. Nessuna cancellazione automatica.

Altri lettori controllati: `levelSections`, `CharacterSheetPage`, `TacticBrowser`, `addTacticToFolio`. Il pulsante di `TacticBrowser` confrontava già il numero delle scelte con il limite ricevuto. Il controllo condiviso risolve il disaccordo con il salvataggio senza modificare il componente.

- Vitest senza cache, `maxForks=2`, un comando per volta. 409/409 prove verdi in 29 file (107,83 s), inclusi A–E, `bugRegistryAreas` e `importCycles`. Il confronto su folii costruiti da zero con `addTacticToFolio` copre 1.265 combinazioni dei quattro gradi e 99.280 tentativi dal 1° al 20° con i dati attuali, compreso il folio di undici base.
- `tsc --project <SP>/qa-codex/folio-base-tsconfig.json --pretty false` sui cinque file TS/TSX e dipendenze, codice 0. `npm run check:delegato -- --base HEAD --no-tsc --allow "<8 file del diff>"` senza audit, 38 file verdi, fixture QA verde, ESLint senza errori o nuovi avvisi. Limite di due fork tramite `folio-limits.cjs`. Alias temporaneo per `fast-check` 5.0.1 dal worktree vicino, assente in quello corrente. Nessuna installazione. Riga finale integrale `ESITO: VERDE`.
- Chromium su 5193 con sessione finta, 1440 IT e 375 EN. Verificati anche i dati salvati a ogni passaggio. Dalle righe del 7°, 15° e 19° si raggiungono 7, 9 e 11 base e l’aggiunta successiva è bloccata. Con sette base al 1° sia il piano sia la finestra indicano 7/5 e «Seleziona» è disabilitato. Al 20° con 4+3+0+1 la prima riga permette di aggiungere la quinta base, 9/11 con le altre scelte intatte. Script `folio-base-browser.mjs` e dieci scatti `folio-base-*.png` in `<SP>/qa-codex`. Server e browser chiusi, rimosse configurazione temporanea e cache. Nessun giro completo di suite, banco, build, audit, `tsc -b` o `test:guardie`.

### Ricetta nel browser

Con una copia di `css1/CSS1-comandante-cry-havoc-L19`, svuotare il folio e portare il personaggio al 1°. In Creazione scegliere cinque base dalla prima riga, altre due dal 7°, altre due dal 15° e altre due dal 19°. Verificare nella rispettiva finestra 5/5, 7/7, 9/9, 11/11 e «Seleziona» disabilitato a ogni limite. Riaprire dal 1° al livello 20 e verificare undici spunte. Ripetere con sette base e tornare al 1°. Il contatore scende da 7/5 a 6/5 e 5/5 solo rimuovendo manualmente una base alla volta. A 4/5 si può aggiungere di nuovo. Ricaricare e verificare che la scelta resti.

## Ricontrollo del folio su f1e6d57f0 — B1604

### Test visti rossi prima del fix

- In `CharacterSheetPage.scelte.dom.test.tsx` al 1° due esperte pianificate davano 2/5 e impedivano la quarta base. Al 5°, togliendo una base da 5+2+2+2, il piano restava a 5/5, la finestra mostrava 10/10 e «Seleziona» era disabilitato.
- In `CommanderArchetype.test.tsx` fallivano il passaggio dal 1° al 20° e ritorno (due posti occupati invece di zero al 1°) e la compilazione a ritroso (rifiutava la seconda esperta dopo due leggendarie e due magistrali).
- Secondo ricontrollo, stesso file. Con tre esperte pianificate la riga del 1° segnava correttamente 1/5. Aggiungendo una leggendaria scendeva a 0/5. La quinta base entrava dal 1°, 15°, 19° e 20°, portando il 7° a 8/7. La prova sulle combinazioni ha anche riprodotto l’aggiunta diretta di un’esperta dal 1°.

### Correzione

Il conteggio totale attribuiva alla riga anche le tattiche destinate ai posti futuri. Controllare soltanto il grado più alto permetteva invece di coprire un posto del 7° con uno del 19°. Ora `getLearnedTacticIds` scorre in ordine tutte le soglie superiori. A ciascuna usa solo i posti già aggiunti e non ancora occupati, comprese le Espansioni Tattiche. L’eccedenza impegna posti della riga per riaddestramento. I posti liberi sono quindi il minimo fra quelli della riga e quelli di ciascuna soglia futura.

Il secondo ricontrollo aveva imposto anche le capienze passate. Questa parte è stata corretta dopo 6c286c497 come indicato sopra.

Con 3+2+2+3 al 5° si vedono tre base e il contatore indica 4/5. Un posto è già impegnato dalla terza leggendaria. Aggiunta una base, la finestra si ferma a 5/5 e il totale a 11. Il salvataggio aggiunge la nuova scelta in fondo al folio completo, preservando ordine e preparazioni future. La sola Dedizione mantiene le proprie regole. Per il Comandante come seconda classe valgono gli stessi posti della prima.

Altri lettori controllati: `levelSections` usa il livello della riga, `CharacterSheetPage` passa a `TacticBrowser` i posti occupati al maggiore fra la riga e il livello attuale. `addTacticToFolio` applica lo stesso controllo. `getFolioTacticIds` continua a filtrare solo per l’uso in gioco. Nessuna modifica ai dati salvati al cambio di livello.

### Ricetta nel browser

Usare copie di `css1/CSS1-comandante-cry-havoc-L19` e aprire Creazione → Tattiche base. Sul telefono espandere Filtri per il contatore.

1. Al 1° con due sole esperte già scelte dalla riga del 7°, verificare 0/5. Aggiungere cinque base. La sesta è bloccata. Dopo la riapertura le righe mostrano 5/5 e 7/7.
2. Dal 19° con 5+2+2+2 scendere al 5°. Rimuovere una base. Verificare 4/5 sia in finestra sia sul piano. Selezionare una base diversa, ricaricare e tornare al 19°. Verificare 11 scelte e le sei di grado superiore invariate.
3. Al 19° con 4+2+2+3 controllare 5/5, 7/7, 9/9, 11/11. Riaprire dal 1°, verificare che una dodicesima sia bloccata. Ripetere dopo essere scesi al 5°.
4. Al 1° pianificare tre esperte dalla riga del 7°, poi una leggendaria da quella del 19°. La riga del 1° deve restare a 1/5. Aggiungere quattro base, verificare 5/5, 7/7, 7/9, 8/11. La quinta base è bloccata nelle prime due righe e selezionabile dal 15°. Scegliendola dal 19° si passa a 9/11.

### Verifiche del ricontrollo

- Secondo giro dopo la correzione delle soglie intermedie. Vitest senza cache, 29 file, 399/399 verdi in 108,66 s, inclusi i casi A–E. Il confronto esplora le combinazioni dei quattro conteggi partendo dal folio vuoto. Per ciascuna conserva un esempio costruito esclusivamente con `addTacticToFolio` e prova ogni grado ancora disponibile dal 1° al 20°. Con i dati attuali sono 947 combinazioni e 74.440 tentativi. L’atteso indipendente verifica le somme cumulative rispetto a 5, 7, 9 e 11, i contatori alle quattro soglie e la conservazione di scelte e preparazioni. TypeScript mirato verde.
- Anche il secondo `check:delegato` senza audit e con tipi verificati a parte ha superato i 36 file, ESLint e le fixture con le opzioni riportate sotto, `maxForks=2`. Riga finale `ESITO: VERDE`. Rimossi configurazione temporanea e cache. Nuovo caso verificato con i test di logica e del piano, senza ripetere la sessione Chromium.
- Il disaccordo tra pulsante e salvataggio osservato al 19° con 4+3+0+1 è risolto nel correttivo successivo. Il test DOM verifica anche la quinta base dopo la riapertura.
- Vitest senza cache, `maxForks=2`, un comando per volta. Le quattro nuove prove inizialmente rosse sono passate. Giro pertinente di 29 file, 397/397 verdi in 115,64 s, inclusi Dedizione, Classe Doppia, Espansione Tattica, `importCycles` e `bugRegistryAreas`. Sei folii verificati dal 1° al 20° e ritorno, compilazione nelle due direzioni anche da seconda classe.
- `tsc --project <SP>/qa-codex/folio-tsconfig.json --pretty false` sui quattro file TS/TSX e dipendenze, codice 0. `npm run check:delegato -- --base HEAD --no-tsc --allow "<7 file del diff>"` senza audit, 36 file verdi, fixture QA verde, ESLint senza errori o nuovi avvisi. Limite di due fork tramite `folio-limits.cjs`. Configurazione Vitest del repo con alias temporaneo per `fast-check` 5.0.1 dal worktree vicino, assente in quello corrente. Nessuna installazione. Riga finale integrale del controllo `ESITO: VERDE`.
- Chromium su 5193 con sessione finta, 1440 IT e 375 EN. Copie della fixture inizializzate ai livelli indicati. In A la prima riga passa da 0/5 a 5/5 e la seconda mostra 7/7. In B, 4/5 dopo la rimozione sia nel piano sia nella finestra, sostituzione consentita e ritorno a 11/11. In C le quattro righe restano complete. Al 19° undici spunte su undici, al 5° quattro base visibili e cinque posti occupati, aggiunta bloccata in entrambi i casi. Ricarica e cambi di livello coperti dai test DOM e di logica. Script `folio-browser.mjs` e scatti `folio-1440-it-*`, `folio-375-en-*` in `<SP>/qa-codex`. Nessun giro completo di suite, banco, build, audit, `tsc -b` o `test:guardie`.

## Correttivo del 29 dicembre su 9e18d472c

### Test visti rossi prima del fix

- Rilievo 1, B1604. `CommanderArchetype.test.tsx` › folio riaddestrato, piano incompleto e aggiunta di una dodicesima tattica. `CharacterSheetPage.scelte.dom.test.tsx` › stessa scheda al 19°, la prima riga apriva la scelta con 4/5, quattro spunte e pulsante attivo. `getLearnedTacticIds` conta tutte le scelte della classe, anche dopo un riaddestramento. Ogni riga indica quanti posti sono coperti fino alla sua capienza. Le righe passate aprono il folio del livello attuale, quelle future il livello pianificato. Anche `addTacticToFolio` rifiuta ulteriori aggiunte a folio pieno. Per la sola Dedizione restano i limiti dei talenti di ciascuna riga.
- Rilievo 2, B1592. `AnimistModal.livello.dom.test.tsx` › cambio simultaneo di primaria e di un’altra apparizione. La Fenice finiva, i 20 PF temporanei scendevano a 0 e compariva un avviso falso. La finestra ora distingue il legame con il vascello dalla possibilità di lanciarlo come primaria. Verificato anche il secondo salvataggio, quando si scioglie davvero il legame. Le forme da repertorio conservano il controllo delle altre fonti.
- Rilievo 3, B1595. `rollPublishing.test.ts` › Colpo Magico con Cerbottana. Con arma a danno fisso si vedeva subito il totale e partiva una pubblicazione provvisoria. Attesa, lancio e lettura dei dadi ora usano la stessa formula completa. Un tiro manuale resta immediato.
- Rilievo 4 e ClassBrowser, B1598. `BrowsePage.test.tsx` › tradizione variabile, rosso in IT e EN. A 375 px in elenco erano disponibili 150 px per 276 di testo italiano e 190 inglese. La scelta della classe usava la tradizione predefinita ed escludeva lo Stregone. Ora entrambe le viste leggono i dati della classe, con un titolo corto solo in elenco. Nessun CSS modificato.
- Fuori lista A, B1603. `RangerModal.italian.dom.test.tsx` › nome della prima preda. Con lo stato assente mancava il campo. La panoramica verifica la classe nella vista della finestra, senza creare una designazione. Il Ladro Vendicatore espone già il campo tramite il racket. Player Core p. 154, il Ranger riceve l’azione al 1°.

### Le quattro prove della CI

Riprodotti 4 fallimenti e 105 successi sui quattro file originali. Battlecry! pp. 23–27 e JSON di Tactics, Expert, Master e Legendary Tactician e delle azioni concordano. Il folio può contenere tattiche riaddestrate, i gradi si aprono al 7°, 15° e 19°. Seguita l’aggiunta al brief.

- `commanderDedication` legge `getFolioTacticIds`, la vista per giocare. Due tattiche base al 1°, tutte e cinque al 7°, dati invariati.
- `secondClassPanels` confronta Alley-Oop dal 7° in entrambe le classi. `bannerPosition` verifica Più Grandi Sono dal 15° con stendardo in mano e nello zaino. Attese invariate.
- `martialDualClass` inizializza il folio del Mago + Comandante con la tattica base prima di prepararla. Invariato il rifiuto di preparare una tattica sconosciuta.

Altri lettori controllati: `WeaponsPanel`, `TacticsPanel`, `CommanderModal`, `sheetCharacterActions`, `situationalEffects`, `characterActions`, `printActions`, `allyOffers`, `MyAllyOffersSection`, `tacticRolls`, `GlobalDiceDisplay`, `useDiceRoller`, `inlineRollResult`, `battleFormTab`, `animistApparitionCasting`, `RogueModal`. Aggiunto il percorso del folio nella mappa §2.9. Nessun campo nuovo in Character.

### Da ricontrollare nel browser

- `css1/CSS1-comandante-cry-havoc-L19`, Creazione → Tattiche base. Lasciare Cry Havoc! e aggiungere quattro base, due esperte, due da maestro e due leggendarie. Chiudere. Righe del 1°, 7°, 15° e 19° rispettivamente 5/5, 7/7, 9/9, 11/11. Riaprire dal 1°, undici spunte e Seleziona disabilitato su una dodicesima. Scendere al 5°, in Armi solo le quattro base. Aprire la riga del 19°, verificare le undici scelte e il grado 19+ delle leggendarie. Sostituirne una diversa da Cry Havoc!, tornare al 19°, nuova scelta presente e Cry Havoc! ancora preparata.
- Sfoglia → Classi, Stregone, Fattucchiere e Convocatore riportano «Variabile» / «Variable». Aprire il dettaglio di ciascuna e ripetere da DCP14-ranger-fitta-lupo-L5 → Creazione → Classe. In entrambe le viste si legge «Tradizione variabile in base alla scelta» / «Tradition varies by choice».
- U1-animista-L16, attivare la Fenice della foresta come nella ricetta 3. In Apparizioni togliere Appostato, aggiungere Artefice, impostarlo come primaria, salvare. Niente avviso, Fenice e 20 PF temporanei ancora presenti. Riaprire e togliere il Cacciatore, salvare. Avviso della ricetta 3, forma terminata e 0 PF temporanei.
- `qa-codex/seguiti-l4/L4-magus.json`, selezionare lo studio Starlit Span, aggiungere e impugnare una Cerbottana. Come nella ricetta 6, scegliere Colpo Tonante di grado 1 e tirare Danno dalla Cerbottana. Partono 1d12 e 1d4, il totale rimane nascosto fino all’arrivo. Tre parziali per perforante, elettricità e sonoro.
- DCP14-ranger-fitta-lupo-L5 appena aperto, Ranger → Panoramica. Prima di usare Stato si vedono 0/1 e «Nome della preda» / «Prey name». Inserire Orco → Designa preda, atteso Orco e 1/1. Proseguire con la ricetta 1.

### Verifiche del correttivo

Sul ramo indicato, senza commit. Dopo ogni riavvio ho verificato il diff e ripreso solo le prove senza esito. Un comando per volta, Vitest senza cache con un fork nei primi giri e al massimo due nell’ultima ripresa.

- Ricerca con `rg` dei lettori del folio, dei nomi Comandante e Commander e delle funzioni di preparazione, lancio e pubblicazione. Nel giro principale 120 file verdi, 7.187 prove superate e 33 saltate in 398,54 s, comprese le quattro prove CI, il caso 4+2+2+3, le azioni stampate e `importCycles`. Secondo comando per `bugRegistryAreas`, `i18nParity`, `scansioneIt` e `archetypeLabels`, 43/43 verdi. Configurazione audit mirata su `classIdText`, `classfeats` e `class`, 6/6 verdi, gli ultimi due sono censimenti.
- `tsc --project <SP>/qa-codex/r29-tsconfig.json --pretty false` sui 21 file TS/TSX e dipendenze, exit 0. Stesse opzioni ES2022 e tipi fast-check esterni del controllo mirato originale, perché manca fast-check nel worktree. Niente installazioni. Nessun giro completo di tsc, build, suite, banco o CI. `test:guardie` non ripetuto integralmente nel correttivo, eseguite le guardie pertinenti.
- Chromium nella sessione finta su 5193, IT ed EN, a 1440 e 375. Al 19° il piano mostra 5/5, 7/7, 9/9, 11/11. Chiusa e riaperta la prima riga, undici spunte e dodicesima bloccata. Su telefono occorre espandere Filtri per leggere il contatore, ripetuto dopo la prima attesa scaduta. Ranger appena aperto, «Orco» inserito e attivo a 1/1 in tutte le viste. In Sfoglia per tutte e tre le classi, larghezza disponibile uguale al testo dopo la modifica (IT/EN a 375, 75/71 px, a 1440, 83/79 px). Dettaglio del Fattucchiere intero in Sfoglia e in ClassBrowser, rispettivamente 219/154 e 200/141 px. Le altre due classi in ClassBrowser sono coperte dal test di rendering.
- Conservati in `<SP>/qa-codex` gli script `r29-server.mjs`, `r29-browser.mjs` e gli scatti `r29-prima-*`, `r29-dopo-*`, `r29-mobile-*`. Server fermato. Verifiche con test e senza ripetizione manuale in Chromium per la sequenza di salvataggi dell’Animista, il volo dei dadi della Cerbottana e il cambio livello del Comandante. Nessuna sessione GM reale.
- Dopo la CI su `82e59cbd5`, aggiornato `ranger.prey.hint` con «Vantaggio del Cacciatore» e «quando è attiva l’opzione Cacciare la Preda». Nessuna prova cita la frase, `i18nParity` verde (4/4). Audit `testoIt` invariato, da rieseguire in CI.

### Chiusura del correttivo

`npm run check:delegato -- --base HEAD --no-tsc --allow "<24 file del diff>"` senza audit, con limite di un fork. Area, residui, traduzioni, fixture QA ed ESLint superati, 0 errori e nessun nuovo avviso su 21 file. Tipi verificati separatamente sopra. È fallito solo il gruppo di 56 file della configurazione principale. Il riepilogo troncato non identifica la causa. Riporto la riga finale integrale del comando originale.

```text
ESITO: ROSSO (1 controlli falliti)
```

Il giro principale aveva già dato esito verde per 21 dei 56 file. Per gli altri 35 ho usato `node <SP>/qa-codex/r29-run.mjs`, configurazione del repo con `maxForks=2` e timeout di 60 s. Solo per questa esecuzione ho risolto `fast-check` dal worktree `doppio-1-codex`, versione 5.0.1 richiesta dal progetto. I due file che la importano, `archivi` e `incastriZaino`, hanno superato tutte le 96 prove.

Ultima esecuzione conclusa con codice 0, 35 file verdi su 35 e 646 prove superate su 646 in 466,50 s. Tutti i 56 file hanno quindi un esito verde nelle esecuzioni mirate. Come richiesto, ho evitato di ripetere i controlli già conclusi. Rimossi dallo scratchpad i temporanei di Vite, npm, audit e TypeScript del correttivo. Nessun profilo Chromium persistente.

## Lotto iniziale del 28 dicembre

### File e comportamento

| Voce | Causa, correzione e riproduzione |
|---|---|
| 1 B1590 | `longRest` lasciava attive le prede fuori da activeToggles. Azzera la lista al riposo, compresa quella creata da addPrey per Ranger e Vendicatore. Hunt Prey dura fino ai preparativi quotidiani (Player Core p. 154). Panache e Cascata Arcana terminano a fine scontro, Psiche Scatenata dopo due round o prima se incosciente. Questi tre stati erano già azzerati a fine incontro e riposo. |
| 2 B1591 | `printCompanions.missingDefinition` saltava countedLine. Recupera le condizioni dal medesimo id di carta. Famiglio, costrutto ed evocazioni la usavano già. effects contiene tiri speciali, non le condizioni. |
| 3 B1592 | `AnimistModal` salvava la nuova sintonia mantenendo la vecchia forma. Al salvataggio, se si rimuove un'apparizione, confronta le forme effettivamente offerte prima e dopo aver ricostruito il repertorio. Ignora l'elenco manuale, mantiene le altre fonti valide, usa endBattleFormAndWildShape e un avviso di 3 s se perde la fonte. Nessuna scadenza per solo livello. La sintonia cambia ai preparativi, la forma della foresta dura fino a un minuto sostenuto (War of Immortals p. 20). |
| 4 B1593 | `errataSystem` allinea due predicati self:effect alla spunta stance già accesa dalla barra e dalla Fusione. Si applicano i benefici passivi anche con un'unica riga nel pannello. Vedi tabella sotto. |
| 5 B1594 | `printStrikes` copiava solo il tratto. Rende la portata di getStrikeLine al posto del tratto, anche numerato, o la aggiunge quando è diversa dal normale senza tratto. Oro Compiacente su arma con portata aumenta di 10 piedi invece di 5 (War of Immortals p. 39). |
| 6 B1595 | La spunta di magusSpellstrikeStrike confluiva nella formula dell'arma. Ora optionalRollStore conserva i dadi per tipo. useDiceRoller e rollFrom3DResults separano i risultati prima del minimo e del critico dell'arma. Il tiro per colpire condiviso moltiplica anche la magia, il TS indipendente lascia il danno dell'incantesimo al suo valore pieno da risolvere sul bersaglio (Impossible Magic pp. 11–12). DamageFormula distingue anche due parti dello stesso tipo. |
| 7 B1596 | GlobalDiceDisplay riusava la lista iniziale. Ascolta il consumo, anche per la vista da lancio, esclude la carica spesa, il Colpo Arcano con slot e gli effetti terminati. Il trucchetto dell'Arciere Arcano non spende slot. Una nuova finestra legge le disponibilità della scheda. |
| 8 B1597 | La spunta e la dicitura del registro avevano solo il nome inglese e i tipi grezzi. magusSpellstrikeStrike e eldritchShotStrike passano anche il nome italiano e usano i tipi del dizionario. |
| 9 B1598 | data/index proiettava tre costanti. Usa getSpellcasterConfig per tipo, caratteristica e tradizione. BrowsePage indica la variabilità per Witch, Summoner e Sorcerer nella lista e nel dettaglio. Le classi personalizzate mantengono i propri dati. Senza configurazione di lancio, anche per il Campione con soli focus, nessuna etichetta inventata. |
| 10 B1599 | printSpellPage ripeteva il nome della fonte delle apparizioni e usava solo il dizionario classi per gli archetipi. Usa localizeArchetypeName e PrintPage4 mostra una sola intestazione breve con tradizione e modalità. |
| 11 B1600 | `commanderTactics` esentava il Comandante dal filtro dei gradi. Filtra prima del limite e conserva le preparazioni sopra livello anche modificando le altre dalla finestra e da sheetCharacterActions. Legendary Tactician apre le leggendarie al 19° (Battlecry! p. 25). |
| 12 B1601 | PetAddModal usava startingHP anziché il massimo della stessa simulazione giovane usata per CA. |
| 13 B1602 | classFeatureChoices lasciava passare la formula grezza shield.ac in aggiunta alle regole dedicate di adept-benefit-shield e sparkling-targe. Escluso solo quel FlatModifier. Nessun bonus mancante, il valore dello scudo alzato resta una volta sui TS contro magia (+2 nella prova, di status per il Taumaturgo, Battlecry! p. 73). |

Altri lettori controllati: situationalToggles, turnEffects, rangerHuntPrey e Ladro Vendicatore, raccolta delle situazioni e getStanceAcEffects, battleFormTab e repertorio delle apparizioni, getPrintCompanions anche nei rami senza definizione, getStrikeLine e stampa, ClassBrowser (verifica la presenza e usa direttamente la configurazione), TacticsPanel, azioni, preparazione e offerte delle tattiche, SpellstrikeRow, EldritchShotRow, riepilogo del tiro e registro tramite typedExtras. Percorso dei dadi aggiunto alla mappa §2.7.

### Talenti del Monaco
Description complete lette, regole parafrasate secondo il brief. Ogni riga ha una prova omonima in `fuseStance.test.ts` sia da sola sia con Stumbling Stance nella Fusione. La Fusione segue le due posizioni (Player Core 2 p. 126).

| Talento | Effetto all'ingresso e fonte |
|---|---|
| inner-fire-monk | Resistenze freddo e fuoco pari a metà livello, 8 al 16° (Secrets of Magic p. 202). |
| gorilla-pound | Scalare 4,5 m. Demoralizzare e colpire richiedono l'azione a parte (description Foundry, paragrafo Special). |
| mountain-stronghold | Limite Des alla CA +1. Nessuna difesa attiva automatica (Player Core 2 p. 122). |
| mountain-quake | Limite Des +2, nessuna emanazione automatica (p. 126). |
| crane-flutter | Rimane il +1 della posizione. La reazione richiede un attacco (p. 121). |
| dragon-roar | Il ruggito e il beneficio contro spaventato richiedono l'azione (p. 121). |
| tiger-slash | Il Colpo speciale richiede la propria azione (p. 123). |
| wolf-drag | Il Colpo che butta a terra richiede la propria azione (p. 123). |

## Test visti rossi prima del fix
- `qa29Regole.test.ts` preda attiva dopo riposo (1), Prono assente (2), Portata e Reach senza numero (5), Cry Havoc! presente a 1/5/18 (11).
- `selectionRow.dom.test.tsx` Compagni animal-companion, Lupo PF 6 invece di 14 (12).
- `AnimistModal.livello.dom.test.tsx` › salvare senza il Cacciatore lasciava la Fenice e i PF temporanei (3).
- `fuseStance.test.ts` › Inner Fire (Monk) e Gorilla Pound, mancavano le resistenze e la scalata (4). Gli altri sei erano già verdi.
- `GlobalDiceDisplay.tipiDadi.dom.test.tsx` › Colpo Magico Thunderstrike ×1 e ×2, Ray of Frost ×3. Totale cumulativo, niente parziali, opzione ancora presente e nome inglese (6–8). Dadi fisici simulati 4, 9, 3 nel caso con TS, attesi 9 e 3 anche sul critico.
- `qa29Regole.test.ts` › Sfoglia assegnava arcane/prepared/int anche al Bardo, la testata riportava Eldritch Archer e la fonte ripetuta, lo scudo produceva l'avviso su shield.ac (9, 10, 13).
- Aggiunti dopo il fix i controlli di conservazione della seconda fonte, dell'avviso, delle preparazioni al salvataggio e della spesa del Colpo Arcano. Il giro esteso ha trovato tre prove con Cry Havoc! al 10° o al 15°. In fix3dActions e TacticsPanel.use ora la verifica positiva è al 19°, la negativa al 18° o 15°. Piranha Assault conserva la verifica 15 al 15°.
- In TacticsPanel.rolls altre tre prove non trovavano i pulsanti di Insta-Ballista, Sanguine Revitalization e For Talmandor! For Freedom! al 17°. I tre JSON hanno il tag commander-legendary-tactic. Portata al 19° la fixture della suite DOM, lasciando inalterate le aspettative sui tiri e i test delle formule pure.

## Da ricontrollare nel browser
In italiano e inglese, 1440 e 375 px. Fixture di scripts/qa/fixtures salvo i due percorsi sotto qa-codex nello scratchpad del brief. I passi non eseguiti in Chromium restano come ricette.
- 1. DCP14-ranger-fitta-lupo-L5 → Stato → Cacciare la Preda → Fine incontro, resta attiva. Riposo → lungo → esegui → ricarica, spenta. Ripetere inserendo «Orco» nella finestra Ranger, zero prede attive.
- 2. C-ranger-compagno-custom → Compagni → Fido → Prono → stampa pagina compagni, avviso e «Prono» / «Prone».
- 3. U1-animista-L16 → Forma → forma della foresta del Cacciatore → Forma Mostruosa, Fenice di grado 8. Attivare, togliere il Cacciatore lasciando Appostato e salvare. Avviso «Forma da battaglia terminata. Non sei più in sintonia con la sua apparizione.» / «Battle form ended. You are no longer attuned to its apparition.» per 3 s. Anche dopo ricarica niente Becco, Sperone, CA o 20 PF temporanei della forma. Ripetere con la Forma Mostruosa del repertorio di Monstrous Inclinations ancora accessibile, la forma resta.
- 4. qa-codex/seguiti-l4-fix2/flameMonk.json → Armi → Posizione della Fiamma Alimentata. Una sola posizione, Scintilla Lampeggiante e resistenze fuoco e freddo 8 in Difesa. Uscendo spariscono. Ripetere in Fusione con Stumbling Stance, stessi benefici.
- 5. O3S2-esemplare-lama-fluente-L12 → stampa → Spira d’Aspide «Portata 4,5 m» / «Reach 15 ft». Trasferire la scintilla sulla Corona del Vincitore, ristampare, una sola «Portata 3 m» / «Reach 10 ft».
- 6. qa-codex/seguiti-l4/L4-magus.json → Attacco → Colpo Magico → Colpo Tonante di grado 1 → Pugno → spuntare Colpo Magico → Danno. Arma 1d4+9 e due parziali, 1d12 elettricità e 1d4 sonoro. Ripartire dalla fixture e fare Critico, raddoppia solo il Pugno.
- 7. Stesso PG e tiro. Nella finestra aperta la spunta scompare e il secondo Danno tira solo 1d4+9. Carica consumata e slot di grado 1 speso.
- 8. Stesso PG e tiro. Dicitura «Colpo Magico: Colpo Tonante» con «elettricità + sonoro» e Riflessi base CD 34. In EN «Spellstrike: Thunderstrike», «electricity + sonic», basic Reflex DC 34.
- 9. Sfoglia → Classi, nessun PG. Bardo Occulto, Chierico Divino, Druido Primevo, Mago Arcano. Per Strega, Stregone e Convocatore «Tradizione variabile in base alla scelta» / «Tradition varies by choice», anche nel dettaglio.
- 10. Q19b-investigatore-L9 e Q15-animista-forest-heart-L16 → stampa incantesimi. «Arciere Arcano · Arcano · Spontaneo» / «Eldritch Archer · Arcane · Spontaneous» e «Apparizioni · Divino · Spontaneo» / «Apparitions · Divine · Spontaneous» una volta, interi.
- 11. css1/CSS1-comandante-cry-havoc-L19 → Armi → Tattiche preparate, Dare il Segnale di Strage! / Cry Havoc! una volta. Livelli 1 e 5 assente, 19 torna.
- 12. C-ranger-compagno-custom → Compagni → aggiungi compagno animale → Lupo, al 1° PF 14 e CA 16 (HP 14, AC 16).
- 13. SC7-taumaturgo-scudo-paragone-L17 → impugnare l'implemento integro, alzarlo, aprire un TS. Una sola opzione +2 contro magia, nessun avviso su @actor.system.attributes.shield.ac. Abbassare lo scudo, il bonus sparisce.

### Misure in Chromium
Sessione finta su 127.0.0.1:5193, rete esterna bloccata. Stessi esiti a 1440 e 375 in IT ed EN.
- 9 e 10, prima e dopo. Da 13 etichette Arcano a 12 configurazioni di lancio, 3 variabili. Prima i titoli degli archetipi e delle apparizioni superavano i 351 px disponibili (416/434 e 488/474). Dopo, clientWidth e scrollWidth entrambi 351 per ciascun titolo. Verificata anche la portata 4,5 m / 15 ft della voce 5.
- 6–8, selettore della Dedizione, finestra e tiro da tastiera. Pugno, due parziali per tipo, zero spunte Colpo Magico dopo il tiro in ciascun caso. Critico e secondo tiro verificati nel DOM di test.
- 4 e 12, 8 a freddo e fuoco dopo l'ingresso dalla barra e Lupo 14/16 in tutte le combinazioni. Nessun CSS toccato.

## Comandi eseguiti
Primo gruppo, Vitest senza cache con un fork, 9 file e 181 test verdi.
Secondo gruppo 8 file e 131 test verdi, terzo 6 file e 109 test verdi. I conteggi per gruppo includono i file ripetuti.

`vitest run --config vitest.audit.config.ts` sui 14 audit ruleFields, ruleCoverage, formulas, situational, class, classfeats, tipiDanno, k9Typed, k9Strikes, k9Spells, k9Minions, k9Shield, compagniCarte e loader.fidelity. 135/135 verdi. Esportazioni nello scratchpad.

Giro esteso di 28 file, inclusi importCycles, bugRegistryAreas, situationalToggleCoverage, rollOptionToggleName.coverage, battleFormFeatCoverage e i censimenti spellGrantingItemsForms e itemSpells. 26 verdi, tre prove rosse nei due file di Cry Havoc! descritti sopra.

Giro Comandante, Animista, slot e scudo. Prima 16 file verdi su 17, con tre rossi in TacticsPanel.rolls. Ripetuto dopo l'adeguamento del livello anche con tacticRolls e tacticSignal, 19 file e 269 prove verdi, inclusi tutti e tre i file prima rossi del Comandante.

`npm.cmd run check:delegato -- --base HEAD --allow "<35 percorsi del lotto>"` senza --audit. Area, residui, sezioni, stili, dati, i18n e fixture QA verdi. ESLint sui 32 file TS/TSX, zero errori e nessun nuovo avviso (6 preesistenti). Verdi tutti i 67 file vicini, compresi i due corretti. Un preload nello scratchpad limita le invocazioni Vitest interne a un fork senza cache. Il solo controllo fallito è tsc -b, per EPERM su node_modules/.tmp/tsconfig.app.tsbuildinfo e modulo fast-check assente nel worktree con errori di tipo a cascata. Nessuna installazione. Riga finale integrale del comando, senza esclusioni di banco o emulatore segnalate.

`ESITO: ROSSO (1 controlli falliti)`

Separatamente `tsc --project <scratchpad>/qa-codex/tsconfig-qa29r.json --lib ES2022,DOM,DOM.Iterable` sui 32 file e relative dipendenze, zero errori. La configurazione temporanea estende quella del progetto, usa la cache nello scratchpad e indica i tipi di fast-check 5.0.1 già presenti in doppio-1-codex. Con il solo sottoinsieme e lib ES2020 mancano le dichiarazioni di replaceAll, Object.hasOwn e Error con causa in codice preesistente. Nessun cambio al tsconfig del repo.

`test:guardie` tramite `node scripts/test-guardie.mjs`, un fork, dati locali già generati. Riga finale originale «test:guardie — ROSSO: principale in 1367 s». Nella principale 98/99 file verdi, 6214 prove verdi, 33 saltate e un rosso in spellDamageLocalizeScan. Il titolo dell'arma passava anche la parte incantesimo a localizeSpellDamage. Separata la traduzione della singola parola del tipo con damageTypeIt, come nella spunta. Il parser esclude già le cure. Nessuna eccezione aggiunta alla guardia. Fase audit 14/14, 195 verdi e 3 saltate. Fase isolati 3/3, 15 verdi.

Ripetizione mirata dopo l'ultima correzione, 30/30 verdi su 5 file, compresi tutti i nove test di spellDamageLocalizeScan, GlobalDiceDisplay.tipiDadi con verifica dei titoli normale e critico, importCycles, bugRegistryAreas e RestModal.tacticUses. Non ho ripetuto tutta la corsa delle guardie.

Chiusura sullo stato finale. `tsc --project <scratchpad>/qa-codex/tsconfig-qa29r-final.json --pretty false` sui 33 file TS/TSX, con le stesse impostazioni temporanee ES2022, exit 0. Poi `npm.cmd run check:delegato -- --base HEAD --no-tsc --allow "<36 percorsi del lotto>"`, senza --audit. 68 file di test verdi, fixture QA verde, ESLint zero errori e nessun nuovo avviso su 33 file (6 preesistenti). Il tsc standard resta non validato per i problemi sopra. Righe finali integrali del secondo controllo.

```text
NOTA tsc: SALTATO (--no-tsc)
ESITO: VERDE
```

## Checklist
1. Sì, riproduzioni prima delle correzioni. Casi di controllo aggiuntivi distinti sopra.
2. Sì, chiavi IT e EN, avviso e opzioni di tiro.
3. Sì, tipi e nomi italiani del tiro, portata in metri.
4. N.a. per nuovi registri di ID. Le due errata usano lo slug al caricamento. Prove con talenti dei dati reali.
5. Sì, Cry Havoc! 19 → 1 → 5 → 18 → 19 e salvataggio al 5°. Sintonia conservata al cambio livello.
6. Sì, nessuna nuova riga inerte. Fuoco Interiore e scalata seguono la posizione.
7. Sì, nessuna scrittura di statistiche derivate nell'inventario.
8. Sì per i percorsi comuni di scheda e stampa provati a entrambe le larghezze. Limiti indicati sotto.
9. Sì, bonus dedicato dello scudo una sola volta e danni dei sortilegi fuori dal totale dell'arma.
10. Sì, conteggi separati per esecuzione e ricette distinte dalle prove svolte.
11. Sì, fonti e parafrasi sopra secondo il divieto del brief di copiare testi. Per Gorilla Pound usato il JSON, senza riscontro nel TXT.
12. Sì, il giro esteso ha trovato le tre fixture di tattica sotto livello. Riprovata la stampa a server riavviato per evitare la precedente versione in memoria.
13. Sì, otto talenti verificati separatamente. Colpo Arcano e Sparkling Targe controllati nei rispettivi percorsi.
14. Sì, ricerca di atomi, nomi e slug, test correlati e censimenti. Sei verifiche delle tattiche leggendarie adeguate alla soglia.
15. Sì, dall'origine del dato a scheda, tiro, registro e stampa secondo la voce. Lettori sopra.
16. Sì, chiavi distinte per parziali dello stesso tipo, una sola fonte delle apparizioni in stampa e una sola opzione per posizione.

## Non verificato
La finestra separata ClassBrowser era fuori perimetro nel lotto iniziale. È inclusa nel correttivo sopra.

In Chromium non ho ripercorso tutti i salvataggi, il riposo del Ladro, la stampa di Fido, il cambio di livello del Comandante, il TS dello scudo o tutte le combinazioni di Fusione. Per questi percorsi ho usato prove di logica e DOM. Nessun accesso cloud o login, nessun giro completo del banco, build o suite completa.

## Decisioni richieste
Nessuna.
