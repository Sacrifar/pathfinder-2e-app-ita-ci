# Tavolo e iniziativa, zona 2a

## Esito
Corretti i cinque difetti su `claude/codex-z2tav`, senza commit, push o PR. Solo Firestore finto.

## File e comportamento
1. `gmSession.ts`, `gmSessionLogic.ts` e i quattro lettori dell'ordine conservano totale e data dei tiri pubblici durante «Pulisci tiri». Vince il totale manuale, altrimenti l'ultimo tiro. «Svuota iniziativa» elimina anche i totali conservati.

2. Quando si toglie chi ha il turno, `currentTurn` conserva il prossimo id e l'eventuale passaggio di round fino al clic. Il lettore mostra il turno vuoto, senza anticipare gli effetti. Disconnetti conserva il posto.

3. `updateSessionPlayerInitiative` aggiorna solo il campo del giocatore con FieldPath. Regole lette, GM e membro senza GM ammessi. Alla rimozione si cancellano solo i campi del giocatore, compresi quelli delle condizioni. Adeguato il mock di gmSessionLeave alla scrittura puntuale.
4. `GMSessionPage` precompila otto cifre esadecimali, anche minuscole, e aspetta il clic.
5. Vendita e Tesoro condividono la transazione senza letture. `GMTreasurePanel` distingue attesa, risposta incerta e rifiuto. Il timer segnala l'attesa, solo la conferma aggiorna il registro. Due messaggi in it.ts ed en.ts. Aggiornate le aspettative di gmSessionCoinGifts sul vecchio batch e sul timeout. La voce del Tesoro era assente da seguiti-in-attesa.md.

Altri lettori controllati: GMSessionManager, GMSessionPage, SheetInitiativePanel, MobileInitiativePanel, SessionPanel, SharedInitiativeTable, GMMonstersPage, useTurnEffects, sessionSale, SessionQueue e treasure.

Altre mappe del documento. `playerConditions` viene riscritta per intero per eliminare anche le condizioni dei membri assenti. La coda serializza i clic del GM sullo stesso dispositivo. Due dispositivi dello stesso GM possono ancora sovrascriversi le condizioni. La nuova mappa dei totali passa per una transazione. Nessuna modifica alle regole.

## Test visti rossi prima del fix
- GMSessionPage.tavolo.dom.test.tsx › Pulisci tiri conserva il combattimento. Prima Orco 17, Valeros 0, Kyra 0. Ora verde anche dopo riapertura, nuovo tiro, seconda pulizia e azzeramento.

- CharacterSheetPage.iniziativa.dom.test.tsx › rimozione durante il turno. Rossi Orco centrale, ultimo in ordine manuale senza GM, unico, giocatore disconnesso e poi rimosso. Già verde il controllo su chi non ha il turno. Poi 9 verdi con removeSessionMember.

- GMSessionPage.tavolo.dom.test.tsx › iniziative concorrenti. Prima spariva Valeros o Kyra, ora verdi entrambe le prove, compreso lo uid con punto.
- Stesso file › link di invito. Prima campo vuoto sia prima sia dopo il login, ora verdi. Codice invalido già verde.

- Stesso file › Tesoro del GM. Rossi invio senza rete (300 + 500 anziché 500 mr), conferma tardiva dopo riapertura e risposta persa. Poi 13 verdi con GMTreasurePanel.
- Giro di critica › Pulisci tiri con orologio avanti. Il filtro sulla data lasciava nel registro un tiro già visibile. La pulizia ora elimina i documenti letti dal server.

## Comandi eseguiti
Tre file con config isolata (gmSessionCoinGifts, gmSessionDeleted, gmSessionRemoved), 41 verdi.
Vitest mirato con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. EPERM sulla cache dei risultati, poi `--no-cache`. Giro vicino con un solo fork, 4.039 verdi in 40 file, 32 saltate da qaFixtures. Un ulteriore file non raccolto, vedi sotto.

Dopo il correttivo sull'orologio, 204/204 verdi nei sei file ripetuti, comprese le 15 prove DOM aggiunte. `tsc -p` mirato ed ESLint sui 15 file TS/TSX, `git diff --check` verdi. Configurazione temporanea estesa da tsconfig.json con i tipi dell'app e vite.config.ts, come nel progetto. Al primo giro senza Vite mancavano dichiarazioni di libreria in dieci punti delle dipendenze.

`test:guardie` non eseguito, nessuna PR. `check:delegato` imposta tre fork nei test vicini, oltre il limite di due. Controlli mirati eseguiti separatamente.

## Checklist
1. Sì, rosso e verde per ogni difetto.
2. Sì, due chiavi in entrambe le lingue, DOM in italiano.
3. Sì, nessun nome inglese aggiunto in IT.
4. Slug e id Foundry non pertinenti.
5. Livello del PG non pertinente.
6. Pannello situazionale non toccato.
7. Inventario non toccato.
8. Desktop e mobile usano lo stesso ordine. Provato il mobile sui pareggi.
9. Sì, risposta persa e rinvio con gli stessi id, un solo dono per giocatore.
10. Sì, conteggi verificati sugli esiti dei comandi.
11. Nessuna nuova regola del manuale.
12. Sì, riaperture, orologio avanti e seconda pulizia.
13. Nessuna estensione a oggetti o talenti.
14. Parziale, manca una dipendenza in un file vicino.
15. Sì, lettori elencati sopra e mappa aggiornata.
16. Sì, uid con punto, scritture concorrenti e id del Tesoro.

## Da ricontrollare nel browser
Nessun caso affidato solo al browser. Nessun CSS modificato.

## Non verificato
`GearSellSection.divisa.dom.test.tsx` non si carica perché manca `fast-check` in node_modules. Verdi i file rete e schede della stessa vendita. Niente browser, server reale, suite completa, build, audit o CI. L'attesa del Tesoro sopravvive al cambio di linguetta nella pagina. Dopo una ricarica restano gli id per il rinvio, non la promessa in corso.

## Decisioni richieste
Nessuna.

## Candidato strumento
Allineare il limite di fork di check:delegato al massimo locale di due e permettere di disattivare la cache Vitest.

## Secondo giro

