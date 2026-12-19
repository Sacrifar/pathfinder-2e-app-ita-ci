# QA finale mobile (fase «Seguiti del registro»)

- Sessione QA-F, solo report, nessun fix. Punta: `fc4f53e4` (`lavoro/seguiti-registro`).
- Dev server: porta 5197 (avviato da me). Chromium: `chromium-1248` (la 1228 del brief non esiste su questa macchina; `QA_CHROMIUM_EXE` impostato di conseguenza). Playwright 1.64.1 nello scratchpad.
- Viewport 375x812 (touch, mobile), lingua IT. Profilo persistente `pm`.
- PG: seminati da JSON in `localStorage` (non costruiti dall'interfaccia). P1: `p2b-guerriero10.json` (seed di QA-A: Felinide Liminale + Blessed One Dedication + Student of Perfection Dedication + Perfect Ki Adept/Expert, Guerriero 10); altri indicati nei singoli percorsi.

---

### P1 (sr21) — Innati per tradizione, Focus senza strisce duplicate
- Esito: **OK**
- Passi: 1) seed Guerriero 10 (id `qa-a-05-p2b-guerriero10`), apro `/sheet/<id>` a 375x812. 2) Tab INCANTESIMI → sottotab «Incantesimi innati». 3) Sottotab «Incantesimi di focalizzazione».
- Atteso / osservato:
  - Innati: due strisce, «Incantesimi innati (Occulto)» Car +4 / Attacco +18 / CD 28 / **Esperto** e «Incantesimi innati (Divino)» Car +4 / Attacco +16 / CD 26 / **Addestrato**. Esattamente i valori attesi, leggibili a 375 px (le righe vanno a capo, «| Esperto» sulla riga sotto), nessun overflow del documento (scrollWidth 375).
  - Focus: **una sola** striscia Occulto «Sag +0 / +14 / CD 24 / Esperto» (Perfect Ki Adept ed Expert non producono più due strisce identiche). Compare però anche una striscia «(Divino) Car +4 / +16 / CD 26 / Addestrato»: è legittima (Imposizione delle Mani da Blessed One Dedication è divina, firma diversa), non un duplicato. Se il brief intendeva «una sola striscia in totale» va letto così.
- Screenshot: `shots/p1-Incantesimi_innati-375.png`, `shots/p1-Incantesimi_di_focalizzazione-375.png` (scratchpad della sessione)
- File sospetto: n.d.
- Gravità: —

### P2 (sr22) — Portata «-» e prerequisito Jalmeri in italiano
- Esito: **OK**
- Passi: 1) Home → «Custom Pack» → «+ Arma personalizzata». 2) «Tipo di attacco» = Distanza → compare «Portata (m)» (valore iniziale 9). 3) Scrivo «-» nel campo, esco dal campo (clic su «Nome») e poi anche con Tab. 4) `/browse/feats` → cerca «Jalmeri» → apro «Dedizione di Jalmeri Cercacieli» (Livello 4).
- Atteso / osservato: dopo l'uscita dal campo la portata diventa **«1,5»** (non «-»), sia con clic fuori sia con Tab. Il prerequisito del dettaglio: «Dedizione dell'Allievo della Perfezione, oppure hai seguito l'addestramento di un campione della Sfida del Cielo e del Paradiso», tutto in italiano (anche il testo «Speciale…» e i nomi degli archetipi).
- Screenshot: `shots/p2-portata-blur-375.png`, `shots/p2-jalmeri-375.png`
- File sospetto: n.d.
- Gravità: —
- Nota: il talento si è visto da `/browse/feats` (Sfoglia), non dal selettore del PG; il testo del prerequisito è lo stesso componente di dettaglio.

### P3 (sr23) — Effetto «Imposta competenza» con CD incantesimi e tradizione «Nessuna»
- Esito: **OK**
- Passi: 1) Custom Pack → tab Talenti → «+ Nuovo». 2) Nome «QA Talento CD». 3) «Aggiungi effetto» = Imposta competenza → «Aggiungi effetto». 4) Categoria «CD degli incantesimi» (poi anche «Attacco con incantesimo»): il select «Tradizione» compare con valore «Nessuna (il blocco di lancio)». 5) «Salva».
- Atteso / osservato: nessun messaggio «Un campo obbligatorio è vuoto» e «Salva» abilitato con entrambe le categorie; dopo il clic il talento è nel pack («Talenti (1)», «QA Talento CD Livello 1»). Non provato il punto 2 del report sr23 (categoria Abilità: invariata, il select ha sempre un valore di default, visto «Acrobazia»).
- Screenshot: `shots/p3-saved.png`, `shots/p3-spell-dc.png`
- File sospetto: n.d.
- Gravità: —

