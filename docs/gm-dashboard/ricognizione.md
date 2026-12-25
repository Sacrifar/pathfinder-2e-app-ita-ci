# Ricognizione di Pathfinder Dashboard (fase 6)

Data: 2026-11-15. Sito: https://pathfinderdashboard.com/ (v2.0 "Pathfinder Dashboard V2", © Ashley Hemerik 2024).
Metodo: browser integrato, pagina letta via DOM + screenshot (in `img/`). Questa NON è l'analisi dettagliata: serve a dividere il sito in aree. Quello che è stato solo guardato dal codice della pagina (DOM) e non provato a mano è segnato "non provato".

## 1. Cosa è il sito, in breve

È un **singolo schermo** (app Vue 1 pagina, tutto sotto `/`) per il **GM**: costruttore di incontri + tracker di iniziativa + consultazione di statblock e regole. Non c'è routing interno: ogni funzione è una colonna, una finestra modale o un menu della stessa pagina (gli hash `#filtersmodal`, `#settingsmodal`, … aprono le modali). Non ci sono schede PG complete: i PG sono solo righe (nome, iniziativa, HP, CA, comm.).

Tre colonne:
- **Sinistra**: elenco creature (8077 voci nel DOM), ricerca, filtri, livello/numero del gruppo.
- **Centro**: tracker di iniziativa con schede (tab) di incontro, barra di difficoltà/XP/tesoro in basso.
- **Destra**: statblock della creatura sotto il mouse/cliccata + ricerca rapida (incantesimi, talenti, privilegi, azioni, condizioni, equipaggiamento) in basso.

Librerie dichiarate (Info): Vue, fuse.js (ricerca fuzzy), d20.js (dadi). Dati: Foundry pf2e (licenza Apache 2.0), icone condizioni game-icons.net. Server nei Paesi Bassi, niente CDN, niente pubblicità, niente analytics (nel v2).

## 2. Mappa delle pagine e delle sezioni

### URL raggiungibili

| URL | Cosa | Scopo | Screenshot |
|---|---|---|---|
| `/` | Dashboard v2 (app principale) | Tutto: creature, incontri, iniziativa, statblock, regole | `img/01-home-vuota.jpg`, `img/12-encounter-statblock.jpg`, `img/18-encounter-con-pg.jpg` |
| `/playerview.html` | Vista giocatori | Tabella iniziativa a sola lettura da mostrare ai giocatori su un secondo schermo; legge lo stesso `localStorage` (stesso browser, nessun server). Checkbox in basso: Initiative Tracking, Show Initiative, Show HP, Hide HP Number, Show AC, Show Saving Throws, Show Conditions, Show Comments | `img/14-player-view.jpg` |
| `/legacy/` | Versione 1 (0.1.17, maggio 2023) | Vecchia dashboard pre-remaster (con allineamenti), conservata; link "Try the v2.0 alpha!" a `/v2alpha/` | `img/15-legacy.jpg` |
| `/legacy/Info/version history.html` | Storico versioni v1 | Elenco modifiche 0.1.x (testo) | – |
| link esterni | Discord (`discord.gg/YfJ4ZDaCtX`), Ko-fi (`ko-fi.com/pathfinderdashboard`), bandiera pride (Wikipedia) | Community/donazioni (non aperti) | – |

Non provato: `/v2alpha/` (compare solo come link nel legacy).

### Barra in alto a destra (icone, in ordine)

Alcune icone compaiono solo sopra certe larghezze; sotto confluiscono nel menu a tre puntini (`img/02-menu-tre-puntini.jpg`: Initiative list player view, Import/export encounters, Join the discord, Donate, Info, FAQ).

| Icona / voce | Apre | Scopo |
|---|---|---|
| Cheat sheet | modale "Navigation" (`#cheatsheetmodal`) | Tabelle di regole (vedi §3.D) — `img/05-cheat-sheet.jpg` |
| Custom creatures | modale "Custom Creatures (Work in Progress)" | Creature fatte a mano: nome, tratti, livello, PF, CA, Tempra/Riflessi/Volontà, immagine/link dello statblock — `img/06-creature-custom.jpg` |
| Manage Player Characters | modale "Add Player Characters" | Elenco PG salvati, "Add Player Character", import/export da file, opzione "aggiungi automaticamente i nuovi PG all'iniziativa" — `img/07-pg-giocatori.jpg` |
| Roll history | modale "Roll History" | Storico dei tiri fatti dai numeri cliccabili degli statblock (vuoto finché non si tira) — `img/09-storico-tiri-vuoto.jpg` |
| Import/export encounters | modale `#exportmodal` | Area di testo con tutti i dati salvati: Import, Export, Clear, Copy, Paste, "Apply and Refresh"; avviso sicurezza — `img/08-import-export.jpg` |
| Player view | apre `/playerview.html` in nuova scheda | vedi sopra |
| Discord / Donate | link esterni | – |
| Info | modale | Crediti, licenza Paizo Community Use, librerie, link al legacy — `img/10-info.jpg` |
| FAQ | modale | circa 17 domande (come funziona, HP con formule tipo `80-16`, più incontri, salvataggio, prestazioni, privacy, creature custom, "serve un account?" = no) — `img/11-faq.jpg` |
| Impostazioni (ingranaggio) | modale "Settings" | Vedi §3.E — `img/03-impostazioni.jpg` |

