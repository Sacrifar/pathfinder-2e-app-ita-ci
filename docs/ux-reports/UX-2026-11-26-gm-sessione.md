# Test primo utente — gm — sessione GM (apri, giocatore, iniziativa, 3 round, tesoro, chiusura) — 2026-11-26

Obiettivo provato: aprire una sessione, far entrare il giocatore, mettere in iniziativa giocatori e mostri, gestire 3 round (tiri dei giocatori, PF e condizioni dei mostri, turni), dare monete e un oggetto, chiudere la sessione.
Profilo: gm (GM che conosce le regole ma non il pannello). Viewport: desktop 1024 (emulato) per GM (porta 5181, «Fabio Gatti») e per il giocatore (porta 5182, «Sacrifar», scheda QA-K Mago L20). Build: `origin/lavoro/migliorie-6` a 6514991d5, dev server locali. Solo ciò che vede un utente; nessun codice letto. Nessuna credenziale inserita (login già fatti). Gli screenshot non sono salvati nel repo: citati a parole.

## Esito in breve
Riuscito, ma con qualche inciampo: sessione aperta, giocatore dentro, iniziativa, 3 round, PF, condizione, monete e oggetto consegnati, giocatore rimosso. Circa 90 azioni. Il flusso principale funziona e i tiri del giocatore arrivano al GM subito. Gli ostacoli sono: nessun modo chiaro di «chiudere» la sessione, il tiro d'iniziativa a schermo pieno, etichette ambigue («Imposta», «Applica») e messaggi in inglese al giocatore.

## Problemi (ordinati per gravità)

### UX-01 — nessun «chiudi sessione» per il GM; «Disconnetti» non fa quello che il GM si aspetta — grave
- Dove: Pannello GM → barra in alto, pulsante «Disconnetti». Passi: premere «Disconnetti», rientrare, guardare il giocatore.
- Atteso: un modo per chiudere la sessione per tutti, o almeno un testo che dica cosa succede ai giocatori.
- Osservato: «Disconnetti» agisce subito, senza conferma, e scollega solo il GM. Il tooltip è scritto per il giocatore («resti nella sessione e in iniziativa finché il GM non ti rimuove… Puoi ricollegarti con il codice»). Il giocatore resta collegato alla vecchia sessione (E86D9732), con la vecchia iniziativa e i mostri a vista; per entrare nella nuova ha dovuto premere «Disconnetti» lui stesso. L'unico modo di «chiudere» è rimuovere i giocatori a uno a uno (cestino nel menu «Giocatori», con conferma chiara «Rimuovi / Annulla»), e il giocatore riceve «Il GM ti ha rimosso dalla sessione.».
- Perché ci si perde: un GM nuovo pensa che «Disconnetti» chiuda il tavolo; invece lascia sessioni aperte e giocatori nel limbo.
- Suggerimento: un pulsante «Chiudi sessione» (con conferma e avviso ai giocatori) separato da «Disconnetti», e un tooltip diverso per il GM.

### UX-02 — il tiro d'iniziativa (e ogni tiro) copre tutto lo schermo per diversi secondi — fastidio
- Dove: GM → «Creatura» → «Tira iniziativa»; giocatore → «Iniziativa» e tiri di abilità.
- Osservato: si apre un riquadro a schermo quasi intero («Pitborn Adept: Iniziativa», «Tiro rapido d4…d20») con l'area dei dadi 3D; qui l'area dei dadi restava vuota. Resta finché non si preme la X, bloccando il tracker; il risultato compare solo nel registro dopo la chiusura.
- Perché ci si perde: in combattimento il GM tira iniziative per molti mostri; ogni tiro richiede un clic extra e nasconde il resto.
- Suggerimento: opzione per tirare senza animazione, o chiusura automatica dopo il risultato.

### UX-03 — «Imposta» sulla riga del tracker non si capisce e sposta il turno — fastidio
- Dove: tracker, pulsante «Imposta» (icona a bersaglio) su ogni creatura.
- Atteso: impostare qualcosa (iniziativa? PF?).
- Osservato: significa «metti il turno a questa creatura»: l'ho premuto per capire cosa facesse e il turno è saltato da QA-K Mago ad Adept 2.
- Suggerimento: etichetta tipo «Dai il turno» o «Turno qui».

### UX-04 — nel riquadro dei PF «Applica» imposta il valore, «−» e «+» sono danni/cure: nessuna spiegazione — fastidio
- Dove: tracker → clic sul valore PF di un mostro.
- Osservato: scrivere 12 e premere «Applica» ha portato i PF da 29 a 12 (valore assoluto); scrivere 5 e premere «−» ha tolto 5 (12→7). Anche Invio equivale ad «Applica»: con 3 su un mostro da 1 PF non ha cambiato nulla.
- Perché ci si perde: il GM si aspetta che il numero sia danno; con «Applica» azzera o cura per errore.
- Suggerimento: etichette «Imposta PF a…» e «Danno»/«Cura», oppure far sì che Invio applichi il danno.

### UX-05 — le condizioni dei mostri sono nascoste dietro un'icona rossa senza nome; il modale non dice a chi si applica — fastidio
- Dove: tracker → icona rossa accanto al nome (tooltip «Condizione») → modale «Condizioni» → «Aggiungi condizione».
- Osservato: «Applica effetto…» (48 effetti: maledizioni, trappole, aure) non contiene le condizioni («Spavent» → nessun risultato). Le condizioni stanno nell'icona accanto al nome, che a prima vista pare un contrassegno di tipo. Il modale non nomina la creatura bersaglio: mi sono accorto dopo che «Accecato» era finito su Adept 2 e non su Adept 1 (clic sul pulsante di un'altra riga).
- Suggerimento: dare all'icona un'etichetta visibile e mostrare nel modale «Condizione per: <creatura>».

