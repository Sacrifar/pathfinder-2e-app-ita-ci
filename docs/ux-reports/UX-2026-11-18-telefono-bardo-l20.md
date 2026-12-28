# Test primo utente — telefono — personaggio di livello 20 pronto — 2026-11-18

Obiettivo provato: usare al tavolo, solo da telefono, un Bardo (Coboldo Polimata, ammaliatore) di livello 20 già pronto.
Profilo: telefono (giocatore al tavolo, una mano, niente hover). Viewport: 375×812 (resize del browser integrato; pane 800×600).
Build testata: branch `qa/test-telefono-l20` (3163d3c69), dev server porta 5183. Personaggio: `src/utils/__fixtures__/char-bard-L20.json`.

> Report scritto percorso per percorso. Sezioni senza esito = percorso non ancora provato (vedi «Non verificato»).

## Esito in breve
Riuscito in parte: personaggio L20 importato (via menu ☰ → incolla JSON), letti i valori principali, lanciato un incantesimo di rango 9, fatti tiri attacco/danno, PF −40, condizione Spaventato, riposo lungo, ricarica pagina (stato persistito). Tutto funziona, ma ogni azione va cercata: nessun feedback visivo dopo i tocchi chiave, controlli a hover/16 px, liste lunghissime. Giro interrotto per budget dopo i percorsi 1–5 e metà del 7–8 (vedi «Non verificato»).

## Preparazione: importare il personaggio
- Dalla lista personaggi vuota («Nessun personaggio») non c'è nessun import e nessun file picker. «Carica personaggio» dalla home porta solo a quella lista vuota. [UX-01]
- L'import esiste solo nel menu ☰ della scheda («Importa da JSON» → area «Incolla JSON qui» → «Importa JSON incollato»), quindi serve già una scheda aperta. Via menu ☰ e incolla ha funzionato (nuova scheda con nuovo id, menu che si chiude da solo); ho prima seminato `localStorage` (`pf2e-characters`) per poter aprire una scheda, annotato come risultato. Da telefono incollare 12 KB di JSON richiede un testo copiato altrove: un import da file non c'è.
- Nessun feedback di import riuscito: il menu si chiude e la scheda cambia, senza messaggio. Il personaggio è duplicato in lista (stesso nome, stessa data), nessun avviso di duplicato.
- Primo avvio: interfaccia in **inglese** per un profilo italiano. La lingua si cambia da un pulsantino «English» in fondo alla home, non dalla scheda; il cambio svuota lo schermo per qualche secondo (dev server). [UX-02]
- Dopo l'apertura la scheda parte da **CREAZIONE** (il builder), non da una vista di gioco; dopo ogni ricarica torna a CREAZIONE (tab non ricordata). [UX-03]

## Percorso 1 — Incantesimi di rango alto: lancio, potenziamento, slot
Passi: tab INCANTESIMI → Rango 9 → «Lancia» su Lenire → apri dettaglio → ricarica → «Ripristina tutti gli slot».

