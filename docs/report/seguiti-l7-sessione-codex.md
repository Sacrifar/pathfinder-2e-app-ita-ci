# Seguiti L7 · Vendita, doni, sessione e compagni

## Esito
Riprodotte e corrette L7.1–L7.9 sul ramo `claude/codex-seguiti-l7`, base `2ae986270`. Registro B1500–B1508. Per il coordinatore sono le righe 101, 99, 97, 98, 100, 124, 128 e 137 di `seguiti-in-attesa.md`, lasciate al loro posto. Nessun commit, push o PR. L7.10 esclusa. Nessuna modifica alle regole Firestore.

## File e comportamento
- L7.1. `GearSellSection` conservava solo gli utenti presenti. Ora ricorda i partecipanti alla divisione, esclude chi è stato deselezionato e al clic ricontrolla i 90 secondi. Conferma nativa in italiano e inglese con nomi e quota effettiva del venditore, anche se qualcuno resta.
- L7.2. La ricevuta del venditore ha lo stesso ID delle quote. `characterExport`, `shareLink` e `CharacterListPage` escludono le ricevute da file, link e duplicati, anche leggendo vecchi formati. `sessionGiftDelivery` verifica il disco prima di applicare il dono e conserva la deduplica fra personaggi dell'archivio.
- L7.3. `sessionSale` protegge l'avvio di vendite diverse con un Web Lock esclusivo per personaggio. Un nuovo clic concorrente non si mette in coda. Al saldo restano i controlli sulla ricevuta e il lock per vendita, condiviso dai tentativi della stessa operazione. Si ricontrolla anche la quantità iniziale della pila.
- L7.4. `GearSellSection` cancella la richiesta di scegliere di nuovo quando spariscono tutte le voci in vendita.
- L7.5. `SessionQueue` aspetta 1, 2, 4, 8, 16, 32 e infine 60 secondi fra le cancellazioni rifiutate dello stesso dono. Un vero ritorno online anticipa il tentativo. Timer indipendenti, cancellati allo smontaggio.
- L7.6. `gmSession` conserva la coda in memoria nella pagina con chiave account e tavolo. Al cambio di account aspetta la stessa identità, ruolo e sessione. Controlla l'autore dopo le attese e nella transazione. Conserva l'incontro del clic anche se durante l'assenza viene svuotata l'iniziativa per la prima volta. La chiusura resta protetta da `beforeunload`.
- L7.7. Il contrassegno di «Svuota» su un tiro scomparso generava un secondo errore. In caso di diniego `markQueuedRolls` verifica l'assenza sul server prima di tacere. Il rifiuto del tiro resta segnalato.
- L7.8–9. I due percorsi controllavano solo la ripresa da 0 PF. `PetsPanel` e `healCompanion` in `animalCompanion.ts` passano la cura esplicita a `restoreHitPoints`, anche al massimo. Player Core p. 412, Privo di sensi e Ferito, e descrizioni integrali di `unconscious.json` e `dying.json`. La cura risveglia chi ha PF positivi. Il recupero naturale durante il riposo non lo risveglia. Da zero si perde anche Morente e Ferito aumenta una volta. Si conserva Prono. Ho seguito il comportamento del PG da 1 PF in su. Altre condizioni o effetti che causano incoscienza restano. Il test usa `sleep` come condizione distinta simulata, poiché non c'è una carta Sonno nel catalogo.

Altri lettori controllati: `GearPanel`, `CharacterSheetPage`, `sessionGift`, `sellItems`, `characterStorage`, `StorageErrorNotice`, `firebaseSync`, `SessionQueue`, `watchSession`, `flushSessionRolls`, `ClassCompanionPanel`, `classCompanionPets`, `minionStates`, `minionModifiers`, `sessionMinions` e `longRest`. Aggiornata la mappa. Il cloud privato continua a ricevere le ricevute.

