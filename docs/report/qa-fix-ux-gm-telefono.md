# QA delle correzioni UX GM (#297) e telefono (#298)

Base: `origin/lavoro/migliorie-6` a 79f38b7e5. Branch `claude/qa-fix-ux-gm-telefono`. Dati rigenerati (invariati), server 5181 e 5182 riavviati. IT. 375 = emulazione mobile 375×812; 1440 = emulazione 1440×900. Solo report: nessun fix al codice.

## Esito
Le righe chiuse 1-7 si comportano come descritto (riga 3 con una precisazione sul nome salvato). **Un difetto fuori lista è da guardare prima del deploy: a 1440 il nome dei mostri senza condizioni va a pezzi nel tracker** (anomalia 1).

Le righe 4-7 sono state fatte per prime, in locale: all'inizio del giro su 5181 e 5182 i login non c'erano (archivio auth con 0 voci, nessun personaggio nel localStorage; causa non nota). Dopo che l'utente ha rifatto l'accesso («Accesso fatto») i login e i personaggi c'erano e ho fatto le righe 1-3. Nessuna credenziale inserita da me.

Righe 1-3: sessione di prova A1D77007, giocatore «Sacrifar» con QA-K Mago. Righe 4-7: fixture `Q21c-oracolo-potere-dotato-L6.json` sul 5182; per la maledizione ho modificato la copia (mistero Vita, cursebound 1, PF 30/68).

## Tabella

| # | Riga | Esito | Larghezza | Cosa ho letto |
|---|---|---|---|---|
| 1a | «Chiudi sessione» con conferma | OK | 1440 | «Chiudere la sessione? I giocatori vedranno che è chiusa; restano nell'elenco e in iniziativa. Puoi riaprirla rientrando con il codice.» con «Sì, chiudi» / «Annulla» (Annulla non provato) |
| 1b | Il giocatore vede la sessione chiusa | OK (vedi anomalia 3) | 1440 | In `/join` e nel pannello iniziativa aperto della scheda: «Il GM ha chiuso la sessione. Puoi uscire; se il GM la riapre torni a vederla in corso.» |
| 1c | Il GM rientra: sessione riaperta, roster e iniziativa intatti | OK | 1440 | «Usa codice» → «Entra come GM»: stesso codice, «Giocatori 1 (1 online)», Round 1, Adept 21 (PF 12/29), Goblin 20 (Accecato), QA-K Mago 0, turno ancora sul Goblin; al giocatore l'avviso sparisce |
| 1d | «Esci (resta aperta)» | OK | 1440 | Il GM torna a «Crea sessione» con «Sessione recente: A1D77007», senza conferma; il giocatore resta collegato, senza avviso di chiusura; il GM rientra |
| 2a | Tiro d'iniziativa del mostro senza finestra | OK | 1440 | «Tira iniziativa» del Pitborn Adept: nessuna finestra dei dadi nei 5 s successivi; riga in tracker e «Pitborn Adept · Iniziativa PUBBLICO = 21» nel registro |
| 2b | Non prende il posto dell'ultimo tiro nella finestra | OK (da script) | 1440 | Con la finestra aperta su «Mostro senza nome: Prova semplice CD 10» ho azionato da script «Tira iniziativa» del Goblin (dietro la finestra non si può toccare): il 20 va nel registro, la finestra resta sulla prova semplice e ne riceve il risultato finale (8, uguale al registro) |
| 2c | «Dai il turno» | OK | 1440 | Etichetta «Dai il turno» (tooltip «Dai il turno a questo combattente»); il pulsante non l'ho premuto |
| 2d | PF del popover | OK | 1440 | Pulsanti «− Danno», «+ Cura», «Imposta PF». 5 + Invio (tastiera): 29 → 24; poi, con clic da script, «+ Cura» 3 → 27, «− Danno» 4 → 23, «Imposta PF» 12 → 12 |
| 2e | Condizioni con nome e bersaglio | OK | 1440 | Pulsante «Condizione» (tooltip «Condizione: QA Goblin»), modale «Condizione per: QA Goblin»; «Accecato» è andato sul Goblin; si toglie con «Rimuovi condizione: Accecato» (clic da script) |
| 2f | La barra non si sposta quando selezioni | OK | 1440 | «Turno precedente», «Passa al successivo», «Creatura», «Applica effetto…»: stessa posizione e misura con 0, 1 e 2 creature selezionate (selezione da script) |
| 3a | Messaggio in italiano, mittente «GM» | OK | 1440 | «Oggetto ricevuto: Pozione Antiveleno (GM → QA-K Mago)» |
| 3b | Oggetto con il nome IT | OK a schermo; **il campo salvato resta in inglese** | 1440 | Inventario: «Pozione Antiveleno». Nel dato salvato `name: "Antivenom Potion"`, senza campo italiano: è la scelta dichiarata in `fix-ux-gm.md` (UX-07: l'interfaccia localizza dall'id), diversa dalla formulazione «salvato con il nome IT» del brief. Anche la voce del giorno prima ora si legge in italiano |
| 3c | Tesoro: l'elenco si chiude alla scelta | OK | 1440 | Scelta «Pozione Antiveleno (livello 2)», l'elenco sparisce e resta il nome |
| 4a | PF attuali nel dialogo | OK | 375 | In cima «PF 68/68»; sopra i pulsanti «Questi pulsanti si applicano subito» |
| 4b | Riscontro a ogni tocco | OK | 375 | «+5: PF già al massimo»; «−5: PF 68 → 63»; «−10: PF 63 → 53»; «+5: PF 53 → 58»; PF salvati 58/68 |
| 4c | Maledizione dell'Oracolo: cura effettiva | OK | 375 | Casella «Guarigione magica (malus maledizione -6)» spuntata: con «+10» → «+4: PF 30 → 34»; con «+5» → «+0: nessun cambiamento» |
| 5a | Frecce ‹ › sulla barra delle tab | OK | 375 | «›» 44×45 all'apertura; dopo il primo tocco compare «‹» |
| 5b | Si arriva a tutte le tab | OK | 375 | Tre tocchi su «›», ognuno ha spostato la barra, fino a «Profilo» (lì «›» sparisce). «‹» provata con un tocco: torna indietro |
| 5c | La scheda scelta non resta sotto le frecce | OK | 375 | «Difesa» a x 44-114, frecce a 0-44 e 331-375; dopo la ricarica la scheda ricordata è visibile |
| 6a | Aggiungere «Affaticato»: la pagina non si sposta | OK | 375 | Apertura con tocco a coordinate; scorrimento 0 prima e dopo, CA ferma a y=138 (CA 21 → 20, salvezze −1). Scelta e conferma nel dialogo cliccate da script |
| 6b | Pulsante per togliere grande abbastanza; rimozione | OK | 375 | «×» 44×44; rimossa con tocco a coordinate: CA torna 21, scorrimento 0, CA a y=138 |
| 7 | Scheda desktop invariata | OK sulle misure controllate | 1440 | Layout desktop (nessuna scheda mobile né frecce). Dialogo PF: contenuto 500×422, corpo 498×355, pulsanti rapidi 458×36 (109×36), nessun riepilogo né nota; `.weapon-prof-label` 49×17: uguali alla tabella di `fix-ux-telefono.md` |