Osservato:
- «Lancia» spende lo slot (3 → 2 disponibili su rango 9) e basta: nessun messaggio, nessun tiro/valore (il «9d10+36» resta solo testo). Lo stato slot **sopravvive alla ricarica** (rango 9: available, available, used) — bene.
- Gli slot sono tre scintille di ~14 px: usato/disponibile = solo opacità; il «title» ("Available") esiste solo a hover. Nessun «2/3». [UX-04]
- Su ogni scheda incantesimo, due controlli senza etichetta: ✕ rosso (a cosa serve? rimuovere dal repertorio?) e una casella 16×16 px il cui significato («Rimuovi da incantesimi distintivi») è solo nel title a hover. Bersaglio di 16 px, vicino al ✕. [UX-05]
- Il badge a stella accanto a «Aggiungi incantesimo» dice «15/10»: il significato (incantesimi distintivi 15 usati su 10 di base) è solo nel title a hover; il 15/10 supera il massimo senza alcun avviso (da verificare se è un dato del fixture).
- I pulsanti in alto «Aggiungi incantesimo» e «Preparazione giornaliera» spezzano le parole a metà («incantesi/mo», «Preparazi/one giornalier/a») in 3 colonne strette. [UX-06]
- Il repertorio a L20 è una lista lunghissima: tutte le versioni potenziate di Lenire/Agitare/Paranoia/Armamento Spirituale ripetute per rango 1–10 più righe «Non selezionato»; i ranghi non si possono comprimere. [UX-07]
- Dettaglio incantesimo (tocco sul nome): ben leggibile, X grande (44 px). Ma: etichetta «DANNI 9d10+36 senza tipo» per Lenire, che cura; durata «1 MINUTE» in inglese (la lista dice «1 minuto»); nel dettaglio non c'è «Lancia»; nessun modo di scegliere il rango di lancio. [UX-08]
- «Ripristina tutti gli slot incantesimo»: un solo tocco, nessuna conferma e nessun feedback; funziona (tutte le icone tornano disponibili).
- Testo inglese residuo (in Creazione): «Choose 1st-rank occult spell (enchantment/illusion)». [UX-09]

## Percorso 2 — Talenti e privilegi di livello alto, azioni
Passi: tab TALENTI → tocco su «Performance Versatile» → scorri fino ai privilegi → «Magnum Opus»; tab AZIONI → filtro Classe → «Guarda Ancora».
- Lista dei 42 talenti raggruppata (stirpe/classe/generali/abilità/bonus), righe ≥44 px, livello a destra: **leggibile e comoda**. [bene]
- Il tocco su un talento apre il **selettore di modifica** (lista di 362 talenti + descrizione in un riquadro basso di ~170 px + barra «Annulla / Svuota / Rimuovi / Seleziona» a 4 pulsanti affiancati, «Rimuovi» rosso accanto ad «Annulla»). Per leggere cosa fa un talento al tavolo serve passare da un flusso di modifica con un pulsante distruttivo a un dito di distanza. [UX-10]
- I privilegi di classe («Privilegi speciali», es. Magnum Opus) si aprono con un tocco in una modale a tutto schermo con testo ben leggibile, X grande. Il **primo tocco non dà nessun segno** per ~3 s (caricamento della modale): sembra un tocco perso (dev server; da riverificare in produzione).
- Privilegi con il nome **in inglese** in interfaccia italiana: «BITE», «DRACONIC EXEMPLAR», «DRACONIC BENEFACTOR». «Polimath Finale» (talento 20) è un mezzo inglese/italiano. Tratto «Spellshape» non tradotto nel dettaglio di Guarda Ancora. [UX-11]
- Tab AZIONI: i filtri «Costo» (5 icone senza etichetta: 1/2/3 azioni, reazione, azione gratuita) e «Categoria» occupano ~330 px dei 812 prima della prima azione. Il filtro «Classe (5)» elenca bene i 5 talenti-azione con icona di costo e chip «Talento»; il dettaglio (Guarda Ancora) è leggibile. Nessun contatore «usato/non usato» per le azioni con limiti (es. «non puoi usare Guarda Ancora fino alle prossime preparazioni giornaliere»). [UX-12]

