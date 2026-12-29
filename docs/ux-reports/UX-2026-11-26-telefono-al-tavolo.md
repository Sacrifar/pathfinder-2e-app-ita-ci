# Test primo utente — telefono — al tavolo — 2026-11-26

**Obiettivo provato**: giocatore al tavolo con il solo telefono: aprire un personaggio già fatto, leggere i valori principali, fare un tiro, cambiare PF e una condizione, tutto con una mano.
**Profilo**: telefono (conosce le regole, non l'app; niente mouse, niente hover, bersagli piccoli difficili).
**Viewport**: solo 375×812 (preset mobile del browser integrato), italiano, senza login. Viewport riportato a desktop alla fine.
**Build testata**: sito online https://pathfinder2e-ita.web.app (build di produzione al 2026-11-26; nessun commit noto dal lato utente). Personaggio: «Lyra Test», Umano Oracolo (Cosmo) di livello 3, già presente nel browser (non l'ho creato io).

## Esito in breve
Riuscito, con attriti. Dalla home al personaggio aperto servono 3 tocchi; PF cambiati (41 → 36) in 4 tocchi; condizione «Affaticato» aggiunta in 3 tocchi; tiro di Tempra (totale 16) e attacco con il Pugno (totale 14) in 1-3 tocchi più 8-9 secondi di attesa dei dadi.
Il blocco principale per chi gioca con una mano: la scheda si apre sulla pagina di *creazione*, i valori da gioco sono sparsi in schede che si raggiungono dalla barra in alto (9 schede, se ne vedono 3 e mezza). Non ci sono scroll orizzontali della pagina, né errori in console.

## Problemi (ordinati per gravità)

### UX-01 — grave — La scheda si apre su «Creazione» e i valori da gioco stanno in schede nascoste
- **Dove**: Home → «Carica personaggio» → tocco sul personaggio → scheda a 375 px.
- **Passi**: aprire «Lyra Test».
- **Atteso**: i numeri che servono al tavolo (CA, PF, tiri salvezza, Percezione, iniziativa) subito visibili, o almeno la scheda di gioco.
- **Osservato**: si apre «CREAZIONE» (Nome, Livello −/+, Privilegi, caratteristiche come +0/+2…, scelte per livello). CA e PF stanno in «DIFESA»; Percezione, iniziativa, CD di classe e punti eroe stanno in «ATTACCO» (non in «Difesa» né in «Abilità»). La barra delle schede ha 9 voci (CREAZIONE, DIFESA, ATTACCO, EQUIPAGGIAMENTO, ABILITÀ, INCANTESIMI, TALENTI, AZIONI, INIZIATIVA, PROFILO: scrollWidth 979 contro 375): se ne vedono 3 e mezza, le altre solo scorrendo di lato, e l'unico indizio è l'ultima etichetta tagliata («EQUIPAGGIAM…»).
- **Perché un utente nuovo si perde**: tocca «Livello −/+» pensando sia il livello da gioco; cerca la Percezione in «Abilità» e la trova in «Attacco»; non sa che esistono schede oltre «Equipaggiamento».
- **Suggerimento**: aprire in una scheda «Gioco» (CA, PF, tiri salvezza, Percezione, iniziativa), oppure ricordare l'ultima scheda usata (dopo la ricarica ricorda «Attacco», quindi qualcosa lo ricorda già); un indizio di scorrimento (freccia o sfumatura) sulla barra.

### UX-02 — grave — La finestra «Gestisci punti ferita» non mostra i PF e il tocco su −5 non dà riscontro
- **Dove**: Difesa → tocco su «PF 41/41».
- **Passi**: tocco sulla barra PF, poi su «−5».
- **Atteso**: vedere i PF attuali nella finestra e un cambio immediato.
- **Osservato**: la finestra non riporta i PF attuali né il massimo (solo «PF massimi prima delle condizioni (override) 41»). Il tocco su «−5» applica subito la modifica (PF 36/41 sotto la finestra), ma nella finestra non cambia niente: «Applica» resta grigio. Si scopre il nuovo valore solo chiudendo con la X. Il primo tocco sulla barra PF a vuoto non ha aperto niente (la pagina si era spostata di qualche pixel per la comparsa della barra di scorrimento): il secondo l'ha aperta.
- **Perché un utente si perde**: non sa se −5 è stato applicato, e se tocca due volte toglie 10. Il righello «−3…3» con «Applica» suggerisce un altro flusso (scelgo, poi applico) rispetto ai pulsanti (applicano subito).
- **Suggerimento**: mostrare «PF 36/41» in alto nella finestra e aggiornarlo a ogni tocco; distinguere i pulsanti rapidi (immediati) dal righello (con «Applica»).

### UX-03 — grave — Aggiunta di una condizione: la pagina si sposta, CA e PF escono dalla vista, il bersaglio per toglierla è 22×22 px
- **Dove**: Difesa → «Aggiungi condizione» → «Affaticato» → «Aggiungi condizione».
- **Osservato**: elenco condizioni a schermo intero, con righe alte ~59 px; scegliendone una l'elenco si riduce a 6 righe e dettaglio e pulsante verde stanno in fondo (ok, raggiungibili). Dopo la conferma la pagina scorre da sola e CA e PF escono dalla vista: si vede che Tempra/Riflessi/Volontà passano da +9/+7/+9 a +8/+6/+8 con «Altri modificatori −1», ma non si vede la CA scendere da 18 a 17 (lo si vede solo risalendo). Il chip «Affaticato» in fondo ha una × di 22×22 px (l'unico bersaglio sotto i 44 px trovato nella scheda).
- **Perché un utente si perde**: non capisce da dove vengono i −1 («Altri modificatori» non nomina la condizione); togliere la condizione con una mano richiede precisione.
- **Suggerimento**: non scorrere dopo l'aggiunta (o riportare in alto), bersaglio della × almeno 44×44, nome della condizione accanto al −1 nei tiri salvezza.

