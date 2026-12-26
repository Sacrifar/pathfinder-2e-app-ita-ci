# QA browser classi — giro 3 (2026-11-08): Mobile + voci "NON provato" del giro 2

Base: branch integrazione/fix-classi @ e6020ae7, nessuna modifica al codice. Dev server su :5190 (worktree hungry-poincare-9dfa41), Playwright + Chromium, UI IT. Un solo browser alla volta, niente dadi/WebGL. Console: **0 errori** in tutte le sessioni.
PG creati come nel giro 2 (`createEmptyCharacter` + `recalculateCharacter` + `upsertCharacter`), scelte "da utente" fatte via UI.
**Tablet 768x1024: non esiste** una versione dedicata (a ≥768 si vede il layout desktop), quindi non testato (indicazione dell'utente).

## Mobile (375x812, touch, UA Android)
PG: Rogue Thief L11 e Avenger L5, Fighter L11 (+ WoL L11), Guardian L11, Gunslinger Drifter/Spellshot L5, Witch Spinner L5, Swashbuckler Fencer L11 e Battledancer L5. Per ciascuno: tutti i 9 tab della scheda (Creazione, Difesa, Attacco, Equipaggiamento, Abilità, Talenti, Azioni, Iniziativa, Profilo) e tutti i tab del modale di classe.

**Esito generale: nessuno scroll orizzontale** (`scrollWidth == clientWidth = 375` ovunque, nessun elemento fuori viewport fuori dalle strisce scorrevoli), nessun crash, modale chiudibile col pulsante "×" (44x44) e con "Chiudi", il modale si apre a tutto schermo (375x812). La striscia dei tab della scheda scorre in orizzontale (voluto).

### MEDIUM
M1. **Modali Rogue / Fighter / Witch (e in parte Gunslinger, Swashbuckler): i tab del modale si impilano in colonna e occupano 230-260 px su 812**, lasciando alla vista del contenuto meno di metà schermo. Rogue: 4 tab a tutta riga (~230 px); Witch: 5 tab (~260 px, ognuno a larghezza piena). Guardian, Gunslinger e Swashbuckler li mettono in griglia 2x2 (~130 px), quindi il comportamento è incoerente tra classi.
   Passi: Creazione → "Privilegi e scelte di classe" → qualunque tab. Atteso: striscia di tab compatta (scorrevole o 2 colonne) come nel Guardiano. Osservato: lista verticale. Viewport 375x812.
M2. **Area di contenuto con scroll annidato a altezza fissa (Fighter 568 px, Gunslinger e Swashbuckler 600 px, `max-height` fissi) dentro il contenitore del modale (670 px)**: il contenuto viene tagliato a metà riga (es. card "Guerriero – Lv. 11", "Tua Via", "Informazioni Panache") con 70-100 px di vuoto sotto e doppio scroll. È lo "spazio vuoto anomalo" già segnalato. Atteso: l'area scorrevole riempie il modale. Viewport 375x812. (Rogue, Witch e Guardian usano un solo scroll e non lo mostrano.)
M3. **Swashbuckler, tab Panache, "Simula guadagno Panache": lo stato nel modale non si aggiorna** (resta "Non hai Panache") anche se la scheda applica davvero Panache (dopo la chiusura: danno +3 precisione, modificatore "+3d6 −3 Colpo Preciso (Finalizzatore)"). Desktop, ma rilevato a lungo qui; i tre pulsanti sono slug grezzi (`Tumble Through`, `create-a-diversion`, `feint`) e a mobile hanno testo rosso scuro su fondo rosso scuro (contrasto bassissimo).

### LOW
L1. **Caselle di spunta schiacciate dal flex**: input checkbox di larghezza 4-13 px (non 24): "bersaglio afferrato…" 4x13, effetto Panache "+2 Circostanza – *" 6x13, "+2 Circostanza – Attacchi (Soccorso di Rappresaglia)" 10x13, Ever Ready 13x13. Il tap sull'etichetta funziona (verificato: Panache e Ever Ready si attivano, la CA/modificatori cambiano), ma visivamente la casella è una barretta e il target sulla riga è basso: righe delle toggle 24 px (Panache), 48-72 px (altre). Atteso ≥ 44 px o casella 20+ px.
L2. **Pulsante "Chiudi" del modale Rogue/Fighter/Gunslinger/Witch/Swashbuckler**: 48x44, testo senza padding, rosso scuro, attaccato a destra/in basso; nel Guardiano è dorato e largo 90 px. Stile incoerente.
L3. **Tab del modale con etichetta tagliata**: Swashbuckler "Stile (Schermitore)" → "(Schermitore" troncato a destra; Gunslinger "Via (Via Del Vagabondo)" con maiuscole anomale e a capo; Witch "Patrono (Tessitore Di Fili)" con testo grigio su viola chiaro (contrasto basso sul tab attivo).
L4. Il modale non si chiude con Esc (tastiera; irrilevante su touch). Il titolo in testata scheda è troncato ("RogAv5 – Ladro (Vendicat…", "Spadaccino (Fence…") — accettabile, ma mostra "Fencer" in inglese.
L5. Guardian Provocazione: pulsante "Provoca Bersaglio" disabilitato, più stretto del form e non centrato sotto i campi (fuori allineamento).
L6. Tab Egida (Guardian): finestra scorrevole OK (contenuto 1025 px in 670). Sezioni "Armatura del Guardiano" parzialmente tagliate in prima vista ("Richiede armatura"): da scorrere, nessun errore.

### Verificato OK (mobile)
- Toggle Panache (Swashbuckler, tab Difesa → Effetti situazionali): tap sull'etichetta lo attiva; compare "+5 Stato – Velocità (Stylish Combatant)". Ever Ready (Guardian, tab Egida): tap sull'etichetta lo spunta.
- Tab Attacco/Difesa/Azioni: nessun overflow, filtri a capo correttamente, select iniziativa a tutta larghezza.
- Tutti i tab del modale raggiungibili con tap; nessuna sovrapposizione di testo/pulsanti trovata oltre a quanto sopra.
- NON esiste layout tablet (nessun test).

## Desktop 1366x768 — voci "NON provato" del giro 2

### Rogue
- **Minor Magic (Mastermind L5, talento L2)**: il piano mostra 3 scelte (tradizione, trucchetto 1, trucchetto 2), si scelgono cliccando sul testo (lista, niente select) + Accetta. Scelto Occulto + Approssimare + Megafono: i due trucchetti compaiono in Incantesimi → "Incantesimi innati" con ∞ utilizzi e pulsante Lancia; CD 17 / attacco +7 (Car +0, Prof +2, Liv +5) corretti. OK.
- **Avenger L11/L15 con scimitarra** (arma preferita di Sarenrae, aggiunta via "Regala"): Attacco +18 (L11) / +24 (L15), danni 1d6+5 / 1d6+9 (specializzazione/maggiore, For +3), "+3d6 Attacco Furtivo" opzionale a L11 e L15 (corretto: 4d6 solo a L17), Cacciare la Preda con +2 Percezione/Sopravvivenza, "+1 Stato tiri salvezza (Dedizione del Vendicatore)" mostrato con etichetta grezza "Tratto oggetto: Divino". Nessun errore.
- LOW: etichetta "+0 Specializzazione critica (bersaglio impreparato)" (valore "+0" e termine "Off Guard") resta poco chiara.

### Witch
- **Lezione di base dal piano**: cliccare "Lezione di Base — scelta" apre una lista (Lesson of Calamity/Dreams/…, in inglese). Scegliendo "Lesson of Dreams" + Accetta: il piano mostra "Lesson of Dreams" (EN), il modale Lezioni passa a "(1)", il tab Malefici da (2) a (3) e aggiunge "Velo dei Sogni — Costo 1 Punto Concentrazione". Funziona.
- MEDIUM-: nel modale Lezioni la lezione scelta non è evidenziata (stessa lista prima/dopo).
- LOW (i18n): nomi incoerenti tra lezione e maleficio ("Maledizione Vacillante"/"Maledizione del Balbuziente", "Protezione del Sangue"/"Guardia di Sangue", "Ombra Malvagia"/"Ombra Maliziosa", "Impulso Vitale"/"Amplificazione della Vita", "Soffiare Fuoco"/"Soffio di Fuoco", "Macerie Picchianti"/"Macerie Martellanti"); lista del piano in inglese.
- Tab Incantesimi: CD 18 / +8 (Int +1, Prof +2, Liv +5), trucchetto Spingere il Destino, Colpo Sicuro; tab Famiglio (2) presente.

### Gunslinger
- Skill per Via a L5 (dal dump giro 2 + verifica): Drifter Acrobazia A +11, Sniper Furtività A +11, Vanguard Atletica A +9, Triggerbrand Furto A +11, Spellshot Arcano A +8, tutte le altre N. **Pistolero**: scelta Inganno/Intimidire dal tab Via del modale (è un `<select>`): scegliendo Inganno, Inganno passa da N +0 a A +7 (Intimidire resta N). OK.
- **Sniper con "Pistola da Cappotto"** (via Regala): modificatore opzionale "+1d6 Un Colpo, Un Morto (+1d6 precisione)" corretto a L5. Pistolero: "+2 Circostanza – Iniziativa (Ten Paces)" come modificatore opzionale (visto nel dump). Vanguard e Triggerbrand: solo elenco deed (Living Fortification, Spring the Trap…) senza effetti numerici, coerente con la nota di consegna.
- LOW: i nomi dei deed nei modali restano in inglese (Ten Paces, Into the Fray, Spring the Trap, Pistolero's Retort, Wind Them Up…), nomi arma "Pistola da Cappotto" con tratti "Concealable" non tradotto.

### Guardian
- **Intercettare l'Attacco**: nella tab Azioni è un'azione (tipo "Talento"); il clic apre il testo completo (innesco, Passo, applichi immunità/resistenze, Speciale su provocato 15 ft), tratto Guardiano. Il vecchio dubbio "rimanda a il testo dell'azione" resta solo nel modale Egida (Overview). Alzare uno Scudo presente.
- **Scudo d'Acciaio + Armatura Completa (L11)**: Difesa mostra Armatura +6 CA, scudo con barra PF 20/20, BT 10 e pulsanti −1 / −5 / +5 / Full; resistenza "Fisico 6 (Guardian's Armor)" (sorgente in inglese); pulsante scudo "⬆️ Raise Shield" in inglese. Shield Block compare nel piano come privilegio; non c'è un pulsante dedicato "usa Blocco con lo Scudo" separato da −1/−5/+5/Full: non verificato che riduca il danno/PF dello scudo.
- **DA VERIFICARE (possibile MEDIUM)**: con Armatura Completa e Atletica master, CA mostrata **30**; prof Pesante M (+17) + armatura +6 + Dex cap 0 + 10 darebbero 33. Scarto −3 non spiegato (verificare se qualche penalità/limite For o Dex è applicato correttamente). Passi: PG Guardiano L11 For 18 Dex 16, Armatura Completa, Scudo d'Acciaio (non alzato) → Difesa.

### Swashbuckler
- Stili a L5: Battledancer (Recitazione/Performance A; talento gratuito `fascinating-performance`), Braggart (Intimidire A +8), Gymnast (Atletica A +9), Wit (Diplomazia; talento gratuito `bon-mot`), Fencer (Inganno A +8): abilità addestrata corretta per ogni stile; "Azioni con Bravado" e "Talento Gratuito" mostrati come slug (`perform`, `demoralize`, `grapple`, `reposition`, `shove`, `trip`, `bon-mot`) — già M2/3 del giro 2, confermato per tutti gli stili. Testo "prowess fisico" ancora in inglese (Ginnasta).
- **Finisher** (Fencer L5 con Fioretto): Panache attivo → danno "+3 precisione" e opzionale "+3d6 −3 Colpo Preciso (Finalizzatore)"; "Finalizzatore Sicuro" in Azioni. Il modale Panache scrive "Finalizatore" (refuso).
- Bug M3 sopra (stato Panache nel modale non aggiornato dopo la simulazione).

## NON provato
- Fighter: Weapon Legend L13, Flexibility, effetti numerici di Lunge/Dazing/Overwhelming Blow; Guardian: Taunt con bersaglio reale, effetto del Blocco con lo Scudo sui PF dello scudo; Gunslinger: deed Vanguard/Triggerbrand, Energy Shot, munizioni/ricarica; Witch: Sonno nel famiglio, patroni diversi, lancio malefici; Rogue: Eldritch Trickster, scelta divinità dal piano; Swashbuckler: Stylish Combatant su tutti gli stili a L1/L11/15.
- UI in inglese, export/import, dadi/WebGL, tablet (non esiste), orientamento landscape mobile, gesti touch su dispositivo reale (emulazione Chromium).

## Come riprendere
Scratchpad: `C:\Users\sacri\AppData\Local\Temp\claude\b8634cf4bd2b6b9c\0c598641-66ae-4274-b46e-ce4a1a773384\scratchpad\qa` — `lib.mjs` (con `isMobile/hasTouch` per larghezza <800), `m2.mjs` (survey mobile: overflow + modale), `m3/m4/m5.mjs` (scroll interni, target touch, tap toggle), `d1…d9.mjs` (desktop), screenshot in `out/m375_*`. Dev server riusato su :5190.
