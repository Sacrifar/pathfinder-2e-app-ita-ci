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