### Esito e comandi
Corretti A–E su `claude/codex-z2tav`. Aggiunte 22 prove DOM in fondo ai due file esistenti. Nel giro finale anche l'anteprima del ritentativo mostra 6 mo.
- Vitest mirato con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` e `--poolOptions.forks.singleFork` per i 48 file vicini. 4.128 passate, 32 saltate da qaFixtures, 148,68 s.
- Stessi limiti, configurazione isolata per gmSessionCoinGifts, gmSessionDeleted e gmSessionRemoved. Altre 41 passate, 28,98 s.
- `tsc -p` mirato sui dieci file TS/TSX modificati, con configurazione temporanea estesa da tsconfig.json, dichiarazioni dell'app e vite.config.ts. ESLint sui dieci file e `git diff --check` verdi.

### Turni
- In `CharacterSheetPage.iniziativa.dom.test.tsx` rossi i sette casi di «passare il turno rimasto vuoto». Le sei prove sull'ordine sono poi verdi, compreso il secondo dispositivo simulato con una scrittura remota prima dell'aggiornamento della pagina.
- `gmSessionLogic.ts` conserva chi precedeva il rimosso. Una seconda rimozione lascia l'elenco intatto. Al clic vale il primo che deve ancora agire nell'ordine visibile, oppure il nuovo primo al round successivo. `gmSession.ts` toglie il mostro in transazione per evitare che due dispositivi ripristinino l'uno la riga tolta dall'altro. Restano verdi primo, ultimo, unico, ordine manuale e disconnessione.

- `useTurnEffects.ts` mantiene il controllo dei turni finché il tavolo è aperto con turno assegnato o in sospeso. La settima prova prima vedeva tre pulsanti, ora nessuno. Per misurare anche il passaggio da 3 a 2 round ho impostato l'effetto con una fine turno già trascorsa (`ownTurnEnded`).

### Test visti rossi prima del fix
- `GMSessionPage.tavolo.dom.test.tsx` › «totali dopo la pulizia». Cinque rossi, poi verdi. Il 9 con orologio avanti restava al posto del 16 o dello zero, anche senza GM. La data del tiro vale al massimo quella di ricezione sul server e il totale conservato al massimo quella della pulizia. In transazione il GM verifica i documenti dei membri prima di conservare i totali, compresi quelli dei disconnessi. Nessun campo nuovo in Firestore.
- Stesso file › «invito durante una sessione». Mancava l'avviso. Ora si vede il codice, dopo «Disconnetti» è pronto nel campo. Già verdi i controlli sul proprio codice e sul codice non valido.
- Stesso file › «consegne da verificare». Quattro rossi, poi verdi. Mancava «È arrivata», il registro segnava 3 mo invece di 6 e al ritorno sul Tesoro sparivano gli avvisi di rifiuto e mancata conferma. `GMTreasurePanel.tsx` e `treasure.ts` conservano la consegna nella chiave esistente del Tesoro con quote, id, destinatari, campi, modalità e livello. Una quota già in sospeso richiama l'intera consegna e lo segnala prima del clic. La conferma manuale usa la stessa voce di registro e libera gli stessi id della conferma del server. I testi di Tesoro e invito sono in `it.ts` ed `en.ts`.
- Giro di critica, stesso file. «Mantiene le quote tornando alla linguetta anche con lo spazio locale esaurito» era rosso, poi verde con `sessionStorageSlot`. Rosso anche il controllo aggiunto a «Dai le monete avverte che riprova» sul totale prima del clic, 3 mo invece di 6. L'anteprima ora calcola le quote sui destinatari originali. Già verdi la ricarica seguita da ritentativo rifiutato e conferma manuale di 7 mo al livello 3 e l'invito aperto dal GM.

### Lettori e permessi
Altri lettori controllati: `GMSessionManager`, `GMSessionPage`, `SharedInitiativeTable`, `SessionPanel`, `SheetInitiativePanel`, `MobileInitiativePanel`, `GMMonstersPage` e `gmFollowTurn`. La riga corrente resta vuota e non c'è un mostro da seguire. `TurnControls` legge `running`. `turnEffects` riconosce la fine dell'incontro da `initiativeClearedAt`. `sendTacticSignal` e `TacticSignalNotices` usano la stessa chiave di round e turno anche durante la pausa. Per il Tesoro, `SessionQueue`, `sessionGiftDelivery` e `sessionGift` deduplicano tramite gli id. Aggiornata la sezione 2.10 di MAPPA-APP.

Lettura di `firestore.rules`, senza modifiche e senza Firebase reale.
- Con GM, transazione di rimozione sulla sessione con `updatedAt` del server e scritture private `gmState/monsterSkills` e `monsterStats` consentite al GM. La cancellazione del membro e la pulizia dei suoi campi restano del GM. Anche la pulizia dei tre registri e il salvataggio dei totali sono solo del GM, che può leggere i membri.
- Senza GM, la rimozione scrive solo `monsters`, eventualmente `currentTurn` e `updatedAt`. Il passaggio scrive turno e round, lo svuotamento usa i campi condivisi ammessi e `order/manual`. Nessun accesso a `gmState` né scrittura dei totali conservati.
- Monete del GM, stesse creazioni per membri esistenti e stessi aggiornamenti delle sole date nel ritentativo. Conferma manuale e avviso invito non scrivono sul server. Invariato l'invio della vendita tra membri.

### Checklist
1. Sì, osservati i difetti dai pulsanti prima della correzione.
2. Sì, quattro chiavi nuove e una rivista in entrambe le lingue, DOM in italiano.
3. Sì, nessuna etichetta inglese introdotta in italiano.
4. Non applicabile, nessun rilevatore di talenti.
5. Non applicabile, nessuna soglia del personaggio.
6. Non applicabile, pannello situazionale invariato.
7. Non applicabile, nessuna scrittura nell'inventario.
8. Sì, ordine e stato del turno condivisi, verifiche visive indicate sotto.
9. Sì, una sola riduzione della durata e stessi id al ritentativo.
10. Sì, confronto del diff e dei risultati.
11. Non applicabile, nessuna nuova regola di gioco.
12. Sì, quota esaurita, ricarica, rifiuto dopo risposta persa, anteprima e invito al GM.
13. Non applicabile, nessuna estensione a oggetti.
14. Test dei percorsi di sessione, dei pannelli, del Tesoro e delle funzioni di turno. Limiti sotto.
15. Sì, lettori elencati sopra.
16. Sì, registro per id della consegna e chiave locale per codice della sessione.

### Da ricontrollare nel browser
Nessun CSS modificato. Letta CSS-MAPPA, riusati i pulsanti del Tesoro e `gm-card-desc` della sessione. A 1440 e 375 px, con rete finta e il personaggio `A-guerriero-rune-incorporate-L5.json` disponibile sul dispositivo.
- Giocatore collegato ad ABCD1234, aprire `/join?code=ff001122`. Verificare che l'avviso con FF001122 sia leggibile sopra la pagina, premere «Disconnetti», controllare FF001122 nel campo senza ingresso automatico.
- GM con due membri online e risposta persa simulata sulla transazione. «Tesoro», 3 MO a testa, «Dai le monete», «Sessione», «Tesoro». Togliere una spunta. Verificare che i nomi, «Totale: 6 mo», «Riprova» ed «È arrivata» siano leggibili. Premere «È arrivata» e verificare 6 mo nel riepilogo.

### Limiti
Solo rete finta, nessun browser o emulatore, suite completa, build, audit, CI o `tsc -b`. Il simulatore riproduce una tabella non ancora aggiornata, non i tentativi automatici di Firestore per conflitti tra transazioni. La rimozione transazionale di un mostro richiede connessione. Se lo spazio locale è esaurito, la copia in memoria della consegna dura fino alla chiusura o ricarica della pagina. Nessun recupero delle quote di vecchie versioni che salvavano soltanto gli id.

`test:guardie` non eseguito, nessuna PR. `check:delegato` imposta tre fork e il controllo completo dei tipi. Eseguiti separatamente controlli mirati con massimo due fork. Non eseguito `GearSellSection.divisa.dom.test.tsx` della vendita, manca `fast-check` in questo worktree. Provato il vicino `GearSellSection.rete.dom.test.tsx`. Nessun commit, push o PR.

## Terzo giro

### Test visti rossi prima del fix
- `CharacterSheetPage.iniziativa.dom.test.tsx` › «il posto del turno tolto». Rossi il rinforzo a 25, Valeros a 25, il pareggio di Kyra, la scrittura in coda, l'attesa, l'avviso immediato e la fascia di salute. Già verdi il rinforzo a 14 e quello a 17, Kyra a 10 e la seconda rimozione senza spostamenti.
- Rosso anche «una seconda rimozione lascia il posto a 17». Adeguata l'attesa precedente alla decisione A. Tolti Orco e Goblin, con Valeros salito a 25 e Kyra a 20, entrambi precedono il posto vuoto, quindi Valeros apre il round 2. Senza spostamento tocca a Valeros nel round 1 in entrambi gli ordini di rimozione.
- `GMSessionPage.tavolo.dom.test.tsx` › «Tesoro tra rimozioni, linguette e schede». Otto rossi, poi verdi. Riprova falliva con Kyra rimossa e mostrava 6 mo. Senza più membri non si poteva scartare. L'invio da 5 mo cancellava il precedente da 3 e l'evento storage non aggiornava il pannello. Merisiel restava esclusa. Le tre scelte mancavano con gli id vecchi. Il controllo sul membro disconnesso era già verde.

### Tavolo
`gmSessionLogic.ts` conserva solo id e campi pubblici dell'ordinamento. Al passaggio ricostruisce la posizione con le due funzioni dell'ordine normale. Le frecce scambiano le righe visibili conservando il posto vuoto. `gmSession.ts` attende le scritture pendenti prima della transazione, fuori dalla coda delle modifiche alla tabella. `SessionPanel` disabilita il pulsante della singola riga fino alla risposta.

Giro di critica. Se l'Orco non ha PF, il bestiario può inizializzare la tabella prima della rimozione. Il primo tentativo di calcolare la fascia solo dai PF pubblici non copriva questo percorso. Riprovati entrambi i casi senza correzione, rossi. Ora con salute visibile la transazione unisce i PF privati e applica `withHealthBands` prima di separare i dati. Con 3 PF su 12 al giocatore arriva «Quasi a terra». Verificata anche la correzione a 16 dell'iniziativa dell'Orco subito dopo il passaggio senza rete.

### Tesoro
`GMSessionManager` passa a `GMTreasurePanel` anche l'elenco completo dei membri. Si riprovano le quote dei membri rimasti, compresi i disconnessi, con gli id di prima. Chi è uscito è indicato per nome. Se sono usciti tutti, «Riprova» è disabilitato. «È arrivata» registra la consegna originale. «Non è arrivata» chiede conferma e scarta senza registrare. La chiusura libera gli id e torna a tutti i connessi. Sei chiavi nuove per lingua in `it.ts` ed `en.ts`, inclusa l'attesa della rimozione.

`treasure.ts` aggiorna consegna e id insieme rileggendo ogni volta la chiave della sessione. Il pannello segue anche gli eventi `storage` del registro e delle consegne. Per gli id vecchi manca il raggruppamento originale. Si riuniscono quote uguali fino a 15 persone, i nomi si ricavano dai membri, in assenza del nome si usa il testo per un PG senza nome. Si usa il livello scelto alla conferma o al primo ritentativo. Gli id degli oggetti rimangono intatti.

Giro di critica. Verdi anche le due prove aggiuntive sulla divisione di 3 mo (restano 150 mr a Valeros) e sulla risposta tardiva di 5 mo dopo una scrittura di un'altra scheda. Scartare la consegna da 3 mo lascia 10 mo registrate.

### Lettori e permessi
Altri lettori controllati: `GMSessionPage`, `GMSessionManager`, `SharedInitiativeTable`, `SessionPanel`, `SheetInitiativePanel`, `MobileInitiativePanel`, `useTurnEffects`, `gmFollowTurn`, `SessionQueue`, `sessionGiftDelivery` e `sessionGift`. Aggiornata MAPPA-APP 2.10.

Letto `firestore.rules`. Il documento della sessione accetta il posto in `currentTurn`. Senza GM il membro modifica solo i campi condivisi già ammessi, con `updatedAt` del server. L'ordine manuale resta la lista `ids` in `order/manual` per entrambi i ruoli. Con GM restano privati `gmState/monsterSkills` e `gmState/monsterStats`, solo il GM rimuove giocatori e distribuisce il Tesoro. Regali `coin_<id>` per membri esistenti, al rinvio cambiano solo le date. Le due risposte manuali scrivono solo sul dispositivo. Vendita tra membri invariata.

### Checklist
1. Sì, rosso e verde per ogni difetto. Controlli aggiuntivi distinti sopra.
2. Sì, chiavi EN e IT, DOM in italiano.
3. Sì, nessun identificatore mostrato al posto del nome.
4. Non applicabile, nessun talento o oggetto da riconoscere.
5. Non applicabile, nessuna soglia del PG.
6. Non applicabile, pannello situazionale invariato.
7. Non applicabile, nessuna scrittura di inventario.
8. Sì, ordine condiviso fra scheda, pagina e mobile. Controllo visivo sotto.
9. Sì, stessi id al ritentativo e una sola voce per consegna.
10. Sì, verificati diff e risultati dei comandi.
11. Non applicabile, comportamento del tavolo deciso nel brief, nessuna nuova regola di gioco.
12. Sì, due percorsi dei PF, turno offline, quote divise e risposta tardiva.
13. Non applicabile, nessuna estensione a oggetti.
14. Test mirati e vicini, limiti sotto.
15. Sì, lettori elencati sopra.
16. Sì, deposito condiviso fra schede, dati preesistenti e id degli oggetti.

### Da ricontrollare nel browser
Letta CSS-MAPPA. Nessun CSS nuovo, usati i pulsanti esistenti della pagina di sessione. A 1440 e 375 px, con rete finta e fixture `A-guerriero-rune-incorporate-L5.json` disponibile.
- GM in ABCD1234 con Valeros e Kyra. «Tesoro», 3 MO a testa, simulare perdita della rete prima della consegna e premere «Dai le monete». Tornata la rete, «Sessione», «Rimuovi dalla sessione: Kyra», «Rimuovi», «Tesoro». Verificare che «Non più al tavolo: Kyra» e i tre pulsanti siano leggibili. «Non è arrivata», «Annulla», «Riprova». Attesi 3 mo nel riepilogo.
- GM con Orco 17 in iniziativa, aprire la riga, simulare risposta ritardata, premere «Rimuovi: Orco». Verificare «Rimozione in corso…» leggibile e pulsante disabilitato fino alla risposta.

### Esito e comandi
Corretti A–H sul ramo `claude/codex-z2tav`, base `a84037658`. Aggiunte 24 prove DOM in fondo ai due file esistenti. Nessun commit, push o PR.
- Vitest mirato con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` e `--poolOptions.forks.singleFork` sui vicini. 66 file verdi in 173,99 s, 4.359 prove superate e 32 saltate da qaFixtures.
- Stessi limiti, configurazione isolata per gmSessionCoinGifts, gmSessionDeleted e gmSessionRemoved. 41 prove superate in 28,79 s.
- `tsc -p` mirato sui 14 file TS/TSX, configurazione temporanea estesa da tsconfig.json con le dichiarazioni dell'app e vite.config.ts, poi rimossa. ESLint sui 14 file e `git diff --check` verdi.

### Non verificato
Solo Firestore finto. Le due schede sono simulate riproducendo le scritture e gli eventi del browser, anche in ritardo. Non è una garanzia di atomicità tra due scritture simultanee di localStorage. Nessun browser, emulatore, Firebase reale, suite completa, build, audit, CI o `tsc -b` completo. Il test di vendita `GearSellSection.divisa.dom.test.tsx` richiede `fast-check`, assente in questo worktree. Verdi `GearSellSection.rete` e `GearSellSection.schede`.

`test:guardie` non eseguito, nessuna PR. `check:delegato` usa tre fork per i vicini, oltre il limite di due del brief. Eseguiti separatamente i controlli mirati inclusi qaFixtures e archetypeLabels. Nessuna decisione richiesta.

## Quarto giro

### Esito e comandi

