# Area E: dati, impostazioni, PG e creature custom — Pathfinder Dashboard

Data: 2026-11-15. Sito: https://pathfinderdashboard.com/ (v2.0). Metodo: Playwright headless (Chromium 1248, playwright-core 1.64.1), profilo pulito nello scratchpad, viewport 1600x900 (E7 anche 1024/768/390). Per sapere cosa provare ho letto anche il codice pubblico della pagina (`index.html`, `js/mainvue.js`, `js/script.js`, `playerview.html`); le prove sono comunque fatte nel browser. Dove un passo è stato fatto con `input.click()` via script (invece di un clic del mouse sull'etichetta) lo dico: l'effetto è lo stesso perché il sito usa `v-model`. Screenshot in `img/area-E/`.

Convenzione: «IT» = nota utile al confronto col nostro pannello GM (il nostro codice non è stato letto). «Non provato» = non verificato.

Stato di partenza (profilo pulito): `localStorage` contiene solo `filters` (~48 kB), `settings` (459 B), `cookieversion` = 3. Compaiono `PCs`, `encounters`, `partySize`, `partyLevel`, `CurEncIndex`, `custombestiary` solo dopo la prima modifica/uso.

Valori predefiniti delle impostazioni (letti da `localStorage.settings` al primo avvio): `clickToSeeStatblocks` ✔, `autoSearch` ✔, `sameNameInitiative` ✘, `hidePicker` ✘, `searchsuggestions` ✘, `standardDice` ✘, `autoAddPCs` ✔, `xpMode` = `unmodified`, `trackInitiative` ✘, `initiativecolumn` ✔, `acColumn` ✔, `savesColumns` ✘, `perceptionDCColumn` ✘, `commentscolumn` ✔, `contextmenubutton` ✔, `conditionTracking` ✔, `classicMode` assente (= ✘), `darkmode` ✔, `dyslexia` ✘, `colorblind` ✘, `highcontrast` ✘. Esiste anche la chiave `modifyAwardXP` (false) ma l'opzione relativa nell'HTML è commentata: resto del vecchio sistema.

---

## Percorso E1 — Impostazioni: ogni opzione, effetto su schermata, colonne del tracker, accessibilità e scorciatoie

### Apertura e struttura della modale (`E1-00-settings.png`)
- Icona ingranaggio in alto a destra (ultima della barra) apre la modale «Settings»; anche l'ancora `#settingsmodal` nell'URL. Si chiude con Esc o clic fuori dalla modale. Non ci sono pulsanti «Salva»/«Chiudi»: ogni spunta ha effetto subito e viene scritta in `localStorage.settings` al volo (watcher profondo).
- La modale è alta circa 720 px e scorre dentro sé stessa (a 900 px di altezza della finestra le ultime righe si raggiungono con lo scroll). Titolo «Settings»; 23 controlli: il primo gruppo (generale) senza intestazione, poi «Initiative table columns» e «Accessibility and Style» in grassetto; in fondo una nota per chi naviga solo da tastiera.
- Nessun testo di aiuto per voce, oltre all'etichetta.

### Le 23 opzioni, una per una (ordine nella modale)

