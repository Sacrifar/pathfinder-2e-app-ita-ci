# Report ricontrollo QA mobile (fase 6, fix QF1-QF3)

- Branch `lavoro/fase6-gm-dashboard` (punta 7ecea2b3 al momento del compito), worktree del coordinatore. Nessun file del repo modificato tranne questo report e gli screenshot.
- Porta: **5195** (la 5182 era occupata da un altro dev server di un'altra sessione; 5195 era la prima libera da 5195). Dev server Vite avviato da questa sessione. Stato a fine lavoro: vedi in fondo.
- Viewport: 375x812 touch (`isMobile`, `hasTouch`) su tutti i percorsi; 390x844 su R4 (IT ed EN) e su R5 (parte scorrimento). Interfaccia in italiano salvo R4-EN.
- Chromium: build in cache `chromium-1248` (Playwright 1.64.1 da un'altra cartella di lavoro, in sola lettura: la cache `chromium-1228` citata dal playbook non esiste su questa macchina; `QA_CHROMIUM_EXE` punta a `chromium-1248`).
- Profili: `r1` (archivio, con 1 copia di Goblin Warrior), `r3` (profilo pulito creato da zero dallo script R3, poi 4 mostri copiati dall'archivio: Goblin Warrior, Aapoph Granitescale, Amalgamite, Dark Naga). Nessun PG seminato.
- Script e log: cartella di lavoro nello scratchpad della sessione (`.../scratchpad/qa/`, file `r1.mjs` … `r8.mjs`, uscite `r*.out`). Screenshot: `docs/gm-dashboard/qa/shots-ricontrollo-mobile/`.
- Il pannello dadi a schermo intero che resta aperto è B448 (noto): chiuso con la X e non segnalato.

## Riepilogo

(vedi in fondo, riempito a fine giro)

---

### R1 — Anteprima Élite: nessun scorrimento orizzontale, Salva/Annulla in vista, «Tiro Segreto GM» su una riga
- Esito: **OK** (mobile 375; la parte desktop «pulsante a destra del titolo» è fuori da questo compito)
- Passi: 1) `/gm/monsters?tab=archive` → cerca «goblin warrior» → riga «Goblin Warrior» (liv. -1) → Élite → anteprima 2) «Copia nel mio bestiario» → tab Editor Bestiario → Goblin Warrior → Élite → anteprima 3) tab Combattimento (stessa creatura) → Élite → anteprima.
- Atteso / osservato (identico nei tre contesti):
  - `scrollWidth` = `innerWidth` = 375 prima dell'anteprima e con l'anteprima aperta (archivio, editor, combattimento); nessun elemento visibile oltre il bordo destro fuori da contenitori con scorrimento (`outside` vuoto).
  - «Salva Goblin Warrior (Élite) nel mio bestiario»: x 58 → 317 (259 px, 64 px di altezza), «Annulla»: x 58 → 157 (99×46): entrambi dentro i 375 px.
  - «Tiro Segreto GM»: 138×44 px, testo su **una riga** (lo screenshot lo conferma; il conteggio automatico «2 righe» è dovuto all'icona, falso positivo).
- Screenshot: shots/r1-archivio-elite-anteprima.png, r1-editor-elite-anteprima.png, r1-combat-elite-anteprima.png
- File sospetto: –
- Gravità: –

### R2 — Archivio: Amalgamite, Aapoph Granitescale, Angelic Chorus
- Esito: **OK**
- Passi: 1) Amalgamite: lettura dei Colpi e della nota sotto i pulsanti 2) Aapoph Granitescale: lettura Colpi, misura dei dadi nel testo (`.gm-dice-link`), tocco su «1d4» (dentro «Serpentfolk Venom»), chiusura pannello dadi con la X, lettura inline 3) Angelic Chorus: tile PF.
- Atteso / osservato:
  - Amalgamite: «Warping Ray +27 (**Letale 2d8**, Magico, **Gittata 30 m**)» (non Deadly/Range, nessun ft); sotto i pulsanti d'attacco la nota inline «Questo Colpo è letale 2d8: dopo il raddoppio si aggiunge 2d8.» (visibile a schermo, non solo nel `title`).
  - Aapoph: tratti «Longspear +17 (**Portata**)», «Javelin +16 (**Incremento di gittata 9 m**)»; i dadi nel testo `.gm-dice-link` «1d4» e «2d4» sono **40×40 e 41×40 px** (prima 26-29×18). Il tocco apre il pannello dadi («Aapoph Granitescale: Serpentfolk Venom - 1d4», TOTALE 3); dopo la X il testo diventa «1d4 (4)» inline (nuovo tiro nello script di controllo, valore coerente col tiro).
  - Angelic Chorus: tile PF = «210» (numero verde) e sotto «(4 segments); Thresholds 140 (3 segments), 70 (2 segments)»; non compare «Thresholds 210». Il separatore «·» dell'atteso non è visibile (numero e nota stanno su due righe del tile): nessuna conseguenza sul contenuto.
  - Nessun overflow orizzontale (sw = 375).