Corretti i cinque casi e il posto del mostro con dati incompleti, B893–B898 (numeri assegnati all’unione, prima B871–B876). Ramo `claude/codex-z2tav`, nessun commit, push o PR. Aggiornata la sezione 2.10 di MAPPA-APP. File di codice e test elencati nelle sezioni sopra.

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent --poolOptions.forks.singleFork` sui 71 file dell’area sessione, iniziativa, turni, condizioni, doni e controlli vicini, inclusi `importCycles`, `bugRegistryAreas`, `archetypeLabels` e `qaFixtures`. Passati 4.441, saltati 32.
- Ultima verifica di `gmSession.test.ts` › «keeps a secret throw in the GM log only». Il controllo aggiunto sulla modalità di scrittura è stato rosso. Anche l’iniziativa segreta di gruppo deve conservare `keptSecret` se i dadi 3D correggono il risultato. Aggiunto `merge: true`, come per il tiro privato del singolo mostro, e verificato il codice di sessione prima di una modifica in coda. Ripetuti i due file DOM del brief e `gmSession.test.ts`, 200 passati, già compresi nei 4.441.
- Stesso comando con `--config vitest.isolated.config.ts` su `gameDataModuleScan`, `gmSessionDeleted`, `gmSessionRemoved` e `gmSessionCoinGifts`. Altri 43 passati.
- `node node_modules/typescript/bin/tsc -p tsconfig.tavolo.tmp.json --pretty false` con configurazione derivata da quella del progetto, limitata ai 14 file TS/TSX, dichiarazioni e dipendenze. `node node_modules/eslint/bin/eslint.js` sui 14 file. Entrambi verdi. Rimossa la configurazione temporanea. `git diff --check` pulito.

### Test visti rossi prima del fix
- `GMSessionPage.tavolo.dom.test.tsx` › Iniziativa dalla pagina di accesso. Sei rossi, poi verdi. In `GMSessionPage` il pulsante usa `prepareStoredCharacter`, `statContext` e `useInitiativeRoll` sul PG del membro. Il personaggio mancante va prima sostituito. La scelta consumata viene salvata subito. La pagina è già lazy dentro GameDataGate. Il modificatore include Spaventato e Iniziativa Incredibile una volta sola. Furtività resta privata, il piano da 23 richiede conferma e la stabilizzazione da 16 lascia il tiro successivo a 17.
- `CharacterSheetPage.iniziativa.dom.test.tsx` › fine turno dalla scheda del GM. Entrambi i pulsanti lasciavano Spaventato 2 e mancava il promemoria, sia per Orco sia per Valeros. Nel posto vuoto dell'Orco preesistente compariva undefined.
- `GMSessionPage.tavolo.dom.test.tsx` › scritture del tavolo da due dispositivi. Rossi aggiunta, modifica e correzione di riga rimossa. Già verde la rimozione transazionale. Rossi anche i due casi «orologio del GM avanti di un minuto» e «Tieni segreto non pubblica neppure l’id del tiro».
- Giro di critica, nello stesso file. Rossi il Lupo modificato senza rete (al ritorno spariva l'Orco), il tiro futuro senza data di ricezione e la migrazione della vecchia scelta segreta. Poi verdi. Aggiunto anche un controllo di conservazione per il tiro vecchio ricevuto dopo le due pulizie. Per attivare «Pulisci tiri» serve un tiro già presente. La prima prova ometteva quello di Kyra.

### File e comportamento
- `useSessionTurns.tsx` condivide tra `SessionPanel` e `SheetInitiativePanel` il calcolo del passaggio, il calo e l'annullamento, la scelta della riga e il promemoria con i pulsanti dei danni persistenti. La scheda del GM usa i PF del bestiario quando mancano sulla riga. `gmSessionLogic.turnAfterRemoval` mette zero per Destrezza e posizione mancanti, conservando solo i dati pubblici.
- Differenze rimaste. La pagina del GM e la colonna del bestiario montano `GMSessionManager`. La pagina giocatore e il telefono senza GM montano `SharedInitiativeTable`. Entrambi usano SessionPanel. Con GM il telefono mostra la lista e consente di riordinarla, senza tasto di passaggio. Il riquadro flottante consente il passaggio solo al GM. «Turno precedente», la memoria del calo da 1 a zero e gli avvisi di ricarica sono del pannello completo. Entrambe le viste del GM scalano le ricariche dopo aver salvato il turno. Senza GM non ci sono PF privati, condizioni sulle righe dei giocatori o ricariche. Assegnare direttamente un turno e cambiare il numero del round restano correzioni manuali.
- `gmSession.editMonsters` applica la modifica in transazione anche se una lettura precedente è in ritardo. Identificativi stabili per tutte le copie e le ripetizioni. Una correzione non ricrea una riga cancellata. Una rimozione attende ancora il turno pendente fuori coda. La transazione del GM separa abilità, PF, CA, note e ricariche dalla tabella pubblica. Il membro senza GM modifica soltanto la tabella e il turno. L'ordine manuale e le iniziative dei singoli giocatori sono scritture indipendenti.
- Fuori linea si vedono subito aggiunte e modifiche. Restano in memoria finché la pagina rimane aperta e la sessione attiva. Al ritorno della rete si applicano allo stato corrente, salvo azzeramento dell'incontro. Un avviso IT/EN lo segnala. Il primo tentativo con una scadenza a 20 secondi faceva perdere la correzione durante il turno offline nella prova preesistente. Tolta la scadenza. Rimozione e pulizia dei tiri richiedono rete.
- `initiativeClearedAt` e `rollsClearedAt` ricevono il timbro del server. I lettori accettano anche millisecondi delle vecchie versioni. Il tiro conta dalla più vecchia fra ora del tiro e ricezione. Per il totale salvato conta al massimo la pulizia del registro. La prova con GM avanti riporta all'ora corretta solo i timestamp del server finto, che condivide l'orologio con il GM.
- `gmRolls/{id}.keptSecret` conserva la scelta del GM anche alla riapertura. Il GM che apre la sessione sposta le scelte preesistenti in transazione e rimuove gli id pubblici anche se il tiro è già stato eliminato. Fino alla migrazione gli id già pubblicati sono ancora leggibili. La pubblicazione volontaria della riga toglie la scelta.

### Regole e lettori
Player Core pp. 256, 435–436, 444–445. L'iniziativa usa la prova scelta con i suoi modificatori. A fine turno Spaventato cala di uno fino a sparire, si ritirano i danni persistenti e si verifica il recupero con prova semplice CD 15. Il GM decide se applicare i danni e rimuovere la voce. Restano le regole esistenti per aiuto, stessi tipi, valori e assenza di formula.

Frasi dei JSON verificate, senza modifiche alle regole dei talenti. Incredible Initiative «You gain a +2 circumstance bonus to initiative rolls.» Chronoskimmer Dedication «your initiative is equal to 10 + the modifier you would have used for initiative». Battle Planner «you can use the Warfare Lore result you previously rolled for your initiative roll». Frightened «the value of your frightened condition decreases by 1». Persistent Damage «you take it at the end of each of your turns as long as you have the condition».

Altri lettori controllati: `GMSessionPage`, `GMSessionManager`, `GMMonstersPage`, `SharedInitiativeTable`, `SessionPanel`, `MobileInitiativePanel`, `SheetInitiativePanel`, `useTurnEffects`, `gmRollSecrets`, `gmSessionMonsterRolls`, `gmGroupInitiative`, `SessionQueue`. Letto `firestore.rules`, invariato. Solo il GM può leggere e aggiornare gmRolls e gmState. I tiri dei membri usano rolls e rollSecrets col medesimo id. Senza GM la scrittura di svuotamento usa solo i campi condivisi ammessi, con updatedAt del server.

### Giro di critica e controlli sulle scritture

`gmSession.test.ts` › «omette i campi facoltativi assenti e rifiuta elenchi annidati prima della scrittura». In rosso passavano entrambe le forme. Ora `sessionFields` scarta i campi facoltativi assenti nelle mappe, rifiuta elementi undefined e liste direttamente dentro altre liste, conserva i valori speciali dell’SDK. Il posto del turno ha valori espliciti anche prima del controllo. Le liste di mappe con campi a loro volta lista restano valide.

Aggiornate le osservazioni dei test preesistenti. In `gmSession.test.ts` l’aggiornamento della tabella si osserva anche in transazione. In `gmSessionDeleted.test.ts` la scrittura pendente è uno svuotamento, l’aggiunta ora è transazionale e non mette in coda un elenco sul server finto. Invariati i risultati richiesti per la riga e per la cancellazione.

### Checklist

1. Sì, rossi sopra. Le prove di conservazione sono distinte dai difetti.
2. Sì, avviso in `it.ts` e `en.ts`, testo italiano letto dal DOM.
3. Sì, nomi localizzati e stringhe dei pannelli esistenti.
4. Sì, Iniziativa Incredibile con slug e id Foundry. Nessun nuovo registro.
5. N.a., nessuna nuova soglia o modifica alle scelte di livello.
6. N.a., nessuna riga situazionale.
7. N.a., inventario invariato.
8. Sì per i percorsi condivisi e le prove DOM. Restano da vedere le due larghezze.
9. Sì, il tiro passa una sola volta da `useInitiativeRoll`, compresa la sostituzione del dado.
10. Sì, riscontro con diff, test, registro e conteggio delle righe.
11. Sì, manuale e descrizioni sopra. Le meccaniche sono quelle della scheda e del pannello già esistenti.
12. Sì, prove aggiuntive su orologi, assenza di rete, vecchi documenti e scritture.
13. N.a., nessuna estensione del catalogo.
14. Sì per i test mirati e vicini, limiti sotto.
15. Sì, lettori e differenze fra controlli sopra.
16. Sì, identificativi delle copie, riapertura, scelta consumata una volta, correzione di una riga cancellata e seconda scrittura da un altro dispositivo.

### Da ricontrollare nel browser

Nessun CSS toccato. Con rete finta e sessione ABCD1234, a 1440 e 375 px, aprire /join con `A-guerriero-rune-incorporate-L5.json`, controllare il tiro con Iniziativa Incredibile e la scelta dell’abilità. Passare il turno di un Orco con Spaventato 2 e danno persistente sia dalla scheda sia dalla pagina del GM. Controllare spazio per il promemoria e i suoi pulsanti. Senza GM aggiungere e correggere un Lupo fuori linea, far aggiungere un Orco all’altro giocatore e riconnettere. Verificare che l’avviso scompaia e restino entrambe le righe. Con GM controllare l’assenza di riferimenti al tiro segreto nella vista del giocatore.

### Non verificato

Solo rete finta. Le due letture in conflitto sono riprodotte con una risposta vecchia, l’altro autore durante la disconnessione con una nuova versione del documento. Il finto non simula i tentativi automatici dell’SDK in caso di contesa. In un tavolo con GM, le regole vietano a un giocatore di scrivere l’elenco dei mostri. Il tiro e l’aggiornamento della scheda del giocatore restano su documenti separati. Al tavolo senza GM entrambi i membri possono scrivere le righe. Le operazioni fuori linea non sopravvivono all’uscita o al ricaricamento. I due orologi di prova coprono gli anticipi e la coda indicati nel brief, non tutti i possibili scarti fra dispositivi.

Nessun browser, emulatore o Firebase reale. Nessuna suite completa, build, audit o `tsc -b` completo. Nessuna PR, quindi niente `test:guardie`. `check:delegato` imposta tre fork per i vicini e va oltre il limite di due. Controlli mirati eseguiti separatamente. Nessuna decisione richiesta.

### Candidato strumento

Nel server finto converrebbe rifiutare i campi undefined e le liste direttamente annidate come fa l’SDK, e permettere di interporre un’altra scrittura fra la lettura e il commit per provare le ripetizioni automatiche. File del finto lasciato invariato.

## Quinto giro

### Esito

Corretti i quattro casi su `claude/codex-z2tav`. Nessun commit, push o PR. Totale di 4.067 prove superate e 32 saltate nei 32 file mirati. Tutte le 14 prove DOM aggiunte sono verdi.

### Test visti rossi prima del fix

- `CharacterSheetPage.iniziativa.dom.test.tsx` › «frecce con un turno vuoto». La freccia giù dalla pagina GM e la freccia su dalla scheda e dal telefono davano Kyra 1, Valeros 1, Goblin 2. Ora Valeros 1, Goblin 2, Kyra 2. Già verde lo scambio sotto il posto.
- `GMSessionPage.tavolo.dom.test.tsx` › «Kyra rientra a zero prima del passaggio e il posto resta a 20». Dopo la rimozione e il nuovo accesso col codice, Orco, Goblin, Valeros e Kyra agivano tutti nel round 2. Ora agiscono nel round 1. Verdi le 18 prove mirate dei turni.
- Stesso file › «Tesoro, la spunta di Kyra … non conta per il nuovo invio». Con Kyra disconnessa arrivavano 300 mr solo a lei. Con Kyra rimossa l’anteprima dava zero e il pulsante restava spento. Ora `GMTreasurePanel.tsx` usa solo le spunte visibili anche per riconoscere una quota già promessa. Verdi 17 prove, compresi 300 mr a Valeros e 300 a Merisiel, con le tre scelte ancora disponibili per Kyra e «Riprova» disabilitato solo se rimossa.
- Stesso file › «Tesoro in due schede del GM». Quattro rossi iniziali. Dopo lo scarto altrove Valeros riceveva 300 mr e il registro dava zero. Mancava il messaggio anche con una registrazione manuale precedente. La seconda scheda offriva lo scarto durante l’invio. Verdi dopo il fix, compresa la riapertura delle scelte quando la prima scheda perde il lock.
- Giro di critica › «risposta senza Web Locks» e «Riprova avvisa anche una scheda già aperta sulle stesse quote». Rossi con la sola protezione Web Locks. Dopo due tentativi senza rete la terza scrittura era identica e il browser non avrebbe generato l’evento `storage`. Verdi dopo l’aggiunta di `sendingUntil`. La prova della scadenza senza Web Locks è un controllo aggiuntivo scritto dopo la correzione.

### File e comportamento

`gmSessionLogic.ts` distingue il posto dalla riga del giocatore rientrato. Per le frecce che lo attraversano, il posto segue entrambe le righe scambiate. Il turno resta vuoto fino al passaggio.

`GMTreasurePanel.tsx` e `treasure.ts` distinguono la conferma del server dalle scelte manuali. La conferma usa sempre il registro che deduplica per id. Il Web Lock esclusivo per sessione dura fino alla risposta e protegge anche i clic su scelte già aperte prima dell’avviso. La seconda scheda verifica il rilascio ogni mezzo secondo. In assenza di Web Locks l’invio rinnova ogni 20 secondi una scadenza di 90 secondi, così una chiusura non blocca il pannello per sempre. Messaggio `gm.treasure.sendingElsewhere` in `it.ts` ed `en.ts`. Aggiornata MAPPA-APP §2.10.

Altri lettori controllati: `GMSessionPage`, `GMSessionManager`, `SessionPanel`, `SharedInitiativeTable`, `useSessionTurns`, `SheetInitiativePanel`, `MobileInitiativePanel` e `PhoneSheet`. In `gmSession.ts` il posto resta in `currentTurn` e l’ordine manuale è una lista di stringhe. Il segnaposto `turn/<id>` non coincide con un id documento. Le regole ammettono la lista in `order/manual`. Per il Tesoro verificati `sendSessionCoinGiftsWithIds`, `sessionMemberStorage`, `sessionLocalKeys`, `appendTreasureLedger` e il riuso degli id dei doni.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --poolOptions.forks.singleFork --silent` su 29 file di sessione, turni, Tesoro, doni, vendita fra schede, `qaFixtures` e `archetypeLabels`. Passate 4.026 prove, 32 saltate, 170,56 s. Verdi tutte le 49 prove di CharacterSheetPage.iniziativa e le 80 di GMSessionPage.tavolo.
- Stesso comando con `--config vitest.isolated.config.ts` per i soli `gmSessionRemoved`, `gmSessionCoinGifts` e `gmSessionDeleted`. Passate 41 prove in 28,69 s.
- `node node_modules/typescript/bin/tsc -p tsconfig.tavolo.tmp.json --pretty false` sui sette file TS/TSX, dipendenze, dichiarazioni e vite.config.ts. Configurazione estesa da tsconfig.json e rimossa a fine prova. Nessun errore.
- `node node_modules/eslint/bin/eslint.js` sui sette file TS/TSX e `git diff --check` verdi.
- test:guardie: non eseguito, nessuna PR prevista. `check:delegato` imposta tre fork per i vicini e supera il limite del brief. Eseguiti separatamente i controlli mirati.

