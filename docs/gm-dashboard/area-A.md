# Area A — Elenco creature, ricerca e filtri (Pathfinder Dashboard v2)

Sito: https://pathfinderdashboard.com/ (v2). Analisi del 2026-11-15, Playwright headless (Chromium 156), viewport 1600x900 salvo dove indicato, profilo vuoto a ogni prova (nessun dato salvato in partenza). Screenshot in `img/area-A/`.

Convenzione: **«provato»** = verificato con prove nel browser; **«dal codice»** = letto nel sorgente pubblico della pagina (`js/mainvue.js`, `index.html`) e confermato con una prova, salvo dove scritto «non confermato»; **«non provato»** = non verificato. I numeri sono righe visibili salvo diversa indicazione. Il dialogo `prompt` nativo del browser non compare negli screenshot headless: ne è stato letto testo e valore proposto tramite l'evento `dialog`.

## 0. Anatomia della colonna sinistra (stato iniziale)

Provato, profilo nuovo, 1600x900 (`img/area-A/00-home.png`):

- In alto: **Party Size** (pillola − 4 +) e **Party Level** (pillola − 1 +), bandiera pride (link esterno a Wikipedia, non aperto).
- Sotto: campo **«search names and traits»** (`#search`), icona **filtro** (apre la modale Filters), icona **occhio barrato** (nasconde la colonna).
- Tabella **Name & traits | Lvl**; per ogni creatura: nome, riga grigia di tratti, **pallino del livello** colorato, icona **«Add as elite, or weak version»** (`lv↕`), pulsante **«+»** (`add creature to initiative`).
- **8077 creature nel dataset** (hazard e creature da avventure incluse), tutte presenti nel DOM come righe (≈ 710.000 px di altezza, nessuna virtualizzazione); le filtrate restano nel DOM con classe `hidden`. **Visibili all'avvio: 8032** (le altre 45 sono le «old version», percorso 6). Ogni creatura ha: nome, livello, tratti, fonte, percorso del file JSON (`assets/database/<livello> - <nome>.json`, caricato solo quando serve). Distinte per fonte: 341 nomi di fonte.
- `localStorage` all'avvio: `filters` (≈ 48 kB), `settings`, `cookieversion` (= `1.3`). `partySize`/`partyLevel` compaiono dopo la prima modifica.
- Console: il sito stampa errori propri («Vue warn: Template compilation error», `pageerror ... reading 'classList'`), non bloccanti. In `index.html` il campo HP ha `#change=` al posto di `@change=` (refuso): l'HP massimo non si imposta da lì.

---

## Percorso 1 — Ricerca: nomi, tratti, suggerimenti, risultati vuoti, ordinamento