- Screenshot: shots/r2-amalgamite.png, r2-aapoph.png, r2-aapoph-dado-testo.png, r2-aapoph-dado-click.png, r2-aapoph-dado-inline.png, r2-angelic.png, r2-angelic-pf.png
- File sospetto: –
- Gravità: –

### R3 — Copia dall'archivio con profilo pulito → tab Combattimento
- Esito: **OK**
- Passi: 1) profilo fresco (nessuna voce di bestiario) 2) archivio → «Goblin Warrior» → «Copia nel mio bestiario» (messaggio «Goblin Warrior è stato aggiunto al tuo bestiario come copia modificabile.») 3) tab «Tavolo di Gioco & Combattimento».
- Atteso / osservato: lo statblock della copia («Mostro selezionato: Goblin Warrior (Livello -1)», statblock completo con Élite/Debole, Percezione +2…), «Nessun mostro» assente nel testo della pagina.
- Screenshot: shots/r3-combattimento-copia.png
- File sospetto: –
- Gravità: –

### R4 — Select «Mostro selezionato» e tab di modo (375 e 390, IT ed EN)
- Esito: **OK**
- Passi: profilo con 4 mostri (opzioni: Goblin Warrior (Livello -1), Aapoph Granitescale (6), Amalgamite (13), Dark Naga (7)); `/gm/monsters?tab=combat` a 375 e 390 px, in IT e in EN.
- Atteso / osservato:

| Lingua / larghezza | sw | riquadro select | select | tab (larghezza × altezza) | parole spezzate |
|---|---|---|---|---|---|
| IT 375 | 375 | 28→347 | 45→330 (285) | 104×79 ×3 | nessuna |
| IT 390 | 390 | 28→362 | 45→345 (300) | 109×64 ×3 | nessuna |
| EN 375 | 375 | 28→347 | 45→330 (285) | 104×64 ×3 | nessuna |
| EN 390 | (vedi `r4.out`, stesso esito) | | | | |

  Il select sta dentro il riquadro (margine destro 17 px) in tutti i casi; nessun elemento fuori viewport; nessuna tab tagliata (`scrollWidth` ≤ `clientWidth`); le etichette vanno a capo tra parole intere («Tavolo di Gioco & Combattimento» su 3 righe, «Combat & Game Table»…).
- Screenshot: shots/r4-it-375-alto.png, r4-it-375-select.png, r4-it-375-tab.png (e le varianti `it-390`, `en-375`, `en-390`)
- File sospetto: –
- Gravità: –