### P4 (bf7) — Selettore talenti: lista ≥ 4 righe con dettaglio aperto
- Esito: **OK**
- Passi: 1) seed `F-guerriero-monk-dedication-L16.json`, `/sheet/<id>` a 375x812 (poi 360x812). 2) Creazione → riga «Talento di classe» (livello 1) → modale «Talento di classe» (10 talenti). 3) Tocco «Colpo Preciso» (2ª riga) → dettaglio. 4) Scorro il dettaglio. 5) Apro «Filtri» con il dettaglio aperto.
- Atteso / osservato (righe da 45 px):
  - 375, dettaglio aperto, filtri chiusi: **6 righe** visibili sopra il dettaglio (la settima tagliata); il pannello dettaglio è alto 244 px, `overflow-y: auto`, scorre (scrollTop 0 → 107; scrollHeight 350).
  - 375, «Filtri» aperti: 5 righe visibili, dettaglio 146 px che scorre.
  - 360, dettaglio aperto: stessa geometria (244 px); «Filtri» aperti: 4 righe piene + la quinta tagliata (≥ 4 rispettato). Nessun overflow orizzontale (scrollWidth = innerWidth, 375 e 360). Footer Annulla / Svuota / Seleziona sempre in vista.
- Screenshot: `shots/p4-dettaglio-375.png`, `shots/p4-filtri-375.png`, `shots/p4-filtri-360.png`
- File sospetto: n.d.
- Gravità: —

### P5 (bf7) — Pannello «Effetti situazionali» con interruttori
- Esito: **OK**
- Passi: 1) PG seminato (derivato da `F-guerriero-monk-dedication-L16.json`, id `qa-f-were`): Guerriero 16 con Werecreature Dedication (scelta `werewolf`), Cornered Animal, Death Roll, Dire Growth, Feeding Frenzy, Pack Attack, You Don't Smell Right. 2) 375x812, tab DIFESA → apro «Effetti situazionali». 3) Scorro le voci (il contenitore che scorre è interno: non `window`). 4) Misuro i bounding box di tutti i discendenti del pannello e gli elementi con `scrollWidth > clientWidth`.
- Atteso / osservato: il pannello è largo 351 px (12→363) su 375; **nessun elemento esce dal bordo** né ha overflow interno; `scrollWidth` del documento = 375. Sei interruttori leggibili (Forma animale, Forma ibrida, Animale Messo alle Strette, Avvitamento Mortale, Crescita Terribile, Frenesia Alimentare, Attacco di Branco) con checkbox, etichetta, stato «spento» a destra e descrizione che va a capo («… (Crescita Terribile, dipende anche dal tiro)»). Sezione «Opzioni dei talenti» (select «— nessuna —») e «Modificatori opzionali per un tiro» (checkbox «+2 Circostanza – Iniziativa (Percezione)» con nota in corsivo) leggibili, a capo senza tagli.
- Screenshot: `shots/p5-pan0-375.png` (interruttori), `shots/p5-pan3-375.png`, `shots/p5-pan4-375.png` (opzioni e modificatori)
- File sospetto: n.d.
- Gravità: —
- Anomalia fuori lista (italiano, bassa): nel select di «Opzioni dei talenti → Dedizione della Creatura Mutaforma» le opzioni sono «Hybrid» e «Animal» in inglese in UI italiana (`value` `hybrid`/`animal`). Probabile etichetta di scelta da aggiungere a `choiceLabel.ts` (`localizeChoiceValue`); da verificare dal coordinatore, non indagato.

### P6 (bf8) — Modale «Gestione Fabbro di Rune», tema scuro, 375 px
- Esito: **OK**
- Passi: 1) seed `p7-runefabbro.json` (Runefabbro 17 di QA-A, `qa-a-14-p7-runefabbro`), `/sheet/<id>` a 375x812. 2) Pulsante «Privilegi e scelte di classe» → modale «Gestione Fabbro di Rune». 3) Tab Panoramica / Rune / Talenti. 4) In Rune aggiungo 4 rune al repertorio (select «Nome della runa» + «Aggiungi»), «Incidi» la prima, «Traccia» la prima incisa. 5) Misuro: overflow dei pulsanti (`scrollWidth/clientHeight` vs client), elementi fuori dal viewport, sfondi chiari.
- Atteso / osservato: tema scuro ovunque (nessun elemento con sfondo chiaro, i «bgModal» trasparenti sullo sfondo scuro dell'overlay); **nessun pulsante con testo troncato** (`bad: []`), nessun elemento oltre il bordo destro (`wide: []`), `scrollWidth` documento 375, contenuto 343/343. Le righe delle rune vanno a capo: nome + «Traccia» sulla prima riga e «Cancella» sotto; «Invoca» accanto al nome e «Svanisce» sotto; «Incidi»/«Rimuovi» affiancati. «Traccia» e «Incidi» disabilitati (già tracciata/incisa) sono spenti ma il testo si legge. Tab Panoramica, Rune e Talenti senza overflow. Il contenuto scorre fino in fondo (il select «Aggiungi runa» è raggiungibile, footer «Chiudi» fisso).
- Screenshot: `shots/p6-rune-dopo-375.png`, `shots/p6-rune-fondo-375.png`, `shots/p6-Panoramica-375.png`, `shots/p6-Talenti-375.png`
- File sospetto: n.d.
- Gravità: —
- Nota cosmetica: il testo grigio di «Traccia» disabilitato ha contrasto basso (grigio su grigio); leggibile, non lo considero difetto.
- Non provato: «Talenti» con talenti presenti (il seed non ne ha), runa già nel repertorio da seed.

### P7 (bf4) — Curare ferite sveglia da Privo di sensi
- Esito: **OK** (entrambi i casi)
- Passi: seed derivati da `F-guerriero-monk-dedication-L16.json` (id `qa-f-p7a` PF 168/168, `qa-f-p7b` PF 0/168; Medicina addestrata con un aumento abilità al livello 3, altrimenti «Curare ferite» è disabilitato: «Richiede Medicina addestrata»). 375x812. 1) Difesa → «Aggiungi condizione» → «Privo di Sensi» → «Aggiungi condizione»; poi «Prono». La scheda mostra anche «Accecato (da Privo di Sensi)» e «Impreparato (da Privo di Sensi)». 2) «Riposo e recupero degli slot» → «Curare ferite»: CD 15 (Addestrato), grado «Successo (2d8 PF)», totale dadi 9 → «Applica curare ferite».
- Atteso / osservato:
  - **PF massimi** (168/168): dopo l'applicazione `conditions` = solo Prono; «Privo di Sensi» (e i due effetti «da Privo di Sensi») spariti; PF restano 168/168.
  - **0 PF**: PF **9/168** (0 + 9), «Privo di Sensi» sparito; restano «Impreparato (da Prono)» e «Prono» (screenshot).