### Funzioni trovate
1. **Campo di ricerca unico** per nome **e** tratti.
2. **Sottostringa, senza distinzione di maiuscole, parole in AND** su nome o tratti. Non è fuzzy.
3. **Esclusione con `-parola`**.
4. **Ripiego fuzzy (fuse.js sul solo nome)**: se zero creature passano ricerca+filtri e il campo non è vuoto, appare **una sola creatura**, la «più vicina»; **ignora filtri di livello, tipo e fonte**. Nessun messaggio «nessun risultato».
5. **Aggiornamento mentre si digita** (impostazione «update search list when you type», default acceso) o solo con **Invio** (se spenta; il campo vuoto aggiorna comunque subito).
6. **Suggerimenti del browser** (`<datalist>`) solo con l'impostazione «Search suggestions in the creature picker» (default spenta).
7. **Svuotare**: clic con il **tasto centrale** sul campo. **Escape non cancella.** Nessun pulsante «x».
8. **Scorciatoie globali**: `[` → ricerca, `]` → campo «add player character», `\` → statblock (non focalizzabile se vuoto: nessun effetto).
9. **Ordine fisso** dal dataset: livello crescente e, nel livello, alfabetico ASCII. Nessuna rilevanza, intestazioni non cliccabili.
10. **Clic sulla riga** (default): mostra lo statblock a destra; **«+»** aggiunge. Con «Click to see statblocks» spento: il **passaggio del mouse** mostra lo statblock, il **clic sulla riga aggiunge** e la colonna «+» sparisce.
11. **Persistenza**: il testo cercato resta in `localStorage.filters.Search` e dopo la ricarica il campo e la lista sono riportati com'erano (provato: `goblin` → dopo reload campo `goblin`, 82 righe).

### Comportamento osservato (provato)

Filtri di default (`img/area-A/1a-goblin.png`, `1b-zzzzzz.png`, `1c-gobln-fallback.png`):

| Ricerca | Righe | Note |
|---|---|---|
| *(vuota)* | 8032 | tutte tranne le old-version |
| `goblin` / `GOBLIN` | 82 / 82 | maiuscole irrilevanti; include «Bugbear Creeper» (tratto Goblin) |
| `gob` | 84 | sottostringa |
| `goblin warrior` / `warrior goblin` | 3 / 3 | AND, ordine irrilevante |
| `gobln` (refuso) | 1: «Goblin Skeleton» | ripiego fuse.js; non «Goblin Warrior» |
| `zzzzzz` | 0 | **nessun testo di stato vuoto**, resta la sola intestazione |
| `ão`, `level 5` | 1: «Commoner», «Akki (Level 2)» | sono ripiego, non corrispondenze |
| `undead` / `fire` | 829 / 243 | cerca anche nei tratti |
| `unique` / `rare` / `uncommon` | 1683 / 1109 / 1619 | tratti di rarità come parole |
| `common` | 1624 | ≈ `uncommon`: «common» è sottostringa di «Uncommon»; **non c'è modo naturale di cercare le sole comuni**. Il tag interno `Cmmn` (3621) funziona se digitato, non documentato |
| `caster` / `(caster)` | 2945 / 2945 | `(caster)` è uno pseudo-tratto aggiunto dal sito |
| `medium` / `tiny animal` | 4528 / 41 | taglia come tratto; AND |
| `hazard` / `complex` | 1271 / 648 | gli hazard stanno nello stesso elenco |
| `5` | 163 | sottostringa: «(PFS 1-05)», «B5», «5-6» |
| `g` | 4997 | basta una lettera |
| `goblin,` | 71 | la virgola fa parte della stringa dei tratti |
| `Lich` | 8 | include «Lichen Monstrosity» |
| `  goblin  ` | 82 | spazi attorno innocui |
| `-goblin` | 7950 | = 8032 − 82 |
| `dragon -ancient` | 424 | esclusione di un termine corretta |
| `dragon -ancient -adult` (e ordine inverso) | **1**: «Bog Dragon (Ancient)» | **difetto del sito**: con due esclusioni la seconda resta parola obbligatoria (l'elenco viene accorciato mentre lo scorre), non trova nulla, scatta il ripiego |
| `-` / `goblin -` | 1: «Mi-Go» / 1 | difetto: parola vuota da escludere elimina tutto, scatta il ripiego |
| `old-version` | 1 («Wolverine», ripiego) | le old-version sono nascoste dal filtro di default (percorso 6) |

Altri comportamenti provati:
- **Ordine**: livello −1 (259 voci), 0 (186) … 25. Distribuzione visibile: −1:259, 0:186, 1:631, 2:622, 3:691, 4:573, 5:578, 6:494, 7:495, 8:438, 9:399, 10:320, 11:294, 12:238, 13:271, 14:230, 15:211, 16:190, 17:179, 18:214, 19:147, 20:166, 21:74, 22:58, 23:45, 24:24, 25:5 (Dimari-Diji, Oliphaunt of Jandelay, Runelord Xanderghul, «Tarrasque, The Armageddon Engine», Treerazer). La ricerca non cambia l'ordine («fire»: Flaming Eye, Smoldering Forest Fire, Weak Animated Flame, poi livello 0). Cliccare le intestazioni non fa nulla.
- **Nomi duplicati**: 45 nomi compaiono due volte tra le visibili (due «Goblin Skeleton» con tratti diversi, «Falling Debris», «Grick»…). La lista non mostra la fonte; la fonte compare solo nello statblock («Monster Core», «Beginner Box», «Society Scenario #1-01: The Absalom Initiation») (`1g-click-riga.png`, `1k-plus.png`).
- **Tratti**: 242 distinti. Più frequenti: Medium 4555, (caster) 2962, Humanoid 2433, Evil 1894, Unique 1685, Uncommon 1624, Large 1525, Unholy 1296, Hazard 1275, Rare 1114. La riga mostra solo nome, tratti e livello (niente PF, CA, fonte).
- **`[` non si digita nella ricerca**: `gob[lin` → `goblin` (la scorciatoia globale intercetta il tasto anche dentro i campi di testo).
- **Scorciatoie**: `[` → `#search`, `]` → `#addPlayerInput`; `\` lascia il focus dov'è. Con la colonna nascosta `[` non fa nulla (focus resta sul body).
- **Autoricerca spenta** (`1f-autosearch-off.png`): `goblin` senza Invio → 8032; dopo Invio → 82; poi `go` senza Invio → resta 82; campo vuoto → aggiorna subito a 8032.
- **Suggerimenti** (`1h-datalist.png`): datalist con 8032 opzioni a campo vuoto, 83 dopo `goblin` (nomi duplicati inclusi); il browser li mostra nel menu a tendina (freccia in giù). Il testo dell'impostazione avverte che i suggerimenti salvati dal browser non si possono spegnere.
- **Posizione di scorrimento non azzerata** quando la ricerca cambia (scrollTop 20000 prima e dopo `dragon`, dopo lo svuotamento): se si cerca scorrendo in basso i risultati si vedono già scrollati.
- **Tastiera**: Tab dalla ricerca → icona filtro → (per ogni riga) pulsante elite/weak → pulsante «+». L'icona «hide creature picker» **non è focalizzabile** (anchor senza href). Il focus sul pulsante elite/weak **mostra lo statblock** della riga (sostituto dell'hover).
- **Aggiunta**: «+» aggiunge e tira da solo l'iniziativa (d20 + bonus di Percezione, es. 16, 18, 19), ordinando per iniziativa decrescente. 3 Goblin Warrior (liv −1) con 4 PG di livello 1 → barra **«Low (60 xp, 13 gp)»** (`1k-plus.png`). Con «Click to see statblocks» spento: `1i-hover-mode.png` (hover = statblock), `1j-click-aggiunge.png` (clic = aggiunta).

### Note per il confronto col nostro pannello GM
- Ricerca del sito: sottostringa AND su nome+tratti, `-parola`, tutta client, senza testo «nessun risultato», senza ordinamento a scelta, senza fonte in riga. Idee riusabili: tratti come parole di ricerca (rarità, taglia, tipo), esclusione con `-`, scorciatoie `[`/`]`, persistenza della ricerca. Da evitare: bug dell'esclusione multipla, `[` non digitabile, «ripiego fuzzy» mostrato come se fosse un risultato (e che ignora i filtri), assenza di stato vuoto, scroll non azzerato.
- Non provato: tempi di risposta su dispositivi lenti; ricerca con caratteri speciali oltre quelli elencati.

---

## Percorso 2 — Party Size e Party Level: effetto su pallino di livello e barra difficoltà

### Funzioni trovate
1. **Party Size**: pillola − N +, **da 1 a 10** (default 4). Salvato in `localStorage.partySize`.
2. **Party Level**: pillola − N +, **da 0 a 20** (default 1; non si può impostare −1). Salvato in `partyLevel`.
3. **Pallino del livello** con colore secondo (livello creatura − livello gruppo).
4. **Modalità daltonici**: il pallino diventa una freccia/icona numerata (`Down4…Down1`, `Same`, `Up1…Up4`, `Empty`).
5. **Barra difficoltà** (colonna centrale) ricalcolata a ogni clic su dimensione/livello.
6. Sotto 993 px le etichette «Party Size:»/«Party Level:» diventano icone (percorso 8).

### Comportamento osservato (provato)
- **Limiti**: 8 clic su + da 4 → 10 (poi fermo); 12 clic su − → 1. Livello: 25× + → 20; 25× − → 0. Persistono dopo ricarica (`partySize=4`, `partyLevel=5` ricaricati; `2a`).
- **Colori del pallino** (misurati, party liv 5, ricerca `dragon`, `img/area-A/2a-livello-gruppo-5-dragon.png`, `2b-…-scroll.png`): −4 bianco (238,238,238), −3 azzurro (136,238,238), −2 verde (136,238,136), −1 giallo-verde (204,238,136), 0 giallo (238,238,136), +1 arancio (238,187,136), +2 salmone (238,140,122), +3 rosso scuro (170,102,102), +4 grigio (136,136,136); **oltre ±4**: nessuno sfondo e numero grigio (170,170,170) (classe `notInRange`). Il numero mostrato è il livello della creatura, non la differenza.
- **Il livello del gruppo non filtra l'elenco** (con Auto spento, vedi percorso 3): cambia solo i colori.
- **Colorblind** (`2f-daltonici-dragon.png`): frecce azzurre «giù» numerate al posto dei pallini; anche la barra cambia palette (`2g-daltonici-barra.png`); i duplicati di nome in iniziativa ricevono un punto colorato numerato (Ghoul ①②③④).
- **Barra difficoltà** (dal codice, confermata): XP per creatura da tabella per differenza di livello (−4…+4 = 10, 15, 20, 30, 40, 60, 80, 120, 160; fuori da ±4 vale 0; hazard semplici ×1/5); soglie dipendenti dalla dimensione del gruppo (`trivial < 50+12,5·(n−4)`, `low < 70+17,5·(n−4)`, `moderate < 100+25·(n−4)`, `severe < 140+35·(n−4)`, altrimenti extreme); tesoro dalle tabelle per livello del gruppo. Larghezza barra = XP / (160+40·(n−4)).
  Prove con **4 Ghoul (liv 1)**: gruppo liv 1 dim 4 → «Extreme (160 xp, 60 gp)» 100 %; dim 5 → «Severe (160 xp, 45 gp)» 80 %; dim 6 → Severe 66,7 %; dim 2 → «Extreme (160 xp, 60 gp)» con larghezza **200 %** (la barra è tagliata dal contenitore, `overflow:hidden`, `2e-barra-oltre-100.png`); gruppo liv 2 → «Severe (120 xp, 75 gp)»; liv 3 → «Moderate (80 xp, 50 gp)»; liv 7 (Ghoul a −6) → «Trivial (0 xp, 0 gp)» (`2d-barra-fuori-range.png`). Testo nel formato «Etichetta (XP xp, oro gp)»; colori classe `trivial/low/moderate/severe/extreme` (grigio, verde, giallo (236,213,27), arancio (255,173,0), salmone (250,128,114) in tema scuro).
- Le 3 modalità XP (Settings) cambiano il numero mostrato (non provate in dettaglio qui: area B/E).

### Note per il confronto
- Utile: pallino colorato per difficoltà relativa e doppia codifica per daltonici; limiti chiari (1–10 PG, liv 0–20). Il sito non permette livello gruppo −1 e non mostra mai la difficoltà in testo nell'elenco (solo il colore).

---

## Percorso 3 — Filtro livelli (Auto / min / max / All)

### Funzioni trovate (modale Filters → sezione «Levels»)
1. Pulsante **Auto**: min = liv gruppo − 4, max = liv gruppo + 4 (min limitato a −1, max a 25), ricalcolati a ogni cambio del livello gruppo.
2. Campi **Minimum level** e **Maximum level** (numerici, min/max HTML −1…25).
3. Pulsante **All**: azzera (min −1, max 25, Auto spento).
4. Stato dei pulsanti: colorato = attivo; grigio (classe `off`) = spento. All è «acceso» solo se il range è −1…25.
5. Salvato in `filters` (`autoLevel`, `minLevel`, `maxLevel`).

### Comportamento osservato (provato, `3a-3e`)
- Default: Auto spento, −1…25, 8032 righe.
- **Auto acceso, gruppo liv 1**: min −1, max 5 → 3540 righe (livelli −1…5). Gruppo liv 5: 1…9 → 4921. Gruppo liv 20: 16…24 → 1097 (max 24, non 25: 20+4 = 24). Gruppo liv 0: −1…4 → 2962. Ogni cambio di livello del gruppo aggiorna campi e lista anche a modale chiusa.
- **Digitare in min o max spegne Auto** e **congela l'altro estremo al valore che Auto aveva calcolato** (gruppo liv 4: Auto 0…8; min = 10 → resta max 8 → 0 righe, nessun avviso).
- Casi: min 10/max 12 → 852; min 10/max 5 (invertito) → **0 righe, nessun avviso** (`3d`); 0…0 → 186; −1…−1 → 259; 25…25 → 5; 99…99 → 0; −9…−9 → 0 (valori fuori 0…25 accettati nel campo e salvati: 99 / −9); campi **vuoti** (entrambi) → 186 righe, cioè solo il livello 0: la stringa vuota vale 0 sia come minimo sia come massimo; 3,5…4,5 → 573 (solo livello 4: i decimali sono confrontati senza arrotondare); 7…7 → 495.
- **Frecce su/giù** nel campo numerico applicano subito il filtro (7 → 8 con max 7 → 0 righe).
- **All**: torna 8032, Auto e All tornano allo stato di default (All colorato, Auto grigio).
- **Persistenza**: 6…8 salvato; dopo ricarica 1427 righe (`3e-dopo-ricarica-6-8.png`) e campi riportati.
- **Interazione con i pallini**: nessuna (i colori dipendono solo dal livello gruppo).
- **La modale al 1600x900** ha altezza 630 px su 765 di contenuto: i campi Min/Max stanno sotto il bordo e si raggiungono scorrendo la modale (`4b-filtri-scroll-fondo.png`).
- Il ripiego fuzzy ignora anche questo filtro (`10b-fallback-ignora-filtro-livello.png`: min 20 + `Goblin Warrior` → mostra il Goblin Warrior di livello −1).

### Note per il confronto
- Utile: Auto = ±4 dal livello gruppo (range di una difficoltà ragionevole), pulsante All. Difetti da non copiare: range invertito senza avviso, valori fuori scala accettati, campi vuoti che si comportano da 0.

---

## Percorso 4 — Modale Filters: gruppi, significato degli stati, reset, persistenza

### Funzioni trovate
- Apertura: icona filtro (`href="#filtersmodal"`, l'indirizzo della pagina **non cambia**). Chiusura: **Escape** o **clic fuori** dalla modale (provati); nessun pulsante di chiusura.
- Icona **reset** (freccia circolare, titolo «reset filters») in alto a destra.
- **Rarities**: Unique, Rare, Uncommon, Common. **Sizes**: Gargantuan, Huge, Large, Medium, Small, Tiny. **Environments**: Aquatic, Amphibious, Neither. **Old versions of creatures**: «Old Versions». **Creature Types**: manmade (Humanoid, Giant, Construct), beasts (Animal, Beast, Dragon), natural (Plant, Fungus, Ooze), unnatural (Undead, Aberration), outsiders (Elemental, Fey, Celestial, Fiend, Monitor), other (Other, Hazard). **Levels** (percorso 3). **Sources** (percorso 5).
- Totale 34 pulsanti `filterbutton` (32 + Auto + All).

### Comportamento osservato (provato, `4a-filtri-default.png`, `4b`, `4c-filtri-dragon-off.png`)
- **I pulsanti sono a due stati, non tri-stato** (correzione alla ricognizione): colorato = incluso, **grigio (68,68,68) = escluso**; Old Versions è invertito (grigio di default = nascoste). I colori degli attivi: rarità viola/blu/rosso-bruno/rosso scuro, taglie verdi, ambienti blu, tipi rosso scuro. **Il tri-stato esiste solo per i gruppi di fonti** (percorso 5).
- **Semantica (dal codice, confermata)**: un pulsante spento **nasconde ogni creatura che ha quel tratto**, anche se ne ha altri accesi (nessuna logica «almeno uno»): spegnendo Humanoid sparisce anche un «Humanoid, Undead». Spegnere tutti i tipi nasconde tutto.
- Effetto di ogni pulsante spento da solo, su 8032: Unique −1683; Rare −1109; Uncommon −1619; Common −3621 (= creature senza Unique/Rare/Uncommon); Gargantuan −480; Huge −484; Large −1516; Medium −4528; Small −688; Tiny −270; Aquatic −134; Amphibious −302; **Neither −7598** (restano 434; «Neither» = né Aquatic né Amphibious); Humanoid −2421; Giant −114; Construct −425; Animal −616; Beast −373; Dragon −496; Plant −188; Fungus −93; Ooze −79; Undead −828; Aberration −336; Elemental −284; Fey −287; Celestial −75; Fiend −417; Monitor −72; **Other −640** (creature senza nessuno dei tipi elencati); Hazard −1271. Old Versions acceso: +45 (8077).
- Ogni clic applica subito (100 ms di ritardo) e salva `filters` in `localStorage`.
- **Reset**: riporta rarità, taglie, ambienti, tipi, Old Versions (spento), Auto spento, livelli −1…25, **tutte le fonti incluse e i gruppi richiusi, e svuota il campo di ricerca** (provato: `goblin` + Auto + Old Versions → dopo il reset campo vuoto, 8032). Non tocca Party Size/Level.
- **Persistenza**: tutto in `localStorage.filters` e ripristinato dopo ricarica (provato per livelli, fonti, ricerca, Old Versions).
- Esistono nel codice anche filtri per **allineamento** (LG…CE) ancora presenti nei dati/reset ma **senza controlli nella modale** (residuo pre-remaster, non provato oltre).
- **Larghezze**: la modale è 80 % della finestra, 630 px alta, si scorre dentro; a 390 px diventa una sola colonna lunga (≈ 2413 px, `9a-filtri-390.png`, `9a-filtri-768.png`, `9a-filtri-1024.png`).
- Con filtri che svuotano la lista e testo in ricerca scatta il ripiego (mostra una creatura anche se esclusa dai filtri, es. Humanoid spento + `Goblin Warrior` → il Goblin Warrior).

### Note per il confronto
- Utile: tutti gli attributi come interruttori semplici con conteggi implicabili, reset unico, persistenza. Da evitare: nessun conteggio per filtro, nessun indicatore sull'icona del filtro quando sono attivi filtri (non osservato alcun badge), reset che cancella anche la ricerca, semantica «spento = nasconde chiunque abbia il tratto».

---

## Percorso 5 — Fonti: gruppi, libri, spunta di gruppo, effetto sul conteggio

### Funzioni trovate
1. 9 **gruppi** a fisarmonica nella colonna «Sources»: clic sull'intestazione apre/chiude.
2. **Casella tri-stato di gruppo** (☑ tutte, ▬ alcune, ☐ nessuna): cliccandola → se «tutte» o «alcune» passa a **nessuna**; se «nessuna» passa a **tutte**.
3. **Casella per ogni fonte** (342 voci).
4. Il filtro agisce sul campo «source» di ogni creatura.

### Comportamento osservato (provato, `5a-5f`)
- Gruppi (conteggio creature dal dataset; somma 8077): **Core Line** 19 fonti / 2128; **Lost Omens Line** 14 / 411; **Adventures** 23 / 501; **Adventure Paths** 78 / 2834; **Bounties** 17 / 30; **Oneshots** 3 / 11; **Pathfinder Society** 179 / 1724; **Paizo Blog** 5 / 33; **Other** 4 / 405 (elenco completo in appendice).
- Stato iniziale: tutti i gruppi chiusi (`collapsed`) e «tutte incluse». Aprire un gruppo non lo salva (dopo ricarica tornano chiusi).
- Oneshots aperto (`5a-fonti-oneshots-aperto.png`): 3 caselle; deselezionata una → lista 8031, icona di gruppo diventa «alcune» (▬, `5b-fonti-some-included.png`). Clic sull'icona di gruppo: 8021 (tutte spente = −11), poi di nuovo → 8032.
- **Core Line spenta**: 5908 righe (`5d-core-line-off.png`; le 2128 meno le sole old-version già nascoste).
- **Tutti i gruppi spenti**: 0 righe, lista vuota senza messaggio (`5e-tutte-le-fonti-off.png`); se c'è testo in ricerca scatta il ripiego.
- Una fonte spenta e ricaricata (una casella dei Bounties): stato «alcune» riportato, conteggio 8030 prima e dopo (`5f-dopo-ricarica.png`).
- **Reset** riporta tutte le fonti incluse e richiude i gruppi.
- La fonte «homebrew» (gruppo Other) esiste con 0 creature: lì finiscono le creature custom.
- Refuso del sito nella lista: «Pathfnder Society Scenario #7-21: The Home of Empty Breath» (visibile così nella modale).
- Nomi di fonti con prefisso «Pathfinder …» o libri/avventure; non si vedono i numeri di creature accanto alle fonti nella modale.

### Note per il confronto
- Utile: raggruppamento per linea editoriale con interruttore di gruppo tri-stato; persistenza. Da evitare: nessun conteggio per fonte/gruppo; nessuna ricerca nella lista delle 342 fonti.

---

## Percorso 6 — «Old versions» (creature pre-remaster duplicate)

### Funzioni trovate
- Pulsante **Old Versions** (default spento) con testo: «This tag is added to creatures from pre-remaster sources, that also have a creature with the same name in a post-remaster source».
- Le old-version portano il pseudo-tratto **«(old-version)»** nella riga dei tratti.

### Comportamento osservato (provato, `6a`, `6b`)
- 45 creature marcate; **44 con una creatura omonima**, **1 senza** («Demontangle», livello 5, Adventure Path: Gatewalkers). Livelli: −1:3, 1:8, 2:7, 3:5, 4:2, 5:3, 6:1, 7:3, 8:3, 10:2, 11:2, 12:2, 15:3, 18:1. Nomi: Guard, Severed Head, Skeleton Guard, Almiraj, Bandit, Jinkin (×2), Metal Scamp, Orc Scrapper, Plague Zombie, Slamming Door, Giant Leech, Greedspawn (×2), Orc Commander, Ruffian, Sedacthy Scout, Skeletal Champion, Spear Launcher, Ankhrav, Charlatan, Giant Mantis, Lion, Titanic Flytrap, Barghest, Vampire Servitor, Demontangle, Fireball Rune, Redcap, Vidileth, Demonologist, Merfolk Wavecaller, Quatoid, Animate Dream, Ankhrav Hive Mother, Girtablilu Sentry, Phistophilus, Elemental Tsunami, Rancorous Priesthood, Aeolaeka, Rusalka, Palace Guard, Quelaunt (×2), Worm Prophet.
- L'omonimo moderno può avere **livello diverso** (es. Guard −1 vecchio / 1 NPC Core; Almiraj 1 / 4 Howl of the Wild; Bandit 1 / 2).
- Acceso: +45 → 8077. Ricerca `old-version` → 45 (`6a-old-version-visibili.png`: le righe mostrano «(old-version)» nei tratti). Prima (spento) la stessa ricerca dava solo il ripiego.
- Fuori da questo meccanismo restano **44 nomi duplicati senza tag** (stesso nome da fonti diverse, p. es. Goblin Skeleton ×2): il filtro non li gestisce.
- Persistenza: `filters.OldVersions` salvato e ripristinato.

### Note per il confronto
- Idea riusabile: marcare le versioni superate e nasconderle di default. Da migliorare: mostrare la fonte in riga per distinguere i duplicati.

---

## Percorso 7 — «Add as elite, or weak version» e scelta del livello

### Funzioni trovate
1. Icona `lv↕` in ogni riga (focalizzabile da tastiera; il focus mostra lo statblock).
2. Il clic apre un **prompt nativo del browser**, testo «enter new level», valore proposto = livello della creatura. **Non è un menu élite/debole**: si digita il livello voluto.
3. Il livello inserito (intero) → creatura aggiunta all'iniziativa già scalata, con **livello −1…25** (clamp).
4. Scalatura (dal codice, confermata): AC, Percezione, Tempra/Riflessi/Volontà, abilità, bonus e CD degli incantesimi, bonus di attacco **±2 per livello**; **danno del primo tiro ±2 per livello** (stringa del tiro e critico); PF aumentati/diminuiti per livello (+10 fino al liv 1→2, +15 per 2–4→5, +20 per 5–19, +30 da 20; il contrario in diminuzione).

### Comportamento osservato (provato, `7b`, `7c`, `7d`)
- **Annulla** il prompt: non succede nulla.
- **Stesso livello** (es. Invio con il valore proposto): **non aggiunge nulla** e il sito lancia un errore silenzioso (`Cannot read properties of undefined (reading 'initiativebonus')`).
- Goblin Warrior (liv −1, AC 16, PF 6): livello 0 → «**elite** Goblin Warrior», liv 0, AC 18, PF 16/16, Dogslicer +9 / 1d6+2 crit (1d6+2)*2, Percezione +4 (`7b-elite-aggiunto.png`); livello 1 → «**elite elite** Goblin Warrior», AC 20, PF 26; livello 4 → «elite ×5…», AC 26, PF 66, Dogslicer +17, 1d6+10.
- **Il prefisso si ripete una volta per livello di differenza**: input `99` → livello 25 e nome con 26 «elite» ripetuti (PF 531, AC 68).
- Diminuzione: Tarrasque 25 → 23: «weak weak Tarrasque, The Armageddon Engine», AC 50, PF 480 (`7c-weak-tarrasque.png`).
- Incantatore: Adept (liv −1) a livello 1 → «elite elite Adept», incantesimi occulti bonus 11 / CD 19, AC 18, PF 28.
- **Input del prompt**: `-5` (→ −1, stesso livello) nulla; `abc`, vuoto → nulla; `2.9` → livello 2; ` 1 ` → 1; `1e1` → 1; `0x2` → 2 (`parseInt`).
- **Hazard** (provato con «Hidden Bog» → 3): **non viene aggiunto**, errore in console (`reading 'value'`): élite/weak non funziona sugli hazard.
- Lo statblock a destra, cliccando la riga del combattente, mostra i valori élite (`7d-statblock-elite.png`: «elite Goblin Warrior 0», AC 18, PF 16/16, Tempra +7 Rif +9 Vol +5).
- Nella lista dei combattenti compaiono con nome «elite …/weak …» e il livello nuovo conta per XP.

### Note per il confronto
- Utile: scegliere il livello esatto (copre élite/debole/templato a ±n) con scalatura automatica di tutti i numeri. Da evitare: prompt nativo, errore silenzioso a livello invariato, prefissi ripetuti, hazard non supportati, nessuna anteprima dei valori prima di aggiungere.
- Non provato: elite/weak su creature con più modalità di attacco o forma alternativa; precisione dei numeri scalati rispetto alle regole ufficiali (le regole PF2 prevedono tabelle diverse da ±2 per alcuni valori: non verificato col manuale).

---

## Percorso 8 — «Hide creature picker» e larghezze diverse

### Funzioni trovate
1. Icona **occhio barrato** («hide creature picker») nasconde la colonna 1; compare una **linguetta** a sinistra (icona «SearchCreatures», 35x48 px) che la riapre.
2. Impostazione equivalente «Hide the creature picker» (`settings.hidePicker`, salvata, ripristinata dopo ricarica).
3. Le altre colonne si allargano a metà e metà (`s6/xl6`).

### Comportamento osservato (provato, `8-*`, `8a`, `8b-*`, `8c`)
- **Layout sempre a tre colonne affiancate a ogni larghezza**, nessun impilamento: 1920 → 480/800/640 px; 1600 → 400/667/533; 1280 → 320/533/427; 1024 → 341 ciascuna; 768 → 256; 600 → 200; 390 → **130 px per colonna** (320 → 107). Nessuno scroll orizzontale della pagina.
- Barra di icone in alto a destra che si riduce con la larghezza (classi `hideBelowN`): 1920/1600 11 icone (cheat sheet, custom creatures, Manage PC, player view, roll history, import/export, discord, donate, info, FAQ, settings); 1280 senza player view, import/export, donate (+ menu «⋮»); 1100 anche senza info e FAQ; 1024 anche senza discord; 900 anche senza Manage PC; 768: cheat sheet, custom creatures, roll history, settings, «⋮»; 601: cheat sheet, settings, «⋮»; 480: settings, «⋮»; 390: solo «⋮». Sotto 1330 px compare il menu «⋮» che raccoglie le voci nascoste.
- Etichette «Party Size:/Party Level:» sostituite da icone sotto 993 px (inline a 1024, nascoste a 900 e meno).
- A **≤ 600 px** nella colonna 1 le colonne Lvl, elite/weak e «+» **sono fuori vista** (la tabella è larga 214 px in un contenitore di 109–179 px con scorrimento orizzontale interno) (`8-390-default.png`, `8c-mobile-390.png` su emulazione touch 390x844 DPR 2: stessa geometria 130/130/130). A 768 px sono visibili (colonna 256 px). Su touch l'aggiunta richiede quindi scorrere orizzontalmente la lista.
- **Nascosta** (`8a-picker-nascosto-1600.png`): colonne 2 e 3 a 800/800 a 1600; ricerca e filtri restano memorizzati (dopo il ripristino la ricerca `goblin` e le 82 righe tornano); colonna nascosta anche dopo ricarica; a 390 px le due colonne restanti sono 195/195 (`8b-nascosto-390.png`).
- Con la colonna nascosta **non si può cercare né aggiungere creature** senza ripristinarla; `[` non ha effetto.
- Modale Filters a 390 px: 312 px di larghezza, colonna singola (`9a-filtri-390.png`).
- **Temi** sulla colonna (impostazioni): chiaro, dislessia, alto contrasto, daltonici (`9b-chiaro.png`, `9c-dislessia.png`, `9d-alto-contrasto.png`) cambiano aspetto ma non struttura; tutti funzionano senza errori in console.

### Note per il confronto
- Il sito non ha un layout responsive vero: è un desktop a tre colonne che si stringe; a telefono l'elenco è usabile solo per la lettura. Il nostro pannello GM può fare meglio (colonne impilate o tab su mobile).
- Non provato: scorrimento orizzontale con tocco reale, rotazione schermo, comportamento con tastiera virtuale.

---

## Inventario riassuntivo (funzioni dell'area A)

| Funzione | Dove si trova | Come si usa |
|---|---|---|
| Ricerca per nome e tratti (AND, sottostringa) | campo in cima alla colonna 1 | digitare; più parole = tutte presenti |
| Esclusione | stesso campo | `-parola` (una sola esclusione funziona: la seconda rompe la ricerca) |
| Ripiego fuzzy | stesso campo | automatico se nessun risultato: mostra 1 creatura vicina per nome, ignora i filtri |
| Aggiornamento ricerca | Settings «update search list when you type» | acceso: mentre si digita; spento: Invio |
| Suggerimenti del browser | Settings «Search suggestions…» | menu a tendina nativo sul campo |
| Svuotare la ricerca | campo | clic tasto centrale (Escape non funziona) |
| Scorciatoie `[`, `]`, `\` | tutta la pagina | `[` ricerca, `]` aggiungi PG, `\` statblock |
| Ordine | lista | fisso: livello poi alfabeto ASCII |
| Mostra statblock | riga | clic (default) o hover se «Click to see statblocks» è spento |
| Aggiungi all'iniziativa | «+» o clic riga (modalità hover) | aggiunge, tira iniziativa, ordina |
| Pallino di livello | colonna Lvl | colore = livello creatura − livello gruppo; fuori ±4 senza fondo |
| Party Size 1–10 | pillola in alto | − / + |
| Party Level 0–20 | pillola in alto | − / + |
| Barra difficoltà | in basso, colonna 2 | automatica (XP, oro); dipende da dimensione e livello gruppo |
| Colorblind | Settings | frecce numerate al posto dei pallini |
| Modale Filters | icona imbuto | clic; chiude con Escape / clic fuori |
| Filtri rarità (4), taglie (6), ambienti (3), tipi (18), Old Versions | modale Filters | clic = incluso/escluso (due stati) |
| Filtro livelli: Auto, min, max, All | modale, sezione Levels | Auto = gruppo ±4; campi numerici; All = −1…25 |
| Fonti: 9 gruppi, 342 libri | modale, colonna Sources | clic intestazione = apri; casella tri-stato = tutte/nessuna; casella per libro |
| Reset filtri | icona freccia circolare nella modale | clic: azzera tutto, ricerca compresa |
| Persistenza filtri | automatica | `localStorage.filters` (≈ 48 kB), ripristinata alla ricarica |
| Élite / weak | icona `lv↕` in ogni riga | prompt nativo: digitare il livello nuovo (−1…25) |
| Nascondi colonna creature | occhio barrato / Settings | clic; linguetta a sinistra per riaprire; stato salvato |
| Dimensioni / temi | Settings, ridimensionando la finestra | tre colonne sempre affiancate; ≤ 600 px Lvl e «+» fuori vista |

## Percorsi e punti non provati
- Nessun percorso rimasto integralmente non provato. Non provati: trascinamento delle righe (area B), significato delle 3 modalità XP in dettaglio (area E), scorrimento con tocco reale su dispositivo, dialogo `prompt` come appare visivamente all'utente (è nativo del browser), Discord/Ko-fi/Wikipedia (link esterni, non aperti di proposito), colore del pulsante e comportamento del filtro «Alignments» (non esiste nella modale).
- Dati: i conteggi per fonte provengono dal dataset caricato dalla pagina (lettura delle strutture interne dell'app), non dal conteggio a schermo.

---

## Appendice — Elenco completo dei gruppi di fonti (numero di creature)

I nomi sono scritti senza il prefisso «Pathfinder » dove c'è. Fonte: dati della pagina, 2026-11-15.
**Core Line** (19 fonti, 2128 creature): Adventures: Dark Archive Web Supplement: In Darkness (Remastered) (4); Battlecry! (55); Bestiary (166); Bestiary 2 (161); Bestiary 3 (165); Book of the Dead (107); Core Rulebook (6); Dark Archive (1); Dark Archive (Remastered) (26); GM Core (32); Gamemastery Guide (13); Guns & Gears (3); Howl of the Wild (76); Monster Core (497); Monster Core 2 (447); NPC Core (271); Player Core (1); Rage of Elements (81); War of Immortals (16)

**Lost Omens Line** (14 fonti, 411 creature): Lost Omens Absalom, City of Lost Omens (1); Lost Omens Character Guide (12); Lost Omens Cheliax, Infernal Inheritance (14); Lost Omens Draconic Codex (229); Lost Omens Hellfire Dispatches (14); Lost Omens High Seas (12); Lost Omens Highhelm (6); Lost Omens Impossible Lands (18); Lost Omens Monsters of Myth (41); Lost Omens Shining Kingdoms (11); Lost Omens The Grand Bazaar (1); Lost Omens The Mwangi Expanse (22); Lost Omens Tian Xia World Guide (25); Lost Omens Travel Guide (5)

**Adventures** (23 fonti, 501 creature): Adventure: A Few Flowers More (4); Adventure: A Fistful of Flowers (9); Adventure: Crown of the Kobold King (42); Adventure: Little Trouble in Big Absalom (4); Adventure: Malevolence (20); Adventure: Night of the Gray Death (17); Adventure: Prey for Death (40); Adventure: Rusthenge (25); Adventure: Shadows at Sundown (18); Adventure: The Enmity Cycle (17); Adventure: The Fall of Plaguestone (24); Adventure: The Scourge of Sheerleaf (3); Adventure: The Slithering (13); Adventure: Things Go to Hell (3); Adventure: Troubles in Otari (18); Adventures: Troubles in Grayce (53); Beginner Box (31); Beginner Box: Secrets of the Unlit Star (61); Claws of the Tyrant (42); Free RPG Day Adventure: The Great Toy Heist (2); Game Night: Dawn of the Frogs (8); Game Night: The Dragon's Crown (10); The Dead God's Hand (37)

**Adventure Paths** (78 fonti, 2834 creature): #145: Hellknight Hill (19); #146: Cult of Cinders (20); #147: Tomorrow Must Burn (24); #148: Fires of the Haunted City (25); #149: Against the Scarlet Triad (20); #150: Broken Promises (22); #151: The Show Must Go On (29); #152: Legacy of the Lost God (31); #153: Life's Long Shadows (26); #154: Siege of the Dinosaurs (32); #155: Lord of the Black Sands (27); #156: The Apocalypse Prophet (22); #157: Devil at the Dreaming Palace (35); #158: Sixty Feet Under (27); #159: All or Nothing (23); #160: Assault on Hunting Lodge Seven (24); #161: Belly of the Black Whale (40); #162: Ruins of the Radiant Siege (36); #163: Ruins of Gauntlight (27); #164: Hands of the Devil (44); #165: Eyes of Empty Death (32); #166: Despair on Danger Island (55); #167: Ready? Fight! (53); #168: King of the Mountain (30); #169: Kindled Magic (26); #170: Spoken on the Song Wind (26); #171: Hurricane's Howl (25); #172: Secrets of the Temple-City (21); #173: Doorway to the Red Star (30); #174: Shadows of the Ancients (31); #175: Broken Tusk Moon (24); #176: Lost Mammoth Valley (36); #177: Burning Tundra (27); #178: Punks in a Powder Keg (32); #179: Cradle of Quartz (37); #180: The Smoking Gun (29); #181: Zombie Feast (29); #182: Graveclaw (32); #183: Field of Maidens (31); #184: The Ghouls Hunger (27); #185: A Taste of Ashes (19); #186: Ghost King's Rage (53); #190: The Choosing (27); #191: The Destiny War (34); #192: Worst of All Possible Worlds (37); #193: Mantle of Gold (47); #194: Cult of the Cave Worm (25); #195: Heavy is the Crown (35); #199: To Bloom Below the Web (1); #200: Seven Dooms for Sandpoint (69); #201: Pactbreaker (31); #202: Severed at the Root (33); #203: Shepherd of Decay (26); #204: Stage Fright (20); #205: Singer, Stalker, Skinsaw Man (30); #206: Bring the House Down (24); #207: The Resurrection Flood (19); #208: Hoof, Cinder, and Storm (35); #209: Destroyer's Doom (35); #210: Whispers in the Dirt (21); #211: The Secret of Deathstalk Tower (31); #212: A Voice in the Blight (26); #213: Thirst for Blood (19); #214: The Broken Palace (28); #215: To Blot Out the Sun (51); #216: The Acropolis Pyre (25); #217: Death Sails a Wine-Dark Sea (18); #218: Titanbane (38); #219: Lord of the Trinity Star (23); #220: Crypt of Runes (42); #221: Into the Apocalypse Archive (35); Abomination Vaults Hardcover Compilation (9); Adventure Path: Bastion of Blasphemies (90); Adventure Path: Gatewalkers (89); Adventure Path: Hell's Destiny (111); Adventure Path: Hellbreakers (78); Kingmaker (226); Season of Ghosts Hardcover Compilation (88)

**Bounties** (17 fonti, 30 creature): Bounty #1: The Whitefang Wyrm (4); #2: Blood of the Beautiful (1); #3: Shadows and Scarecrows (2); #5: Witch's Winter Holiday (1); #6: The Road from Otari (1); #7: Cleanup Duty (1); #9: Fishing in Anthusis (1); #10: Hillcross Roundup (1); #12: Somewhere Below (1); #14: The Blackwood Truce (2); #15: Treasure off the Coast (1); #16: Boom Town Betrayal (2); #17: Sodden Stories (1); #18: From Family Lost (3); #19: Grim Tidings (1); #20: Burden in Bloodcove (3); #21: Against the Unliving (4)

**Oneshots** (3 fonti, 11 creature): One-Shot #1: Sundered Waves (1); One-Shot #2: Dinner at Lionlodge (4); One-Shot #4: Mark of the Mantis (6)

**Pathfinder Society** (179 fonti, 1724 creature): Society Intro #1 e #2 e Year of Boundless Wonder / Shattered Sanctuaries (4 fonti, 5–10 creature ciascuna); Society Quest #1–#27 (26 fonti, 1–18 creature; il #26 non esiste); Society Scenario #1-00…#1-25 (25 fonti), #2-00…#2-24 (25 fonti), #3-02…#3-19 (18 fonti), #4-02…#4-17 più #4-99 «Blessings of the Forest» (39 creature), #5-01…#5-20, #6-00 «Salt of the Ocean» (62 creature, la più numerosa)…#6-20 più #6-99, #7-01…#7-22 (più il refuso «Pathfnder … #7-21»); Society Special #3-98 «Expedition Into Pallid Peril» (36) e #3-99 «Fate in the Future» (46); Season 1 (3). L'elenco completo con i singoli conteggi è nel dataset della pagina (`mountedApp.filters.Sources.collections.pathfindersociety`) e non è riportato voce per voce qui per brevità.

**Paizo Blog** (5 fonti, 33 creature): Paizo Blog: Foolish Housekeeping and Other Articles (2); Paizo Blog: It's Foolish To Go Alone (1); Paizo Blog: Pathfinder Bestiary 3 Bonus Monster (1); Blog (20); Blog: April Fool's Bestiary (9)

**Other** (4 fonti, 405 creature): Generic Creatures (see GMG p.73) (338); Improvised Creatures and Hazards (Advanced GM Screen) (66); Wake the Dead #5 (1); homebrew (0)