### R5 — Archivio mobile: scorrimento al dettaglio e filtri di livello
- Esito: **livelli OK; scorrimento: primo punto OK, secondo punto NON CONCLUSIVO** (budget sessione finito prima di rifarlo)
- Passi/osservato:
  - Clic su una creatura (375 e 390 px): dopo 4 s `detailTop` = 12 px (il dettaglio è in cima alla finestra), `scrollY` 1756 (375) / 1721 (390), nessuno scorrimento orizzontale. OK.
  - Clic su una seconda creatura e `mouse.wheel(0,-5000)` dopo 150 ms: in 8 campioni (700 ms ciascuno, 5,6 s) `scrollY` resta 1756/1721 (dettaglio in cima). Non dimostra un rimbalzo: la stessa rotella funziona quando non c'è un clic appena fatto (da 1756 a 0). Non è chiaro se la rotella sia stata ignorata o annullata dal secondo scorrimento. I tentativi con gesto touch sintetico (CDP) non muovono la pagina (inconclusivi). Da rifare a mano o con campionamento ogni 100 ms (script `r5d.mjs` nello scratchpad, scritto e non eseguito).
  - Livelli (375 px): max 2 → fuori coppia: min vuoto/max 2, nessuna nota. min 5 digitato: campi 5 e 2 (la nota «…scambiati» compare già qui, con i campi non ancora scambiati: incongruenza cosmetica/bassa, vedi anomalie). Tab → max, digitato 10, Tab fuori: **5 e 10** senza scambi, nota assente. min 8 / max 3, fuori dalla coppia: campi **3 e 8** con nota «Il livello minimo era maggiore del massimo: i due valori sono stati scambiati.»; «Azzera filtri» svuota i campi e toglie la nota (6121 su 6121). OK.
- Screenshot: shots/r5-375-dettaglio-in-vista.png, r5-375-risalita-immediata.png, r5-390-*, r5-livelli-5-10.png, r5-livelli-8-3-scambiati.png
- File sospetto: src/components/desktop/GMCreatureBrowser.tsx (effetto di scorrimento, righe ~180-192) se il rimbalzo si conferma
- Gravità: n.d.

### R8 — Tiri con dadi 3D: «…» in volo ed esiti coerenti
- Esito: **PARZIALE** (budget finito; script interrotto al 3° tiro per un selettore sbagliato mio, non un difetto dell'app)
- Provato (statblock Goblin Warrior, 375 px): **Percezione** «= …» a 120 ms / 400 ms / ~1 s, assestato dopo ~1,2 s su «= 6», TOTALE del pannello dadi 6 → coincide. **Tiro salvezza Tempra** «= …» in volo, assestato dopo ~2,8 s su «= 15», TOTALE pannello 15 → coincide. Nessun esito mostrato durante il volo in entrambi.
- Non provato: attacco, danno, prova semplice (statblock), secondo tiro prima che il primo si fermi, chiusura del pannello dadi a metà volo, prova semplice del cheat sheet («In attesa dei dadi…»). Console: nessun errore/avviso rilevante nei log raccolti (R8 interrotto prima di stampare `LOGS`; negli altri percorsi `logs` vuoto).
- Screenshot: shots/r8-percezione.png, r8-tiro-salvezza.png
- Script da riprendere: `r8.mjs` nello scratchpad (`.../scratchpad/qa/`): il selettore «Tira danno» va corretto (dopo il clic sull'attacco il pulsante non è `^Tira danno$` per testo esatto; i pulsanti reali sono «+7/+3/-1», «Tira danno», «Critico»).
- Gravità: –

## Anomalie fuori lista
- La nota «Il livello minimo era maggiore del massimo: i due valori sono stati scambiati.» compare già mentre si digita (min 5 > max 2) quando i campi non sono ancora scambiati: dice «scambiati» a campi invariati. Cosmetica/bassa.
- Dopo la scelta del file di importazione l'anteprima compare sotto la lista e la pagina non scorre fino ad essa (già nota). Bassa.
- Placeholder della ricerca rapida troncato («Incantesimo, talento, azione, con…») a 375 px. Cosmetica.

## Riepilogo
- OK: R1, R2, R3, R4 (375 e 390, IT/EN), R6 (esclusa la parte «avvio»), R7, R5 (livelli).
- Non conclusivo / parziale: R5 (rimbalzo dello scorrimento), R8 (solo Percezione e TS verificati).
- Non verificabile qui: messaggio di avvio incontro al singolare (serve sessione Firebase/accesso Google).
- Nessun difetto confermato in questo giro.

## Stato a fine lavoro
Dev server 5195 avviato da questa sessione (vedi messaggio al coordinatore per lo stato). Chromium chiuso da `done()` in ogni script.

### R6 — GM > Incontri: riepilogo, importazione, avvio
- Esito: **OK** per riepilogo e importazione; **avvio non provato** (vedi sotto)
- Passi: 1) `/gm/monsters?tab=combat` → tab «Incontri» → «Nuovo incontro» → nome «QA Imboscata», creatura Aapoph Granitescale ×1, pericolo livello 3 «Trappola a lame» (semplice) → Salva 2) «Esporta su file» (JSON: `kind, version, exportedAt, monsters (4), encounters (1)`) 3) file A = export con la nota dell'incontro modificata (0 nuovi, 1 diverso) → «Importa da file» 4) annulla; file B = export + un secondo incontro con id nuovo (1 nuovo, 1 identico) → «Importa da file».
- Atteso / osservato:
  - Riga dell'incontro salvato: «QA Imboscata · **1 creatura · 1 pericolo**» (singolari).
  - File A (0 nuovi, 1 diverso): pulsanti «Importa e sovrascrivi i diversi (1)» e «Annulla»; **nessun** «Importa solo i nuovi».
  - File B (1 nuovo): anteprima «Creature · nuove: 0 · diverse dalle tue: 0 · già identiche: 4 / Incontri · nuovi: 1 · diversi dai tuoi: 0 · già identici: 1», pulsanti «**Importa solo i nuovi (1)**» e «Annulla».
  - «Avvia nella sessione»: disattivato senza sessione (title «Per avviare un incontro apri prima una sessione nella scheda Sessione.»).
  - **Non provato**: il messaggio di avvio al singolare (««…» avviato: 1 creatura, 1 pericolo.»). Avviare l'incontro richiede una sessione remota (Firebase, accesso con Google) che qui non si può aprire (credenziali dell'utente: vietato inserirle). Il testo singolare/plurale è coperto solo dalle chiavi `gm.enclib.n.*.one/other` (verificate sul riepilogo della riga, che usa lo stesso meccanismo `countLabel`).
  - sw = 375, nessun elemento fuori viewport.
  - Nota (già nota, fuori lista): dopo la scelta del file l'anteprima compare sotto la lista e la pagina non scorre fino ad essa (negli screenshot l'anteprima è a ~2000 px dall'inizio; il pulsante «Importa da file» resta in vista).
