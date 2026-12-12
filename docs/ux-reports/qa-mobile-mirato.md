# QA mobile mirato (2026-11-08)

Base: worktree `integrazione-fix`, branch `integrazione/fix-classi` @ e6020ae7 + fix non committati. Dev server :5201 (baseline e6020ae7 pulito su :5202 solo per il confronto desktop, poi fermato). Playwright + Chromium, UI IT, touch/UA Android. Viewport **375x812** e **360x740**. Solo report, nessuna modifica al codice. Un browser alla volta, niente dadi/WebGL. **Console: 0 errori in tutte le sessioni.**
Scratchpad: `C:\Users\sacri\AppData\Local\Temp\claude\8d7acb160b790d36\ab09e09b-259c-497e-b7dc-fb723daf0d15\scratchpad\qa` (`crawl.mjs`+`audit.mjs` = crawler, `flow1-3.mjs` = flussi, `dk.mjs` = confronto desktop, screenshot `out/mm375_*`, `out/mm360_*`).

## Copertura effettiva

- **Crawler automatico** (375x812 e 360x740) su Guardian L11, Gunslinger Drifter L5, Swashbuckler Fencer L11, Fighter L11, Witch Spinner L5, Rogue Avenger L11: **ogni tab della scheda** (Creazione, Difesa, Attacco, Equipaggiamento, Abilità, Talenti, Azioni, Iniziativa, Profilo; Witch anche Incantesimi e Compagni; Gunslinger e Rogue base senza Incantesimi) **e ogni tab del modale di classe**, scorsi a passi dell'85% dell'altezza dell'area (fino a 14 passi per vista). Ad ogni passo: overflow orizzontale, elementi oltre il viewport fuori da strisce scorrevoli, target interattivi <44 px, testo troncato (overflow hidden), slug, stringhe EN (euristica), contrasto calcolato, spazio vuoto in fondo. Salvati 650 screenshot (uno per passo).
- **Ispezione visiva** degli screenshot: tutti i tab modale delle 6 classi (almeno 1-2 passi), e tutti i 9 tab scheda per Swashbuckler (+ Difesa/Attacco Guardian, Incantesimi/Compagni Witch). Gli altri tab scheda delle altre classi sono coperti solo dalle misure automatiche (nessun overflow/clip/slug rilevato oltre a quanto sotto).
- **Flussi mobile 375x812**: scelta Stile Swashbuckler, Patrono Witch, Via Gunslinger dal piano; cambio livello giù/su; Riposo lungo (anteprima + conferma); equipaggiare e rimuovere armatura (Armatura Completa, Guardian); aggiungere e rimuovere arma (Pugnale, Rogue) con toggle Attacco furtivo. Toggle Panache/Ever Ready già provati nel giro precedente.
- **Desktop 1366x768**: confronto modali con baseline e6020ae7.

**Nessuno scroll orizzontale** (scrollWidth == clientWidth) a 375 e a 360, in nessun tab, scheda o modale. Nessun modale rimasto bloccato: tutti si chiudono con "×"/"Chiudi"; i flussi di scelta si chiudono con Accetta.

## Bug

