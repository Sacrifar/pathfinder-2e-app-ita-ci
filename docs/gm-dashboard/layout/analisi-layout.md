# F6 L16: analisi del layout da combattimento del pannello GM (`/gm/monsters`)

Solo analisi, nessun file dell'app toccato. Misure del 2026-11-15 sul codice del branch `lavoro/fase7-buff-alleati` (277889141), Chromium headless, interfaccia in italiano, porta 5188. Screenshot in [img/](img/). Harness e script di misura in [harness/](harness/) (vedi «Come si è misurato»).

## 0. Sintesi

1. **Il problema è soprattutto di posizione, non di colore.** Su 5 viste (combattimento, libreria, incontri, editor, archivio) i contrasti sotto soglia sono 3 (un pulsante disabilitato, l'iniziale dell'avatar, «Liv.» nell'archivio). I testi sotto 13 px sono invece ~60 selettori, di cui 8 sotto 11,5 px.
2. **Il tracker d'iniziativa è il quarto blocco della colonna**: sopra ha codice sessione, giocatori (3 schede da ~190 px), note e il riquadro difficoltà (615 px). Con 3 giocatori e 5 creature il pulsante «Passa al successivo» sta a **y=2243 a 1440×900 (2,5 schermate)**, a y=1890 a 1920×1080 (1,75), a **y=3160 a 375×812 (3,9)**.
3. **Lo statblock non segue il turno**: mostra il mostro scelto a mano (menu in cima o «Vedi Stat Block» in fondo alla pagina, y=4440). I Colpi stanno a +1341 px dall'inizio dello statblock (y=1766 a 1440; **y=9656 a 375: 11,9 schermate**).
4. **Su 375 px c'è già un difetto**: la riga del combattente di turno sborda di 13 px (`scrollWidth` 388 contro 375: scorrimento orizzontale della pagina).
5. La barra laterale ruba 280 px (19% di 1440); a 1920 il contenuto è limitato a 1496 px da `max-width` e lascia 192 px vuoti a destra.
6. Direzione del coordinatore confermata dalle misure; i lotti L16-1…L16-10 sono al §5. L'ordine tiene conto che quasi tutti toccano `GMMonstersPage.tsx` / `GMSessionManager.tsx` / `SessionPanel.tsx` (un solo scrittore alla volta, dopo il merge di D1).

## 1. Come si è misurato (e cosa NON è reale)

Non c'è accesso Google, quindi la pagina senza sessione mostra solo la scheda «accedi». Per vedere il tracker ho usato un **harness** che riscrive al volo (con `page.route` di Playwright, nessun file del repo) quattro moduli serviti da Vite:
- `services/firebaseSync.ts`: utente finto `gm1` (`subscribeToAuth`, `getCurrentFirebaseUser`, `syncCharactersThrottled`);
- `services/gmSession.ts`: `activeSession` e i `watch*` / `changeSession` / `updateSessionMonster*` / `addSessionMonsterCopies` ecc. su uno stato in memoria (il turno, i PF, le condizioni funzionano davvero); i tiri su Firestore NON sono simulati;
- `gmMonstersCloud.ts` e `gmEncounterLibrary.ts`: sincronizzazioni a vuoto.

Scenario: 4 creature copiate dall'archivio dall'interfaccia (Goblin Warrior, Ogre Warrior, Bloody Skeleton Guard, Mangy Wolf) → 5 combattenti (Goblin ×2), 3 giocatori (Seelah, Merisiel online, Kyra offline), round 2, turno al Goblin Warrior 1. Altezze della pagina diverse dalle misure del coordinatore (sessione vera con meno giocatori) sono attese; l'ordine di grandezza coincide.

Non coperto: sessione reale con tiri 3D e scritture Firestore; tema chiaro; più di 5 combattenti (le righe crescono linearmente: ~280 px l'una); landscape su telefono; 1280 e 768 px.

## 2. Leggibilità

Soglie: testo < 13 px; contrasto < 4,5:1 (< 3:1 se ≥ 24 px, o ≥ 18,66 px in grassetto); gradienti e immagini di sfondo non calcolati. Valori uguali a 1440 e a 375 salvo dove detto. Il file è quello dove sta la regola (vedi [CSS-MAPPA](../../CSS-MAPPA.md)); «inline» = `style={{}}` nel `.tsx`, non correggibile dal CSS.

### 2.1 Sotto 11,5 px (da correggere per primi)

| Selettore | px | File | Dove si vede |
|---|---|---|---|
| `small.gm-flat-check-hint` («d20 secco, senza modificatori…») | 10,67 | `gm-creatures.css:145` (la dimensione viene da `<small>`) | statblock, Prova semplice |
| `div` dei riquadri abilità («Acrobatics +5, Athletics +2…», 54 occorrenze) | 10,88 | inline in `GMMonsterStatBlock.tsx` (0,68 rem, riga ~414) | statblock |
| `small` della nota «I pulsanti usano i bonus base espliciti…» | 10,93 | `GMMonsterStatBlock.tsx` (`<small>`) | statblock |
| `span` etichette della barra mobile / avatar «Sessione remota», «Home», «Esci», «M» | 11 | `layout.css` / `ResponsiveLayout.tsx` inline | barra laterale e barra in basso |
| `span.gm-encounter-step-name/-budget` («Banale», «30») | 11,2 | `gm-session.css:449-454` (0,7 rem nel blocco mobile; 0,8 rem su desktop) | riquadro difficoltà |
| `span` in `.gm-stats-field` («PF temporanei», «PF massimi», «CA») | 11,2 | `gm-session.css` | riga di ogni combattente |
| `button` «Scrivi a mano» in `.gm-attack-card` | 11,52 | `gm-creatures.css`/`GMMonsterEditor.tsx` | editor |

### 2.2 Tra 11,5 e 13 px (≈50 selettori, i più rilevanti)

- 12 px: `.gm-combatant-badge` (numero d'ordine), «PG» e «Mostro» nella riga, pulsanti «Imposta» / «Rinomina» (`gm-session.css:296-311`, 0,75 rem), `.gm-filter-pill`, `.gm-trait-badge` (`gm-monsters.css:112`), `.gm-stat-tile .label` (`gm-monsters.css:101`, 0,75 rem), `.gm-attack-roll-label` e i pulsanti «+7 / +3 / -1» di `.gm-attack-roll-step` (**i bottoni dei Colpi, usati a ogni turno**), `.gm-crit-note`, «Tira iniziativa», «In tabella».
- 12,48 px: «Passa al successivo» (`.gm-combatant-pass-btn`, il pulsante più usato), «Tiro Segreto GM», le etichette delle tab di modo su mobile (`gm-monsters.css:154`, 0,78 rem).
- 12,8 px (0,8 rem): pillole difesa dei giocatori (CA, CD), «Mostra tiri», «Salute visibile ai giocatori», «+ Condizione», «Applica», «Vedi Stat Block», «Modifica mostro», `.gm-stat-source`, `.gm-action-text` (il testo delle azioni del mostro), tutte le etichette del riquadro difficoltà.

Proposta: minimo 13 px per ogni testo che il GM legge durante il turno (token `--font-size-sm`), 12 px solo per etichette secondarie non critiche; l'inline del statblock diventa classe.

### 2.3 Contrasto

| Contrasto | Selettore | Colori | Nota |
|---|---|---|---|
| 3,56 | `div` avatar «M» (`ResponsiveLayout.tsx` inline) | #fff su #4285F4 | 11 px grassetto: serve ≥ 4,5; scurire il fondo (es. #1a57c8, ~6:1) |
| 3,92 | `button.btn-ghost` «Deseleziona» in `.gm-group-toolbar` | #cbd5e1 su #111520 | è disabilitato (opacità), accettabile; non richiede intervento |
| 4,27 | `span.gm-creature-level` «Liv.» (archivio) | #9ca3af su #3f3d3c | `gm-creatures.css`: la riga ha sfondo più chiaro del pannello; schiarire il testo (#cbd5e1) |

Il grigio `#9ca3af` su fondi scuri `#111520` tiene (≈ 6,9:1): non ci sono «grigi su grigio» sistematici, solo il caso della riga archivio.

### 2.4 Etichette tagliate (ellissi / overflow)

- Archivio: `span.gm-creature-source` (30 righe; ellissi voluta, la fonte è lunga) e su mobile `span.gm-creature-name` («Mangy Wolf» tagliato su 4 righe).
- Mobile: pulsante «Rinomina» della riga di turno tagliato e **sbordamento orizzontale di 13 px** (`.gm-combatant-actions` ha `flex-wrap: nowrap` a `gm-session.css:397` con 5 pulsanti: pallino d'iniziativa, «Passa al successivo», «Rinomina», «Rimuovi»). Elementi che escono (right=388): `.gm-combatant-main`, `.gm-combatant-actions`, `.gm-stats-row`, `.gm-stats-note`, `.gm-health-toggle`, `.gm-conditions-row`. A 375 la riga non di turno sborda di 7 px (right=382).
- Editor mobile: «Scrivi a mano» tagliato.

### 2.5 Altri difetti visti

- Una pillola fissa in basso a destra («Sessione remota · ABCD1234») copre il contenuto sotto (a 1440 copre l'angolo dello statblock, vicino a «Tira iniziativa»). Va in `position: fixed`; con il nuovo layout va spostata nella barra superiore.
- Barra dei modi + sotto-tab (Sessione / Libreria / Incontri) = due livelli di tab consecutivi (y=139 e y=207): ~120 px prima di qualunque contenuto.
- Il titolo «Pannello GM» + riga «Entra nella sessione · Sessione remota» occupano 139 px.
- Avviso in console: «Encounter notes unavailable … Missing or insufficient permissions» (solo del mio harness: senza regole Firestore; non è un difetto).

## 3. Flussi del GM in combattimento

«Schermate» = `y / altezza finestra` del bersaglio partendo dall'inizio pagina (quanto si scorre); «gesti» = clic o digitazioni. Nessun flusso ha una scorciatoia da tastiera.

### 3.1 Posizione dei bersagli (px dall'inizio della pagina)

| Bersaglio | 1440×900 | 1920×1080 | 375×812 |
|---|---|---|---|
| Barra laterale / barra in basso | 280 px laterale | 280 px laterale | header 64 + nav 72 (fissi) |
| Prima riga di contenuto della sessione | 282 | 282 | 405 |
| Giocatori (intestazione) | 501 | 393 | 609 |
| Note dell'incontro | 1089 | 900 | 1575 |
| Riquadro difficoltà | 1553 (h 615) | — | 2191 (h 841) |
| Banner del round | 2181 | 1828 | 3046 |
| **«Passa al successivo»** | **2243 (2,5 sch.)** | 1890 (1,75) | **3160 (3,9)** |
| Campo danno/cura del combattente di turno | 2584 (2,9) | 2138 (2,0) | 3628 (4,5) |
| «+ Condizione» del combattente di turno | 2710 (3,0) | 2215 (2,05) | 3822 (4,7) |
| Ricerca rapida (casella) | 248 (colonna a destra, solo in cima) | 248 | **7704 (9,5)** |
| Statblock: inizio | 425 | 405 | 7880 |
| Statblock: «Tira danno» del primo Colpo | 1766 (2,0) | 1596 (1,5) | **9656 (11,9)** |
| «Aggiungi copie» (bestiario, in fondo) | **4439 (4,9)** | 3639 (3,4) | 6373 (7,8) |
| Altezza pagina | 5189 | 4181 | 10673 |
| Altezza riga di un mostro / di un PG | 262-307 / 62 | 208-217 / 62 | 379-411 / 94 |

Lo statblock a 1440 è alto 2029 px e supera la finestra: il suo `position: sticky` (`gm-monsters.css:66`) non serve (può scorrere solo di 218 px dentro la sua colonna); in pratica scorre via con la pagina.

### 3.2 Flussi

| Flusso | 1440×900 oggi | 375×812 oggi |
|---|---|---|
| **Passare al turno successivo** | 1 clic su «Passa al successivo» (nel banner o nella riga di turno) dopo ~2,5 schermate di scorrimento; di nuovo se il banner esce dalla vista | 1 clic dopo ~3,9 schermate |
| **Cambiare i PF di un combattente** | scorrere ~2,9 schermate; clic sul campo «Danno / cura», digitare, «Applica» (3 gesti); i PF stanno a metà riga, con 8 righe alte 262-307 px un combattente fuori turno sta fino a 4,5 schermate | ~4,5 schermate + 3 gesti (campo e «Applica» sulla stessa riga) |
| **Aggiungere una condizione** | ~3 schermate + clic «+ Condizione» → modale a schermo intero (fisso, non serve altro scorrimento) + scelta | ~4,7 schermate + stesso modale |
| **Leggere il Colpo del mostro di turno e tirarlo** | NON c'è il legame turno → statblock: prima scegliere il mostro (menu in cima alla colonna destra, y=425, o «Vedi Stat Block» a y≈4440), poi scorrere a y=1766 (2 schermate), clic su «+7» (attacco) e «Tira danno»; per tornare al tracker altre ~2,4 schermate. **Ciclo di un turno di mostro ≈ 4-5 schermate di scorrimento + 4-5 gesti.** Visibile insieme a «Passa al successivo» solo con lo scroll a ~1650-1700 (poi PF e condizioni escono dalla vista) | stessa sequenza ma con 6500 px tra tracker e Colpi: **≈ 16 schermate di scorrimento per turno** |
| **Cercare una regola** | casella a y=248: visibile solo con la pagina in cima; dal tracker bisogna risalire ~2,4 schermate; risultati nella colonna destra (spinge giù «Cheat sheet» e statblock di ~150 px) | casella a y=7704: ~9,5 schermate dall'inizio, ~5 dal tracker |
| **Aggiungere una creatura all'incontro** | in fondo alla pagina (y=4439, 4,9 schermate): per ogni mostro del bestiario campo iniziativa, «× N», «Aggiungi copie», «Tira iniziativa», «Solo GM»; oppure «Aggiungi combattente rapido» (y=4150) per nomi liberi | ~7,8 schermate; ogni mostro del bestiario è alto ~395 px (4 mostri = 1576 px) |

## 4. Proposta di layout (direzione del coordinatore, con le misure)

### 4.1 Barra laterale principale (desktop)

- Richiudibile a **rail di sola icona da 56 px** (`--sidebar-width: 56px`), pulsante a bandiera in testa («comprimi / espandi»); **chiusa di default su `/gm/*`**, aperta altrove; la scelta dell'utente vince e si ricorda (`localStorage`, chiave unica `pf2e-sidebar-collapsed`, per sezione se l'utente la cambia dentro `/gm`; try/catch obbligatorio).
- Nel rail: icone con `title`/`aria-label` (le etichette esistono già: `nav.*`, `gm.title`), l'avatar al posto di «Master · Esci» (Esci nel menu dell'avatar), l'icona globo senza testo. Impatto: +224 px di larghezza utile (1440: contenuto da 1160 a 1384; 19% → 4%).
- Su `/gm` togliere i limiti `max-width: calc(var(--content-max-width) + var(--space-12))` di `.main-content` (`layout.css:60`) e `1800px` di `.gm-page` (`gm-monsters.css:1`): a 1920 oggi 192 px restano vuoti; con rail il contenuto occupa 1864 − 2×16.
- File: `src/layouts/ResponsiveLayout.tsx` (stato e rail), `src/styles/layout.css` (variabile e rail), stringhe `nav.collapse` / `nav.expand` in en/it. La pillola fissa «Sessione remota · …» (§2.5) si sposta nella barra superiore del pannello.

### 4.2 Tab «Combattimento» desktop: area di lavoro alta quanto la finestra

Schema a 1440×900 con rail (area utile 1384 × 900; barra superiore 52 px; zona di lavoro 848 px):

```
┌rail┬───────────────────────────────────────────────────────────────────────────┐
│ 56 │ Pannello GM · [Combattimento][Editor][Archivio]   ABCD1234 [Copia][Link] ⚙ │ 52 px (una riga)
│    ├───────────────────────────────┬────────────────────────────────────────────┤
│ ic │ Round 2  [−][+]  [◀ Prec] [Passa al succ. ▶]  [+ Creatura ▾] [⋯ gruppo ▾]  │ barra tracker, 52 px,
│ on │ ▸ Giocatori 3 (2 on) · ▸ Note · ▸ Difficoltà: Banale 20 XP                │  striscia 40 px
│    │ ┌ 20  Seelah  PG                         CA 24  ·  ·  ·  [Imposta]        │
│    │ │ ▶18 Goblin Warrior 1   PF 6/6 ▮▮▮▮▮  CA 16  [Prono ×]  [+ Cond]  [⌄]    │ riga compatta 56-64 px
│    │ │ 16  Goblin Warrior 2   PF 6/6 ▮▮▮▮▮  CA 16                      [⌄]    │ (la riga di turno si
│    │ │ 14  Ogre Warrior       PF 50/50 …    CA 17                      [⌄]    │ espande sotto con
│    │ │ …  (8 righe ≈ 500 px: nessuno scorrimento)                              │ commento, PF temp.)
│    │ │ [Tiri della sessione ▾]                                                 │
│    │ scorre da solo ▲▼                │ Cerca [__________________] [Cheat sheet] │ 44 px
│    │                                  │ Mostro: [Goblin Warrior ▾] ⟳ segui turno │
│    │                                  │ Goblin Warrior  LIV -1  CA 16 PF 6 TS…   │ intestazione fissa
│    │                                  │ ATTACCHI  Dogslicer +7 [+7][+3][-1] ⚔    │ (sale in alto)
│    │                                  │ AZIONI E REAZIONI …                      │
│    │                                  │ ▸ Strumenti (Élite/Debole, prova semplice)│ accordion
│    │                                  │ ▸ Abilità · Linguaggi · Descrizione       │ scorre dentro la colonna
└────┴───────────────────────────────────┴──────────────────────────────────────────┘
```

Misure e regole:
- Colonne `.gm-combat-workspace`: `height: calc(100vh − 52px − 16px)`, ognuna con `overflow-y: auto; overscroll-behavior: contain`, `min-height: 0`; la pagina non scorre. Sotto 1100 px di larghezza resta una colonna sola come oggi (`max-width: 1024px`), ma con la stessa regola «una vista alla volta» del mobile (vedi 4.3) sotto 768 px.
- Larghezze: tracker 58% (≈ 800 px a 1384, abbastanza per una riga compatta senza andare a capo), statblock 42% (≈ 580, contro i 433 di oggi: meno righe spezzate nei Colpi). A 1920: tracker 900, statblock 820.
- Header: titolo + 3 modi + codice sessione/copia/disconnetti in **una riga da 52 px** (oggi 139 + 51 + 78/186 = 270-376 px prima del primo combattente).
- Striscia «Giocatori · Note · Difficoltà»: tre fisarmoniche chiuse da 36 px in riga, con riassunto (`Giocatori 3 (2 online)`, `Note`, `Banale · 20 XP`); aperte escono come pannello sopra il tracker (mai sotto), che si richiude con Esc/clic fuori. Stato memorizzato per fisarmonica.
- Strumenti di gruppo (Seleziona tutti / Deseleziona / Abilità / Iniziativa di gruppo / segreta / Mostra la salute / pericoli): menu «⋯» dell'iniziativa; il GM che vuole l'iniziativa di gruppo la apre, in combattimento non occupa 173 px.
- **«+ Creatura» (popover)**: sostituisce il blocco «Mostri del Bestiario» in fondo (803 px a 1440, 1576 a 375): lista compatta del bestiario con ricerca, per riga «× N», «Aggiungi», «Tira iniziativa» / «Solo GM»; sotto, «Combattente rapido» (nome + iniziativa). Il campo iniziativa a mano resta nella riga del tracker («Imposta»).
- **Riga del combattente compatta** (56-64 px): ordine, nome, barra PF cliccabile (apre campo «−/+ numero» e «Applica» in linea), CA, pillole condizioni (con ×), «+ Condizione», chevron «⌄» che espande commento / PF temporanei / PF massimi / visibilità salute / Rinomina / Rimuovi. Oggi 8 righe = 1745 px (262-307 le creature, 62 i PG); in forma compatta ≈ 500 px + la riga di turno aperta (~220): l'intero tracker sta in 848 px con 8-10 combattenti. «Passa al successivo» resta nella barra tracker (sempre in vista) e nella riga di turno.
- **Statblock che segue il turno**: quando il turno passa a un mostro (`session.currentTurn`) lo statblock mostra quel mostro (`selectedId` = `monsterId` della riga, `chosenCombatantId` = la riga); interruttore «⟳ Segui il turno» attivo di default, che si spegne da solo se il GM sceglie a mano un altro mostro. Cambia il flusso «leggere il Colpo»: da 4-5 schermate a **0 scorrimenti**, 2-3 clic (attacco, danno).
- **Ordine dello statblock**: intestazione (nome, livello, CA, PF, TS in una striscia fissa in alto alla colonna), poi **Attacchi** e **Azioni e reazioni** (da +1341 px a ~+260), poi fisarmoniche chiuse: «Strumenti» (Élite/Debole, iniziativa, prova semplice), «Abilità e linguaggi», «Descrizione». Il Colpo a +260 sta nella prima schermata della colonna.
- **Ricerca rapida compatta**: casella da 44 px + «Cheat sheet» nella stessa riga in cima alla colonna destra (oggi 145 + 42 + margini ≈ 220 px); il testo di aiuto («Cerca nei nomi italiani e inglesi…») passa a `placeholder`/`title`; il risultato si apre in un popover sovrapposto (z-index sopra lo statblock) con anteprima del primo risultato e lista, chiuso con Esc; scorciatoia `/` per metterci il fuoco quando non si sta scrivendo in un campo.

Risultato atteso a 1440×900 (stesso scenario): «Passa al successivo» 0 schermate (sempre in vista); PF e condizioni: 0 schermate, 1-2 gesti in meno (campo in riga); Colpo del mostro di turno: 0 scorrimenti; ricerca: 1 gesto (`/` + testo); aggiungere una creatura: 2 gesti (apri popover, «Aggiungi»), 0 scorrimenti.

### 4.3 Mobile (< 768 px): una sola vista per volta con barra in basso

Contenuto oggi: 10673 px di pagina; chrome fisso 136 px (header 64 + nav 72) su 812; primo contenuto a y=405.

- Barra in basso del pannello, 4 voci da 64 px: **Iniziativa | Mostro | Cerca | Sessione**; vista di default «Iniziativa» (se non c'è sessione attiva: «Sessione»); ultima vista ricordata in `sessionStorage`. Su `/gm/monsters` la barra **sostituisce** la `mobile-nav` globale (6 voci, 72 px) e l'header globale da 64 px si riduce a una riga da 44 px con titolo, modo (Combattimento / Editor / Archivio come menu a tendina) e un pulsante «☰» che apre la navigazione globale, account e lingua. Chrome fisso totale: 44 + 64 = 108 px (oggi 136), contenuto utile 704 px.
- **Iniziativa**: banner del round sticky (round ±, «◀ Prec», **«Passa al successivo»** a tutta larghezza, 48 px) e sotto le righe compatte (riga 64-72 px, tocco per espandere); «+ Creatura» (foglio dal basso, stesso del desktop) e menu «⋯».
- **Mostro**: stesso statblock della colonna desktop (segue il turno, Attacchi in alto, fisarmoniche); il menu del mostro sticky sotto l'header.
- **Cerca**: casella a fuoco automatico + risultati a tutta vista; «Cheat sheet» in alto.
- **Sessione**: codice (copia, link, disconnetti), giocatori in fisarmoniche, note, difficoltà, iniziativa di gruppo, tiri della sessione, account e lingua.
- Misure attese a 375×812: ogni flusso del §3.2 si riduce a **1 tocco sulla barra + 0-1 scorrimenti** (Iniziativa: 8 righe da 64 = 512 px stanno in una vista da 704; Mostro: Colpi a ~+300 px nella vista). Il difetto di sbordamento (§2.4) sparisce con le righe compatte (`min-width: 0` e `flex-wrap: wrap`, azioni secondarie nel chevron).
- Attenzione: la `mobile-nav` globale è in `ResponsiveLayout.tsx` (`position: fixed`, `padding-bottom` di `.main-content` = 72 px): la barra del GM deve usare la stessa variabile (`--mobile-nav-height`) per non lasciare padding doppio, e rispettare `env(safe-area-inset-bottom)`.

## 5. Lotti (ordine consigliato; ognuno max 3 punti, un solo scrittore sugli stessi file)

Dipendenze: L16-1 e L16-2 sono indipendenti dal resto (file diversi) e possono andare in parallelo. Da L16-3 in poi si lavora sugli stessi file (`GMMonstersPage.tsx`, `GMSessionManager.tsx`, `SessionPanel.tsx`, `gm-session.css`, `gm-monsters.css`): uno alla volta, **dopo il merge di D1** (`GMSessionManager`/`ResponsiveLayout`).

| # | Lotto | Punti | File | Prova attesa |
|---|---|---|---|---|
| **L16-1** | Barra laterale richiudibile | (1) stato `collapsed` con scelta ricordata (chiusa di default su `/gm`, aperta altrove, `localStorage` in try/catch); (2) rail a icone: titolo/aria-label, avatar con menu «Esci», globo; (3) contenuto `/gm` senza `max-width` | `src/layouts/ResponsiveLayout.tsx`, `src/styles/layout.css`, `src/i18n/en.ts`+`it.ts` (`nav.collapse/expand`), `gm-monsters.css:1` | `d1440`: `.main-sidebar` larga 56 su `/gm`, 280 su `/characters`/`/browse` salvo scelta; ricaricando resta la scelta; a 1920 `.main-content` non ha spazio vuoto a destra |
| **L16-2** | Leggibilità e sbordamento mobile | (1) testi < 13 px del §2.1-2.2 portati a ≥ 13 (≥ 12 le etichette secondarie), inline dello statblock → classi; (2) riga di turno senza sbordo su 375 (`scrollWidth` = 375), «Rinomina» intero; (3) contrasti §2.3 (avatar «M», «Liv.» archivio) | `gm-session.css` (`.gm-stats-field` 0,7 rem a riga 325, `.gm-encounter-*` righe 424-454), `gm-creatures.css`, `gm-monsters.css`, `GMMonsterStatBlock.tsx` (solo gli stili in linea citati), `ResponsiveLayout.tsx` solo avatar | `scripts/qa/layout.mjs` sulle schermate GM a 375; `measure.mjs`: 0 selettori < 11,5 px, `doc.w` = 375 nel combattimento |
| **L16-3** | Cornice desktop a due colonne con scroll proprio | (1) header compatto in una riga (titolo, modi, codice sessione, copia, link, disconnetti) e pillola fissa spostata lì; (2) `gm-combat-workspace` alto `100vh − header`, due colonne `overflow-y: auto`; (3) larghezze 58/42, sotto 1100 px colonna sola | `GMMonstersPage.tsx`, `gm-monsters.css`, `GMSessionManager.tsx` (testata della sessione) | 1440×900: `document.scrollHeight` = 900 nel tab Combattimento; due scrollbar interne; Tab/focus raggiungibile in entrambe |
| **L16-4** | Fisarmoniche: giocatori, note, difficoltà, strumenti di gruppo | (1) striscia da 36-40 px con tre fisarmoniche chiuse con riassunto, pannello aperto sopra il tracker, stato ricordato; (2) menu «⋯» con gli strumenti di gruppo, «Svuota iniziativa» e interruttore salute; (3) striscia dei giocatori con CA/CD solo nel pannello aperto | `GMSessionManager.tsx`, `GMEncounterNotes.tsx`, `GMEncounterDifficulty.tsx`, `gm-session.css`, i18n | il tracker inizia a ≤ 130 px dalla cima della colonna; i pannelli si aprono/chiudono con tastiera (`aria-expanded`) |
| **L16-5** | Riga compatta del combattente e barra del turno | (1) riga 56-64 px con PF cliccabili, CA, pillole condizione e «⌄» per commento/PF temp./max/salute/rinomina/rimuovi; (2) «Passa al successivo» e «Turno precedente» nella barra del tracker sempre in vista (sticky); (3) niente perdita delle funzioni (selezione di gruppo, ordine manuale ▲▼, iniziativa a mano) | `SessionPanel.tsx`, `CombatantStatsEditor.tsx`, `CombatantConditions.tsx`, `gm-session.css` (+ test esistenti dei due editor) | 8 combattenti in ≤ 560 px; test `CombatantStatsEditor*` verdi; PF/condizioni cambiabili senza aprire il chevron |
| **L16-6** | «+ Creatura» (popover) | (1) popover/foglio con bestiario (ricerca, × N, «Aggiungi», «Tira iniziativa», «Solo GM») al posto del blocco in fondo; (2) «Combattente rapido» dentro il popover; (3) rimozione del blocco «Mostri del Bestiario» dalla colonna | `GMSessionManager.tsx`, `gm-session.css`, i18n | aggiungere 2 copie di un mostro = 2 gesti, 0 scorrimenti; Esc chiude; vecchi test della libreria incontri invariati |
| **L16-7** | Statblock che segue il turno + ricerca compatta | (1) `selectedId`/`chosenCombatantId` seguono `session.currentTurn` con interruttore «Segui il turno» (spento se si sceglie a mano); (2) casella ricerca da 44 px con «Cheat sheet» in riga, risultati in popover, scorciatoia `/`; (3) testo d'aiuto in `placeholder`/`title` | `GMMonstersPage.tsx` (legge `currentTurn` da `watchSession`), `GMQuickLookup.tsx`, `GMCheatSheet.tsx` (solo il pulsante), `gm-quick-lookup.css`, i18n | test di logica: turno su riga con `monsterId` X → `selectedId` = X, riga scelta = quella; PG o riga senza `monsterId` non cambia nulla; a 1440 il Colpo del mostro di turno è visibile senza scorrere |
| **L16-8** | Ordine dello statblock | (1) striscia fissa CA/PF/TS in cima alla colonna; (2) Attacchi e Azioni subito sotto; (3) «Strumenti», «Abilità e linguaggi», «Descrizione» in fisarmoniche chiuse (stato ricordato) | `GMMonsterStatBlock.tsx`, `gm-creatures.css`, `gm-monsters.css` (+ `GMMonsterStatBlock.test.tsx`) | Colpo a ≤ +300 px dall'inizio dello statblock; nessuna regressione dei tiri; la barra dei dadi e i risultati si leggono |
| **L16-9** | Mobile: barra delle viste | (1) su `/gm/monsters` < 768 px nascondere `mobile-nav` globale e ridurre l'header a 44 px (☰ per navigazione, account, lingua); (2) barra Iniziativa / Mostro / Cerca / Sessione, vista ricordata, default Iniziativa (Sessione senza sessione); (3) montare nelle 4 viste i blocchi già esistenti (tracker, statblock, ricerca, sessione/giocatori/note/difficoltà) senza duplicarli | `ResponsiveLayout.tsx` (flag per la route), `GMMonstersPage.tsx`, nuovo `GMMobileBar.tsx`, nuovo `src/styles/gm-mobile.css`, i18n | 375×812: una sola vista a schermo, nessun scorrimento orizzontale, barra sopra la safe area, 4 tap raggiungono le 4 viste; `mobile-nav` globale assente solo su `/gm/monsters` |
| **L16-10** | Mobile: rifinitura | (1) riga compatta del tracker a 375 con tocco per espandere e «Passa al successivo» sticky a tutta larghezza; (2) «+ Creatura» come foglio dal basso e menu «⋯» a foglio; (3) misure 360/375/390, landscape | `gm-mobile.css`, `SessionPanel.tsx` (solo CSS di riga), `gm-session.css` | `scripts/qa/layout.mjs` GM a 360/375; 8 combattenti in ≤ 560 px nella vista Iniziativa |

QA dopo ogni lotto che tocca layout: `harness/measure.mjs` (stesso scenario, tabella del §3.1) e `scripts/qa/layout.mjs`; a fine L16-10 un giro con l'utente collegato (sessione vera: tiri 3D e pillola fissa).

## 6. Decisioni prese qui (da cambiare se non vanno)

- Rail da 56 px (non nascondere del tutto la barra): mantiene la navigazione a un clic.
- Statblock che segue il turno **attivo di default** con interruttore (non è mai l'unica scelta possibile).
- Riga del combattente compatta con espansione, non una tabella: serve alle righe a larghezza variabile (nome lungo, molte condizioni).
- Pannello giocatori/difficoltà/note in fisarmoniche chiuse (sopra il tracker), non nel pannello laterale: a 1440 la colonna destra è dello statblock.
- Barra mobile sostituisce la `mobile-nav` globale solo su `/gm/monsters`.

## 7. Limiti dell'analisi

- Harness senza Firestore: tiri 3D, regole Firestore e latenza non misurati; le note dell'incontro in sessione reale funzionano diversamente (qui «non disponibili»).
- Il numero di righe cresce con l'incontro (≈ 280 px/creatura); con 10-12 combattenti il tracker attuale supera le 4 schermate a 1440.
- Non misurati: 1280 e 768 px, landscape, tema chiaro, tastiera.
- Il contrasto non calcola gradienti/immagini (la riga di turno ha un gradiente dorato: non analizzata).