### Checklist

1. Sì, rossi sui quattro difetti e sui due casi del riesame. Controlli di conservazione indicati sopra.
2. Sì, chiave in entrambe le lingue e testo italiano nel DOM.
3. Sì, nessun id tecnico nel testo visibile.
4. N.a., nessun talento od oggetto identificato.
5. N.a., nessuna soglia di livello.
6. N.a., pannello situazionale invariato.
7. N.a., nessuna modifica all’inventario.
8. Sì per le prove DOM di pagina GM, scheda e telefono. Larghezze da controllare sotto.
9. Sì, una sola voce per id anche dopo conferma manuale altrove.
10. Sì, riscontro con diff e risultati.
11. N.a., decisioni del brief sull’interfaccia del tavolo e sulla persistenza locale.
12. Sì, ripetuti i tentativi e provato il caso senza Web Locks.
13. N.a., catalogo invariato.
14. Sì per i test mirati e vicini.
15. Sì, lettori elencati sopra.
16. Sì, rientro con lo stesso uid, id di consegna e spazio locale condiviso fra schede.

### Da ricontrollare nel browser

Nessun CSS modificato. Letta CSS-MAPPA. A 1440 e 375 px con rete finta, sessione ABCD1234 e fixture `A-guerriero-rune-incorporate-L5.json` per il giocatore.

- GM su /gm/session, Kyra 20, Orco 17, Goblin 15 e Valeros 12. Dare il turno a Kyra, passare e rimuovere Orco. Spostare Kyra giù o, sul telefono, aprire «Altro» → «Iniziativa» e spostare Goblin su. Al GM tre clic su «Passa al successivo» devono mostrare Valeros 1, Goblin 2 e Kyra 2.
- GM su /join con solo Valeros connesso. Aprire «Tesoro», scrivere 3 in MO e premere «Dai le monete» con risposta trattenuta dalla rete finta. Aprire «Tesoro» anche nella seconda scheda. Atteso «Invio in corso in un’altra scheda del browser. Attendi la conferma.» senza «Non è arrivata». Alla risposta il riepilogo indica 3 mo. Ripetere da registro vuoto chiudendo la prima scheda mentre attende. Nella seconda tornano «Riprova», «È arrivata» e «Non è arrivata».

### Non verificato

Solo rete finta e DOM simulato. Le due copie del pannello hanno memoria distinta e condividono storage e Web Locks simulati. La chiusura è simulata liberando i lock o avanzando l’orologio oltre la scadenza. Senza Web Locks il deposito locale non garantisce esclusione atomica fra clic simultanei e una scheda sospesa per oltre 90 s può smettere di rinnovare la scadenza. Nessun browser, emulatore, Firebase reale, suite completa, build, audit, CI o `tsc -b` completo.

### Decisioni richieste

Nessuna.

## Sesto giro

### Esito

Corretti i dieci casi sul ramo `claude/codex-z2tav` sopra 43c8209ec. Negli 82 file interessati, contando una volta sola le ripetizioni, 4.600 prove superate e 32 saltate. Tutte le 99 prove di `GMSessionPage.tavolo.dom.test.tsx` e le 49 di `CharacterSheetPage.iniziativa.dom.test.tsx` sono verdi.

### Test visti rossi prima del fix

`GMSessionPage.tavolo.dom.test.tsx` › «sesto giro», casi da 1 a 10. Dodici prove rosse sulla base 43c8209ec, incluse le varianti con e senza GM del caso 8 e i due orologi del caso 9. Mancavano Lupo 13, il calo di Spaventato e i danni alla riga appena creata. A 2/30 il giocatore leggeva «Illeso». Il proprio svuotamento scartava Orco e rimetteva in testa Kyra 20. Il lettore estratto da c61cc2541 vedeva ancora il tiro e un’altra fine incontro. Mancavano Orco 17 e Valeros 16 con orologio indietro.

### Orologi

I campi storici restano numeri. Solo il GM scrive i due timbri separati del server. Senza GM resta il limite dei dispositivi con orologi diversi, come per i documenti col solo numero. Nessuna modifica alle regole Firestore. `gmRollTime.ts` confronta la ricezione e lo svuotamento sul server. Oltre due minuti di ritardo conta l'ora di partenza. Finché il timbro è nullo esclude i risultati già confermati. Per l'iniziativa dei mostri dopo uno svuotamento, il timbro del tiro diventa leggibile solo dopo la scrittura del registro. La seconda transazione rilegge tiro e sessione prima di aggiornare la tabella. La coda dei tiri aspetta anche questo passaggio.

### Modifiche ai mostri

`gmSession.ts` conserva le operazioni in ordine e le mostra a tutti i pannelli locali. La coda dei mostri è indipendente da quella di «Svuota». L'operazione conserva il numero dell'incontro visibile alla partenza, compreso quello appena iniziato sul dispositivo. Ogni transazione rilegge lo stato corrente. Gli errori temporanei si ritentano con attesa crescente da 250 ms fino a 8 secondi. Il rifiuto resta nella vista anche dopo un altro aggiornamento. L'avviso di attesa compare dopo un secondo e resta fino allo svuotamento della coda. La richiesta di conferma alla chiusura vale fin da subito.

Sul tavolo aperto anche i PF seguono la riga in coda. Il GM salva le statistiche e l'eventuale cambio di fascia nella stessa transazione. Una ricevuta privata per pagina in `gmState/monsterSkills.statsEdits` impedisce il doppio danno dopo una risposta persa. La ricevuta si sostituisce a ogni modifica privata e si azzera a fine incontro. Senza un pannello in ascolto e nel recupero della modalità solo locale resta la scrittura privata preesistente. Se la conferma arriva dopo cinque secondi, il ricalcolo della fascia parte alla conferma effettiva.

Adeguate due prove di `CharacterSheetPage.iniziativa.dom.test.tsx` al requisito di vedere subito anche la rimozione. In precedenza una richiedeva che il mostro restasse in tabella finché il server non rispondeva, l'altra richiedeva un errore con rete assente. In `GMSessionPage.tavolo.dom.test.tsx` la vecchia prova fuori rete ora aspetta la soglia dell'avviso. Il test col GM avanti riporta all'ora corretta il nuovo campo server. `firestoreFintoTestUtils.ts` permette di tenere separata l'ora del server.

### Giro di critica

Altri due rossi, poi verdi. Osservando tutte le notifiche dei PF oltre al DOM si vedeva per un istante 30 dopo 25. Ora ogni ascoltatore conserva la correzione fino all'arrivo dello stato privato. Il tiro pubblico locale dell'Orco dopo uno svuotamento senza rete mancava fino al ritorno della rete. Anche questo tiro passa dalla vista locale. Durante il lavoro la prova dei due gruppi in `gmSession.test.ts` ha rilevato un ordine di letture che nel finto lasciava i lupi a zero. Ripristinato l'ordine e verificati 19, 19, 5.

Prove aggiuntive per rifiuto dei permessi e cambio incontro altrove. Sequenza a seme fisso 62026 su otto giri con due istanze del servizio GM, un'app montata e un secondo ascoltatore. Aggiunta, totale, danni, rimozione, cambio turno e azzeramento. Si confrontano le due viste e la tabella con un elenco atteso indipendente. Il finto riproduce sia la caduta prima del salvataggio sia la risposta persa dopo il salvataggio.

Altri lettori controllati: `GMSessionManager`, `GMSessionPage`, `SheetInitiativePanel`, `MobileInitiativePanel`, `SharedInitiativeTable`, `GMMonstersPage`, `SessionPanel`, `useSessionTurns`, `useTurnEffects`, `turnEffects`, `gmSessionLogic`, `gmSessionMonsterRolls`, `gmGroupInitiative`, `gmRollSecrets`, `gmCombatantStats`, `SessionQueue`. Aggiornata MAPPA-APP §2.10.

