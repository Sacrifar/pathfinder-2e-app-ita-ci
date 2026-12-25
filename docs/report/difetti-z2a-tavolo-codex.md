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