### UX-04 — fastidio — Il tiro richiede 8-9 secondi prima di mostrare il totale; l'attacco richiede un tocco in più
- **Dove**: tocco su «Tempra» (Difesa); «Pugno» → icona del dado (Attacco).
- **Osservato**: la finestra dei dadi copre tutto lo schermo; il totale (Tempra: «TOTALE 16 +8»; Pugno: «TOTALE 14 +7») compare dopo 8-9 secondi di dado che gira; fino ad allora si vedono solo «TIRO RAPIDO» e i dadi d4…d20. Per l'attacco l'icona del dado apre prima una scelta (Attacco, Attacco −4, Attacco −8, Danno, Critico, Triplo ×3) e poi si tira (2 tocchi + attesa). Il campo CA/CD è un riquadro piccolo con «—». Per chiudere serve la X in alto a destra (44 px, ma in alto).
- **Perché un utente si perde**: al tavolo 8 secondi sono lunghi; non è chiaro se il tiro è partito.
- **Suggerimento**: mostrare subito il totale (il dado può girare dopo) o un'opzione «salta animazione»; chiudere con un tocco fuori dalla finestra.

### UX-05 — fastidio — Comandi in alto e testi da 11 px
- **Dove**: tutte le schede.
- **Osservato**: la barra delle schede, il menu ☰ e la X delle finestre stanno nella fascia alta dello schermo, quella meno raggiungibile con una mano sola. Le lettere di competenza (A/E/M/L), le righe delle competenze nelle armi («Semplice +7», «Marziale +0»…) e l'etichetta «Medio» hanno 11 px. Nessuno scroll orizzontale della pagina (scrollWidth 375), nessun testo sovrapposto.
- **Suggerimento**: barra schede in basso (come le app mobile) o scorciatoia; testi di almeno 12-13 px per i dati da leggere al volo.

### UX-06 — da verificare — Dopo una ricarica i PF erano cambiati e la condizione sparita
- **Osservato**: dopo aver portato i PF a 36/41 e aggiunto «Affaticato», alla prima ricarica la pagina mostrava «PF 32/41» (non 36) e nessuna condizione; l'elenco dei personaggi nel browser nel frattempo era cambiato («Avventuriero sconosciuto» sostituito da «Elric»). Ripetendo (aggiungere la condizione, ricaricare) la condizione è rimasta e i PF sono rimasti 32/41; CA 17 e −1 ai tiri salvezza confermati dopo la ricarica.
- **Valutazione**: sospetto che un'altra sessione abbia usato lo stesso browser (il sito salva i personaggi nel `localStorage` del browser, condiviso tra le sessioni): non è dimostrato un difetto dell'app. Non riproducibile da solo. Da ricontrollare con un browser dedicato.

## Cosa non è chiaro
- «Carica personaggio» nella home apre l'elenco «I miei personaggi» (con «Importa da file» più in basso), non un selettore di file: l'etichetta fa pensare a un'importazione. Nell'elenco c'era anche una scheda vuota «Avventuriero sconosciuto, LIV. 1, •» senza classe né stirpe.
- Tre pallini sotto «PUNTI EROE» (uno pieno) senza testo che dica quanti sono o che cosa fare toccandoli.
- «Comp +7 · Altri modificatori +0» sotto i tiri salvezza: «Comp» è la competenza (livello + grado), non detto.
- «Effetti situazionali: Allievo del Canone, spento» con testo lungo: un giocatore nuovo non capisce quando accenderlo.

## Cosa ha funzionato bene
- Home: bottoni grandi (~66 px di altezza, 310 px di larghezza), niente scroll orizzontale.
- Tutti gli elementi interattivi tranne la × della condizione sono ≥ 44×44 px (misurato).
- PF: pulsanti −10/−5/+5/+10 grandi; il valore cambia subito e la barra dei PF si accorcia.
- Elenco condizioni con ricerca e dettaglio sotto; la condizione applica davvero −1 a CA e tiri salvezza e si vede nelle righe dei salvataggi.
- La scheda ricorda l'ultima scheda aperta dopo la ricarica; nessun errore in console.
- Sull'attacco compaiono già le penalità multiple (+7/+3/−1).

## Non verificato
- Creazione di un personaggio da zero e importazione da file (non richiesti; il personaggio era già nel browser).
- Tastiera a schermo sui campi (PF personalizzati, PF temporanei, ricerca condizioni): non emulabile nel browser integrato.
- Condizioni con valore (Spaventato, Stordito…), incantesimi (scheda INCANTESIMI dell'Oracolo), slot e riposo, tiri di abilità.
- Orientamento orizzontale e telefoni diversi da 375×812; tocco reale (qui i clic arrivano come clic di mouse).
- Sessione di gioco online e accesso con Google (senza login, come richiesto).
- Stato salvato fra sessioni concorrenti (UX-06).