Il controllo della risposta persa include una cura da 2 PF sull'altro dispositivo fra la scrittura di 25/30 e il secondo tentativo. Attesi 27/30 anche alla riapertura. La prova sulla protezione era già verde prima di estendere la transazione alle righe confermate, perché anche il solo aggiornamento della fascia risultava in attesa. Rafforzata con il controllo della scrittura privata nella transazione. Aggiunta come verifica di conservazione la sequenza `deadline-exceeded`, `aborted`, successo. Nell'ultima revisione è stato rosso «il rifiuto non blocca la salute delle nuove creature». Mancava «Illeso» dopo un rifiuto e un tiro pubblico. `GMSessionManager` ricorda per quali righe ha chiesto i valori iniziali, così evita sia il ciclo dei tentativi sia il blocco dei nuovi arrivati.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --poolOptions.forks.singleFork --silent` su 78 file di sessione, iniziativa, turni, condizioni, doni, Tesoro e controlli vicini. 4.555 superati in 186,41 s. I 32 saltati sono in `qaFixtures.test.ts`. Verdi `archetypeLabels` e `importCycles`.
- Stessi limiti con `--config vitest.isolated.config.ts` per `gmSessionDeleted`, `gmSessionRemoved`, `gmSessionCoinGifts` e `gameDataModuleScan`. 43 superati in 41,65 s.
- Ultimo giro dopo le due prove aggiuntive e la correzione della salute dopo un rifiuto. Ripetuti i due file DOM del tavolo e della scheda, `gmSession.test.ts` e i due file di `GMSessionManager`. 241 superati in 125,89 s, inclusi i due nuovi. Nel codice, la verifica sul valore precedente fa sì che una notifica di soli metadati non basti per togliere la vista confermata e che una modifica successiva dei PF fatta da un altro GM non resti coperta dalla precedente.
- `node node_modules/typescript/bin/tsc -p tsconfig.tavolo.tmp.json --pretty false` sui 15 file TS/TSX, dipendenze, dichiarazioni e vite.config.ts. Configurazione derivata da tsconfig.json e rimossa al termine. `node node_modules/eslint/bin/eslint.js` sugli stessi 15 file. Entrambi verdi anche dopo l'ultima modifica. `git diff --check` pulito.
- test:guardie: non eseguito, nessuna PR prevista. `check:delegato` imposta tre fork sui test vicini. Eseguiti separatamente i controlli mirati nel limite del brief.

### Checklist

1. Sì, dodici prove rosse sui dieci casi e altre tre durante la revisione. Prove aggiuntive distinte sopra.
2. Sì, attesa e rifiuto in `it.ts` e `en.ts`, testo italiano verificato nel DOM.
3. Sì, nessun codice di errore esposto in pagina.
4. N.a., nessun rilevatore di talenti.
5. N.a., nessuna soglia di livello.
6. N.a., nessuna riga situazionale.
7. N.a., inventario invariato.
8. Sì per i percorsi comuni a desktop e telefono. Larghezze da controllare sotto.
9. Sì, identificatori stabili, calo a fine turno, PF osservati anche fra le notifiche e ricevuta privata.
10. Sì, controllo dei risultati sul diff e nel DOM.
11. N.a., sincronizzazione di regole già presenti, nessuna nuova regola di gioco.
12. Sì, esiti del giro di critica sopra.
13. N.a., nessuna estensione del catalogo.
14. Sì, test pertinenti e vicini, limiti sopra.
15. Sì, lettori elencati sopra.
16. Sì, concorrenza fra dispositivi, tentativi ripetuti e compatibilità con i vecchi lettori.

### Da ricontrollare nel browser

Letta CSS-MAPPA, nessun CSS modificato. A 1440 e 375 px in /join, rete finta e sessione ABCD1234 senza GM con `A-guerriero-rune-incorporate-L5.json`, trattenere la risposta a «Aggiungi mostro» per Lupo 13. Attesi subito Lupo 13 e dopo un secondo «Modifiche ai mostri in attesa di conferma». Ricaricare e annullare la chiusura alla richiesta del browser. Alla conferma della rete l'avviso sparisce e resta un solo Lupo 13. Ripetere con risposta negata e poi aggiungere Gatto 13. Deve rimanere leggibile «Il server ha rifiutato una modifica ai mostri».

### Non verificato

Solo DOM simulato e rete finta. Le due istanze GM hanno code separate e condividono l'account e lo stato di rete del finto. Il finto non riproduce le ripetizioni automatiche dell'SDK per contesa né l'effettiva finestra nativa del browser. La coda delle modifiche vive nella pagina e si perde se si conferma la chiusura. Nessun browser, emulatore, Firebase reale, suite completa, build, audit, CI o `tsc -b` completo.

### Decisioni richieste

Nessuna. Ramo `claude/codex-z2tav`, nessun commit, push o PR.

## Settimo giro

### Esito

Corretti i cinque difetti. Nei 64 file mirati, 4.471 prove superate e 32 saltate. I 25 casi aggiunti al file del tavolo sono verdi. Il giro di critica ha trovato e corretto anche il salto del rinforzo a 16.

### Turno in sospeso

Su `claude/codex-z2tav`, base 70adb0416. In `gmSessionLogic.ts` le frecce salvano soltanto le righe visibili. `gmSession.ts` ignora i vecchi `turn/<id>`, che spariscono al primo salvataggio dell'ordine. `currentTurn` conserva i campi pubblici precedenti con due liste facoltative di id. Le rimozioni successive tolgono l'id da entrambe, anche nella vista locale in attesa di conferma. Un turno esplicito, un passaggio o lo svuotamento sostituisce l'oggetto.

La sola lista di chi ha agito non basta. Con l'ordine Kyra, Orco, Valeros, Goblin, Kyra rimossa e rientrata a 0 torna in cima grazie all'id ancora nell'ordine. Nessuno ha agito e anche il confronto dei punteggi darebbe subito Kyra. In ordine manuale cerchiamo quindi dopo l'ultimo di `actedIds` la prima riga superstite di `waitingIds`. Una nuova riga inserita davanti a quella aspetta il round dopo. Se non resta nessuno in attesa dopo chi ha agito, si riparte subito dopo quest'ultimo. Senza riferimenti vale il posto per punteggio e spareggi. Con ordine automatico si usano sempre i punteggi, anche dopo una correzione a mano di un totale (Kyra da 20 a 10, Orco tolto a 17). Nei documenti senza elenchi si recuperano gli eventuali predecessori dall'id nudo nell'ordine manuale.

Altri lettori controllati: `GMSessionManager`, `GMSessionPage`, `SheetInitiativePanel`, `MobileInitiativePanel` usano la freccia semplificata. Verificati `SharedInitiativeTable`, `SessionPanel`, `useSessionTurns` e `useTurnEffects`. Le regole Firestore alle righe 51 e 148–151 ammettono anche senza GM il campo esistente `currentTurn` senza vincoli interni e l'ordine di sole stringhe. Nessuna modifica alle regole.

### Test visti rossi prima del fix

- `GMSessionPage.tavolo.dom.test.tsx` › «settimo giro, turno in sospeso». Sulla base Orco 1 al posto di Orco 2, Kyra 1 al posto di Orco 1, Kyra 2 al posto di Goblin 1 con entrambe le versioni e i due ruoli. Rosso anche il vecchio segnaposto. Il modello indipendente con seme 72026 dava subito Kyra al posto di Orco. Dopo la prima correzione ancora rosse le quattro prove di rientro in testa e in mezzo a 0 o col totale originario. Verdi tutte le 46 prove mirate dopo la seconda, incluse le prove di conservazione con più rimozioni e Kyra che scende sotto Goblin.
- `CharacterSheetPage.iniziativa.dom.test.tsx` › «a parità col mostro». Estesa l'uguaglianza esatta al campo `actedIds` dei soli id pubblici previsti dal nuovo formato, mantenendo il controllo sui dati privati. Rosso sulla base.
- Giro di critica › «il rinforzo a 16 resta dalla sua parte anche dopo una freccia più sotto». Con Orco tolto a 17 e Lupo a 16 prima di Goblin, lo scambio di Goblin con Valeros spostava Lupo al round 2. La correzione limita `waitingIds` alle rimozioni di righe già nell'ordine manuale. Se la prima freccia segue la rimozione, dopo l'ultima riga che ha agito si confrontano i punteggi e gli spareggi col posto vuoto. Già verdi il controllo a 18, l'assegnazione manuale e lo svuotamento.
- `GMSessionPage.tavolo.dom.test.tsx` › «Tesoro in due schede del GM». Rossi gli arrivi con e senza lock, le bozze da 5 mo per Valeros e 3 mo per Kyra, il clic e l'attesa nell'altra scheda con `request` rifiutata. Già verdi il rifiuto della consegna e la chiusura della scheda. Poi 54 verdi nel filtro sul Tesoro.

### Tesoro

In `GMTreasurePanel.tsx` la seconda scheda abbina la consegna al registro per id. Il mittente scrive il registro prima di chiudere la consegna. L'altra scheda rilegge entrambi a ogni notifica pertinente e può recuperare da `oldValue` la consegna già sparita. Solo la bozza con lo stesso valore in rame, modo e destinatari viene svuotata alla conferma. Il rifiuto conserva i campi per riprovare. Riutilizzati i testi bilingui esistenti.

Se la richiesta del Web Lock fallisce prima di entrare nel lavoro si usa la scadenza, rinnovata ogni 20 s. In `treasure.ts` il campo `leaseOnly` permette di rispettarla anche da una pagina in cui Web Locks funziona. Un lock occupato non fa partire un secondo invio. Altri lettori controllati: `GMSessionManager`, `sendSessionCoinGiftsWithIds`, `sessionMemberStorage`, `updateCoinDelivery`, `loadTreasureLedger` e `appendTreasureLedger`. Aggiornata MAPPA-APP §2.10.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --poolOptions.forks.singleFork --silent` su 61 file di sessione, iniziativa, turni, condizioni, Tesoro, doni, vendite, storage e controlli vicini. In 202,05 s passati 4.395 test in 60 file, compresi i 124 del tavolo e i 49 della scheda. Saltati 32 in `qaFixtures`. Verdi anche `archetypeLabels` e `importCycles`. Raccolta interrotta per il solo `GearSellSection.divisa.dom.test.tsx` perché manca `fast-check` nei moduli di questo worktree.
- Stessi limiti con `--config vitest.isolated.config.ts` su `gmSessionDeleted`, `gmSessionCoinGifts` e `gmSessionRemoved`. Passate 41 prove in 21,97 s.
- Ripetuto il solo `GearSellSection.divisa.dom.test.tsx` con gli stessi limiti e `--config vitest.tavolo.tmp.ts`. Verdi le 35 prove in 65,42 s. La configurazione ha usato in sola lettura `fast-check` 5.0.1 e `pure-rand` 8.4.2 installati nel worktree vicino `doppio-6-codex`, le versioni del lockfile. Nessuna installazione.
- `node node_modules/typescript/bin/tsc -p tsconfig.tavolo.tmp.json --pretty false` sugli 11 file TS/TSX, dipendenze, dichiarazioni e vite.config.ts. Configurazione temporanea estesa da tsconfig.json. Nessun errore. Verdi `node node_modules/eslint/bin/eslint.js` sugli stessi file e `git diff --check`. Rimosse entrambe le configurazioni temporanee.
- test:guardie: non eseguito, nessuna PR prevista. `check:delegato` usa tre fork sui vicini e il controllo completo dei tipi. Eseguiti separatamente i controlli mirati nel limite del brief.

### Checklist

1. Sì, rossi sui cinque difetti. Prove di conservazione indicate sopra.
2. Sì, conferma ed errore già in entrambe le lingue, verificati nel DOM italiano.
3. Sì, nessun id tecnico nuovo nell'interfaccia.
4. N.a., nessun rilevatore di talenti.
5. N.a., nessuna soglia di livello.
6. N.a., nessun effetto situazionale.
7. N.a., inventario invariato.
8. Sì, frecce di pagina GM, scheda e telefono. Larghezze da controllare sotto.
9. Sì, controllati il giro dei turni, gli id delle consegne e il registro.
10. Sì, riscontro con diff e risultati dei test.
11. N.a., gestione del turno vuoto e sincronizzazione fra schede definite dal brief.
12. Sì, provati i rinforzi prima delle frecce e il rientro di Kyra in posizioni diverse.
13. N.a., dati di gioco invariati.
14. Sì, file mirati e vicini elencati per area nei comandi.
15. Sì, lettori indicati sopra.
16. Sì, stesso uid riutilizzato, vecchi documenti e storage condiviso con registrazione per id.

### Da ricontrollare nel browser

Nessun CSS modificato. Letta CSS-MAPPA. A 1440 e 375 px, sessione ABCD1234 con rete finta e due giocatori Valeros e Kyra dalla fixture `A-guerriero-rune-incorporate-L5.json`.

- GM su /join, Kyra 20, Orco 17, Goblin 15 e Valeros 12. Dare il turno a Kyra, spostare Valeros su e rimuovere Kyra. Farla rientrare dal suo /join col codice. Spostare Goblin su. Quattro clic su «Passa al successivo» devono mostrare Orco 1, Goblin 1, Valeros 1, Kyra 2.
- GM su /join, «Tesoro», deselezionare Kyra, scrivere 3 in MO e premere «Dai le monete» trattenendo la risposta. Aprire «Tesoro» anche nella seconda scheda del GM. Alla risposta attesi «Monete consegnate.», MO vuoto, pulsante spento e 3 mo nel registro. Ripetere da registro vuoto con la seconda scheda già aperta su «Dividi l'importo», 5 MO per il solo Valeros. Alla conferma restano 5 MO, la divisione e la sola spunta di Valeros.

### Non verificato

DOM simulato e rete finta. Per l'altra versione la prova sostituisce la funzione della freccia con lo scambio dei soli id visibili. Non è stato avviato un secondo eseguibile storico. Le schede del GM usano due copie del pannello e notifiche di storage simulate. Senza Web Locks la scadenza non garantisce esclusione atomica tra clic simultanei e una scheda sospesa per oltre 90 s può smettere di rinnovarla. Nessun browser, emulatore, Firebase reale, suite completa, build, audit, CI o `tsc -b` completo.

### Decisioni richieste

Nessuna. Nessun commit, push o PR.

## Ottavo giro

### Esito

Corretti i quattro difetti sul ramo `claude/codex-z2tav`, base a47d5cbfb. Nei 132 file mirati, contando una volta sola le ripetizioni, 5.164 prove superate e 32 saltate. Verdi le 150 del tavolo e le 49 della scheda.

### Test visti rossi prima del fix

`GMSessionPage.tavolo.dom.test.tsx` › «ottavo giro», 25 rossi sulla base, più `sessionRollPayload.test.ts` per i due numeri. Il primo tentativo non arrivava al confronto dei due client perché mancava un tiro da pulire. Aggiunto un tiro di Kyra, ripetute tutte le prove sulla base. Con le scritture estratte da `origin/main` (50f8cb198) restavano Valeros 16 in tabella o nel registro, anche dopo aver salvato il totale e anche sui tiri senza campi nuovi. Un timbro senza numero prevaleva sullo svuotamento. Orco 17 e Valeros 16 in coda tornavano dopo lo svuotamento. Con tre minuti di ritardo mancavano i risultati. Mancavano i due numeri anche nei gruppi, nei segreti e dopo lo svuotamento locale in attesa. Il vecchio segreto poteva rimettere Orco in tabella.