### MEDIUM
1. **Witch, modale → tab "Talenti": testo sovrapposto.** I nomi dei talenti ("Lezione di Base (Lv. 2)", "Famiglio Migliorato (Lv. 4)", "Linguaggio del Famiglio…", "Risata Sguaiata (Lv…") vanno a capo in una colonna stretta e si sovrappongono alla descrizione ("Ottieni una lezione base…"). Passi: Strega L5 → Creazione → Privilegi e scelte di classe → tab Talenti → scorrere le card "Talenti lezione/famiglio/maleficio". Atteso: titolo sopra, descrizione sotto, nessuna sovrapposizione. Osservato: righe sovrapposte in ogni card. 375x812 e 360x740 (`out/mm375_wit5_modal_4_s0/s1.png`, `mm360_wit5_modal_4_s0.png`).
2. **Toggle opzionali sull'arma (Attacco furtivo ecc.): bersaglio touch 17 px.** Tab Attacco → riga dell'arma → "+2d6 Attacco Furtivo" / "+2 Soccorso di Rappresaglia": checkbox 16x16, label 131x17 (tap sull'etichetta funziona, `checked:true`, ma la riga è alta 17 px). Atteso ≥44 px (come nei toggle Panache, ora 44 px). 375x812 (stesso a 360). Passi: Ladro Thief L5 + Pugnale (Regala) → Attacco.

### LOW
3. **Witch, tab "Incantesimi" della scheda: sotto-tab spezzato lettera per lettera.** "Incantesimi di focalizzazione" → "Incant / esimi / di / focalizzazion / e", e "Incantesimi innati" su due righe: 4 sotto-tab in colonne strette che riempiono ~160 px. 375 e 360. Atteso: striscia scorrevole o etichette brevi.
4. **Etichette troppo lunghe che escono dalla card (Witch, modale Malefici).** "(Nessun costo in Punti Concentrazione)" e "(Costo 1 punto concentrazione)" superano il bordo destro della card di qualche px. 375.
5. **Contrasto.** (misura calcolata, falsi positivi esclusi) Sottotitolo del modale ("Patrono & Abilità", "Egida del Guardiano", "Vendicatore"…) grigio #666 su #1a1a1a ≈ 3.0:1 in tutti i modali; Rogue: rosso #c42b2b su #1a1a1a ≈ 3.1:1 (chip "Intimidire, Religione", valori "11", "2", "No"); badge "Trucchetto"/✓ bianco su verde #22c55e 2.3:1; chip abilità azioni bianco su #4a9eff 2.8:1; chip competenza T/E bianco su arancio #ff8c00 2.3:1; chip M/L #666 su #252525 2.7:1; pulsante disabilitato "Provoca Bersaglio" basso contrasto (atteso per disabled). Nel Witch le card chiare hanno testo viola scuro leggibile; il tab Patrono attivo (viola con testo bianco) e il chip "(Tessitore di Fili)" grigio su viola sono leggibili ma bassi.
6. **Target <44 px** (non rotta, solo dimensioni): pulsanti tiro abilità 32x44 (Tab Abilità, 16 righe), `summary` "Privilegi di classe sui tiri salvezza" 40 px, checkbox arma 16 px (vedi M2), segnalini T/E/M/L e proficienze (non interattivi).
7. **Stringhe EN / slug residui (mobile)**
   - Selettore "Stile" Swashbuckler dal piano: opzioni in inglese (Battledancer, Braggart, Fencer, Gymnast, Rascal, Wit) mentre il modale dice "Ballerino di Battaglia/Fanfarone/Schermitore…"; la card del piano mostra "Battledancer"/"Fencer"; header della scheda "Swa11 – Spadaccino (Fencer)". Patrono Witch e Via Gunslinger invece sono tradotti.
   - Rogue modale: "Sneak Attack [3d6 precision damage] when striking a creature with the Off-Guard condition.", "Caratteristiche della classe" (Sneak Attack, Surprise Attack, Rogue's Racket, Deny Advantage, Weapon Tricks, Evasive Reflexes, Perception Mastery, Weapon Specialization, Debilitating Strike, Rogue Resilience, Rogue Expertise), "Tutti i Feat Rogue" misto; "Surprise Attack" elencato per l'Avenger che non lo ha.
   - Gunslinger modale Via: "Deed: Into the Fray", "Deed: Spring the Trap"… (prefisso e nomi in inglese; testo piccolo grigio su blu); "Precisione del Sperone" ancora presente.
   - Fighter modale Flessibilità: "…con Ultimate Flexibility puoi riselezionarli…" (EN nel testo IT).
   - Profilo: "Linguaggi: Common" (altrove "COMUNE").
   - Difesa dopo equip armatura Guardian: "Fisico3 Guardian's Armor" (manca lo spazio, sorgente EN) schiacciato contro il pulsante "+ Aggiungi".
   - Armi: categorie "Simple/Martial/Advanced" nell'elenco browser.
   - Nomi talenti Guardian incoerenti tra modale e piano: modale "Provocazione con Scudo"/"Salvataggio Reattivo" vs piano "Provocazione Schermante"/"Soccorso di Rappresaglia".
8. **Intestazione scheda troncata** con "…" in tutti i tab: "Swa11 – Spadaccino (Fence…", "Wit5 – Strega (Tessitore D…", "Gun5Drifter – Pistolero (Via del Vagabon…" (accettabile; nome lungo).
9. **Altre incoerenze visive minori**: Guardian senza armatura, card "Armatura del Guardiano" con "Richiede armatura media o pesante" ripetuto due volte, in caratteri molto grandi; Guardian "Provoca Bersaglio" ora centrato (non più disallineato) ma più stretto dei campi; Swashbuckler "Informazioni Panache": 3 righe indentate senza elenco puntato; Profilo: pulsante "+ Seleziona" della divinità sporge di ~5 px dalla card e "Seleziona divinità" senza padding sinistro; tab Attacco/Difesa: le 4 righe di competenza (Semplice/Marziale/…) centrate a larghezze diverse (ragged); Riposo lungo mostra "Slot incantesimo: Tutti gli slot ripristinati" e "Punti concentrazione 0/0" per classi senza incantesimi.
10. **Il modale Witch usa palette chiara** (tab e card lavanda/bianche) invece di scura come gli altri 5: coerenza di stile, non un difetto funzionale.

### Nessun difetto rilevato
Spazio vuoto in fondo ai modali: ≤17 px in tutti (nessun vuoto anomalo). Scroll singolo in tutti i modali; unica eccezione nota: Witch → tab Patrono usa scroll proprio `patrons-grid` (h 500; ~8 px di margine sotto; la griglia mostra le card scorrevoli entro il modale: **il doppio scroll è presente solo in quel tab** ma l'area contenuto del modale non scorre, quindi non c'è scroll annidato). Etichetta "Provoca Bersaglio" centrata. Header/tab strip scheda: scorrevole, ben formata.

## Verifiche richieste
- **Contrasto tab Patrono attivo (Witch)**: testo bianco su viola (#7c3aed circa) leggibile; il chip "(Tessitore di Fili)" (grigio chiaro su viola) è il punto più debole ma accettabile. Tab inattivi lavanda con testo viola scuro: ok.
- **Allineamento 'Provoca Bersaglio' (Guardian)**: ora centrato sotto i campi (larghezza ~154 px vs campi 273), disabilitato finché non ci sono nome e ID; coerente.
- **Lezioni e malefici Witch in UI**: provate con il piano e il modale Lezioni (liste complete IT: Calamità, Sogni, Elementi, Vita, Protezione, Vendetta, Dispetto, Ombra, Neve… con malefici e incantesimo del famiglio con gli stessi nomi: "Maledizione Vacillante", "Ombra Malvagia", "Mantello dell'Ingannatore", "Bufera Personale"); tab Malefici "(2)", trucchetti e malefici di concentrazione presenti. Non provate tutte le lezioni con il piano, solo Sogni (giro precedente) e la lettura dell'elenco.
- **Scroll proprio di patrons-grid**: confermato (vedi sopra); a 375: griglia 500 px dentro modal-content 670.
- **Troncamento etichette tab anche a desktop 1366x768: NON è nuovo.** Baseline e6020ae7 e fix hanno strisce identiche (±1 px): Swashbuckler (426 px di strip) mostra già "Panoramic", "(Schermi", "(2" tagliati; Witch va già a capo su due righe in entrambi. Quindi L-N1 del report precedente è preesistente, non introdotto dai fix.

## NON provato
- Ispezione visiva di tutti i passi di scroll: ho guardato le prime schermate e passi selezionati; il resto solo via misure automatiche.
- Tab scheda delle classi diverse da Swashbuckler (e parzialmente Guardian/Witch) guardati solo via misure.
- Altre Vie/stili/patroni/livelli; Fighter con Warrior of Legend; Gunslinger Spellshot (tab Incantesimi dopo la scelta Via: solo presenza tab, `INCANTESIMI` compare); Rogue Thief/Mastermind; lezioni diverse da Sogni.
- Toggle situazionali del Fighter (Dueling Parry, Double Slice) e altri a mobile; equip/rimozione scudo; Riposo breve.
- Landscape, tablet, gesti reali, UI inglese, export/import, dadi/WebGL.