### Colonna sinistra

- Contatori **Party Size** (default 4) e **Party Level** (default 1), con − / +.
- Campo di ricerca "search names and traits" (fuzzy), pulsante **Filters** (apre `#filtersmodal`, `img/04-filtri.jpg`) e pulsante occhio barrato **hide creature picker** (nasconde la colonna).
- Tabella "Name & traits | Lvl": per ogni creatura nome, tratti, livello (pallino verde/giallo/… per difficoltà rispetto al gruppo), icona **"Add as elite, or weak version"** (scelta della variante élite/debole/livello) e **"+"** aggiungi all'iniziativa. Il livello mostrato "-1" ecc. dipende dal filtro livello (impostazione "Auto").
- Filtri (modale): Rarità (Unique/Rare/Uncommon/Common), Taglie (Tiny…Gargantuan), Ambienti (Aquatic/Amphibious/Neither), Vecchie versioni (creature pre-remaster che hanno un equivalente remaster), Tipi di creatura (Humanoid, Giant, Construct, Animal, Beast, Dragon, Plant, Fungus, Ooze, Undead, Aberration, Elemental, Fey, Celestial, Fiend, Monitor, Other, Hazard), Livelli (minimo/massimo, "Auto"/"All"), Fonti con spunta (gruppi Core Line, Lost Omens Line, Adventures, Adventure Paths, Bounties, Oneshots, Pathfinder Society, Paizo Blog, Other, espandibili nei singoli libri/avventure) e tasto di reset. I filtri sono tri-stato a colori (non provato il significato esatto di ogni colore). Salvati in `localStorage` (`filters`, ~48 kB).

### Colonna centrale