Le aspettative del sesto giro sul rifiuto sono superate dal brief. Un incontro cambiato altrove non è un rifiuto. Un aggiornamento del tavolo conserva il rifiuto vero, una modifica successiva riuscita lo chiude. Prima della correzione l’avviso compariva anche per i danni a una riga cancellata e mancava il pulsante di chiusura.

### File e comportamento

`gmRollTime.ts` ricorda per codice i due numeri visti dal dispositivo. Zero indica che non c’è ancora stato uno svuotamento. `useDiceRoller.tsx` li mette sul `DiceRoll` prima dell’attesa dei dadi. `gmGroupInitiative.ts` li copia su ciascun risultato. `gmSessionLogic.ts` li ammette nel documento e `gmSession.ts` li conserva in coda, anche ai ritentativi. I dadi già in attesa in una versione precedente conservano il formato originario. Il registro e l’incontro si confrontano separatamente nella stessa funzione `rollTimeAfterClear`. Per ordinare i risultati confermati dello stesso incontro si usa la ricezione del server.

«Pulisci tiri» conserva in `rolledPlayerInitiatives` il numero dell’incontro insieme a totale e data. Il registro appena pulito non decide se un’iniziativa sia ancora valida. Per i vecchi dati `readSession` accetta un timbro server solo se il numero associato corrisponde. Le transazioni dei mostri e dei gruppi controllano l’incontro anche per i tiri in coda, lasciando al registro il proprio criterio. «Svuota iniziativa» lascia leggibile il tiro segreto nel registro ma toglie la scelta di mostrarlo. Il controllo si ripete nella vista locale e in transazione per un clic arrivato in ritardo.

`appliesToTable` scarta senza errore le modifiche a un incontro finito e i danni senza destinatario. `MonsterEditNotice.tsx` riusa `gm.monsterEditPending`, `gm.monsterEditFailed` e `ui.close` in entrambe le lingue. La chiusura aggiorna tutte le viste locali del tavolo. Una scrittura confermata chiude l’avviso, un semplice aggiornamento o un’operazione senza scrittura lo conserva. Il chiamante riceve ancora l’errore originale, evitando il secondo avviso generico «Operazione fallita».

Altri lettori controllati: `GMSessionManager`, `GMSessionPage`, `SheetInitiativePanel`, `MobileInitiativePanel`, `SharedInitiativeTable`, `SessionPanel`, `useInitiativeRoll`, `useSessionTurns`, `useTurnEffects`, `gmSessionMonsterRolls`, `gmRollSecrets`, `gmRollsLog`, `rollPublishing`, `SessionQueue` e `sessionLazy`. Aggiornati MAPPA-APP §2.10 e D7.

`firestore.rules` righe 123–128 e 178–182 ammette campi aggiuntivi su `rolls` e `gmRolls`. I campi di associazione sul documento di sessione li scrive solo il GM. Senza GM resta la lista della riga 51. Regole invariate.

### Giro di critica

Rosso «un nuovo tiro locale tre minuti indietro supera subito il totale salvato». Con Valeros 9 già salvato, il 16 del dispositivo lento compariva solo alla conferma. Ora `latestInitiatives` rispetta la posizione dei tiri locali in attesa in fondo al flusso ordinato per ricezione. Il confronto con la data del 9 non scarta più il 16. Già verdi le prove di conservazione «dadi 3D ripresi dopo la ricarica» e «il vecchio tiro usa il timbro associato anche se il GM è avanti». Nel controllo con due Orchi il secondo lancio numera le due righe «Orco 1» e «Orco 2», verificati entrambi i 17. Rosso anche il controllo dell’avviso generico duplicato.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --poolOptions.forks.singleFork --silent` con `--config vitest.tavolo.tmp.ts`. Verde su 127 file, 5.112 prove superate in 298,24 s e 32 saltate in `qaFixtures`. Inclusi tavolo, scheda, iniziativa, turni, condizioni, sessione, coda, finestra dei dadi, doni, Tesoro, vendite divise, `archetypeLabels` e `importCycles`. Come al settimo giro, per il test delle vendite il file temporaneo estende la configurazione principale e usa in sola lettura `fast-check` 5.0.1 dal worktree vicino `doppio-6-codex`. Manca in questo worktree. Nessuna installazione.
- Stessi limiti con `--config vitest.isolated.config.ts` per `gmSessionDeleted`, `gmSessionCoinGifts`, `gmSessionRemoved`, `useDiceRollerOutcome` e `gameDataModuleScan`. Verdi le 48 prove in 28,08 s.
- Dopo il primo giro di critica ripetuti i due file DOM del tavolo e della scheda, `gmSession`, `gmSessionLogic`, `gmSessionMonsterRolls`, `gmGroupInitiative` e `SheetInitiativePanel.closed`. Verdi 406 prove in 139,78 s, comprese le tre aggiuntive.
- Secondo giro di critica, rosso «sul telefono Chiudi non lascia il secondo avviso generico». Dopo «Chiudi» il telefono senza GM mostrava ancora «Operazione fallita». Anche `MobileInitiativePanel` riconosce ora l’errore già mostrato. Verdi i 29 casi del filtro «ottavo giro» e quattro prove del telefono in 44,60 s.
- `node node_modules/typescript/bin/tsc -p tsconfig.tavolo.tmp.json --pretty false` sui 15 file TS/TSX, dipendenze, dichiarazioni e vite.config.ts. Nessun errore. `node node_modules/eslint/bin/eslint.js` sui 15 file, nessun errore e un avviso Fast Refresh sull’esportazione di `useDiceRoller`. Stesso avviso verificato con ESLint sul file di HEAD via stdin. Rimosse le due configurazioni temporanee. `git diff --check` pulito.
- test:guardie: non eseguito, nessuna PR prevista. `check:delegato` eseguirebbe `tsc -b` completo e i vicini con tre fork. Controlli mirati eseguiti separatamente nei limiti del brief.

### Checklist

1. Sì, rossi sui quattro difetti. Prove aggiuntive distinte sopra.
2. Sì, riuso di testi bilingui e pulsante italiano premuto nel DOM.
3. Sì, nessun nuovo identificatore in pagina.
4. N.a., nessun rilevatore di talenti.
5. N.a., nessuna soglia di livello.
6. N.a., nessuna riga situazionale.
7. N.a., inventario invariato.
8. Sì, controllo condiviso sulle tre viste e lettura dei tiri sul telefono. Larghezze da controllare sotto.
9. Sì, verificati un solo avviso e un solo tiro al ripristino.
10. Sì, confronto con diff e risultati.
11. N.a., sincronizzazione definita dal brief, nessuna regola di gioco.
12. Sì, giro di critica sopra.
13. N.a., nessuna modifica al catalogo.
14. Sì, prove mirate e vicine nei comandi.
15. Sì, lettori elencati sopra.
16. Sì, coda, gruppi, ripristino dopo ricarica e convivenza dei due formati.

### Da ricontrollare nel browser

Letta CSS-MAPPA. Nessun CSS modificato, pulsante con le classi esistenti `btn btn-ghost`. A 1440 e 375 px, sessione ABCD1234 sulla rete finta, Valeros da `A-guerriero-rune-incorporate-L5.json` e Orco da 30 PF del tavolo di prova.

- GM su /join, «Aggiungi una creatura al combattimento», Orco, «Aggiungi» con la transazione negata. Atteso un solo avviso «Il server ha rifiutato una modifica ai mostri». Cambiare round, poi «Chiudi». Deve restare fino al clic. Ripetere senza GM su /join e nella tabella condivisa del telefono con «Nome mostro» Lupo e «Aggiungi mostro». Dopo il rifiuto aggiungere Gatto 13 con rete funzionante. Atteso solo Gatto 13 e nessun avviso.
- GM su /join, aggiungere Orco, assegnargli Spaventato 2 e dargli il turno. Dalla scheda desktop del GM aprire il pannello iniziativa e premere «Passa al successivo» negando la transazione che ridurrebbe Spaventato. Attesi Spaventato 2 e un solo avviso. Premere «Chiudi» e controllare che sparisca. Sul telefono senza GM, scheda di Valeros, «Altro» → «Iniziativa» → Lupo 13 → «Aggiungi mostro» con transazione negata. Premere «Chiudi». Non deve restare «Operazione fallita».

### Non verificato

App montata in DOM simulato. Il confronto con `origin/main` usa le scritture e i filtri storici sullo stesso archivio finto, senza avviare un secondo eseguibile. Per il registro si osserva la fase prima della cancellazione dei documenti, come in caso di cancellazione fallita. Il vecchio client continua a usare le proprie date. Prima della prima lettura del tavolo, in assenza di dati già osservati, i numeri iniziali sono zero. Nessun browser, emulatore, Firebase reale, suite completa, build, audit, CI o `tsc -b` completo.

### Decisioni richieste

Nessuna. Nessun commit, push o PR.

## Nono giro

### Esito

Correzioni nel worktree sul ramo `claude/codex-z2tav`, base d211538b6. Sommando una sola volta le ripetizioni, 5.099 prove superate e 35 saltate in 123 file, inclusi l’audit italiano e i test isolati mirati.

### Test visti rossi prima del fix

- `GMSessionPage.tavolo.dom.test.tsx` › «prima lettura in ritardo» su scheda e /join. Entrambi i numeri erano zero e mancava Valeros 16. «Tiro dopo lo svuotamento non ancora ricevuto» su /join e telefono, «prima conferma in ritardo» con Valeros 9 salvato e «secondo dispositivo del GM» con Orco 17 pubblico, segreto e nei due gruppi. Rossi anche i due casi dell’ottavo giro sul tiro in coda entro due minuti, aggiornati per la scelta del brief.
- Dopo il primo intervento tornava Orco 17 pubblico («2. Orco pubblico fuori rete prima di Svuota») e tornava disponibile «Aggiungi alla tabella» dopo la ricarica («il GM riprende il proprio segreto in coda», sia iniziativa sia registro). I tre casi erano verdi sulla base. Per confrontare il 16 del dispositivo lento con il 9 già salvato, aggiunto alla prova il timbro del server che consente di confrontare le date dopo la conferma.
- `testoIt.audit.test.ts` › «inventario», 1 fallita, 9 superate e 3 saltate in 196,21 s. Mancava solo `MonsterEditNotice.tsx`.

### File e comportamento

`gmRollTime.ts` distingue il tavolo sconosciuto (nessun numero) da quello mai svuotato (zero). A parità di numero il tiro conta anche con orologi discordi. A numero diverso o assente si usa il confronto della versione precedente. Il limite accettato è che **un tiro fatto senza rete prima dello svuotamento su un altro dispositivo e ricevuto entro due minuti può contare**. Oltre i due minuti decide la data del lancio. La prova del ripristino 3D usa uno svuotamento successivo al tiro anche nella data, perché i numeri 24 e 43, come millisecondi, erano precedenti al lancio.

`gmSessionLogic.ts` rispetta la posizione dei tiri in attesa anche senza numeri. `useDiceRoller.tsx` conserva lo stato di partenza anche alla correzione del grado. `gmSession.ts` attende la ricezione del server anche per il numero superato di un mostro o gruppo. Per il proprio utente e codice annota nella coda quale svuotamento ha trovato il tiro in attesa. `clearedBySender` accompagna la scrittura anche alla ripresa e distingue registro e incontro. Le regole di `rolls` e `gmRolls` accettano questi metadati. Nessun nuovo campo sul documento del tavolo.

In `src/audit/testoItComponenti.ts` due montaggi separati verificano il testo italiano di attesa e rifiuto nei rispettivi paragrafi.

Altri lettori controllati: `GMSessionManager`, `GMSessionPage`, `SheetInitiativePanel`, `MobileInitiativePanel`, `SharedInitiativeTable`, `SessionPanel`, `gmGroupInitiative`, `gmSessionMonsterRolls`, `gmRollSecrets`, `gmRollsLog`, `useInitiativeRoll`, `SessionQueue`, `sessionLazy` e `rollPublishing`.

### Giro di critica

- Con la rete finta una notifica trattenuta raggiungeva anche un ascolto già chiuso. Questo lasciava in memoria una vista vecchia e rompeva 12 prove senza GM. La simulazione ora rispetta la disiscrizione. Verdi tutte le 164 prove del tavolo in 113,72 s dopo la correzione.
- Controlli di conservazione aggiunti a correzione già fatta, verdi alla prima esecuzione. A 120.000 ms il tiro precedente arrivato tardi conta, a 120.001 ms resta escluso da entrambe le viste. Due Orchi 17 nella stessa coda separati da «Svuota» restano nel registro e solo il secondo id è in tabella.
- Rosso `GMSessionPage.tavolo.dom.test.tsx` › «senza GM il proprio tiro in attesa resta escluso anche se si corregge l’orologio prima di Svuota». Il 16 restava sia al giocatore fuori rete sia a Kyra alla riconnessione. La scrittura era già nella coda dell’SDK, quindi il giocatore aggiorna anche quel documento prima di svuotare, senza cambiare la ricezione del tiro. La coda viene fotografata alla richiesta di pulizia, prima delle letture asincrone. Una correzione con lo stesso id conserva l’annotazione.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent`, anche con `--poolOptions.forks.singleFork` per i gruppi di file. Prima filtri «nono giro» e «ottavo giro», poi file interi.
- Con `--config vitest.audit.config.ts` solo `src/audit/testoIt.audit.test.ts`, 10 superate e 3 saltate in 168,58 s. L’inventario prodotto contiene entrambe le varianti «attesa» e «rifiuto».
- Con `--config vitest.isolated.config.ts` solo `gmSessionDeleted`, `gmSessionCoinGifts`, `gmSessionRemoved`, `useDiceRollerOutcome` e `gameDataModuleScan`. 48 superate in 32,23 s.
- 110 file vicini, 4.605 prove superate e 32 saltate in `qaFixtures` in 163,34 s. Inclusi pannelli, iniziativa, turni, condizioni dei combattenti, sessione, coda, finestra dei dadi, tiri dei mostri, ripristino 3D e `importCycles`.
- Ultimo giro dopo la correzione senza GM, 453 prove superate in 147,06 s. Tavolo (165), scheda (49), `gmSession`, `gmSessionLogic`, `gmSessionMonsterRolls`, `gmGroupInitiative`, `sessionRollPayload` e tre file ripetuti dai vicini (`gmSessionStorageQuota`, `gmSessionClosedRolls`, `gmSessionClosedWatch`, 17 prove).
- `node node_modules/typescript/bin/tsc -p tsconfig.tavolo.tmp.json --pretty false` sui sei file TS/TSX, dipendenze, dichiarazioni e configurazione Vite. Nessun errore nei sei file. Includendo l’inventario, escluso dal progetto normale, risultano TS2769 in `src/audit/testoItHarness.ts:324` (prop children) e TS7016 in `src/audit/testoItLib.ts:13` (dichiarazione di lingua-regole.mjs). Riprodotti gli stessi due errori con le sole due dipendenze come ingressi dell’audit, senza l’inventario modificato. File fuori incarico lasciati invariati.
- Ripetuto `tsc` mirato su app e test DOM con le esclusioni del progetto, verde. `node node_modules/eslint/bin/eslint.js` sui sei file, zero errori e il solo avviso Fast Refresh già noto su `useDiceRoller.tsx:96`. Rimosse le configurazioni temporanee. `git diff --check` pulito.
- test:guardie: non eseguito, nessuna PR prevista. Controlli mirati separati perché `check:delegato` esegue `tsc -b` completo e i vicini con tre fork.