## Test visti rossi prima del fix
- `CharacterSheetPage.gestiScheda.dom.test.tsx` > L7 una cura a PF positivi, computer e telefono. Prima rimanevano entrambe le rappresentazioni di Privo di sensi e mancava Prono nelle quattro carte, anche alla riapertura.
- `SessionQueue.doni.dom.test.tsx` > L7, sette cancellazioni invece di una. `GMSessionPage.tavolo.dom.test.tsx` > L7, nessuna protezione della chiusura e nessun Lupo 12 al rientro, due errori anziché uno con tiro rifiutato.
- `GearSellSection.schede.dom.test.tsx` e `GearSellSection.rete.dom.test.tsx`. Nessuna conferma con uscite e presenza scaduta. La misura con scadenza attende la notifica del server. Doppia lettura della stessa pila prima delle scritture, due quote da 50 e 100 al venditore. Richiesta di scegliere ancora visibile rimossa l'ultima voce, con un altro oggetto in inventario.
- `sessionGiftDelivery.test.ts` > copia del venditore, 0 invece di 41 mr. `CharacterListPage.cloud.dom.test.tsx` e `shareLink.test.ts` mantenevano la ricevuta.
- Controprova L7.6 dopo il primo fix. Con il rientro online e un nuovo incontro sul server ricompariva Lupo 13 al posto della lista vuota. La rilettura al rientro spostava la modifica sul nuovo incontro. Tolto l'azzeramento della copia del tavolo al clic, tutti e tre i test L7 del tavolo sono verdi.

## Checklist
1. Sì, prove rosse sopra. Le prime sonde della concorrenza e delle carte sono state corrette per usare ID di vendita validi, letture simultanee e il campo nome della carta di classe.
2. Sì, conferma in entrambe le lingue.
3. Sì, importi e condizioni del catalogo verificati in italiano.
4. Sì per la condizione con slug e ID Foundry insieme. Nessun nuovo rilevatore di talenti.
5. N.a. per soglie di livello.
6. N.a. per il pannello situazionale.
7. Sì, nessun valore derivato aggiunto agli oggetti.
8. Sì, Chromium a 1440×900 e 375×812, IT ed EN.
9. Sì, doppio clic e ricevuta ripetuta, un solo Prono e Ferito invariato a PF positivi.
10. Sì, confrontati test e diff.
11. Sì, Player Core p. 412. Nessun talento, privilegio, incantesimo o oggetto modificato.
12. Sì, prova con pila ancora vendibile, annullamento, rientro di un solo compagno, doppia finestra e riapertura dopo una cura.
13. N.a. per estensioni a oggetti.
14. Test mirati e controllo del delegato, esiti sotto.
15. Sì, lettori elencati sopra.
16. Sì, controllati ID delle quote, archivio, account, sessione e condizioni duplicate.