Pagina senza overflow orizzontale (scrollWidth 375 e 1440); il tracker GM invece scorre in orizzontale dentro la sua colonna (anomalia 2).

## Anomalie fuori lista (una riga l'una, non indagate)
1. **Tracker GM a 1440: sulla riga di un mostro senza condizioni il nome va a pezzi** («Pitb / orn / Adep / t 2»): `.gm-combatant-name` 43×91 px dopo 6 s (nella prima serie 33–37×137, riga alta 154). Con una condizione sul Goblin era 153×23, tolta la condizione 104×46. Probabile effetto di #297 (il pulsante ora scrive sempre «Condizione», circa 107 px; prima sopra 768 px era solo «+»), non dimostrato con un confronto sul codice precedente.
2. Tracker GM: l'avviso «PF e CA solo su questo dispositivo: le regole del database non sono ancora pubblicate…» (`.gm-stats-cloud-off`) è largo 1183 px in una colonna di 704 (816 a 1024, 990 a 1920), non va a capo e fa scorrere il tracker in orizzontale.
3. Scheda del giocatore con il pannello iniziativa ridotto a pillola («Round 1 · QA Goblin»): la chiusura della sessione non si nota finché non lo si apre.
4. All'inizio del giro i login di 5181 e 5182 e i personaggi nel localStorage non c'erano.
5. Dialogo PF a 375 con la maledizione: la casella «Guarigione magica» sta centrata da sola sopra la sua etichetta.
6. Dialogo PF a 375: la linea gialla del righello attraversa «Applica» (già segnalata nel report del fix).
7. Dialogo PF a 375 con la maledizione: il contenuto si allunga e per l'ultima sezione serve scorrere dentro il dialogo.

## Dati di prova
- Sessione A1D77007: chiusa, giocatore scollegato.
- `qa0k-mago` (5182): due «Antivenom Potion» in inventario (una del giro del giorno prima) e le monete di quel giro.
- `qa1a-oracolo`: l'avevo tolto dal localStorage del 5182 prima del nuovo accesso, ma dopo l'accesso è ricomparso nell'elenco dei personaggi: da cancellare.
- Restano i personaggi `qa0*` dei giri precedenti.

## Non verificato
- Telefono vero e tocco reale; riga 7 solo su dialogo PF, etichette di competenza e layout.
- «Annulla» della conferma, iniziativa di gruppo, avviso di sessione chiusa sul telefono del giocatore, due dispositivi GM («Riapri la sessione»), sessione senza GM, dono di monete ed effetti (mittente «GM»), pressione di «Dai il turno».
- Nessun `check:delegato`, nessun test: solo QA nel browser.