### Checklist

1. Sì per i difetti. Prove aggiuntive distinte nel giro di critica.
2. N.a., nessun nuovo testo. Verificati i testi italiani esistenti.
3. Sì, audit del testo italiano verde.
4. N.a., nessun rilevatore di talenti.
5. N.a., nessuna soglia di livello.
6. N.a., nessuna riga situazionale.
7. N.a., inventario del personaggio invariato.
8. Sì, scheda desktop, telefono e /join montati.
9. Sì, due Orchi in coda, solo il secondo in tabella.
10. Sì, controllati risultati, diff e inventario prodotto.
11. N.a., sincronizzazione definita dal brief.
12. Sì, controlli descritti sopra.
13. N.a., nessuna modifica al catalogo.
14. Sì, prove vicine e precedenti, anche con le scritture storiche.
15. Sì, lettori elencati e mappa aggiornata in §2.10 e D7.
16. Sì, controllo degli id, della coda dopo ricarica e dei dati dei due formati.

### Da ricontrollare nel browser

Nessuna variazione al layout. Prove eseguite nel DOM simulato.

### Non verificato

Nessun browser reale, emulatore, Firebase reale, suite completa, build, altri audit, CI o `tsc -b` completo.

### Decisioni richieste

Nessuna. Nessun commit, push o PR.

## Decimo giro

### Esito

Ramo `claude/codex-z2tav`, base d5a05b752. Passano tutte le 177 prove del tavolo, incluse le 12 del decimo giro. Senza contare le ripetizioni, 5.065 prove superate e 32 saltate in 126 file.

### Test visti rossi prima del fix

`GMSessionPage.tavolo.dom.test.tsx` › «decimo giro», nove fallimenti prima della modifica. Nei quattro casi «dieci minuti senza rete» (GM avanti o indietro di tre minuti, tiri con e senza numeri) Valeros risultava a 0 oppure sparivano il 16 dal registro e Furtività. Nei due casi «Orco pubblico dopo il clic» spariva il 17 dalla tabella o dal registro. «Pulisci tiri ricalcola l’attesa» perdeva il 16 al secondo tentativo. «Svuota rifiutato, poi ripetuto» leggeva ancora il vecchio numero dopo il clic. «Due Svuota ravvicinati» perdeva il 16.

### File e comportamento

`gmSession.ts` misura con `performance.now()` il tempo dal clic fino alla scrittura, anche a ogni tentativo della transazione. `readSession` sottrae l’attesa dal timbro del server per tutti i lettori. `GMSessionManager` passa i tiri presenti alla conferma di «Pulisci tiri». Solo gli id già presenti vengono cancellati con i relativi segreti, perché una lettura successiva può già includere i tiri nuovi.

`gmRollTime.ts` conserva il numero locale dal clic, anche durante letture e notifiche intermedie. La riga dell’Orco compare subito. La pubblicazione aspetta lo svuotamento corrispondente per evitare che la scrittura della tabella vuota cancelli l’Orco. Se il server rifiuta, la pubblicazione usa il numero precedente. Invariati `clearedBySender` e la soglia di due minuti. In `firestore.rules` le righe 49 e 51 consentono i nuovi campi al GM e li escludono dagli aggiornamenti senza GM. Regole invariate.

Altri lettori controllati: `useDiceRoller`, `watchSession`, `watchSessionClosed`, `latestInitiatives`, `visibleRolls`, `GMSessionPage`, `SessionPanel`, `SheetInitiativePanel`, `MobileInitiativePanel`, `SharedInitiativeTable`, `gmSessionMonsterRolls` e `gmGroupInitiative`. Aggiornata la sezione 2.10 di `MAPPA-APP.md`.

### Giro di critica

- Rosso «il client del nono giro sostituisce il timbro senza riscrivere l’attesa». Dopo un secondo svuotamento fatto dalla versione precedente restava Valeros 16. Ora `initiativeClearDelay` e `rollsClearDelay` contengono `forClear` e `ms`. L’attesa vale zero se manca, è negativa o non appartiene al numero corrente.
- Rosso «Orco dopo la conferma di Svuota, prima che arrivi la notifica del tavolo». La conferma liberava il numero provvisorio lasciando quello vecchio fino alla notifica. Con l’orologio del GM indietro di tre minuti Kyra non vedeva l’Orco. Ora la conferma aggiorna il numero se la vista è ancora quella di partenza.
- «Pulisci tiri rifiutato conserva l’Orco col numero precedente» aggiunto dopo la correzione, verde al primo giro. Verificato anche il numero dell’Orco pubblicato dopo il rifiuto di «Svuota».

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent`, filtro «decimo giro» e poi file interi con `--poolOptions.forks.singleFork`.
- Vicini, 112 file in 164,90 s. 4.601 prove superate e 32 saltate in `qaFixtures`. Inclusi scheda (49), pannelli, tiri dei mostri, turni, sessione, coda, finestra dei dadi, ripristino 3D e `importCycles`. Eseguiti prima dell’ultima correzione della conferma locale.
- Ultimo giro, 416 prove superate in 146,45 s. Tavolo, `gmSession`, `gmSessionLogic`, `gmSessionMonsterRolls`, `gmGroupInitiative`, `gmSessionStorageQuota`, `sessionRollPayload`, `gmSessionClosedRolls` e `gmSessionClosedWatch`.
- Con `--config vitest.isolated.config.ts`, 48 prove superate in 42,79 s. `gmSessionDeleted`, `gmSessionCoinGifts`, `gmSessionRemoved`, `useDiceRollerOutcome` e `gameDataModuleScan`.
- `node node_modules/typescript/bin/tsc -p tsconfig.tavolo.tmp.json --pretty false` sui quattro file TS/TSX, dipendenze, dichiarazioni e configurazione Vite, senza errori. Configurazione temporanea rimossa. `node node_modules/eslint/bin/eslint.js` sui quattro file, nessun errore o avviso. `git diff --check` pulito.
- test:guardie: non eseguito, nessuna PR prevista. Controlli mirati separati perché `check:delegato` esegue `tsc -b` completo e i vicini con tre fork.

### Checklist

1. Sì per i difetti. Prova di conservazione aggiuntiva indicata sopra.
2. N.a., nessun nuovo testo.
3. N.a., nessuna etichetta cambiata.
4. N.a., nessun identificativo di talento o oggetto.
5. N.a., nessun livello.
6. N.a., pannello situazionale invariato.
7. N.a., inventario invariato.
8. Sì, test di scheda, telefono e /join, nessuna modifica grafica.
9. Sì, proiezione e pubblicazione della stessa riga dell’Orco.
10. Sì, risultati e diff controllati.
11. N.a., sincronizzazione definita dal brief.
12. Sì, due difetti aggiuntivi riprodotti sopra.
13. N.a., nessun oggetto.
14. Sì, prove vicine e giri precedenti del tavolo.
15. Sì, lettori elencati e mappa aggiornata.
16. Sì, controllati id delle righe, numeri di svuotamento, coda e segreti.

### Da ricontrollare nel browser

Nessuna variazione al layout. Prove con app montata nel DOM simulato.

### Non verificato

Resta il tempo tra la consegna della scrittura a Firestore e il timbro del server. Se «Svuota iniziativa» legge la cache e il batch resta nella coda interna dell’SDK mentre il GM è fuori rete, l’app non può aggiornare l’attesa già scritta. Un tiro altrui arrivato in quell’intervallo può ancora sparire. Le prove dei dieci minuti sospendono la lettura prima di consegnare la scrittura. «Pulisci tiri» richiede letture dal server e una transazione, che possono fallire senza rete.

I tiri precedenti non ancora ricevuti dal GM al clic restano fisicamente nel registro fino a una pulizia successiva. Il filtro per data decide se mostrarli. Nessun browser reale, emulatore, Firebase reale, suite completa, build, audit, CI o `tsc -b` completo.

### Decisioni richieste

Nessuna. Nessun commit, push o PR.

## Undicesimo giro

### Esito

Fatto sul ramo `claude/codex-z2tav`, base `493da6568`. Passano le 185 prove del tavolo, incluse le otto dell’undicesimo giro. In totale 4.666 prove superate e 32 saltate in 77 file, senza contare le ripetizioni.

### Test visti rossi prima del fix

`GMSessionPage.tavolo.dom.test.tsx` › «undicesimo giro», app montata su /join con la lettura del tavolo sospesa e Firestore simulato.

- «Dopo Svuota, aggiunta senza tiro» con una e due copie. Le righe arrivavano al server prima dello svuotamento e poi sparivano anche dalla vista locale.
- «Orco pubblico e 5 danni». L’iniziativa restava 17, ma la barra tornava da 25/30 a 30/30 anche sul secondo dispositivo del GM.
- «Svuota rifiutato» sia al primo incontro sia col numero precedente 23. Il server aveva già due Orchi prima del rifiuto.
- «Due Svuota con un Orco dopo ciascuno» e «la modifica in coda prima del clic». Alla fine mancava anche l’Orco nuovo. Nella seconda prova ho poi trattenuto la vecchia transazione fino a svuotamento concluso.
- «La freccia dopo Svuota» è stata provata dopo la prima correzione alle righe. Valeros tornava sotto l’Orco su entrambi i dispositivi.

### File e comportamento

`gmSession.ts` usa il numero locale di «Svuota iniziativa» al momento della modifica del GM. La vista proietta subito l’aggiunta. La transazione aspetta gli svuotamenti in corso e controlla il numero sull’incontro letto dal server. Un rifiuto ripristina il numero precedente, compreso lo zero del primo incontro. I tiri mantengono la propria attesa. Le frecce passano da `saveManualOrder`, che accoda la scrittura di `order/manual` dietro lo svuotamento in corso.

Altri lettori controllati: `watchSession`, `watchManualOrder`, `GMSessionPage`, `GMSessionManager`, `SessionPanel`, `SharedInitiativeTable`, `SheetInitiativePanel`, `MobileInitiativePanel`, `GMMonstersPage`, `GMEncounterLibrary` e `GMAddCreaturePopover`.

### Giro di critica

- Con due «Svuota» la prima correzione lasciava due Orchi. Una transazione poteva leggere il primo incontro mentre il secondo svuotamento era già in coda. Ora ogni modifica conserva il proprio numero e attende anche il secondo esito. Resta solo l’Orco con iniziativa manuale 16.
- Ho confrontato gli id a ogni notifica di `watchSession`. Anche quando la tabella finale era corretta, durante il doppio svuotamento l’Orco del primo clic prendeva per un istante il posto del secondo. Dopo un rifiuto la vista perdeva una riga, anche ripetendo «Aggiungi» due volte. Entrambe le prove sono state viste rosse. La proiezione segue l’ultimo clic e risolve i rifiuti anche per le modifiche ancora in coda.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent` con filtro «undicesimo giro», otto prove verdi dopo le correzioni.
- Con `--poolOptions.forks.singleFork`, 4.620 prove superate in 73 file e 32 saltate in `qaFixtures` in 184,75 s. Inclusi tavolo, iniziativa dalla scheda, servizi GM, rete simulata, pannelli desktop e mobile, condizioni, PF, turni, incontri salvati e coda della sessione.
- Con `--config vitest.isolated.config.ts`, 46 prove superate in 24,27 s nei file `gmSessionDeleted`, `gmSessionCoinGifts`, `gmSessionRemoved` e `useDiceRollerOutcome`.
- `node node_modules/typescript/bin/tsc -p tsconfig.tavolo.tmp.json --pretty false` sui due file TS/TSX, dipendenze, dichiarazioni e configurazione Vite, senza errori. Rimossa la configurazione temporanea. `node node_modules/eslint/bin/eslint.js src/services/gmSession.ts src/pages/GMSessionPage.tavolo.dom.test.tsx` senza segnalazioni. `git diff --check` pulito.
- test:guardie: non eseguito, nessuna PR prevista. Controlli mirati separati perché `check:delegato` esegue i vicini con tre fork e senza `--no-cache`.

