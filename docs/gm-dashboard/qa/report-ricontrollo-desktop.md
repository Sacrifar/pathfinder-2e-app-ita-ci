# Report ricontrollo QA fase 6 — desktop 1440x900 (fix QF1-QF3)

- Esito complessivo: **R1, R2, R3, R4, R5 (parte desktop), R6 (senza avvio), R8 = OK**. R7 saltato (solo mobile, come da brief). Nessun KO. Un solo punto non provato: l'**avvio** dell'incontro di R6 (serve una sessione GM, vedi sotto).
- Porta usata: **5190** (la 5181 era già occupata dal Vite di un'altra sessione, avviato dal checkout principale; non toccato). Dev server avviato da me dal worktree del coordinatore (`npx vite --port 5190 --strictPort`), branch `lavoro/fase6-gm-dashboard` (HEAD c26c4c1d, codice dei fix = 7ecea2b3). Fermato a fine lavoro.
- Viewport 1440x900, Chromium headless (Playwright 1.64.1, profilo persistente pulito `qa/rc1`), lingua IT (EN solo in R4 come richiesto). Nessun accesso Google, nessuna credenziale, nessuna sessione GM creata.
- Cartella di lavoro: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\bb3e0c3b-c45e-4d7c-be5d-1bef7b83c1a7\scratchpad\qa` (script `r*.mjs`, uscite `r*.txt`, `console.log`). Screenshot in `docs/gm-dashboard/qa/shots-ricontrollo/`.
- Console: nessun errore, nessun `pageerror`. Solo avvisi `[proficiency]` dei validatori dev (rumore noto, filtrati) e, nei giri con i dadi 3D, il warning del driver WebGL «GPU stall due to ReadPixels» (headless, non dell'app).

### R3 — Copia nel mio bestiario con profilo pulito
- Esito: **OK**
- Passi: 1) profilo pulito (nessuna chiave bestiario in `localStorage`); `/gm/monsters?tab=archive`. 2) cerca «goblin warrior», apro la prima riga, «Copia nel mio bestiario» → «Goblin Warrior è stato aggiunto al tuo bestiario come copia modificabile.». 3) clic su «Tavolo di Gioco & Combattimento».
- Atteso / osservato: statblock della copia, non «Nessun mostro» / select «Goblin Warrior (Livello -1)» già selezionato e statblock «Goblin Warrior» presente, testo «Nessun mostro» assente (corretto il difetto di P3 del primo giro).
- Screenshot: shots-ricontrollo/r3-copia-profilo-pulito-combattimento.png
- File sospetto: –
- Gravità: –

### R1 — Élite → anteprima: nessun overflow, pulsanti visibili, Tiro Segreto GM su una riga
- Esito: **OK**
- Passi: 1) Archivio, Goblin Warrior → «Élite»: anteprima «Élite: Goblin Warrior (Élite)» (Livello -1→1, PF 6→16, CA 16→18…). 2) Misure: `scrollWidth` = `innerWidth` = 1440; «Tiro Segreto GM» 138×44 px, alla stessa quota del titolo (t = 244 entrambi), a destra del titolo (titolo x 990-1132, pulsante x 1237-1375): su una riga, non spezzato. 3) «Salva Goblin Warrior (Élite) nel mio bestiario» (359×64) e «Annulla» (99×46) presenti e dentro il riquadro (x 1003-1362 su colonna fino a ~1375). 4) «Annulla» chiude l'anteprima; poi salvato: messaggio «Goblin Warrior (Élite) è stato aggiunto al tuo bestiario come copia modificabile.». 5) Stessa prova sul tab Combattimento (su una copia, select «Goblin Warrior (Livello -1)» → Élite): overflow 1440/1440, «Tiro Segreto GM» alla quota del titolo (t = 576 entrambi), «Salva…» 373×64 e «Annulla» visibili. 6) Stessa prova nell'Editor Bestiario: overflow 1440/1440, «Tiro Segreto GM» 138×44, «Salva…» 326×64 e «Annulla» visibili.
- Atteso / osservato: come atteso in tutte e tre le viste. Nota: l'anteprima è lunga, quindi «Salva/Annulla» stanno sotto la piega del primo schermo (y ~1017) e si raggiungono scorrendo: nessun taglio.
- Screenshot: shots-ricontrollo/r1-archivio-elite-anteprima.png, r1-combattimento-elite-anteprima.png, r1-editor-elite-anteprima.png
- File sospetto: –
- Gravità: –

### R2 — Tratti, nota «letale», dado nel testo, tile PF (Amalgamite, Aapoph, Angelic Chorus)
- Esito: **OK**
- Passi: 1) Amalgamite: attacco «Warping Ray +27 (Letale 2d8, Magico, Gittata 30 m)»; sotto i pulsanti d'attacco la nota inline «Questo Colpo è letale 2d8: dopo il raddoppio si aggiunge 2d8.» (`.gm-crit-note`, `display:block`, visibile, 363×16 px). Nessun «Deadly»/«Range»/«ft» nei tratti. 2) Aapoph Granitescale: «Longspear +17 (Portata)», «Javelin +16 (Incremento di gittata 9 m)»; il dado nel testo «1d4» è `button.gm-dice-link`, 26×18 px su desktop (regola desktop invariata `display:inline`; il minimo 40 px è solo nella media query mobile); clic → si apre il pannello dadi «Aapoph Granitescale: Serpentfolk Venom - 1d4» con totale. 3) Angelic Chorus: tile PF = «PF · 210 · (4 segments); Thresholds 140 (3 segments), 70 (2 segments)» (valore e nota su due righe, una sola volta; niente «Thresholds 210»).
- Atteso / osservato: come atteso. (Le descrizioni restano in inglese e con «feet» nei testi: nota già nota «Nomi e descrizioni sono in inglese».)
- Screenshot: shots-ricontrollo/r2-amalgamite-colpo-nota.png, r2-aapoph-dado-testo.png, r2-aapoph-dado-clic.png, r2-angelic-tile-pf.png, r2-angelic-pf.png
- File sospetto: –
- Gravità: –

### R4 — Select «Mostro selezionato» con 4+ mostri e tab di modo (a 1440 px, IT ed EN)
- Esito: **OK** (la lista chiusa prevede mobile 375/390; qui solo desktop)
- Passi: 1) bestiario portato a 5 mostri copiando dall'archivio (Goblin Warrior, Goblin Warrior (Élite), Aapoph Granitescale, Angelic Chorus, Dark Naga). 2) `/gm/monsters?tab=combat`, IT: select 235×36 px (x 1140-1375) dentro il riquadro (x 959-1392), etichetta «Mostro selezionato:», overflow pagina 1440/1440. Tab di modo «Tavolo di Gioco & Combattimento» 330×38, «Editor Bestiario» 184×38, «Archivio creature» 201×38: ognuna su una riga (altezza 38), `scrollWidth` = `clientWidth`, `white-space: normal`, `word-break: normal`. 3) EN: «Selected monster:», select 246×36 dentro il riquadro; tab «Combat & Game Table» 240, «Bestiary Editor» 180, «Creature Archive» 198 (h 38). Anche le tab «Sessione / Libreria oggetti / Incontri» (IT) e «Session / Item library / Encounters» (EN) su una riga.
- Atteso / osservato: come atteso. Il comportamento a capo e le parole non spezzate a 375/390 restano da verificare nel giro mobile.
- Screenshot: shots-ricontrollo/r4-select-it.png, r4-select-en.png, r4-combattimento-it.png, r4-combattimento-en.png
- File sospetto: –
- Gravità: –

### R5 (parte desktop) — nessun salto e filtri di livello
- Esito: **OK**
- Passi: 1) ricerca «goblin» (22 righe), pagina scorsa a 250 px, clic sulla prima riga: `scrollY` resta 250 per 2 s (campionato ogni 250 ms) → il dettaglio, affiancato alla lista, non fa scorrere la pagina. 2) clic su un'altra riga e `scrollTo(0,0)` subito dopo: `scrollY` resta 0 per 2,5 s (nessun ritorno giù). 3) Livelli, campi «Livello minimo»/«Livello massimo»: max 2 digitato → 1334 creature; min 5 digitato (max resta 2): i campi mostrano 5 e 2, il filtro è scambiato (1864 risultati) con la nota «Il livello minimo era maggiore del massimo: i due valori sono stati scambiati.» mentre si sta digitando; Tab, digito 10 nel max → 5/10, 2090 risultati, nota sparita; clic fuori → ancora 5-10 (nessuno scambio dei valori nei campi). 4) min 8 → 8/10 (895); max 3 → 8/3, filtro scambiato con nota; clic fuori → campi **3 e 8** con nota (2485 risultati). 5) «Azzera filtri»: campi vuoti, nota sparita, 6121 creature su 6121.
- Atteso / osservato: come atteso. Osservazione minore (non è un difetto del fix): durante la digitazione di min 5 con max ancora 2 la nota di scambio compare per un istante (il filtro è già applicato scambiato) e sparisce appena il max diventa 10.
- Screenshot: shots-ricontrollo/r5-livelli-5-10.png, r5-livelli-8-3.png, r5-livelli-azzera.png, r5-desktop-dopo-risalita.png
- File sospetto: –
- Gravità: –

### R6 — GM > Incontri (salvataggio, importazione, avvio)
- Esito: **OK per salvataggio e importazione; avvio NON PROVATO** (richiede una sessione GM: «Avvia nella sessione» è disattivato senza sessione, con il suggerimento «Per avviare un incontro apri prima una sessione nella scheda Sessione.»; il QA con sessione GM è rimandato dall'utente a dopo l'accesso Google)
- Passi: 1) Tab «Incontri» nel Tavolo GM: «Nessun incontro preparato.». 2) «Nuovo incontro»: nome «Prova imboscata», creatura Goblin Warrior ×1, pericolo livello 3 «Trappola a lame» → Salva: riga **«1 creatura · 1 pericolo»** (singolari). 3) «Esporta su file» e da quel file ho preparato quattro varianti (stesso id, contenuto cambiato dove serve). Importa da file: (a) file identico → «Creature · nuove: 0 … già identiche: 5 · Incontri · nuovi: 0 … già identici: 1 — Niente da importare…», solo «Annulla». (b) **0 nuovi e 1 diverso** → nessun «Importa solo i nuovi»; solo «Importa e sovrascrivi i diversi (1)» + «Annulla». (c) **1 nuovo** (e 1 identico) → solo «Importa solo i nuovi (1)» + «Annulla», niente «sovrascrivi». (d) 1 diverso + 1 nuovo → entrambi i pulsanti con (1); confermato «Importa solo i nuovi»: «Importazione fatta · nuovi: 1 · sovrascritti: 0», lista con 2 incontri, entrambi «1 creatura · 1 pericolo».
- Atteso / osservato: come atteso. Il messaggio di avvio al singolare è in `it.ts` («{count} creatura aggiunta alla tabella» / «{count} pericolo caricato», usati da `countLabel`) ma non l'ho visto a schermo.
- Screenshot: shots-ricontrollo/r6-editor-incontro-compilato.png, r6-lista-incontri.png, r6-import-identico.png, r6-import-0nuovi-1diverso.png, r6-import-1nuovo.png, r6-import-1diverso-1nuovo.png, r6-dopo-import-nuovi.png
- File sospetto: –
- Gravità: –

### R8 — Esiti dei tiri solo a dadi fermi (statblock e cheat sheet), con dadi 3D attivi
- Esito: **OK**
- Passi (Aapoph Granitescale nel tab Combattimento; campionamento ogni 250 ms per 10 s, confronto col totale del pannello dadi): 1) Percezione +13: subito «= …» (il pannello mostra il valore provvisorio 24), dopo ~5 s «= 32» e pannello 32. 2) TS Tempra +16: «= …» → «= 24», pannello 24. 3) Attacco 1° +17: «= …» → «= 24» (dopo ~3,4 s), pannello 24. 4) Danno: «Danno: …» → «Danno: 17», pannello 17. 5) Prova semplice CD 5 (statblock): «…» → «d20 12 contro CD 5: successo», pannello 12. 6) Secondo tiro prima che il primo si fermi: Percezione, dopo 700 ms Tempra → a 0,1 s dal secondo clic Percezione mostra già un numero definitivo («= 33», uguale al totale che il pannello mostrava per quel tiro) e Tempra «= …»; dopo ~5 s Tempra «= 35», pannello 35; nessun «…» rimasto. Analogo con due attacchi (1° +17 poi 2° +12): il primo definitivo (27), il secondo «= …» → «= 16», pannello 16; con due prove semplici (CD 5, poi CD 11): «…» → «d20 8 contro CD 11: fallimento», pannello 8 (l'esito segue il d20 e la CD giusta). 7) Cheat sheet (modale «Promemoria GM», chip «Occultato (CD 5)», «Tira la prova semplice»): «In attesa dei dadi…» → «d20 5 contro CD 5: successo», pannello 5; secondo tiro a 700 ms dal primo: «In attesa dei dadi…» → «d20 13 contro CD 5: successo», pannello 13, nessun «…» rimasto.
- Atteso / osservato: come atteso: nessun esito durante il volo, a dadi fermi totale ed esito coincidono con i dadi, il tiro sostituito non resta «…». Nota: il totale che il pannello dadi mostra durante il volo è provvisorio e cambia (es. Percezione 24 → 32): è il sistema dadi esistente, e lo statblock non lo mostra più.
- Screenshot: shots-ricontrollo/r8-percezione-volo.png, r8-percezione-fermo.png, r8-attacco-volo.png, r8-attacco-fermo.png, r8-danno-fermo.png, r8-prova-semplice-volo.png, r8-prova-semplice-fermo.png, r8-due-tiri-fermi.png, r8-cheat-prima.png, r8-cheat-volo.png, r8-cheat-fermo.png, r8-cheat-due-tiri.png
- File sospetto: –
- Gravità: –
- Nota di metodo: in un giro preliminare dello script il secondo clic (Tempra, 700 ms dopo Percezione) non risultava registrato (lo statblock mostrava ancora il vecchio «= 24»); non si è ripetuto nel giro con log dell'esito dei clic (il secondo tiro parte sempre). Lo attribuisco all'artefatto dello script (clic via `evaluate` subito dopo la chiusura del pannello), ma lo segnalo.

### Anomalie fuori lista (una riga l'una, non indagate)
- Il pannello dadi (`.dice-box-overlay`) non si chiude con Esc (nessun gestore `Escape` in `GlobalDiceDisplay.tsx`), solo con il pulsante di chiusura; finché è aperto copre la pagina e intercetta i clic (Playwright non riesce a cliccare sulla lista sotto). Probabilmente voluto; segnalo solo per chi scrive script.

### Non verificato
- R7 (mobile) e la parte mobile di R4/R5 (375/390): non in questo giro.
- Avvio dell'incontro e messaggio di avvio al singolare (R6): serve una sessione GM.
- Segni di critico/fallimento critico a schermo durante il volo (R8): non campionati.

### Stato
- Dev server 5190 e Chromium chiusi a fine lavoro.