### UX-06 — la barra del tracker si riorganizza quando selezioni una creatura e il clic successivo colpisce il pulsante sbagliato — fastidio
- Dove: tracker → spuntare una casella → «Applica effetto…».
- Osservato: spuntando la casella la barra di pulsanti va a capo e il rosso «Passa al successivo» si allarga; il mio clic su «Applica effetto…» (posizione di prima) ha premuto «Passa al successivo» e ha cambiato il turno.
- Suggerimento: tenere fissa la posizione dei pulsanti.

### UX-07 — messaggi al giocatore in inglese e mittenti incoerenti — fastidio
- Dove: toast del giocatore dopo il tesoro.
- Osservato: monete: «Monete ricevute: 1 mp, 5 mo (GM → QA-K Mago)»; oggetto scelto come «Pozione Antiveleno»: «Oggetto ricevuto: Antivenom Potion (Fabio Gatti → QA-K Mago)». Nome in inglese in un'interfaccia italiana e mittente diverso («GM» contro «Fabio Gatti»). L'oggetto resta in inventario col nome «Antivenom Potion».
- Suggerimento: usare il nome italiano e lo stesso mittente.

### UX-08 — Tesoro: l'elenco dei risultati resta aperto e spinge i campi «Assegna a» lontano; la ricerca multi-parola fallisce — fastidio
- Dove: Tesoro → «Oggetto».
- Osservato: «pozione di guarigione» non dà risultati, «pozione» sì (decine di voci, tutte sullo stesso piano). Scelta una voce, l'elenco resta lungo (nessuna conferma visibile se non un bordo) e «Quantità / Assegna a / Dai oggetto» finiscono molto più in basso: serve scorrere. Le sigle delle monete MP/MO/MA/MR non sono spiegate; 15 MO diventano «1 mp, 5 mo» nel riepilogo (conversione automatica non annunciata).
- Suggerimento: richiudere l'elenco alla scelta, ricerca per parole, sigle con nome esteso.

### UX-09 — il GM non vede PF né condizioni del giocatore nel tracker — da decidere (non è per forza un errore)
- Dove: tracker, riga del PG («QA-K Mago · PG»).
- Osservato: del giocatore compaiono solo l'iniziativa e l'etichetta «PG»; PF, CA e condizioni non ci sono; il menu «Giocatori» mostra solo le CD (CD 39, Percezione 38, Tempra 38, Riflessi 39, Volontà 40, Mago 38). Dalla scheda il giocatore non mi risultava modificabile nei PF (clic sul valore «208/208 PF»: nessuna reazione), quindi non ho potuto provare un danno al giocatore.
- Suggerimento: se è voluto (tavolo fisico), dirlo nel pannello; altrimenti PF/condizioni del PG visibili al GM.

### UX-10 — «Tira iniziativa» con quantità ×2: ne entra uno solo — da riverificare
- Dove: «Creatura» → Pitborn Adept, quantità 2, «Tira iniziativa».
- Osservato: è entrato un solo Adept; con «Aggiungi» e quantità 2 ne sono entrati due. Non sono certo che la quantità fosse già applicata al primo clic (campo scritto con triplo clic).
- Suggerimento: verificare.

### UX-11 — cosmetici
- Il pulsante rosso «Passa al successivo» è troncato a «Passa al successi» finché non si seleziona qualcosa.
- Tre voci del Bestiario si chiamano tutte «Mostro senza nome (Livello 0)» e non si distinguono.
- Il tiro d'iniziativa del mostro è pubblico di default («Pitborn Adept · Iniziativa PUBBLICO»): il giocatore vede subito nomi, ordine e (con «Salute visibile ai giocatori» spuntata) i mostri; il GM che non vuole rivelare deve ricordarsi di «Solo GM».

## Cosa non è chiaro
- «Disconnetti» (sessione), «Imposta» (turno), «Applica» (PF), icona rossa (condizioni), «mp/mo/ma/mr».
- «Salute visibile ai giocatori: Pitborn Adept 1» è spuntata di default: non è chiaro cosa vedano esattamente (dal giocatore la barra dei PF non risultava).
- Il giocatore, dopo il «Disconnetti» del GM, vedeva ancora la vecchia sessione: non si capisce che il tavolo è finito.

## Cosa ha funzionato bene
- Crea sessione → codice 8 caratteri → il giocatore entra con «Entra nella sessione» e sceglie il personaggio: lineare e rapido.
- I tiri del giocatore (iniziativa 42, prova di Arcano 45) arrivano al registro del GM in un istante; l'iniziativa del giocatore riordina subito il tracker.
- Il giocatore vede l'ordine di iniziativa, il turno («Tocca a…», «Tu») e le condizioni sui mostri dalla sua scheda.
- Stato conservato dopo la ricarica del GM (round, PF, condizioni, codice).
- «A TERRA» sul mostro a 0 PF, rimozione giocatore con conferma chiara e avviso «Il GM ti ha rimosso dalla sessione.», consegna di monete e oggetti con avviso al giocatore e riepilogo del tesoro.

## Non verificato
- Danni al giocatore e suo effetto sul tracker (non trovato come cambiare i PF dalla scheda).
- Giocatore a 375×812, GM su mobile, mostri creati da zero e libreria dell'Archivio creature (usati solo i 5 mostri del Bestiario già presenti).
- Il «Salute visibile» dal lato giocatore; l'effetto reale delle condizioni sui tiri; più di un giocatore; il segreto «Solo GM».
- Dati di prova da cancellare: sessione 38DCDA7F, monete/oggetto dati a `qa0k-mago` (5182), personaggi `qa0w-*` (5181).
