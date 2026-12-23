# QA mobile 375 px — fase 3 (F3-A, F3-B, F3-C, fix layout 768)

- Sessione: riserva-b5, destinatario Coord-B. Solo report, nessun fix, nessun commit.
- Porta dev server: 5212 (worktree `coordinamento-progetto-0e2de3`, branch `lavoro/fase3-chiusura`, punta 8ff69fc1). Viewport 375x812 touch (`launch({mobile:true})`), lingua IT.
- Scatti e script: cartella di lavoro nello scratchpad della sessione (`…\scratchpad\qa\shots\`).
- PG usati: M1-M3 = Ladro (racket Ladro) L2 seminato da `A-guerriero-hardlight-buckler-L6.json` (classId Ladro, level 2, feats vuoti, Des alta); M4-M6 vedi sotto.

### M1 — Selettore talenti, slot di classe a più tipi (Ladro L2, scheda "Tutti")
- Esito: OK
- Passi: 1) seminato il Ladro L2; mobile, Creazione, riga "TALENTO DI CLASSE" del livello 2 (2ª riga) → si apre il selettore. 2) lette le schede: Classe 17 · Dedizioni 189 · Talenti di archetipo 3 · Archetipi di classe 13 · Tutti 222 (5 etichette). 3) scheda Tutti: 222 righe, di cui molte `prereq-unmet`; aperta la prima (Dedizione Corsaro Sottomarino) → dettaglio sotto la lista, "Seleziona" `disabled`, "Annulla"/"Svuota" attivi, tutti e tre nella finestra (top 756, bottom 800). 4) ricerca "Barbaro" nella scheda Tutti: la scheda resta Tutti (1 risultato), nessun salto.
- Atteso / osservato: riga schede non va a capo né è tagliata / cinque schede in una sola riga da x=12 a x=363 su 375, scrollWidth 375 = innerWidth, le etichette "Talenti di archetipo" e "Archetipi di classe" vanno su due righe dentro il bottone (leggibili). Voci grigie apribili e "Seleziona" disabilitato / confermato. Con un talento selezionabile (Assalto Subdolo) "Seleziona" è abilitato. Nessuna voce `level-too-high` in questo slot (talenti di livello > 2 non compaiono: il filtro livello li esclude); il caso level-too-high non è stato provato a schermo.
- Screenshot: shots/m1-modal.png, m1-tutti.png, m1-grigio-dettaglio.png, m1-tutti-ricerca.png
- File sospetto: n.d.
- Gravità: —
- Nota di layout (fuori lista, cosmetica): con il dettaglio aperto, su mobile la lista sopra si riduce a ~1 riga visibile (~55 px) e il dettaglio occupa il resto; scorrere la lista per scegliere un'altra voce è scomodo. Non è nato da F3 (è la struttura lista/dettaglio del selettore), lo annoto soltanto.

### M2 — Dettaglio di un talento: riga "Fonte: …"
- Esito: OK
- Passi: dentro il selettore dello slot di classe, aperti Assalto Subdolo (Classe) e Dedizione Corsaro Sottomarino (scheda Tutti, grigio).
- Atteso / osservato: riga "Fonte: …" sotto livello/tratti e sopra "Regole", visibile senza scorrere: "Fonte: Pathfinder Player Core" e "Fonte: Pathfinder Lost Omens Hellfire Dispatches" (andata a capo su due righe, non tagliata). Nessun overflow orizzontale (375/375).
- Screenshot: shots/m2-dettaglio-ok.png, m1-grigio-dettaglio.png
- File sospetto: n.d.
- Gravità: —

### M3 — Filtro livello in uno slot di classe di livello 2
- Esito: OK
- Passi: stesso slot, "Filtri" → select livello; per ciascuna opzione contate le righe e i livelli mostrati, sia nella scheda Classe sia nella scheda Tutti.
- Atteso / osservato: opzioni offerte "Tutti i livelli", "Livello 1", "Livello 2" (niente 3-5, niente livelli vuoti). Classe: Liv. 1 → 7 righe tutte Liv. 1; Liv. 2 → 10 righe tutte Liv. 2; tutti → 17. Tutti: Liv. 1 → 7; Liv. 2 → 215; tutti → 222. Nessun livello con 0 risultati.
- Screenshot: shots/m3-filtri-aperti.png
- File sospetto: n.d.
- Gravità: —

### M4 — Plan mobile, Mago 3 con Canny Acumen (Acume Astuto): sotto-scelta nel modale
- Esito: OK
- Passi: 1) seminato un Mago L3 (classId Mago, nessun talento) da fixture A. 2) tab Creazione, riga "TALENTO GENERALE" del livello 3 → cercato "Canny" → "Acume Astuto" → Seleziona. 3) compare la riga figlia "ACUME ASTUTO — SCELTA · Scelta richiesta". 4) clic sulla riga → si apre il modale con Tempra / Riflessi / Volontà / Percezione, nessuna `<select>` (0 select nel modale) e footer Annulla/Accetta. 5) scelta Tempra → Accetta. 6) ricarica della scheda.
- Atteso / osservato: modale come prima (niente tendina su mobile) / confermato. Dopo Accetta il modale si chiude, la riga mostra "ACUME ASTUTO — SCELTA · Tempra". `localStorage`: `saves.fortitude` passa da `trained` a `expert` (Riflessi trained, Volontà expert invariate), il talento salva `choices:["system.saves.fortitude.rank"]`. Dopo la ricarica la scelta e la salvezza restano.
- Screenshot: shots/m4-dopo-canny.png, m4-modale.png, m4-dopo-scelta.png
- File sospetto: n.d.
- Gravità: —

### M5 — B306 Bardo L12 (Dedica Magaambyan, Narrazione Uzunjati, Narratore Esperto)
- Esito: OK
- Passi: 1) seminato Bardo L12 (Esibizione addestrata fino a maestro via `skillIncreases`, arcano incrementato) con i tre talenti `source/slotType class` ai livelli 2/6/12 (nomi IT: Dedizione dell'Assistente Magaambyano, Narrazione Uzunjati, Narratore Esperto). 2) tab Creazione: righe "NARRATORE ESPERTO — TALENTO DI ABILITÀ DI ESIBIZIONE (LIVELLO 7 O INFERIORE) 1" e "… 2". 3) aperto il menu 1 (modale): 8 voci. 4) scelto Esecutore Virtuoso → Accetta. 5) riaperti menu 1 e menu 2. 6) scelto Esibizione Affascinante nel menu 2. 7) riaperti menu 1 e menu 2 (ricarica separata per leggere i valori finali).
- Atteso / osservato:
  - menu 1 iniziale: 8 voci, senza Invidia del Talento (Esecutore Virtuoso, Esibizione Affascinante, Esibizione Impressionante, Intrattenere Distraente, Maestro dell'Apprendista, Recupero Comico, Sputo Comico, Vanto Trionfante) / ok.
  - dopo Esecutore Virtuoso nel menu 1: menu 1 = 9 voci (compreso il valore scelto) con Invidia del Talento; menu 2 = 8 voci con Invidia del Talento, senza Esecutore Virtuoso / ok.
  - dopo Esibizione Affascinante nel menu 2: menu 1 = Esecutore Virtuoso, Esibizione Impressionante, Intrattenere Distraente, Invidia del Talento, Maestro dell'Apprendista, Recupero Comico, Sputo Comico, Vanto Trionfante (niente Affascinante) / ok; menu 2 = Esibizione Affascinante + le stesse 7, senza Esecutore Virtuoso / ok. Invidia in entrambi.
- Screenshot: shots/m5-menu1-iniziale.png, m5-menu1-dopo.png, m5-menu2.png, m5-menu1-finale.png
- File sospetto: n.d.
- Gravità: —
- Nota: "Maestro dell'Apprendista" compare tra le voci (il brief di F3-C lo cita come presente nel QA originale, non nel PG di test del delegato): qui c'è come atteso.

### M6 — Scheda a 375: testata, velocità, select iniziativa (nessuna regressione dal fix 768)
- Esito: OK
- Passi: 1) fixture A (Guerriero) seminata, `/sheet/<id>` a 375x812. 2) testata e tab Creazione/Difesa/Iniziativa/Profilo, con `scrollWidth`, `getComputedStyle(.desktop-layout)`, elementi fuori dalla finestra non dentro a un contenitore scorrevole. 3) `select` dell'iniziativa nel tab INIZIATIVA. 4) velocità nel tab PROFILO.
- Atteso / osservato: layout mobile attivo (`.mobile-sheet-host` presente, `.desktop-layout` assente); testata su due righe come prima (menu, nome "Avventuriero sconosciuto – Guerriero" su 2 righe, "Medio", dadi, spia), tab orizzontali scorrevoli (voluto), nome non tagliato. Nessun overflow orizzontale in nessuna delle 9 tab (scrollWidth 375). Select iniziativa a larghezza piena (351 px), font 16 px, altezza 48 px, testo intero "Esplorazione / combattimento" (e "Percezione"/"Furtività" nel secondo select), classe `initiative-select`. Velocità nel Profilo: "Velocità 30 ft" intera ("30 ft", non "30 f"), accanto a PE/Taglia/Sensi/Lingue. Le regole del fix 768 sono solo in `(min-width: 768px) and (max-width: 1023px)`: a 375 non si applicano.
- Screenshot: shots/m6-intestazione.png, m6-iniziativa.png, m6-profilo.png, m6-difesa.png
- File sospetto: n.d.
- Gravità: —

## Fuori lista
- Mobile, selettore talenti con dettaglio aperto: la lista sopra si riduce a ~1 riga (~55 px) e il dettaglio occupa il resto (cosmetica/usabilità, struttura preesistente, non da F3).
- Console: nessun `error`/`pageerror` in tutti i giri; solo i warning `[proficiency]` dei validatori di dev (noti) e la deprecazione del meta `apple-mobile-web-app-capable`.

## Non verificato
- Il caso `level-too-high` della scheda "Tutti" (nessuna voce in questo slot) e "Seleziona" disabilitato per quel caso: coperto solo dai test del delegato.
- La riga "Fonte:" su uno slot senza fonte (nessun talento reale ne è privo).
- Plan desktop (tendina nelle sotto-scelte, F3-B punti 1-3, 5): fuori dal brief mobile, non provato.
- Confronto pixel prima/dopo della testata a 375 (nessuno scatto "prima" di questa punta): la verifica è sullo stato attuale e sui numeri misurati, non su un diff.
- Pannello situazionale con Esecutore Virtuoso senza scelta (B307): non nella lista.
- Controllo in 360 e 767 px: non chiesti.

## Chiusura
Porta 5212 (dev server avviato da questa sessione, da fermare); Chromium chiuso da `done()` a ogni script. Scatti e script nello scratchpad della sessione (`…\a0a417d1-…\scratchpad\qa\shots` e `…\qa\*.mjs`), non nel repo.