### Checklist

1. Sì, riproduzioni rosse e controlli aggiuntivi degli id descritti sopra.
2. N.a., nessun testo nuovo nell’app.
3. N.a., etichette invariate.
4. N.a., nessun identificativo di talento o oggetto.
5. N.a., nessun cambio di livello.
6. N.a., pannello situazionale invariato.
7. N.a., inventario invariato.
8. Sì, servizio condiviso dai pannelli desktop e mobile. Nessuna modifica grafica.
9. Sì, una riga per copia e 5 danni applicati una volta.
10. Sì, verificati diff e risultati.
11. N.a., sincronizzazione definita dal brief.
12. Sì, verificata ogni notifica anche con due clic e rifiuto.
13. N.a., nessun oggetto.
14. Sì, giri precedenti e test vicini.
15. Sì, compreso il percorso separato delle frecce. Aggiornata la sezione 2.10 di `MAPPA-APP.md`.
16. Sì, confrontati gli id degli Orchi e i numeri degli incontri.

### Da ricontrollare nel browser

Nessuna variazione al layout. Prove con app montata nel DOM simulato.

### Non verificato

Il secondo dispositivo è una nuova apertura dell’app con memoria locale vuota sulla stessa rete simulata. L’incontro salvato usa `addSessionMonsterBatch` come l’aggiunta in blocco. Nella finestra di attesa non ho ripetuto dalla UI ogni comando che passa dalla stessa coda. Nessun browser reale, emulatore, Firebase reale, suite completa, build, audit, CI o `tsc -b` completo.

### Decisioni richieste

Nessuna. Nessun commit, push o PR.

## Dodicesimo giro

### Esito

Fatto sul ramo `claude/codex-z2tav`, base `32c67a389`. Passano le 195 prove del tavolo, incluse le dieci nuove. Senza contare le ripetizioni, 4.659 prove superate e 32 saltate in 78 file.

### Test visti rossi prima del fix

`GMSessionPage.tavolo.dom.test.tsx` › «dodicesimo giro», /join montata in happy-dom con Firestore simulato.

- «Due frecce dopo Svuota», senza rete e con lettura lenta. Kyra rimaneva terza a entrambi i clic e finiva seconda. Senza GM tornava terza dopo la lettura.
- «Il clic consegna il gruppo senza getDoc», con e senza GM. Il gruppo mancava al ritorno dal clic. Valeros 14 e Kyra 9 tornavano a zero, spariva il turno di Kyra e il round tornava da 2 a 1.
- «Svuota rifiutato» lasciava ferma la freccia mentre il GM era fuori rete. «Due Svuota in attesa» perdeva il 19 di Kyra.
- «Fine turno in lettura e rimozione in coda» lasciava Zanna nascosta e il turno assegnato, poi perdeva il 14 di Valeros.

### File e comportamento

In `gmSession.ts`, `clearSessionInitiative` legge l’ultima foto di `tableViews` per il codice e l’utente attivi. Se la foto manca usa `getDoc`. Con la vista aperta il clic arriva fino a `batch.commit()` prima di restituire il controllo alla pagina. La prova controlla i documenti consegnati già al ritorno di `click()`.

- Sessione e `order/manual` si azzerano nello stesso batch. Senza GM sono i soli due documenti e le chiavi della sessione sono quelle ammesse da `firestore.rules` riga 51. La regola di `order/manual` alla riga 151 consente la scrittura a ogni membro di un tavolo attivo. Regole invariate.
- Il GM rimostra anche i tirapiedi e azzera `gmState/monsterSkills` con le ricevute e `gmState/monsterStats` se i PF sono in cloud (righe 49 e 141–146). Così un rifiuto ripristina anche i PF. La riconciliazione separata delle statistiche poteva cancellarli a prescindere dall’esito dello svuotamento.
- Tolti la coda delle frecce, il secondo invio per l’ordine, il flag `afterClear` delle modifiche ai mostri e la scelta di un numero provvisorio dalle modifiche pendenti. Punteggi manuali, frecce, turno e round arrivano all’SDK nell’ordine dei clic anche senza rete. Se il batch viene respinto, restano le modifiche successive.
- Restano le transazioni dei mostri, il numero dell’incontro al clic, `trackClear` e la gestione del rifiuto. Servono per le transazioni che leggono il server, per i tiri che arrivano dopo l’animazione e per una conferma che precede la notifica alla vista. Resta la misura dell’attesa dal clic alla consegna, compresa la lettura di riserva. «Pulisci tiri» conserva la coda, le letture del server, il calcolo a ogni tentativo e il filtro per id.

Altri lettori controllati: `watchSession`, `watchSessionClosed`, `watchManualOrder`, `GMSessionPage`, `GMSessionManager`, `SharedInitiativeTable`, `SessionPanel`, `SheetInitiativePanel`, `MobileInitiativePanel`, `GMMonstersPage`, `useSessionTurns`, `useTurnEffects`, `useDiceRoller` e `writeSessionRoll`. Aggiornata la sezione 2.10 di `MAPPA-APP.md`.

### Giro di critica e ordine delle condizioni

- Rosso «la condizione già rimossa prima di Svuota non torna se manca ancora la notifica». Il GM aveva tolto Prono ma la vecchia foto lo riscriveva insieme al valore di Spaventato. La vista conserva in `submittedConditions` la mappa inviata fino alla notifica, al cambio di incontro o al rifiuto.
- Lo svuotamento precede il lavoro ancora da inviare di `serializedTableWrite`. Le modifiche alle condizioni aspettano l’esito e restano in ordine fra loro. Se lo svuotamento è riuscito, mantengono le correzioni e i cali ma scrivono senza i segni del vecchio incontro. Se è stato respinto, valgono ancora i segni precedenti.
- Rosso «fine turno in lettura e rimozione in coda», variante con annullo. Con Avanti, Indietro, rimozione di Prono e «Svuota», Spaventato restava a 2 invece di tornare a 3. La coda conserva fra operazioni dello stesso incontro il valore con il segno necessario all’annullo, poi lo scarta quando si svuota.

### Prove adattate

Nell’undicesimo giro e per l’Orco del decimo ora si sospende la risposta al batch. Prima del rifiuto si vedono i due Orchi nuovi, perché il vecchio è già scomparso in locale. Dopo il rifiuto si verificano ancora i tre Orchi e i loro id. Le prove del decimo giro sui dieci minuti, sul vecchio client e sui due svuotamenti con lettura sospesa usano dal pulsante un’istanza del servizio senza vista aperta. Questo esercita la lettura di riserva e conserva i risultati attesi. Il dodicesimo giro verifica a parte i due svuotamenti con la vista aperta.

### Comandi eseguiti

- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent` con i filtri «dodicesimo giro» e «dodicesimo giro|undicesimo giro|decimo giro», poi file interi.
- Con `--poolOptions.forks.singleFork`, 4.613 prove superate in 74 file in 185,82 s e 32 saltate in `qaFixtures`. Inclusi tavolo, iniziativa dalla scheda, servizi GM, rete simulata, pannelli desktop e mobile, condizioni, PF, turni, tirapiedi, incontri salvati e coda della sessione.
- Con `--config vitest.isolated.config.ts`, 46 prove superate in 23,43 s nei quattro file `gmSessionDeleted`, `gmSessionCoinGifts`, `gmSessionRemoved` e `useDiceRollerOutcome`.
- `node node_modules/typescript/bin/tsc -p tsconfig.tavolo.tmp.json --pretty false` sui due file TS/TSX, dipendenze, dichiarazioni e configurazione Vite, senza errori. Rimossa la configurazione temporanea. `node node_modules/eslint/bin/eslint.js src/services/gmSession.ts src/pages/GMSessionPage.tavolo.dom.test.tsx` senza segnalazioni. `git diff --check` pulito.
- test:guardie: non eseguito, nessuna PR prevista. Controlli mirati separati perché `check:delegato` esegue i vicini con tre fork e senza `--no-cache`.

### Checklist

1. Sì, otto casi iniziali e due del giro di critica visti rossi.
2. N.a., nessun nuovo testo nell’app.
3. N.a., etichette invariate.
4. N.a., nessun identificativo di talento o oggetto.
5. N.a., nessuna soglia di livello.
6. N.a., pannello situazionale invariato.
7. N.a., inventario invariato.
8. Sì, esercitati i lettori della scheda e del telefono. Nessuna modifica grafica.
9. Sì, due clic spostano di due posti, il calo annullato viene restituito una volta.
10. Sì, controllati risultati e diff.
11. N.a., sincronizzazione definita dal brief, regole di gioco invariate.
12. Sì, notifica tardiva e annullo del calo riprodotti sopra.
13. N.a., nessun oggetto.
14. Sì, giri precedenti e test vicini.
15. Sì, verificati i lettori elencati e aggiornata la mappa.
16. Sì, verificati id delle righe, ordine manuale, numero dell’incontro e segni del turno.

### Da ricontrollare nel browser

Nessuna variazione al layout. Prove con l’app montata nel DOM simulato.

### Non verificato

Il secondo dispositivo apre l’app con memoria locale vuota sulla stessa rete simulata. Restano i limiti concordati per i tiri altrui quando il batch del GM è già nella coda interna di Firestore senza rete, per il viaggio della richiesta e per il PC sospeso. Nessun browser reale, emulatore, Firebase reale, suite completa, build, audit, CI o `tsc -b` completo.

### Decisioni richieste

Nessuna. Nessun commit, push o PR.
