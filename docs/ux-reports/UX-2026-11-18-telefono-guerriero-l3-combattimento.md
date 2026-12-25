# Test primo utente — telefono — creare un guerriero di livello 3 e usarlo in combattimento — 2026-11-18

**REPORT PARZIALE**: la sessione ha esaurito il budget a metà del combattimento (vedi «Non verificato»).

- Obiettivo provato: creare da zero un Guerriero umano di livello 3 e usarlo in combattimento (tiro per colpire, danni, PF, condizioni).
- Profilo: telefono (una mano, tocco, niente hover). Viewport: 375×812 (preset mobile del browser integrato, UA Android, 5 punti di tocco).
- Build testata: branch `qa/test-telefono` = `lavoro/strumenti-test` (3163d3c69), dev server porta 5182. Lingua dell'app: inglese (default al primo avvio; il cambio lingua non è stato provato).

## Esito in breve
Il personaggio è stato costruito (Gorm, Umano/Skilled Human, Warrior, Fighter L3, 4 bonus a livello 1 = FOR 16 DES 14 COS 16 SAG 12, Sudden Charge, Longsword comprata). Valori letti sulla scheda coerenti con le regole (Percezione +8, attacco +10/+5/+0, danni 1d8+3). Primo tiro per colpire e primo tiro di danni riusciti (totale 22 = d20 12 + 10; danni totale 8 = dado + 3). Non completati: PF, condizioni, riposo, ricarica pagina.

Costo in passi: la creazione richiede ~35 interazioni (selezione ascendenza/eredità/background/classe, punteggi, scelte obbligatorie, talento), un tiro per colpire + danni 5 tocchi.

## Problemi (ordinati per gravità)

### UX-01 — grave — Pallini dei Punti Eroe da 12×12 px
- Dove: tab Offense, in alto, riga «HERO POINTS» (tre pallini).
- Misura: `.hero-point-icon.clickable` = 12×12 px; sono gli unici controlli per spendere/recuperare i punti eroe. Gli altri controlli della scheda sono 44×44.
- Atteso: bersaglio di tocco ≥ 44 px (come il resto). Osservato: 12 px, vicini tra loro.
- Perché ci si perde: con un pollice si tocca il pallino sbagliato o nessuno, e nessun feedback dice cosa è stato toccato.
- Suggerimento: area di tocco allargata (padding/hit-area) senza cambiare l'aspetto.