## Comandi eseguiti
- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`. I giri si sovrappongono. Nei test di vendita, tutti i 21 casi di rete verdi. Per i due casi di partenza ho atteso la notifica asincrona del tavolo prima del clic. Verdi con le tre controprove della divisione. Verdi anche le prove di importazione, link, consegna e vecchie schede.
- Dieci prove mirate verdi in `GMSessionPage.tavolo.dom.test.tsx` e `SessionQueue.doni.dom.test.tsx`. Ottanta verdi nel giro mirato su cure, condizioni, carte di classe e cicli. Ripetuti integralmente `importCycles.test.ts` e `bugRegistryAreas.test.ts`, 11 verdi.
- `tsc -p <qa>/tsconfig.json --pretty false` sui 20 file TS/TSX, con le dichiarazioni del progetto e il test del manifest, verde.
- Il primo `check:delegato` ha segnalato un errore nel gruppo dei test con dettaglio troncato. Nel worktree mancavano `fast-check` 5.0.1 e `pure-rand` 8.4.2. Installati offline dalle copie locali di `doppio-1-codex`, nelle versioni del lockfile, senza modifiche a manifest o lockfile. Il giro seguente ha superato i 25 file con 627 test prima della controprova aggiuntiva L7.6. Per rispettare il limite del brief, il preload `flags.cjs` nello scratchpad imposta un solo fork, niente cache e report JSON per Vitest.
- `QA_PORT=5194 node <qa>/prova.mjs`, sessione finta, esito positivo. La prima versione cercava la vecchia barra mobile. La sonda definitiva passa da Altro. Screenshot e sonde in `qa-codex/seguiti-l7`. I dialoghi nativi sono verificati da Playwright nel gestore dei dialoghi. Nessun CSS modificato. Vite e Chromium chiusi.
- `npm run check:delegato -- --base 2ae986270 --no-tsc --allow "<23 file del lotto>"` senza audit, ripetuto dopo la controprova L7.6. Passati 628 test su 25 file. Fixture QA con 3.479 prove superate e 32 saltate. ESLint sui 20 file senza errori né nuovi avvisi. Area e chiavi delle traduzioni verificate. TypeScript mirato ripetuto separatamente. `git diff --check` pulito.
- test:guardie non eseguito, nessuna PR nel brief.

ESITO: VERDE

## Da ricontrollare nel browser
Usare il Ranger QA L8 di `scripts/qa/fixtures/Q18-ranger-gittata-L8.json` con `scenaGiocatore` della sonda e i due compagni Merisiel e Kyra. Sul telefono aprire prima Altro. Gli eventi di rete controllati sotto sono quelli delle prove DOM con Firestore finto.

1. Equipaggiamento → Vendita → Pugnale → Aggiungi → Cassa comune. Anteprima di 3 mr a ciascuno e 4 mr a sé. Far uscire entrambi e premere Vendi. Conferma con Merisiel, Kyra e 1 ma. Annulla conserva la riga, conferma dà «Venduto 1 oggetto per 1 ma.».
2. Nella scena `preparaBottino` di `GearSellSection.divisa.dom.test.tsx`, Valeros vende due spade e la corda per 125 mr. Prima del ritiro, importare dal menu il file di Valeros nel browser di Kyra. Attendere la quota. Sono 41 mr a Kyra. Duplicare Kyra da Personaggi e usarne la copia in sessione. Ripetere la consegna con lo stesso ID. Il saldo della copia non deve aumentare. Ripetere con il link al posto del file.
3. Ripetere il punto 1 senza uscite, in due finestre. Doppio clic simultaneo su Vendi. Un solo pugnale in meno, una coppia di quote da 3 mr. Con rete assente, ristabilirla e premere Riprova sulla vendita salvata. Totale sempre 10 mr.
4. Stessa lista, passare al tavolo TAVOLO02 con Ezren. Appare «La sessione è cambiata. Scegli di nuovo come dividere il ricavato.». Far arrivare una copia della scheda senza il pugnale. Nessuna richiesta di divisione a lista vuota.
5. Scena `apri` di `SessionQueue.doni.dom.test.tsx`, Valeros in Equipaggiamento. Il GM invia il pugnale e poi la spada. Rifiutare la cancellazione del primo. Una voce per arma, la spada esce dalla coda. Verificare gli intervalli indicati sopra e accettare il tentativo seguente. Scompare «Impossibile completare la consegna».
6. Scena `senzaGm` di `GMSessionPage.tavolo.dom.test.tsx`. Senza rete aggiungere Lupo a 13 e cambiare a 12. Cambiare account da un'altra scheda. Nessuna scrittura di Bruno. Tornare come Valeros e ripristinare la rete. Sul tavolo torna una sola riga Lupo 12. Ripetere svuotando l'iniziativa da un altro browser prima del rientro online di Valeros. La lista dei mostri resta vuota.
7. Stessa scena. Fuori rete tirare Iniziativa (16), poi Svuota iniziativa. Alla riconnessione rifiutare la scrittura del tiro. Registro vuoto, Valeros 0, un solo evento di errore.
8. Scena L7 di `CharacterSheetPage.gestiScheda.dom.test.tsx`, Ranger di livello 3. Compagni → Bruno e Pip → +1 PF su ciascuno. Da 4 a 5 PF. Prono resta, Ferito 1 resta, nessun Privo di sensi. Anche su Pieno a 15/15 il pulsante risveglia.
9. Ranger QA L8 della sonda, Lupo a 4/70 con Privo di sensi. Compagni → +1 PF. La carta mostra 5/70 e Prono, anche in inglese con Prone. Nella scena del punto 8 ripetere su Zanna e riaprire la scheda, 5/30.

## Non verificato
Nessun backend reale, login, emulatore, build, suite completa, audit o tsc completo. La coda dei mostri resta in memoria finché la pagina rimane aperta. Senza Web Locks il browser dispone dei controlli sul salvataggio e del blocco locale. La deduplica richiede che l'archivio conservi la ricevuta originale. Nessuna bonifica delle copie già salvate con vecchie versioni.

## Decisioni richieste
Nessuna.

## Candidato strumento
Aggiungere al Firestore finto una barriera per le letture contemporanee da due finestre con copie indipendenti dello stesso archivio.