## Percorso 3 — Tiri e danni
Passi: tab ATTACCO → tocco su «Percezione +30» (tiro); Pugnale → bottone d20 → Attacco → Danno.
- Percezione +30: un tocco apre un overlay dadi a tutto schermo («Loading 3D Dice…», poi il d20 che rotola) e dopo ~8–10 s il risultato: «Totale 37, +30» (naturale non scritto: si deduce guardando il dado). Un campo «CD —» per confrontare, senza grado di successo calcolato finché non lo compili con la tastiera. [UX-13] (la lentezza potrebbe essere dell'ambiente: WebGL del pane senza GPU).
- Armi: «Pugnale ATTACCO +29/+25/+21, DANNI 1d4+3 perforante» in carattere monospazio arancione di ~11 px su fondo scuro (piccolo, poco contrasto). Il tocco sul d20 apre un pannello con «Attacco / Attacco −4 / Attacco −8 / Danno / Critico» (tiro in 2 tocchi — già noto), con i **modificatori opzionali** «+1 Inno Coraggioso» come caselle ~22 px, ben etichettate. Dopo il tocco il blocco del risultato compare sopra e **sposta in basso i pulsanti** mentre il dado rotola (il pannello cambia altezza), con rischio di toccare il pulsante sbagliato.
- Risultati corretti: Attacco 7+29 = 36; Danno 1d4+3 → d4=2 → 5. Con e senza «Inno Coraggioso» da spuntare a mano (non provato l'effetto della casella sul totale: da ricontrollare).
- Armi non mostrano «Incremento di gittata» chiaramente: la riga «◎ Incremento di gittata 3 m» sta accanto all'ATTACCO e spezza il layout a due colonne.

## Percorso 4 — PF, danni subiti, condizioni
Passi: tab DIFESA → tocco su «PF 266/266» → −40 → Applica; «Aggiungi condizione» → Spaventato 1.
- DIFESA è la tab più ben fatta per il tavolo: CA 39, barra PF, tre tiri salvezza con competenza, tutto in una schermata. [bene]
- «Gestisci punti ferita»: «Regolazione veloce» è un righello −3…+3 (con 266 PF i danni tipici sono 20–80: inutile); per un numero serve il campo «PF personalizzati» con tastiera. Il segnaposto «Inserisci valore (negativo per danno)» è troncato a «Inserisci valore»: la convenzione «negativo = danno» è nascosta. [UX-14]
- «Applica» applica subito e **non chiude la finestra né azzera il campo**: un secondo tocco applica un altro −40. Nessun messaggio; l'unico segno è la barra PF dietro (226/266 verificato).
- «PF temporanei» e override dei PF massimi stanno nella stessa finestra: la riga «PF massimi prima delle condizioni (override)» con − 266 + è facile da toccare per sbaglio.
- «Aggiungi condizione»: modale con ricerca; la lista è in ordine alfabetico **inglese** (Accecato, Rotto, Maldestro, Occultato, Confuso…): in italiano sembra casuale. [UX-15] Selezionando una condizione compaiono descrizione e campo «Valore» (56 px) con «Aggiungi condizione». Effetti applicati correttamente: Spaventato 1 → CA 39→38, tiri salvezza −1 (nota «Altri modificatori −1»). La scheda della condizione compare sotto «Riposo e recupero degli slot», fuori schermo: nessun indizio che sia stata aggiunta se non si scorre; a schermo cambia solo CA/TS.

## Percorso 5 — Riposo e ricarica della pagina
- «Riposo e recupero degli slot» (DIFESA): modale con «Riposo breve» (Curare ferite) e «Riposo lungo». Il riposo lungo mostra un'anteprima «Verrà ripristinato: PF 226 → 266 / 266; Slot incantesimo: tutti; Punti concentrazione 3/3» — **ottimo**. Un tocco su «Esegui Riposo Lungo (8 ore)» lo esegue senza altro avviso (PF a 266/266). «Punti concentrazione» è un nome diverso dalla tab «Incantesimi di focalizzazione»: stesso concetto, due termini. [UX-16]
- Ricarica pagina (dopo PF −40, condizione, slot): PF, condizione Spaventato, slot e livello **persistono**. Ma la scheda riparte sempre da CREAZIONE (UX-03) e il caricamento (dev server) richiede ~20 s di schermo scuro con «Caricamento…» (verificare in produzione).
- Spaventato resta dopo il riposo lungo (corretto per le regole); nessun avviso che le condizioni non vengono toccate.

## Percorso 7 (parziale) — Tab
- Barra tab orizzontale a 10 voci (CREAZIONE…PROFILO, ognuna ≥44 px) che scorre: l'unico indizio che esistano altre tab è la voce tagliata sul bordo; INCANTESIMI/TALENTI/AZIONI/INIZIATIVA sono fuori schermo all'apertura. Dopo uno scroll orizzontale le posizioni cambiano e un tocco a coordinate note ha colpito INIZIATIVA al posto di TALENTI. [UX-17]
- ATTACCO mette in cima iniziativa, CD di classe e Punti Eroe (pallini minuscoli — già noto) prima delle armi.
- INIZIATIVA (a L12): «Iniziativa (Percezione) +19» e «Inserisci iniziativa (dado fisico)». ABILITÀ non guardata.

## Percorso 8 (parziale) — Livello 20 → 12
- «−»/«+» sono 48×44 px, ok. Ma la scheda **rielabora lentamente**: dopo 8 tocchi rapidi il numero mostrava 18 (non 12); i tocchi non erano persi, erano in coda: dopo altri 6 tocchi (con pausa di 2 s) il livello era 6. Per atterrare su un livello preciso serve un tocco ogni 2–3 s e guardare il numero. [UX-18]
- A livello 12 (dati): **i 42 talenti restano nella scheda** (16 sopra il livello 12), PF max 150/150 (con corrente ridotta al massimo), punteggi 10/20/16/12/14/20 (vs 12/20/18/14/18/22 a 20), CA e salvezze ricalcolati. Nessun avviso che 16 talenti sono «dormienti».
- **Non verificato**: ritorno a 20 (talenti/scelte/slot riattivati), lista Talenti e Incantesimi a livello 12.

## Sezione «Profilo: cosa ha cambiato»
Il profilo «telefono» ha fatto vedere (rispetto al profilo giocatore da desktop): 1) tutto ciò che sta solo nel `title` (slot, casella «distintivi», badge 15/10, «negativo = danno»): invisibile al tocco; 2) bersagli da 16 px (casella distintivi) e pulsanti ravvicinati (Annulla/Rimuovi nel selettore talenti); 3) le tab fuori schermo e la tab di apertura sbagliata per il gioco; 4) i testi spezzati nei pulsanti a 3 colonne («Preparazi/one»); 5) la lentezza percepita dei tocchi senza feedback (modali lazy, rielaborazione del livello, dadi 3D) che a una mano e in piedi sembra «non ha preso». Non ha mostrato: la tastiera a schermo che copre i campi (il pane non la emula) e il tocco lungo/swipe.