- **Schede incontro** ("encounter 1"…): "+" crea una nuova scheda; clic destro/pressione lunga sulla scheda: Rename, Duplicate, Delete. Dopo ricarica la pagina riapre gli incontri salvati.
- Campo "add player character ([name],[initiative])" (es. `Kyra,16`) + pulsanti aggiungi PG / aggiungi PG salvati (compare un 2° pulsante a gruppo quando c'è almeno un PG salvato).
- Tabella iniziativa: colonne Init., Name, HP, AC, Cond., Comments (le colonne si scelgono in Impostazioni; Saves e Perception DC opzionali). HP e CA sono campi editabili (HP accetta espressioni). Menu a tre puntini / clic destro / pressione lunga sulla riga: Rename, Edit Initiative, Duplicate, Change Level, Select color (selettore colore), Delete. Maniglia di trascinamento per riordinare (non provato il drag). Le creature con lo stesso nome possono condividere l'iniziativa (impostazione).
- Condizioni: "+" apre una griglia di icone con ricerca (`img/13-selettore-condizioni.jpg`); passando il mouse sull'icona si legge il testo della condizione; clic per aggiungere/cambiare il valore, clic centrale per rimuovere. Tutte le condizioni base del Remaster + danno persistente.
- Icone sopra la tabella: cestino (clear encounter) e "show/hide encounter notes" (area note libera `#encounterNotes`, "Encounter Notes…").
- In basso **barra difficoltà** a colori (viste le etichette Trivial e Low; le altre soglie non provate) con XP e monete d'oro (es. "Low (60 xp, 13 gp)"). All'estrema destra c'è un'icona (non provata) e le Impostazioni offrono tre modi di calcolo XP (nessun aggiustamento per taglia del gruppo / aggiustato per taglia / in base alla minaccia).

### Colonna destra

- **Statblock** della creatura sotto il mouse (o cliccata, se è attiva "Click to see statblocks"): intestazione livello/nome/tratti/fonte, Perception, Speed, CA, Salvezze, abilità (con tiri), Languages, HP (barra), oggetti, difese/offesa/azioni/incantesimi con CD, descrizioni espandibili. I numeri e le notazioni di dadi con sfondo grigio sono cliccabili e tirano (storico in Roll History); opzione "Standard dice roll buttons underneath statblocks" aggiunge i pulsanti dei dadi standard — `img/12-encounter-statblock.jpg`. Modalità "Classic statblock" sperimentale.
- **Ricerca rapida** in basso a destra (placeholder "Quick lookup spells, feats, features, actions, conditions, equipment (work in progress)"): digitando e premendo Invio mostra il dettaglio del primo risultato più un elenco "Other Results" (es. Fireball → Spell 3 con testo e potenziamento) — `img/16-ricerca-rapida.jpg`. Copre anche equipaggiamento (es. Necklace of Fireballs I-IX).

### Dati e persistenza

Nessun account, nessun server applicativo: tutto in `localStorage` (chiavi viste: `filters`, `settings`, `cookieversion`, `encounters`, `PCs`, `CurEncIndex`). Trasferimento tra dispositivi = copia/incolla o file dalla modale Import/export (la FAQ lo dice esplicitamente). La FAQ dice che c'è solo una vista giocatori, non una sessione condivisa.

## 3. Aree di analisi proposte

Ogni area ha una lista chiusa di percorsi (≤ 8). "Grandezza": S = meno di mezza sessione di browser, M = una sessione, L = una sessione piena (con rischio di fine budget: salvare il report a ogni percorso).

### A. Elenco creature, ricerca e filtri (colonna sinistra) — M
1. Ricerca fuzzy: nomi, tratti, suggerimenti (impostazione "search suggestions"), risultati vuoti, ordinamento colonne se esiste.
2. Party Size / Party Level: effetto sul pallino di livello e sulla barra difficoltà.
3. Filtro livelli (Auto / min / max / All) e sua interazione con i livelli mostrati.
4. Modale Filters: ogni gruppo (rarità, taglie, ambienti, tipi), significato dei tre stati colore, reset, persistenza dopo ricarica.
5. Fonti: elenco completo dei gruppi/libri, spunta di gruppo, effetto sul numero di creature.
6. "Old versions" (creature pre-remaster duplicate).
7. "Add as elite, or weak version" e scelta di livello (menu, risultato in tabella).
8. "Hide creature picker" e comportamento della colonna a larghezze diverse.

### B. Tracker di iniziativa e incontro (colonna centrale) — L
1. Aggiunta PG da testo (`nome,iniziativa`), PG salvati, aggiunta automatica.
2. Righe: Init (modifica, ordinamento, creature con stesso nome), HP con espressioni (`80-16`), CA, commenti; drag per riordinare; colore.
3. Menu della riga (Rename / Edit Initiative / Duplicate / Change Level / Select color / Delete) e sua attivazione (tre puntini, clic destro, pressione lunga).
4. Condizioni: griglia, ricerca, valori, rimozione, tooltip con testo; condizioni con valore e danno persistente.
5. Tab di incontro: crea, rinomina, duplica, elimina, cambio, persistenza (`CurEncIndex`).
6. Barra difficoltà: soglie, XP/tesoro, effetto di Party Size/Level e delle 3 modalità XP delle impostazioni, creature troppo forti/deboli.
7. Tracker del turno ("Track initiative" in impostazioni): turno corrente, round, avanzamento, quando e come si attiva.
8. Note dell'incontro, "clear encounter", colonne opzionali (Saves, Perception DC, Init) e bottoni dei menu contestuali.

### C. Statblock e tiri (colonna destra) — M
1. Comparsa dello statblock: hover vs clic ("Click to see statblocks"), cambio creatura, creatura custom con immagine.
2. Anatomia dello statblock su 4-5 creature diverse (caster, mostro con azioni passive/reazioni, hazard complesso, creatura con più modalità/forme): ogni sezione, ordine, tratti, tag colorati.
3. Numeri cliccabili: tiro d20 con bonus, danni, CD, doppio clic, esito mostrato (dove e come) e finestra dadi.
4. Roll History: contenuto, ordine, limite, cancellazione, persistenza.
5. Pulsanti dadi standard sotto lo statblock; "Classic statblock mode".
6. HP nello statblock (barra, collegamento con HP della riga), descrizioni espandibili ("description").
7. Conversione dei link Foundry (`@UUID`, `@Check`, `@Damage`) in testo (la FAQ ammette errori): campionare ≥ 10 creature e annotare i resti.
8. Hazard e creature "Class creatures"/NPC: differenze di layout.

### D. Consultazione rapida: ricerca rapida e cheat sheet — S/M
1. Ricerca rapida: categorie coperte (incantesimi, talenti, privilegi, azioni, condizioni, equipaggiamento), "Other Results", frecce/tastiera, risultati vuoti.
2. Dettaglio di ognuna delle categorie (un esempio per categoria) e come si presenta il testo (potenziamenti, tratti, tiri cliccabili).
3. Cheat sheet — tabelle numeriche: DCs by Level, Simple DCs, DC adjustments, Accomplishment XP, Falling Damage, Environmental Damage, Climbing and Demolishing DCs, Force Open DCs.
4. Cheat sheet — regole testuali: Cover, Terrain, Conditions, Death and Dying, Unconscious, Detecting Creatures.
5. Cheat sheet — Basic and Skill Actions: Basic, Perception, ogni abilità (Acrobatics … Thievery) e Earn Income (tabella per livello di compito).
6. Navigazione della modale (indice a sinistra, scorrimento, mobile).

### E. Dati, impostazioni, PG e creature custom — M
1. Impostazioni: ogni opzione (tutte le caselle e i 3 modi XP), effetto su schermata e su Player view; colonne del tracker; accessibilità/stile (Dark mode, Dyslexia mode, Colorblind, High contrast, scorciatoie `[` `]` `\`).
2. Manage Player Characters: aggiunta/modifica/eliminazione PG, campi disponibili, import/export file.
3. Custom Creatures: campi, validazione dei campi obbligatori, immagine/link, indicatore di memoria (0.0 / 5.0 MB), import/export file, "Overwrite?", "Save and Apply".
4. Import/export encounters: formato del testo, Export/Copy/Paste/Clear/Apply, ritorno dopo ricarica, avvisi.
5. Player view: tutte le opzioni, aggiornamento live tra due schede (stesso browser), comportamento con HP nascosti/mostrati.
6. Persistenza: chiavi `localStorage`, limiti, ripristino ("everything is stuck"), comportamento in privato.
7. Responsività: stesse funzioni a 1024, 768 e 390 px (barra icone → menu a tre puntini, colonne nascoste).
8. Info/FAQ/cookie: contenuti e link esterni (senza aprirli).

### F. (bassa priorità) Legacy v1 — S
Solo confronto storico: `/legacy/` (filtri, formato CSV dei PG, versioni), storico versioni 0.1.07–0.1.17 per capire quali funzioni nascono quando (es. tesoro, CSV PG, tab). Da fare solo se serve a spiegare una funzione di v2; la v1 è pre-remaster (allineamenti), non rilevante per il confronto con il nostro pannello.

Raccomandazione sull'ordine: B (cuore del confronto con il nostro pannello GM) → C → A → E → D → F. A e D possono andare a una sola sessione se il budget è corto.

## 4. Login, account e modalità demo

- **Nessun login, nessun account, nessuna registrazione** (la FAQ lo conferma: "Can I make an account?" → no, si trasferiscono i dati copiando il testo dalla modale di export). Tutto è raggiungibile subito e liberamente: non c'è area bloccata, quindi non serve una "modalità demo/ospite" (l'uso senza account è l'unico uso).
- **Cookie/consenso**: nessun banner comparso; il sito scrive solo `localStorage` (chiave `cookieversion` = 3, probabilmente per versionare il formato). Nessun consenso da rifiutare.
- **Stato condiviso tra GM e giocatori**: assente. La Player view è un'altra pagina che legge lo stesso `localStorage` (stesso browser/dispositivo); per mostrarla ai giocatori serve un secondo schermo collegato allo stesso computer. Non esistono sessioni remote, codici stanza o sincronizzazione cloud. (Per confronto: il nostro pannello GM ha già sessione remota in `services/gmSession.ts`.)
- **Donazioni**: solo link Ko-fi esterno, nessuna funzione a pagamento nel sito.

## 5. Cosa non è stato raggiunto o provato

- Nulla dietro login. Link esterni (Discord, Ko-fi, LinkedIn, GitHub Foundry) non aperti di proposito.
- Non provati a mano (solo letti dal DOM o dal testo): trascinamento delle righe, valore del "Change Level" e di elite/debole, tiri dei dadi (Roll History non popolato), tracker del turno ("Track initiative"), significato esatto dei tre colori dei filtri, `/v2alpha/`, dark/dislessia/daltonici/alto contrasto, layout mobile.
- Il numero di creature (8077) viene dal conteggio dei pulsanti "+" nel DOM, non da un dato ufficiale del sito.
- Limiti di strumento: durante la sessione il pannello del browser risultava nascosto, quindi le animazioni delle modali non finivano (le finestre sono state aperte forzando lo stato finale via script) e gli screenshot sono a bassa risoluzione (800 px di larghezza) e a volte in ritardo di un passo rispetto all'azione. Le sessioni successive devono aprire il pannello browser in vista prima di cominciare (chiedere all'utente di mostrarlo, Ctrl+Maiusc+B) e fare uno screenshot dopo ogni azione.
- Dati di prova creati nel browser (PG "Kyra", incontri con Ambush Runner/Adept/Abberton Ruffian) sono stati rimossi da `localStorage` a fine ricognizione.