- Screenshot: shots/r6-elenco.png, r6-import-0nuovi-1diverso.png (l'inquadratura mostra solo l'intestazione del file: l'esito è nei pulsanti letti dal DOM), r6-import-1nuovo.png
- File sospetto: –
- Gravità: – (avvio: non verificabile in questo ambiente)

### R7 — Mobile, editor «Nuovo incontro»: misure dei campi
- Esito: **OK**
- Passi: tab Incontri → «Nuovo incontro» a 375×812; misure di tutti i controlli dell'editor, vuoto e dopo aver aggiunto una creatura e un pericolo.
- Atteso / osservato (px, x → r, larghezza × altezza):

| Controllo | Posizione | Dimensione |
|---|---|---|
| Nome dell'incontro | 54→321 | 267×**40** |
| Creatura del bestiario (select) | 54→286 | 232×**40** |
| Quante | 54→134 | 80×**40** |
| Nota (facoltativa) | 54→321 | 267×**40** |
| Aggiungi creatura | 54→321 | 267×46 |
| Livello del pericolo | 54→134 | 80×**40** |
| Tipo (select, stessa riga del livello) | 175→285 | 110×**40** (stesso y di «Livello del pericolo») |
| Nome (facoltativo) del pericolo | 54→321 | 267×**40** |
| Aggiungi pericolo | 54→321 | 267×46 |
| Appunti (textarea) | 54→321 | 267×71 |
| Salva / Annulla | 54→175 / 183→321 | 121×44 / 138×46 (stessa riga) |

  Tutti i campi ≥ 40 px di altezza, `scrollWidth` = 375 (anche dopo le aggiunte), nessun elemento fuori viewport; select e campo sulla stessa riga allineati (stesso `top` e stessa altezza).
- Screenshot: shots/r7-editor-alto.png, r7-editor-creature.png, r7-editor-pericolo.png, r7-editor-compilato.png
- File sospetto: –
- Gravità: –