- Screenshot: `shots/p7a-pre.png`, `shots/p7a-post.png`, `shots/p7b-post.png`
- File sospetto: n.d.
- Gravità: —
- Non provato: Necromante con Reclaim Power (terza riga del report bf4, non in lista); fallimento critico (danni) che sveglia.

### P8 (bf5 punto 4 + QA-D) — «SR» in italiano nell'equipaggiamento; casella settimanale del Riposo
- Esito: **OK** (casella: cosmetico confermato)
- Passi: 375x812, IT. 1) `/browse/equipment`: «Lingotto di Abysium» e «Lingotto di Inubrix» (dettaglio): tabella con intestazioni «Durezza / PF / **SR**» (Abysium: Oggetti Sottili standard 6/24/12, alto 10/40/20; Oggetti standard 10/40/20, alto 13/52/26; ecc.). Nessun «BT» nel dettaglio. 2) «Scudo Robusto (Maggiore)»: «Lo scudo ha Durezza 17, PF 136 e **SR 68**.» «Borsa del Famiglio»: «(Durezza 4, PF 16, **SR 8**)». «Brocchiere»: tabella «Durezza PF SR». 3) Riposo: PG con oggetto custom «Anello QA» (attivazione 1 uso/settimana, creata dall'interfaccia, usata): Difesa → «Riposo e recupero degli slot» → «Riposo lungo».
- Atteso / osservato: nessun «BT» nei testi equipaggiamento provati. La casella «È passata una settimana: ripristina anche le attivazioni settimanali (1 uso/i speso/i)» compare a 3 righe subito sopra «Esegui Riposo Lungo (8 ore)»: **2 px** di distanza tra la casella (68 px di altezza) e il pulsante verde. Leggibile, cliccabile, nessun overflow. Solo cosmetico (come già annotato da QA-D).
- Screenshot: `shots/p8-abysium-tabella.png`, `shots/p8-riposo-lungo.png`
- File sospetto: `RestModal` (stile `.rest-…` della casella settimanale, margine inferiore).
- Gravità: cosmetica

---

## Anomalie fuori lista
- (bassa, lingua) «Opzioni dei talenti → Dedizione della Creatura Mutaforma»: select con opzioni «Hybrid» / «Animal» in inglese (vedi P5).
- Il brief indicava Chromium 1228: non esiste, c'è solo la 1248 (`QA_CHROMIUM_EXE` va puntato lì).

## Console
Nessun errore nuovo raccolto dagli script (i log di error/warning/pageerror sono in `console.log` della cartella di lavoro nello scratchpad; non letti riga per riga, nessun crash o pagina bianca osservati).

## Non verificato
- Desktop (coperto dall'altra sessione QA); 1440/1024.
- P1 a 360 px (solo 375); P4 e P8 non su dispositivi diversi dal viewport emulato.
- P6: tab Talenti con talenti; tema chiaro (non esiste).
- P7: Necromante con Reclaim Power, fallimento critico di Curare ferite.
- P3: categoria «Abilità» senza nome selezionabile (punto 2 di sr23).

## Stato a fine QA
Porta 5197: dev server avviato da me, da fermare (vedi messaggio al coordinatore). Chromium chiuso a fine di ogni script (`done()`). Esito: **8 percorsi su 8 OK**, nessun KO bloccante o medio; 1 anomalia di lingua bassa fuori lista e 1 cosmetica già nota.