| # | Etichetta | Predef. | Effetto osservato |
|---|---|---|---|
| 0 | Click to see statblocks (required for touchscreens) | ✔ | Con ✔: clic sulla riga della lista creature mostra lo statblock; il «+» in riga aggiunge. Con ✘ (`E1-y03-clicktosee-off.png`): il «+» sparisce (8032 → 0 pulsanti), lo statblock compare al passaggio del mouse e un clic sulla riga **aggiunge** la creatura (provato: 10 → 11 righe nel tracker). |
| 1 | update search list when you type (not recommended for less powerful devices) | ✔ | ✔: la lista si filtra a ogni lettera (digitando «angry»: 8032 → 11 righe). ✘: digitando non succede nulla (restano 8032) finché non si preme Invio (→ 11); svuotando il campo la lista si azzera subito anche senza Invio (`E1-y00-autosearch-off.png`). |
| 2 | Creatures with the same name get the same initiative value | ✘ | Vale solo per le creature **aggiunte dopo**: la nuova prende l'iniziativa dell'**ultima** creatura con lo stesso nome nell'elenco (non della prima, non la media). Prova: con Angry Fox 25/22/15 e opzione accesa due nuove Angry Fox sono entrate entrambe a 15 (= quella dell'ultima, la più bassa); le esistenti non cambiano (`E1-x01-samename.png`). Con opzione spenta le nuove prendono un d20 + bonus casuale. |
| 3 | Hide the creature picker | ✘ | Nasconde la colonna sinistra (larghezza 400 → 0); la colonna del tracker si allarga (`s4 xl5` → `s6 xl6`). Compare sul bordo sinistro in alto una piccola linguetta con l'icona «cerca creature» (`E1-y02-hidepicker.png`) che, cliccata, ripristina la colonna. Stesso effetto dell'icona occhio barrato «hide creature picker» nella colonna (provato: scrive `hidePicker:true`). |
| 4 | Search suggestions in the creature picker (suggestions saved by your browser can't be turned off) | ✘ | ✔ aggiunge un `<datalist>` con le creature **non escluse dal filtro** (8032 a filtri di default) al campo di ricerca; il browser mostra il suo menu a tendina (`E1-y01-suggestions.png`). Il testo dice che i suggerimenti salvati dal browser (autocompletamento) non si spengono. Il campo «add player character» mostra sempre una freccia ▼ (datalist dei PG salvati). |
| 5 | Standard dice roll buttons underneath statblocks | ✘ | Compaiono **6 icone di dadi** in basso allo statblock, sopra la ricerca rapida (`E1-s5-stddice.png`): cinque dadi poliedrici e un'icona a triangolo; ognuna tira il dado corrispondente. |
| 6 | Automatically add new player characters to the list when you input them in the initiative tracker … | ✔ | ✔: scrivere `Zed,5` nel campo del tracker crea anche il PG salvato (chiave `PCs`) con `initbonus:0, hp:0, ac:0, fortitude:0, reflex:0, will:0, type:'pc', displayMode:'none', pcMode:'simple'`: **l'iniziativa scritta (5) non viene salvata come bonus**, resta 0. ✘: il PG entra solo nell'iniziativa, `PCs` non cambia (verificato con `Yan,7`). La stessa casella è ripetuta nel piè di pagina della modale PG (E2): è lo stesso valore. |
| 7 | Do not adjust XP based on party size. | ✔ (radio) | XP mostrati = somma grezza; le soglie del livello di difficoltà **si spostano comunque** con il numero di PG (vedi sotto). |
| 8 | Adjust XP based on party size. | | XP mostrati = XP − (12,5 / 17,5 / 25 / 35 / 40) × (PG − 4), a seconda del livello (Trivial/Low/Moderate/Severe/Extreme). |
| 9 | XP based on encounter threat level. | | XP mostrati fissi per livello: Trivial «10 or 30», Low 60, Moderate 80, Severe 120, Extreme 160; in Extreme si aggiunge «(N xp total)». |
| 10 | Track initiative | ✘ | Aggiunge in tabella una prima colonna con l'icona «skip_next» (intestazione, «Next person's turn») e per riga un pulsante «play_arrow» («Set turn»). Dettaglio del turno: area B. |
| 11 | Initiative value column (automatically hidden on small screens) | ✔ | ✘ toglie la colonna «Init.» **e anche la maniglia di trascinamento** (`drag_indicator`): senza la colonna non si può riordinare a mano (`E1-t11.png`). |
| 12 | AC column | ✔ | Toglie/mette la colonna «AC». |
| 13 | Saves columns | ✘ | Aggiunge tre colonne «Fort / Ref / Will» con valori +N (es. Abberton Ruffian +5 +5 +2). |
| 14 | Perception DC column | ✘ | Aggiunge colonna «Perc. DC» (es. 14 per Abberton Ruffian, Percezione +4 → 10+4). |
| 15 | Comments column | ✔ | Toglie/mette la colonna «Comments» (campo di testo per riga). |
| 16 | Buttons for context menu's (you can access via right click or long tap as well.) | ✔ | ✘ toglie l'icona «more_vert» (tre puntini) da ogni riga e l'icona cestino «clear encounter» dall'intestazione; il menu resta raggiungibile col clic destro o pressione lunga (`E1-t16.png`). |
| 17 | Show conditions (click to add, or change the number. Middle mouse click to remove a condition) | ✔ | ✘ toglie la colonna «Cond.» con i pulsanti «add_circle». |
| 18 | Classic statblock mode (experimental work in progress) | ✘ | Cambia **completamente** il layout dello statblock (`E1-s18-classic.png`): titolo «Angry Fox   Creature -1», tratti come riquadri rossi (`Tiny` `Animal`), Percezione/Velocità/CA/Tempra/Riflessi/Volontà/Abilità su una riga, barra HP, attacchi in forma «Melee Jaws +8 [+3, −2] (finesse unarmed)» con danno sotto e «crit»; **non c'è l'intestazione «Offense» né le azioni con riquadro nero/verde**; spariscono la fonte («Society Scenario #1-06…»), l'icona di livello e la sezione «Other». |
| 19 | Dark mode | ✔ | ✘: tema chiaro (`E1-s19-dark-off.png`): sfondo bianco, campi HP verde chiaro, barra di difficoltà in pastello, campi PG con 0 HP in grigio. |
| 20 | Dyslexia mode | ✘ | Cambia la famiglia di font del contenuto in «Comic Sans MS, OpenDyslexic, Helvetica, Arial…» (verificato con lo stile calcolato); layout invariato. Il font OpenDyslexic non è incluso: se il PC non lo ha, usa Comic Sans. |
| 21 | Colorblind mode | ✘ | Il pallino verde di livello della lista creature diventa un **triangolo azzurro** con il livello dentro (forma invece di colore); in tabella il campo HP mostra «8 / 8» (corrente / max); la barra di difficoltà cambia palette (`E1-s21-colorblind.png`). |
| 22 | High contrast mode (work in progress) | ✘ | Sfondo nero puro, intestazioni con riquadro, bordi attorno agli elementi dello statblock, HP con «/ max», barra difficoltà con **tacche nere** tra i livelli; testi più bianchi (`E1-s22-highcontrast.png`). |

Nota in fondo alla modale: «For those navigating with only a keyboard: "[" takes you to the first column, "]" takes you to the second column, and "\" takes you to the statblock.»

### Effetto dei tre modi XP (provato con 3 creature di livello −1, party livello 1)
La somma XP grezza è 60. Testo della barra per dimensione gruppo 1/3/4/5/8/10:

| Modo | 1 PG | 3 PG | 4 PG | 5 PG | 8 PG | 10 PG |
|---|---|---|---|---|---|---|
| unmodified | Extreme (60 xp, 60 gp) | Moderate (60 xp, 18 gp) | Low (60 xp, 13 gp) | Trivial (60 xp, 0 gp) | Trivial (60 xp, 0 gp) | Trivial (60 xp, 0 gp) |
| modify | Extreme (180 xp, 60 gp) | Moderate (85 xp, 18 gp) | Low (60 xp, 13 gp) | Trivial (47.5 xp, 0 gp) | Trivial (10 xp, 0 gp) | Trivial (**−15 xp**, 0 gp) |
| perthreat | Extreme (160 xp, 60 gp) (60 xp total) | Moderate (80 xp, 18 gp) | Low (60 xp, 13 gp) | Trivial (10 or 30 xp, 0 gp) | idem | idem |

Osservazioni: in tutti i modi la **soglia di difficoltà** si sposta con il numero di PG (soglie Trivial/Low/Moderate/Severe 50/70/100/140 + 12,5/17,5/25/35 per PG extra); il tesoro dipende da `partyLevel` (tabelle della Gamemastery Guide: Low 13 gp a livello 1). Il modo «modify» può dare **XP negativi** con 10 PG (difetto del sito). Party Size ha limite 1–10 (i pulsanti − e + non vanno oltre, provato); Party Level 0–20.

### Scorciatoie da tastiera
- `[` → focus sul campo di ricerca creature (`#search`); `]` → focus sul campo «add player character»; `\` → focus sul blocco statblock (se non c'è uno statblock aperto il focus non si sposta; l'area C lo aveva visto spostarsi su `DIV.statblocks.statblock` con uno statblock aperto). I tre tasti hanno `preventDefault`, quindi **non si possono digitare** `[`, `]`, `\` in nessun campo (provato: `[` dentro la ricerca sposta il focus lasciando il campo vuoto). Esc chiude i menu contestuali.

### Persistenza e robustezza delle impostazioni
- Dopo `reload` tutte le spunte provate tornano come impostate (dislessia, nascondi picker, dadi standard); la classe di stile su `.row` è `row dark dyslexia`.
- Se la chiave `settings` manca: il sito la ricrea con i valori predefiniti (senza `classicMode`).
- Se `settings` contiene solo `{"darkmode":false}` (salvataggio vecchio/parziale): le chiavi mancanti prendono il valore predefinito **tranne `autoSearch`, che diventa ✘** (diverso dal valore di un profilo nuovo): un utente con salvataggio parziale perde la ricerca automatica. (Verificato leggendo `localStorage.settings` dopo il reload.)

### Cose che non ci sono
- Nessuna voce per lingua (solo inglese), dimensione del testo, ordine delle colonne, né «ripristina predefiniti».
- Nessuna impostazione cambia la Player view: quella ha i propri interruttori (E5).

### Note per il confronto (IT)
- Colonne del tracker a spunte singole + tre modi XP + stili di accessibilità (dislessia, daltonici, alto contrasto, modalità classica) sono un blocco compatto da confrontare con le nostre impostazioni del pannello GM.
- I tre modi XP sono un punto di scelta da decidere (aggiustato per taglia vs fisso per soglia).

---

## Percorso E2 — Manage Player Characters: aggiunta, modifica, eliminazione, campi, import/export

### Apertura e struttura (`E2-01-modale-pg.png`)
- Icona «Manage Player Characters» (sagoma con tre persone) nella barra in alto a destra (terza); ancora `#PCsModal`. Sotto una certa larghezza confluisce nel menu a tre puntini (E7).
- Modale larga 90 % × alta 80 %. Titolo «Add Player Characters». Sotto il titolo un testo grigio piccolo (stato di caricamento: «looking up info for "…"» / «done converting NAME!») visibile solo durante/dopo una conversione Pathbuilder.
- Una **riga per PG**: nome (testo grande, non editabile in riga), due radio «simple» / «pathbuilder», cestino (`delete`), freccia di apertura (`expand_less` = chiusa, `expand_more` = aperta). Righe separate da una riga grigia.
- In basso a destra, sopra il piè: pulsante blu «Add Player Character».
- Piè della modale: casella «Auto add new player characters to the list when you input them in the initiative tracker? (recommend to turn this off if you use this dedicated screen for it)» (stesso valore di `settings.autoAddPCs`, E1 #6), pulsante «Import from file» (`.pfdashpcs`), pulsante «Export as file».
- Stato vuoto (nessun PG): solo titolo e pulsante «Add Player Character» (nessun testo guida; non inquadrato a schermo, descritto dal DOM).

### Aggiungere e modificare un PG «simple» (`E2-02`…`E2-04`)
- «Add Player Character» aggiunge in fondo un PG `{name:'Unnamed PC', initbonus:0, hp:0, ac:0, fortitude:0, reflex:0, will:0, displayMode:'none', pcMode:'simple'}` (manca `type:'pc'`, che il tracker aggiunge poi da sé). La riga nasce **chiusa**.
- Freccia di apertura: mostra una tabella di 7 campi con intestazioni «Name | Initiative Bonus | Max HP | AC | Fortitude bonus | Reflex bonus | Will bonus» (un `input` di testo per il nome e sei `number`). Ogni modifica scrive subito in `localStorage.PCs` (compare la proprietà `open:true`, che è dello stato dell'interfaccia ma viene salvata e poi esportata con il PG).
- Nessuna validazione: sono accettati HP negativi (−5), AC 1000, bonus decimali (2,5), nome vuoto/duplicato. Il nome mostrato in riga segue il campo al volo.
- Chiudere la riga con la freccia nasconde i campi (dati intatti).
- Eliminazione: cestino rimuove la riga **subito, senza conferma né annulla** (`PCs.splice`).

### Modo «pathbuilder» (`E2-05-modo-pathbuilder.png`)
- Radio «pathbuilder»: il pannello della riga cambia in due pulsanti blu «Import with ID» e «Import JSON file» e una `textarea` disabilitata a destra con il JSON del PG (`name`, `initbonus`, `hp`, `ac`, `fortitude`, … `pcMode:'pathbuilder'`). Tornando a «simple» i valori ritornano nei campi (i dati sono gli stessi).
- **«Import with ID»**: chiede con `prompt` un ID Pathbuilder e chiama `https://pathbuilder2e.com/json.php?id=…`. **NON provato** (chiama un servizio esterno; divieto del brief). Noto dal codice: se l'ID non è un numero la richiesta parte lo stesso con `id=NaN`; esito errore → `alert('Error fetching PathBuilder JSON: …')`.
- **«Import JSON file»** (`accept=".json"`): provato con file finti:
  - file `.txt` / non `.json` → alert «Please upload a valid JSON file.»;
  - JSON senza chiave `build` → alert «the JSON file you uploaded is not from a compatible version of PathBuilder.»;
  - JSON con `build` (ho costruito un'export Pathbuilder finto minimo di un Guerriero di livello 3: nome, classe, caratteristiche, proficienze, una Lore, senza armi/talenti/incantesimi) → conversione completa (testo «done converting Fake Fighter!»). Il PG nella lista viene **sostituito** da un oggetto-statblock completo: PF 44 (= 8 + (10+2)×3), CA 17, Percezione +8, tiri salvezza +9/+9/+6, abilità (acrobatics +7, athletics +11, intimidation +5, survival +6, «Warfare lore» +5), velocità 25 ft, linguaggi, tratti (allineamento, taglia, ascendenza, retaggio, background), fonte «PathBuilder JSON file», 6 caratteristiche come modificatori (Str +4 …).
  - Aggiunto al tracker (digitando il nome) e cliccato: lo **statblock** del PG si mostra come quello di una creatura (`E2-09-pb-in-tracker-statblock.png`), con HP 44/44, sezioni «Offense» e «Other» vuote (il mio JSON non aveva armi/talenti), iniziativa = d20 + Percezione.
  - Dopo la conversione la riga della lista torna **chiusa** e le radio continuano a mostrare lo stato precedente («simple» selezionato nel DOM); il PG ha `pcMode:'pathbuilder'`, `displayMode:'json'`.
  - Dal codice: la conversione cerca armi, armature, equipaggiamento, talenti, incantesimi e rituali in un database locale (`assets/quickLookupDatabase/…`, nessuna richiesta esterna) e crea i colpi con bonus. **Non provato** con armi/talenti/incantesimi veri (non ho un export Pathbuilder reale; il mio file finto non li contiene).
  - Nota IT: il nostro progetto ha tolto l'import Pathbuilder per decisione dell'utente; qui serve solo come descrizione di una funzione del concorrente.

### PG nel tracker
- Campo «add player character ([name],[initiative])»: nome + invio crea una riga PG; con `nome,numero` fissa l'iniziativa. Se il nome coincide con un PG salvato, usa PF/CA/salvezze del salvato (`hp` = `max` = PF salvati; CA; tre salvezze) e, senza numero, tira d20 + `initbonus` (se `initbonus` = 0 usa «livello del gruppo + 5» + d20, cioè una stima). Se il PG è Pathbuilder (`displayMode:'json'`) copia tutto lo statblock e tira d20 + Percezione.
- Provato: `Test Hero` salvato (bonus 6, PF 30, CA 20, tre salvezze 9/7/5) → in tracker iniziativa 19, PF 30, CA 20. Kyra (bonus 0) → 16 (scritta a mano). Zed (bonus 0) → 24 (stima: d20 + 1 + 5).
- «Add all saved player characters» (`group_add`): aggiunge **tutti** i PG salvati, anche se già presenti: provato con Kyra e Zed già in tracker → comparsi **due Kyra** e **due Zed** (`E2-06-group-add.png`). Nessun controllo duplicati.
- `person_add` accanto: stessa cosa del tasto Invio sul campo.
- Il campo ha un `<datalist>` con i nomi dei PG salvati (freccia ▼ visibile).
- Dettagli di iniziativa, HP e riordino del tracker: area B.

### Import/export file dei PG
- «Export as file» scarica `PFDash Player Characters AAAA-MM-GG HH:MM:SS.pfdashpcs` (data/ora UTC, con due punti e spazio nel nome): JSON indentato con l'array `PCs` completo (inclusi `open`, e per i PG Pathbuilder l'intero statblock e `originalCreature`). Provato: 3 PG → 594 byte.
- «Import from file» (`.pfdashpcs`):
  - **aggiunge** i PG del file non già presenti: confronto per `JSON.stringify` identico dell'intero oggetto (non per nome): reimportare il proprio export non duplica; importare un file con gli stessi nomi ma dati diversi crea omonimi.
  - Provato: file con 2 PG nuovi → aggiunti (Imported A, Imported B) senza avviso; rimportare un file con gli stessi dati → nessun cambiamento (selezionare lo **stesso file due volte di seguito** non genera nemmeno l'evento di cambio: occorre scegliere un altro file).
  - File non JSON → nessun messaggio all'utente; errore in console («Unexpected token…»); lista invariata. JSON non-array (oggetto) → errore in console «data.forEach is not a function», nessun avviso.
  - Difetto del sito (da codice e verificato): dopo l'import il codice chiama `saveCustomBestiary()` (creature custom) invece di salvare i PG; in pratica la chiave `custombestiary` compare in `localStorage` anche se non si è mai usata quella funzione; i PG si salvano comunque grazie all'osservatore su `PCs`.

### Note per il confronto (IT)
- I PG sono davvero minimi (nome, bonus iniziativa, PF, CA, 3 salvezze): niente scheda. Il vantaggio è la modalità Pathbuilder (statblock completo da export di un altro tool) e il formato `.pfdashpcs` per passare i dati tra dispositivi.
- Mancanze: nessuna conferma di eliminazione, nessun controllo duplicati nell'aggiunta di gruppo, nessun campo percezione/abilità per i PG «simple».

---

## Percorso E3 — Custom Creatures: campi, validazione, immagine/link, memoria, import/export

### Apertura e struttura (`E3-01-modale-vuota.png`, `E3-03-riga-compilata.png`, `E3-05-due-righe.png`)
- Icona «Custom creatures» (maschera/mostro) nella barra (seconda); ancora `#customcreaturesmodal`. Modale 90 % × 80 %. Titolo «Custom Creatures (Work in Progress)».
- Tabella con intestazioni: **Name\*** · Traits (separated by space) · **Level\*** · HP · AC · Fort. · Ref. · Will · **Statblock Image / link\*** (gli asterischi rossi indicano i campi obbligatori: nome, livello, immagine/link) · (colonna vuota per il pulsante elimina).
- Stato vuoto: solo l'intestazione e il pulsante «Add Creature» (a destra) + testo esplicativo («Linking to statblock images saves a lot of memory. Make sure the link works by seeing if a little image thumbnail shows up next to the link. Some websites like Imgur don't allow cross-site image referencing (sites like postimages do). Keep in mind that images are saved seperately in your encounter cookies as well…») + avviso sicurezza («Only import files from sources you trust…»).
- Piè della modale (da sinistra a destra): **indicatore di memoria** (barra di avanzamento + «Local Storage: 0.1 / 5.0 MB»; il testo si nasconde sotto una certa larghezza, la barra sotto un'altra), «Import file» (`.pfdashcustomcreatures`), casella «Overwrite?», «Export as file», pulsante blu «Save and Apply» (chiude la modale).

### Campi per riga (10 controlli)
`name` (testo), `traits` (testo separato da spazi → diventa array), `level` (numero, `min=-1` `max=25`), `HP` (numero → `hp.max`, e `hp.value` = max alla modifica), `AC`, `Fort.`, `Ref.`, `Will` (numeri), pulsante «Upload» (file immagine, `accept=image/*`), campo testo per link o immagine incollata, miniatura 40×40 px accanto al link (mostra se il link carica), pulsante `close` (elimina).
- Valori nascosti creati dal pulsante «Add Creature»: `type:'Custom'`, `source:'homebrew'`, `path:'custom'`, `initiative:0`, `initiativebonus:5`, `conditions:[]`, `color:'#fff'`, note vuote per HP/CA/salvezze.
- **Livello**: cambiarlo calcola `initiativebonus` da una tabella per livello (−1 → 5, 0 → 6, 1 → 7, 2 → 8, 3 → 9, 4 → 11, 5 → 12, … 25 → 38). Provato: livello 5 → bonus 12. `max=25` vale solo per le frecce: digitando 99 il campo accetta 99.
- **Tratti**: la stringa si divide su spazi (`Large Dragon Fire` → 3 tratti); campo vuoto → un tratto vuoto. Provato: nel selettore la riga mostra «Large, Dragon, Fire».

### Validazione e salvataggio
- «Add Creature» aggiunge la riga in memoria ma **non salva** (`custombestiary` in `localStorage` resta com'era). Digitare nei campi neanche salva. Si salva con: «Save and Apply», il caricamento di un'immagine con «Upload»/incolla, l'eliminazione di una riga, l'import da file (con un ritardo, vedi sotto).
- «Save and Apply» fa il controllo dell'immagine: per ogni creatura il testo (minuscolo) deve iniziare per `data:image` o `http`; altrimenti mostra `alert("<nome> doesn't have an image, or URL. Please only paste images, or links to images in the 'Statblock Image / link' cell.")` e scrive un errore in console, **ma salva ed applica comunque la creatura** (il `return` è dentro un `forEach`, non ferma nulla) e la modale si chiude. Provato: «Test Dragon» senza immagine → alert, creatura salvata e comparsa nell'elenco; l'alert ricompare **a ogni caricamento della pagina** finché una creatura non ha immagine/link valido.
- Nessun controllo su nome vuoto, livello fuori scala, duplicati, né sull'URL (provato `http://localhost:1/goblin.png`, link inesistente: accettato; la miniatura resta vuota).
- Un file di testo caricato con «Upload» (aggirando il filtro `accept`) diventa `data:text/plain;base64,…` ed è accettato come «immagine» salvata (con l'alert del controllo al salvataggio successivo).

### Immagine / statblock di una creatura custom
- «Upload»: legge il file come `data:` URL e lo mette nel campo (e salva). Provato con un PNG 600×400 (19 KB) → campo con `data:image/png;base64,…` (25.866 caratteri) + miniatura a destra (`E3-04-immagine-caricata.png`). Anche incollare un'immagine (Ctrl+V) nel campo link la converte (da codice; non provato con la clipboard reale).
- Nel selettore creature la creatura custom appare in ordine **livello poi nome** con il pallino di livello; i suoi tratti compaiono sotto il nome (`E3-07`: «Test Dragon · Large, Dragon, Fire · 5»). Il pallino di livello è **grigio** per livello 5 contro gruppo 1 (differenza > 4); quando la differenza è piccola prende i colori normali.
- Clic sulla riga nel selettore o sulla riga nel tracker → lo **statblock è solo l'immagine** a tutta colonna (`E3-07-statblock-custom-dal-tracker.png`), nessun testo, nessun tiro cliccabile, nessun HP derivato; PF/CA/salvezze della riga del tracker si prendono dai campi numerici.
- Aggiunta al tracker: iniziativa = d20 + bonus del livello (provato 26 = d20 + 12), PF e CA precompilati dai campi (60/22). Le tre salvezze non sono visibili senza la colonna «Saves» (E1 #13).
- Icona «Add as elite, or weak version» su una creatura custom: apre il `prompt` «enter new level» (valore di partenza = livello della creatura); accettando aggiunge la creatura senza errori (la versione élite/debole usa `setnewlevel` sul JSON: **non verificato** che per una creatura custom cambi PF/CA).
- Sorgenti/filtri: le creature custom hanno `source:'homebrew'` e compaiono nel gruppo «Other» dei filtri delle fonti (il sito ha una voce «homebrew» tra le fonti: provato per nome).

### Eliminare, salvare, ricaricare
- `close` (X) elimina la riga e **salva subito**. La creatura già nel tracker resta lì (è una copia); nell'elenco di sinistra resta finché non si preme «Save and Apply» o non si ricarica la pagina (provato: dopo l'eliminazione `bestiary` conteneva ancora «Test Dragon»).
- Chiudere la modale con Esc/clic fuori senza «Save and Apply»: le righe nuove restano **in memoria** (riaprendo la modale ci sono ancora) ma non in `localStorage`; dopo un `reload` spariscono (provato con «Unsaved Newt»: 3 righe → 2 dopo il ricaricamento).

### Memoria (indicatore 0.0 / 5.0 MB) e limite
- L'indicatore calcola i byte di **tutto** `localStorage` (non solo le creature) con `unescape(encodeURIComponent(JSON.stringify(localStorage))).length` e li mostra su 5,0 MB, a un decimale; appena aperta la modale in un profilo con solo filtri/impostazioni segna 0,1 MB; con un PNG da 2 MB caricato segna 2,8 MB (base64 = +33 %).
- Provato il limite: un file da **4 MB** (→ 5,6 MB base64) → `localStorage.setItem` lancia «exceeded the quota» (errore solo in console), il meter **non cambia** (0,2 MB), la riga conserva l'immagine in memoria ma non è salvata e sparisce al ricaricamento: **nessun avviso all'utente**. Con due file da 2 MB: il primo si salva (2,8 MB), il secondo fallisce nello stesso modo (`E3-10-storage-over.png`).
- L'avviso «Your personal storage … is exceeding 5 megabytes» compare solo se i byte contati superano 5.242.880, cosa che un browser con quota 5 MB di fatto non lascia mai accadere: l'avviso è in pratica inutile.

### Import / export file (`.pfdashcustomcreatures`)
- «Export as file» scarica `PFDash Custom Creatures AAAA-MM-GG HH:MM:SS.pfdashcustomcreatures`: JSON indentato dell'array completo (provato: 2 creature = 27.204 byte, perché l'immagine è dentro).
- «Import file» **accoda** le creature del file a quelle esistenti, senza controllo duplicati (provato: 2 + 2 = 4, «Test Dragon» due volte). Con «Overwrite?» spuntato **sostituisce** l'elenco col contenuto del file (provato: 4 → 2).
- File non JSON → nessun avviso; errore in console («Unexpected token…»); elenco invariato.
- Come per i PG: selezionare lo stesso file due volte di fila non ripete l'import.
- Nota: il salvataggio avviene subito dopo la lettura (asincrona) e non dopo: per qualche millisecondo `localStorage` contiene lo stato precedente all'import; con la modale poi chiusa con «Save and Apply» l'elenco si allinea.

### Note per il confronto (IT)
- La funzione delle creature custom è «solo immagine più qualche numero»: nessun editor di statblock (azioni, tratti, incantesimi). Le uniche statistiche usate dal tracker sono PF, CA, livello e bonus iniziativa derivato dal livello; le tre salvezze sono in tabella.
- Il peso delle immagini in `localStorage` è il vero limite; non c'è compressione, né avviso, né esportazione separata delle immagini.

---

## Percorso E4 — Import/export incontri (`#exportmodal`)

- Si apre dall'icona «devices» (title «import/export encounters», 4ª della barra a ≥ 1430 px) o dal menu a tre puntini (voce «Import/export encounters») sotto quella larghezza. Modale 90 % di larghezza. Titolo «Import / Export Encounters», testo («Your encounter cookies are displayed below when you opened this window. You can copy these … paste it in the text area below, and hit 'Apply and Refresh' to load the cookies.»), avviso sicurezza, grande `textarea`, e 6 pulsanti: **Import** (file `.pfdashencounters`), **Export**, **Clear**, **Copy**, **Paste**, **Apply and Refresh** (blu) (`E4-01-modale-export.png`).
- **Cosa contiene**: solo la chiave `encounters` (JSON dell'array di incontri: ogni incontro `{name, combatants[], roundNum, showNotes, notes}`; ogni combattente è l'intero JSON della creatura con PF, CA, condizioni, colore, commenti, iniziativa; per una creatura custom anche l'immagine). Provato: 16 combattenti = 89.602 caratteri. **Non contiene** PG salvati, creature custom, impostazioni, filtri, party size/level. (La FAQ dice che si possono trasferire «encounters, settings, and custom creatures and PCs»: in realtà servono tre export distinti.)
- Il testo viene messo nella `textarea` **solo dal clic sull'icona della barra** (`onclick` che copia `localStorage.encounters` in `innerText`). **Bug di riga di menu**: a < 1430 px il modale si apre dal menu e la `textarea` risulta **vuota** (provato a 1024, 768 e 390 px: lunghezza 0); premere «Export» da lì scarica un file vuoto. Inoltre, se si modifica a mano la `textarea` e la si richiude, alla riapertura **non si aggiorna** più (dirty: provato «EDITED BY HAND» rimasto anche dopo aver cambiato l'incontro).
- **Export**: scarica `PFDash Encounters AAAA-MM-GG HH:MM:SS.pfdashencounters` con esattamente il testo della `textarea` (uguale a `localStorage.encounters`, 89.602 byte).
- **Clear**: svuota la `textarea` (non tocca i dati salvati). **Copy**: seleziona e copia (`execCommand`); provato con permessi clipboard concessi: 89.602 caratteri copiati. **Paste**: se il browser non ha `navigator.clipboard.readText` mostra «Your browser is blocking the website from reading your clipboard. You will have to paste manually.»; altrimenti svuota e incolla (provato Clear → Paste: testo ripristinato).
- **Import**: legge il file in `textarea`, **senza applicarlo** (provato: dopo la scelta il file era nella `textarea` e `localStorage` invariato).
- **Apply and Refresh**: scrive la `textarea` in `localStorage.encounters` **sostituendo tutto** e ricarica la pagina. Provato:
  - file con 2 incontri («Imported Enc» con 2 combattenti + «Second imported») → tab e righe corrispondenti dopo il ricaricamento (`E4-02-dopo-import-file.png`);
  - testo vuoto → una scheda vuota «encounter 1», `encounters` rimosso (`E4-03`);
  - `null` → una scheda vuota «encounter 1» (`encounters` ricreato);
  - `[]` → errori in console («reading 'combatants'») e interfaccia con tab «encounter 1» ma incontro non utilizzabile (`E4-04-array-vuoto.png`);
  - testo non JSON → `localStorage.encounters` resta il testo spazzatura; al ricaricamento il parsing fallisce e **il resto del caricamento si interrompe**: l'app si apre «a metà» (nessun «+» nella lista creature, nessun pulsante «add all PCs», barra difficoltà vuota; `E4-05-testo-non-json.png`). È lo scenario «everything is stuck» della FAQ; **si può recuperare** riaprendo il modale (si apre), ma solo svuotando la `textarea` e applicando (non provato dall'interfaccia in questo stato; provato impostando i dati via script).
  - Su ogni caricamento con incontri salvati in console compare «Cannot read properties of undefined (reading 'classList')» (calcolo XP prima del montaggio): innocuo.
- Nessuna conferma prima di «Apply and Refresh» (sovrascrive tutti gli incontri); nessuna validazione.

## Percorso E5 — Player view (`/playerview.html`, due pagine nello stesso contesto)

- Si apre dall'icona «Initiative list player view» (nuova scheda `target=_blank`; sotto 1430 px dal menu a tre puntini). Titolo pagina «Pathfinder Dashboard player view». Pagina solo-lettura (ma i campi HP e Commenti sono `input` modificabili, vedi sotto), tema scuro sempre, ingrandita (font 20 px).
- Contenuto: tabella (stessa del tracker) + barra di 8 spunte in basso (`E5-02-playerview-default.png`). **Default (non salvati)**: Initiative Tracking ✘, Show Initiative ✔, Show HP ✔, Hide HP Number ✔, Show AC ✘, Show Saving Throws ✘, Show Conditions ✔, Show Comments ✔. Colonne risultanti: Init. · Name · HP · Cond. · Comments.
- **Aggiornamento live**: la pagina rilegge `localStorage` **ogni secondo** (`setInterval` 1000 ms) per `CurEncIndex` e `encounters`; nessun evento `storage`, nessuna connessione. Provato con due pagine: su A cambio PF di Adept 3, di Angry Fox 0 (morto), di Kyra 25 e commento di Borin → su B comparsi entro 1,6 s (`E5-03`/`E5-04`). Funziona solo nello **stesso browser/profilo**: in un secondo profilo del browser la Player view mostra 0 righe (`E5-09`).
- Cosa mostra per riga: iniziativa (arrotondata, grigia), nome con pallino di colore e numero per le creature omonime (stessi dei colori del tracker), PF (campo colorato per fascia di salute: `hpgrey` sempre; rosso > 12,5 %, arancio > 37,5 %, giallo > 67,5 %, verde > 87,5 %; con «Hide HP Number» il **numero è trasparente** ma il colore resta), CA, salvezze (+N), icone condizioni con numero, commenti.
- **Opzioni (provate una per una)**:
  - *Initiative Tracking*: aggiunge colonna con `skip_next` in intestazione e `play_arrow` per riga; la riga del turno è evidenziata (`highlighted`). Provato: A con «Track initiative» acceso e «Set turn» su Kyra → su B (con la spunta accesa) Kyra evidenziata (`E5-07`); dopo «skip_next» su A passa a Borin e B segue entro un secondo. **Il pulsante `skip_next` su B non avanza il turno** (provato: dopo il clic Kyra restava evidenziata).
  - *Show Initiative*: toglie/mette «Init.». *Show HP*: toglie/mette la colonna PF. *Hide HP Number* (`E5-05-toggle-3.png`): ✘ mostra i numeri. *Show AC*: colonna CA (Angry Fox 15, PG 0). *Show Saving Throws*: Fort/Ref/Will (+5 +6 +4; PG +0). *Show Conditions* / *Show Comments*: tolgono la colonna.
  - Le opzioni **non vengono salvate**: dopo il ricaricamento tornano ai predefiniti (provato: `01110011`). Le impostazioni del sito principale (E1) **non** influenzano la Player view (nemmeno daltonici/alto contrasto/dark).
- **Modifiche fatte su B**: i campi HP e Commenti sono modificabili, ma entro ~1 s vengono sovrascritti dal valore di `localStorage` (provato: scritto «B typed this» e PF 99 → dopo 1,6 s tornati allo stato di A) e non arrivano mai ad A: sembrano modificabili ma non lo sono.
- **Incontri**: B segue l'incontro con `CurEncIndex` (cambiato da A solo quando si clicca una scheda): passando da A a un 2° incontro vuoto B mostra tabella vuota (`E5-08`); tornando al 1° B ricarica 5 righe. Se `CurEncIndex` punta a un indice che non esiste B va in errore in console.
- **Cosa i giocatori vedono dei mostri**: i nomi reali, il colore di fascia di salute, le condizioni, i commenti. Non c'è modo di nascondere un combattente o di mascherarne il nome.
- Larghezze: vedi E7 (Player view senza scroll orizzontale a 1024/768/390).

## Percorso E6 — Persistenza: chiavi, limiti, recupero

- Chiavi viste in `localStorage` con uso pieno: `settings` (~0,5 kB), `filters` (~48 kB), `encounters` (25–90 kB), `PCs`, `custombestiary` (immagini incluse), `partySize`, `partyLevel`, `CurEncIndex` (solo dopo aver cliccato una scheda), `cookieversion`. Ogni modifica si salva da sola (osservatori profondi); nessun pulsante «Salva».
- **Versione**: `cookieversion` mancante o ≥ versione minima compatibile: nessuna domanda. Se è inferiore (provato con `1`), al caricamento compare un `confirm`: «Your cookies are outdated and may break the app. Apologies for the inconvenience. / Press 'OK' to clear your cookies. / Press 'Cancel' to keep your old cookes. This WILL cause unexpected behavior, but you can take notes of the data you don't want to lose (not recommended)». **OK** → cancella tutto `localStorage` (restano filtri e versione ricreati), pagina in stato iniziale. **Annulla** → carica comunque i dati (provato: 5 righe, due incontri, lista creature con «+»), non aggiorna la versione, e la domanda **ricompare a ogni caricamento**.
- **Dati rovinati** (provato uno per volta, valore spazzatura al posto del JSON): `PCs` → errore in console, app utilizzabile ma resto del caricamento saltato; `filters` → errore, la lista creature appare **non filtrata** (8078 righe invece di 8033: tornano anche le «vecchie versioni»); `settings` → errore, **nessun «+»** nella lista (app a metà); `encounters` → come E4; `custombestiary` → errore, creature custom assenti; `partySize` = «abc» → il contatore mostra **NaN**; `partyLevel` = 99 → limitato a 20; `CurEncIndex` = 7 → ignorato dall'app principale (errori solo nella Player view). Nessun messaggio all'utente per nessuno di questi casi.
- **Scheda attiva dopo il ricaricamento**: l'app principale riapre **sempre il primo incontro**, anche se `CurEncIndex` = 1 (provato: dopo clic sulla 2ª scheda e reload tornava la 1ª), mentre la Player view segue `CurEncIndex`: le due viste possono mostrare incontri diversi finché non si clicca una scheda.
- **Due schede del sito aperte insieme**: l'ultima che scrive vince, intere chiavi sovrascritte (provato: «FromTab1» aggiunto nella scheda 1 non è comparso nella scheda 2 [nessun aggiornamento live], poi «FromTab2» ha sovrascritto `encounters` e `PCs`: «FromTab1» perso). Nessun evento `storage`.
- **Navigazione privata / pulizia**: in un contesto Playwright non persistente `localStorage` funziona ma si perde alla chiusura (profilo separato: Player view vuota); la FAQ avverte di non usare la modalità in incognito. Finestra privata reale: **non provato**.
- Limite 5 MB: vedi E3 (errore silenzioso in console se supera la quota; avviso dei 5 MB inutile).
- «Everything is stuck»: la FAQ rimanda a «Google how to clear localStorage» invece di offrire un pulsante di reset nel sito.

## Percorso E7 — Responsività (1024, 768, 390 px) — PARZIALE

Soglie delle icone (CSS `hideBelowN`): le icone della barra compaiono dalle larghezze seguenti (min-width): cheat sheet 500 px, creature custom 725, PG 965, Roll history 620, Settings 400, Discord 1090, Info/FAQ 1215, player view/import-export/donate 1430 px. Sotto la soglia la voce finisce nel menu a tre puntini (`more_vert`).
- **1024×768** (`E7-1024-00-principale.png`): tre colonne 341/341/341 px, nessun scroll orizzontale; font 14,5 px; icone visibili: cheat sheet, custom creatures, PG, Roll history, settings, more_vert; menu: Initiative list player view, Import/export encounters, Join the discord, Donate, Info, FAQ (`E7-1024-01-menu.png`). Tabella tracker: Init.|Name|HP|AC|Cond.|Comments|cestino (nome a capo su 2 righe; colonna Comments tagliata a destra). Modali a 90 % larghezza tranne Settings/Info/FAQ (563 px) e Roll history (563×105); il piè della modale Import/export è **tagliato in basso** a 768 px di altezza (i pulsanti sono a metà, `E7-1024-export.png`). Export aperto dal menu → textarea vuota (E4).
- **768×1024** (`E7-768-*`): colonne 256/256/256; **la colonna «Init.» sparisce** (hide-on-med-and-down: ≤ 992 px) e con essa la maniglia di riordino; icone: cheat, custom, Roll history, settings, more_vert (PG passa al menu); font 11,7 px. Tutti i modali si aprono (PG da menu).
- **390×844 (mobile emulato, touch)** (`E7-390-00-principale.png`): **il layout non si impila**: restano tre colonne da 130 px ciascuna (col s4), contenuto troncato; nella lista creature non si vedono né «Lvl» né «+» (clip), il campo cerca è largo ~45 px, il campo «add player» ~45 px; la barra di icone è solo `more_vert` (Settings a ≥ 400 px: a 390 va nel menu); tab di incontro tagliate («Rename…»). Il menu contiene: Cheat sheet, Manage custom creatures, Manage player characters, Initiative list player view, Roll history, Import/export, Join the discord, Donate, Info, FAQ, Settings. Tutti i modali si aprono e sono usabili (larghezza 312–351 px; il cheat sheet ha overflow orizzontale: provato `scrollWidth > clientWidth`). Con «hide creature picker» le colonne diventano 195/195 (`E7-390-03`). Tocco su riga lista creature: lo statblock si carica nella 3ª colonna da 130 px (testo molto stretto). Pressione lunga su una riga del tracker (touch emulato via CDP): si apre il menu «Rename / Edit Initiative / Duplicate / Change Level / Select color / …» (`E7-390-05`).
- Player view: nessuno scroll orizzontale a 1024/768/390 px; 8 spunte sempre presenti (`E7-*-pv.png`).
- Non provato: orientamento orizzontale, 600 e 992 px esatti, effetto di «Initiative value column» sotto 992 px con colonna attiva (la colonna è comunque nascosta), prestazioni su dispositivo vero.

## Percorso E8 — Info / FAQ / cookie — NON FATTO in profondità (budget)

- Dal codice: Info = crediti («Pathfinder 2e Dashboard 2.0, © 2024 Ashley Hemerik», database Foundry, licenza Apache 2.0, Paizo Community Use Policy, icone condizioni game-icons.net CC BY 3.0, librerie Vue/d20.js/fuse.js, link a `/legacy`). FAQ: 17 domande (come funziona, tiri, calcolo HP con formule `80-16`, più incontri, salvataggio, prestazioni, «everything is stuck», trasferimento tra dispositivi, simboli strani negli statblock, richiesta di fonti, creature custom «solo screenshot», proficiency senza livello, giocatori, programmazione, privacy, soldi). Cookie/consenso: nessun banner (la ricognizione lo confermava).
- Non aperti i link esterni (Discord, Ko-fi, postimages, Wikipedia).

---

## Inventario delle funzioni dell'area E

| Funzione | Dove si trova | Come si usa |
|---|---|---|
| Impostazioni (23 opzioni) | Ingranaggio in alto a destra → modale «Settings» | Spunta/radio, effetto immediato, salvate in `localStorage.settings` |
| Tre modi XP (non aggiustato / per taglia / per minaccia) | Settings, radio | Cambiano il testo XP della barra difficoltà; le soglie dipendono comunque da Party Size |
| Colonne del tracker (Init., AC, Saves, Perc. DC, Comments, Cond., pulsanti menu, Track initiative) | Settings → «Initiative table columns» | Spunte |
| Accessibilità/stile (classico, scuro, dislessia, daltonici, alto contrasto) | Settings → «Accessibility and Style» | Spunte |
| Scorciatoie `[` `]` `\` | Tastiera | Focus a ricerca creature / campo PG / statblock |
| Click vs hover per lo statblock; aggiunta con clic sulla riga | Settings #0 | Spunta |
| Ricerca automatica, suggerimenti, nomi con stessa iniziativa, nascondi picker, dadi standard, aggiungi PG automatico | Settings | Spunte |
| Manage Player Characters | Icona «party» (≥ 965 px) o menu | Lista PG (nome, bonus iniziativa, PF, CA, 3 salvezze), apri/chiudi riga, elimina, «Add Player Character» |
| PG modo Pathbuilder | Radio «pathbuilder» nella riga PG | «Import JSON file» (statblock completo da export Pathbuilder) / «Import with ID» (servizio esterno, non provato) |
| Aggiungi PG al tracker | Campo «add player character» + `person_add`/`group_add` | `nome,iniziativa`; i salvati usano i loro numeri |
| Import/export PG | Piè modale PG | File `.pfdashpcs` (aggiunge senza duplicati identici) |
| Custom Creatures | Icona «custom creatures» (≥ 725 px) o menu | Righe con nome, tratti, livello, PF, CA, 3 salvezze, immagine/link; «Add Creature», «Save and Apply» |
| Immagine statblock custom | Riga custom → «Upload» o link | Data URL o URL; miniatura; statblock = solo immagine |
| Indicatore Local Storage | Piè modale creature custom | Barra + «x.x / 5.0 MB» |
| Import/export creature custom | Piè modale creature custom | File `.pfdashcustomcreatures`, «Overwrite?» sostituisce o accoda |
| Import/export incontri | Icona «devices» (≥ 1430 px) o menu | Textarea con `encounters`; Import/Export/Clear/Copy/Paste/Apply and Refresh |
| Player view | Icona «player view» (≥ 1430 px) o menu → `/playerview.html` | Seconda finestra/schermo; 8 spunte non salvate; si aggiorna ogni secondo |
| Persistenza | Browser | `localStorage` (settings, filters, encounters, PCs, custombestiary, partySize, partyLevel, CurEncIndex, cookieversion) |
| Controllo versione dati | Caricamento pagina | `confirm` se `cookieversion` è vecchio (OK cancella / Annulla mantiene) |
| Layout responsivo | CSS | Icone che confluiscono nel menu `more_vert` per soglie di larghezza; sotto 993 px colonna Init. nascosta; a 390 px tre colonne da 130 px |
| Info / FAQ | Icone (≥ 1215 px) o menu | Modali di testo |

## Elenco dei percorsi non provati o provati in parte
- E2: «Import with ID» (servizio esterno, vietato); conversione Pathbuilder con armi/talenti/incantesimi (nessun export reale a disposizione, il file finto era minimo).
- E3: incolla di un'immagine con Ctrl+V nel campo link (da codice); élite/debole su creature custom (nessun controllo del risultato su PF/CA); link immagine esterno reale (nessun link esterno aperto).
- E6: finestra privata reale del browser.
- E7: rilievo dettagliato di ogni schermata a 768 e 390 px (fatti scatti ma solo parte letti), orientamento orizzontale; E7 a 1600 px è la base degli altri percorsi.
- E8: contenuto di Info e FAQ letto dal codice, non rifotografato (già in ricognizione: `img/10-info.jpg`, `img/11-faq.jpg`).
- Il report è stato scritto nello scratchpad (non nella cartella del coordinatore) perché un hook blocca la scrittura nei file di un altro worktree.