### UX-02 — fastidio — Selettore armi: «Buy» / «Give» fuori schermo e termine poco chiaro
- Dove: Offense → + Add Weapon → toccare un'arma (es. Longsword).
- Osservato: il dettaglio dell'arma sta in un pannello con scroll interno (`.weapon-detail`, 412 px visibili su 493). I pulsanti «Buy (1 gp)» e «Give» stanno in fondo, a top=838 su schermo alto 812: fuori vista finché non si scorre il pannello interno; la scheda sotto (sheet bottom-sheet da 700 px) scorre a sua volta (doppio scroll annidato). Nessun indizio che ci siano azioni sotto.
- «Give» non è spiegato (= aggiungere gratis, senza scalare l'oro?).
- Suggerimento: footer fisso con i due pulsanti (come nelle altre finestre di scelta) e etichetta chiara.

### UX-03 — fastidio — Finestre di scelta: lista schiacciata dal dettaglio, righe strette
- Dove: Choose Heritage / Background / Class (anche talenti, abilità).
- Osservato: a 375×812 il pannello dettaglio occupa metà schermo e la lista ne mostra 4-6 righe (Choose Class: 4 righe). Nelle liste di abilità (Skilled Human) le righe sono bottoni larghi quanto il testo (54-99 px × 44 px), senza bordo né sfondo: l'area toccabile non si vede.
- Sigle senza spiegazione: «(BB)» accanto a eredità (Battle-Trained Human (BB), Warden Human (BB)); lettere «T / E / M / L» e «E» / «T» per le competenze (nel riquadro Class e nella scheda Offense) senza legenda a portata di tocco.
- Suggerimento: dettaglio comprimibile / pagina a parte su schermi stretti; righe a larghezza piena.

### UX-04 — fastidio — Il tasto dado apre un pannello: tiro per colpire in 2 tocchi, esito senza «colpito/mancato»
- Dove: Offense, scheda arma, icona dado accanto ad ATTACK.
- Osservato: il tocco non tira: apre il pannello dadi (a schermo intero) e serve un secondo tocco su «Attack». Il totale compare (22 = 12 + 10) con un campo «AC» vuoto; senza CA inserita non c'è esito. Danni: un terzo tocco su «Damage». Per MAP il pulsante è nel pannello («Attack -5/-10»), ma in scheda si leggono solo i testi +10/+5/+0.
- Due pulsanti diversi (Fist e Longsword) hanno la stessa etichetta accessibile «Roll Attack: +10» (si distinguono solo per posizione).
- Suggerimento: tiro diretto con un tocco lungo/secondo pulsante; CA bersaglio ricordata.

### UX-05 — fastidio — Creazione: nessuna guida, nome senza etichetta, titolo su 3 righe
- Dove: Home → «Create Character».
- Osservato: il tocco crea subito «Unknown Adventurer – No Class» e porta alla scheda (nessun passo guidato). Il campo nome non ha etichetta/placeholder accessibile (nome accessibile vuoto; la scritta «NAME» è una label visiva). L'intestazione `Unknown Adventurer – No Class` va a capo su 3 righe e spinge fuori le azioni.
- Le scelte obbligatorie sono segnalate da una riga «Choice required» sotto ereditarietà/classe: utile, ma l'ordine consigliato non è chiaro (es. Skilled Human e abilità di classe Fighter hanno un solo elenco ciascuna; Athletics già scelta resta selezionabile nella seconda).
- Suggerimento: indicare l'ordine dei passi; evitare il titolo a 3 righe su schermi stretti.

### UX-06 — cosmetico — Oro iniziale non scalato per livello (15 gp a livello 3)
- Dove: Gear → Currency. Atteso (regole di creazione a livello 3) più oro; osservato 15 gp. Non specifico del telefono, segnalato per la verifica.

## Cosa non è chiaro
- «Give» vs «Buy» (UX-02); «(BB)» (UX-03); lettere T/E/M/L senza legenda; icona fulmine accanto all'attacco del Pugno (Fist); le icone della scheda arma (su, giù, mirino, ripone, cestino) hanno solo etichette accessibili: da toccare a ciascuna per sapere cosa fanno.
- Cestino («Remove») accanto a «Stow» nella stessa riga da 44 px: non provato se chiede conferma.

## Cosa ha funzionato bene
- Tutti i controlli principali misurano 44 px di altezza (tab, +/− livello, modali, pulsanti Cancel/Select/Apply, lista Add Gear).
- Nessuno scroll orizzontale (`scrollWidth` = 375). Campi di testo a 16 px: nessun zoom automatico al tocco.
- I modali a tutto schermo (ereditarietà, classe, abilità, aumenti di abilità) stanno nel viewport con header e footer fissi.
- Tab bar scorrevole in orizzontale: «SKILLS» è tagliata a destra, indizio sufficiente che ci sono altri tab (Feats, Actions, Initiative, About).
- Numeri coerenti con le regole: Percezione +8, attacco +10 (liv. 3 + FOR 3 + esperto 4), danni 1d8+3.

## Non verificato
- PF (cambio con una mano), condizioni (applicazione e rimozione), riposo, ricarica pagina e persistenza, lingua italiana, rotazione, tastiera a schermo (l'emulazione non la mostra), tab Defense, Skills, Feats, Actions, Initiative, About; Remove con/senza conferma; talento di antenato, talenti L2/L3, aumento abilità, lingue, addestramento abilità (0/3), a livello 3 ancora «Choice required».
- Console: all'apertura nessun errore osservato nelle ultime 20 righe lette (solo log), non letta per intero.

## Profilo: cosa ha cambiato
Per via del profilo telefono sono emersi (un tester desktop non li avrebbe visti): i pallini punti eroe da 12 px (UX-01), i pulsanti Buy/Give oltre il bordo inferiore (UX-02), la lista che resta con 4 righe sotto il dettaglio (UX-03) e i due tocchi per un tiro (UX-04). Altre differenze: il titolo a 3 righe (UX-05) e le righe lista senza area visibile (UX-03).

### Nota sul metodo (strumenti, non app)
- Il browser integrato mostra uno schermo da 800×600: la pagina 375×812 viene ridotta (~0,78) e il fondo (~190 px) non entra nello screenshot. I tocchi a coordinate sotto quel bordo sono impossibili, e lo screenshot a volte è in ritardo di un'azione (un `zoom` subito dopo è più fresco). Per questo i pulsanti in fondo (Select/Apply/Accept/Confirm dei modali) sono stati confermati con `.click()` da JavaScript, non con un tocco: i tocchi veri su quei pulsanti non sono verificati (misurati 44 px). Gli altri passaggi sono tocchi per riferimento (`ref`).