## Cosa non è chiaro
- Il badge a stella «15/10», le due icone sul bordo della scheda (d20 e un pallino), la casella senza etichetta sulle carte incantesimo, il ✕ rosso, i cinque glifi del filtro costo azioni.
- Perché Lenire (cura) mostra «DANNI … senza tipo».

## Cosa ha funzionato bene
DIFESA (CA, PF, salvezze in una schermata); modale di riposo con anteprima; dettaglio incantesimo/privilegio/azione (testo leggibile, ✕ 44 px); persistenza dopo ricarica; modificatori opzionali con casella etichettata nel pannello del tiro; ricalcolo immediato dello stato Spaventato; lista talenti raggruppata.

## Non verificato
Percorso 6 (italiano) solo per via incidentale: restano parole inglesi (UX-02, UX-09, UX-11, UX-08 «MINUTE»); percorso 7 ABILITÀ/EQUIPAGGIAMENTO/PROFILO; percorso 8 ritorno a 20; lista Talenti/Incantesimi a L12; effetto della casella «+1 Inno Coraggioso» sul totale; incantesimi innati/focalizzazione/rituali (tab secondarie); tastiera a schermo; tocco lungo. L'importazione da file non è provabile nel browser integrato (nessun file picker): fatta via «Incolla JSON». Build in dev: lentezze di caricamento/dadi da riverificare in build di produzione.
