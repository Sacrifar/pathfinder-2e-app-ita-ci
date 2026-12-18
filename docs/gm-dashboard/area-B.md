# Area B — Tracker di iniziativa e incontro (Pathfinder Dashboard V2)

Data: 2026-11-15. Sito: https://pathfinderdashboard.com/ . Strumento: Playwright headless (Chromium 1248), viewport 1600x900, profilo vuoto (nessun dato personale, nessun account). Screenshot in `img/area-B/` (a piena risoluzione, nome `B<percorso>-NN-...png`).
Il sito è tutto client-side (`localStorage`: `encounters`, `PCs`, `CurEncIndex`, `settings`, `filters`, `cookieversion`). Dove una cosa è "provata" significa che l'ho fatta nel browser e ho guardato l'esito (a schermo e/o in `localStorage`). Dove scrivo "non provato" non l'ho fatta.

Nota di metodo: per comodità alcuni passi di preparazione (svuotare l'incontro o l'elenco PG) sono stati fatti scrivendo in `localStorage` invece che dall'interfaccia: lo dico dove succede.

**Stato report**: B1–B8 provati nel browser (B1–B5 dalla prima sessione, B6–B8 dalla sessione di completamento del 2026-11-15). Dove una cosa è "non provata" lo dico nel punto. Le matrici di B6 (soglie, tre modalità × Party Size, tesoro per livello) ricompongono l'incontro da script con creature reali (stesso codice del `+`), le altre prove usano clic veri.

---

## B1 — Aggiunta PG da testo, PG salvati, aggiunta automatica

### Dove si trova
- Campo di testo sopra la tabella, placeholder `add player character ([name],[initiative])` (`#addPlayerInput`, lista suggerimenti `<datalist id="suggestions">` del browser, non controllabile).
- Due icone a destra del campo: **Add player character** (`person_add`) e, solo quando esiste almeno un PG salvato, **Add all saved player characters** (`group_add`, compare a destra della prima) — `img/area-B/B1-12-aria-nel-tracker.png`.
- Elenco PG salvati: modale **Manage Player Characters** (icona "party" in alto a destra), titolo "Add Player Characters".
- Stato vuoto del tracker: tabella con la sola intestazione (Init., Name, HP, AC, Cond., Comments, cestino), nessun messaggio, nessun suggerimento d'uso — `B1-00-stato-vuoto.png`.

### Aggiunta da testo: cosa succede davvero (provato)
Invio col tasto **Enter** oppure clic su `person_add`: stesso risultato. Dopo l'aggiunta il campo si svuota.
| Digitato | Risultato osservato |
|---|---|
| `Kyra,16` | riga "Kyra", iniziativa 16, HP 0, CA 0, nessuna condizione |
| `Solo` (senza iniziativa) | iniziativa **tirata a caso** (d20 + bonus, vedi sotto); riga creata |
| `Mia 18` (spazio al posto della virgola) | nome intero "Mia 18", iniziativa tirata a caso (24 nel test): lo spazio NON separa |
| `Zed,abc` | riga creata con iniziativa **NaN** (mostrata "NaN"; salvata come `null`; dopo ricarica diventa **0**) |
| `Dec,14.5` | iniziativa 14 (parte intera, parseInt) |
| `Neg,-3` | iniziativa -3 (valido) |
| `,12` (nome vuoto) | riga con **nome vuoto**, iniziativa 12; viene anche salvata come PG senza nome |
| campo vuoto + Enter | non succede nulla |
| `Calc,10+5` | iniziativa 10 (parseInt: l'espressione NON è valutata) |
| `A,B,7` | nome "A", iniziativa NaN (prende solo il secondo pezzo) |
| `Kyra,16` due volte | due righe identiche "Kyra" (nessun avviso di duplicato, nessuna fusione) |
| `  Spazi  ,  9  ` | nome salvato con gli spazi ("  Spazi  "), iniziativa 9 (il numero è tollerante agli spazi, il nome no) |
- Click centrale sul campo lo svuota (`onmouseup` con tasto 2); il clic destro NON lo svuota (nel codice c'è `button == 3`, che non è il destro).
- **Ordinamento**: la tabella si riordina da sola per iniziativa decrescente dopo ogni aggiunta. Con una riga NaN l'ordinamento si rompe (nel test dopo l'aggiunta di NaN le righe non erano più in ordine decrescente).
- Tutte le righe create da testo hanno `type:"pc"`, `displayMode:"none"`, `pcMode:"simple"`, HP `{value:0,max:0}`, CA 0, salvezze 0.

### Iniziativa tirata a caso (provato, formula non del tutto chiara)
Quando non si scrive l'iniziativa il sito tira lui. Misure:
- PG non salvato (bonus 0), 25 aggiunte: valori 6–25 (quindi NON un semplice d20 puro: ci sono valori > 20).
- PG salvato "Aria" con bonus iniziativa 7, 25 aggiunte: 7–26.
- Bonus 100 (6 prove): 103–119; bonus -50 (6 prove): da -33 a -45. Quindi il bonus del PG salvato viene sommato; un termine fisso ulteriore non è determinabile con questi campioni. Annotare: "d20 + bonus iniziativa del PG salvato", risultato oggettivamente mostrato come numero normale nella colonna Init., modificabile dopo (vedi B2).

### PG salvati e aggiunta automatica
- Impostazione **"Automatically add new player characters to the list…"** (in Settings e, duplicata, nel piè della modale PG; default **attiva**): ogni nome digitato nel tracker e non ancora presente viene salvato in `PCs` (`name`, `initbonus 0`, `hp 0`, `ac 0`, `fortitude/reflex/will 0`, `type:"pc"`, `displayMode:"none"`, `pcMode:"simple"`). Provato: dopo `Kyra,16` e `Bran,12` l'elenco salvato conteneva Kyra e Bran; digitare `Kyra,16` di nuovo non crea un secondo PG salvato.
- Disattivata la spunta: un nome nuovo (`Fresh,11`) entra nel tracker ma NON viene salvato (2 PG prima, 2 dopo). La spunta della modale e quella delle Impostazioni sono la stessa (`settings.autoAddPCs`).
- **Digitare il nome di un PG salvato** (anche senza iniziativa, anche con un'iniziativa diversa) importa dal PG salvato HP massimo, CA e tre salvezze (provato: Aria salvata con HP 30, CA 18, TS 9/7/5 → la riga ha HP 30/30, CA 18). Con `Aria,15` l'iniziativa è 15 (quella scritta); con `Aria` è d20+7.
- **Add all saved player characters** (`group_add`): aggiunge TUTTI i PG salvati, ognuno con iniziativa tirata (d20 + bonus), **anche quelli già presenti nell'incontro** (provato: con Aria già due volte nel tracker, il pulsante ne ha aggiunta una terza; a 25 clic erano oltre 100 righe). Nessun controllo duplicati, nessuna conferma.
- Un PG creato dal pulsante "Add Player Character" della modale si chiama **"Unnamed PC"** (bonus 0, HP 0…) e, se si preme "add all", entra nel tracker con quel nome.

### Modale "Add Player Characters" (provata)
Screenshot: `B1-06-modal-PG.png`, `B1-07-modal-PG-espanso-simple.png`, `B1-08-modal-PG-modo-pathbuilder.png`, `B1-09-modal-PG-vuoto.png`, `B1-10-modal-PG-nuovo.png`, `B1-11-modal-PG-compilato.png`.
- Elenco: una riga per PG con nome, due radio **simple / pathbuilder**, icona cestino (elimina subito, senza conferma) e freccia espandi.
- Stato vuoto: solo titolo, pulsante "Add Player Character" e piè di pagina.
- **Modo "simple"** (espanso): campi Nome, Initiative Bonus, Max HP, AC, Fortitude bonus, Reflex bonus, Will bonus (numerici). Provato: salvati subito in `localStorage` mentre si scrive, senza pulsante Salva.
- **Modo "pathbuilder"**: invece dei campi mostra due pulsanti **Import with ID** e **Import JSON file** (accetta `.json`) e una textarea in sola lettura con il JSON del PG. È l'integrazione con Pathbuilder 2e. "Import with ID" chiede con una finestra del browser `Enter Pathbuilder JSON ID` e poi chiama `https://pathbuilder2e.com/json.php?id=<ID>` (richiesta esterna: nel mio test ho annullato la finestra e la chiamata è partita comunque con `id=NaN`, fallita con un alert "Error fetching PathBuilder JSON: TypeError: Failed to fetch"; non l'ho ripetuta). Import da file JSON Pathbuilder: **non provato**.
- Piè della modale: casella auto-add (vedi sopra), **Import from file** (`.pfdashpcs`) e **Export as file** (provato: scarica `PFDash Player Characters AAAA-MM-GG HH_MM_SS.pfdashpcs`, JSON leggibile con l'array dei PG, stesso formato di `PCs`). Import da file: **non provato**.
- Un PG nuovo creato dal pulsante ha `pcMode:"simple"` ma nessun `type`; quelli aggiunti da testo hanno `type:"pc"`.

### Note per il confronto col nostro pannello GM
- Il sito non fa distinzione fra "PG" e scheda completa: il PG è solo nome + bonus iniziativa + PF + CA + 3 salvezze (e opzionalmente un JSON Pathbuilder).
- Niente avvisi per duplicati, nomi vuoti, iniziativa non numerica (NaN); l'iniziativa NaN si salva come null e dopo ricarica diventa 0.
- L'iniziativa tirata automaticamente è una comodità (digitare solo il nome) che manca se si deve sempre inserire il valore.
- "Aggiungi tutti i PG" è un solo clic per iniziare un incontro; ma non evita doppioni.

(Dati di prova: tutti rimossi a fine lavoro — vedi in fondo.)

---

**Correzione alla formula dell'iniziativa tirata (B1), dal codice della pagina, confermata dalle misure**: per un PG senza iniziativa scritta la pagina fa `random(0..19) + bonus` (un d20 "sbagliato" di 1: va da 0 a 19, non da 1 a 20). Se il PG salvato ha bonus 0 (o il PG non è salvato) il bonus è `livello del gruppo + 5` (stima automatica: con Party Level 1 dà +6, e infatti i valori osservati erano 6–25). Per le creature la formula è invece `random(0..19) + bonus Percezione + 1` (un d20 corretto: Abberton Ruffian, Percezione +4: 20 prove, 6–24). Questo spiega tutte le misure sopra. Un PG creato dal pulsante della modale con bonus 0 ha lo stesso trattamento (nel test "Unnamed PC" = 8).

---

## B2 — Righe del tracker: iniziativa, ordinamento, HP, CA, commenti, trascinamento, colore

Screenshot: `B2-00-pg-e-creatura.png`, `B2-01…05` (HP), `B2-06-commento.png`, `B2-07-tre-uguali.png`, `B2-08-venti-uguali.png`.

### Anatomia della riga (colonne, nell'ordine)
1. (solo se "Track initiative" è attivo: pulsante "Set turn" `play_arrow`, vedi B7)
2. **Init.** (nascosta sotto circa 993 px di larghezza: classe `hide-on-med-and-down`): maniglia di trascinamento `drag_indicator` + valore, in grigio chiaro (opacità 25 %). Il valore mostrato è arrotondato (`Math.round`).
3. **Name**: nome; per creature/PG con omonimi compare un **badge numerico colorato** tondo (vedi sotto).
4. **HP**: campo di testo, colorato.
5. **AC**: campo numerico stretto (senza frecce), larghezza ~1,2 em.
6. (Fort / Ref / Will se "Saves columns"; Perc. DC se "Perception DC column": vedi B8)
7. **Cond.**: icona `add_circle` che apre la griglia delle condizioni + le icone delle condizioni attive (B4).
8. **Comments**: area di testo.
9. Ultima colonna: icona `more_vert` che apre il menu della riga (B3); nell'intestazione l'icona cestino "clear encounter" (B8).

### Iniziativa e ordinamento (provato)
- Il tracker è **sempre ordinato per iniziativa decrescente** (`sort` dopo ogni aggiunta, modifica o duplicazione). A parità resta l'ordine di inserimento (ordinamento stabile del browser): le righe uguali non si riordinano da sole.
- Modifica dell'iniziativa: **doppio clic** sulla cella Init. oppure menu Edit Initiative → finestra del browser `enter new initiative value` (valore precompilato col numero attuale). Provati: `12` e `5` → riga si sposta subito; `-4` accettato; `99` accettato; `12.6` accettato (si vede arrotondato a 13, nel dato resta 12.6); `abc` e annulla/stringa vuota → nessun cambio.
- Il valore modificato viene salvato come **testo** (es. `"12"`) mentre quello tirato è un numero: il sito funziona lo stesso perché l'ordinamento sottrae i valori.
- **Doppio clic sul nome** → prompt `enter name` (provato, stesso effetto di Rename). **Clic centrale sulla riga → elimina la riga subito** (provato: riga rimossa, nessuna conferma, nessun annulla).
- **Clic su una riga** (sul nome) la evidenzia (classe `highlighted`) e mostra il suo statblock a destra (per le creature); per i PG semplici lo statblock resta vuoto.

### Creature con lo stesso nome (provato, anche dal codice)
- La prima aggiunta è bianca e senza numero. Dalla seconda, **tutte** le creature con quel nome ricevono un badge tondo con numero progressivo e un colore diverso dalla palette `#d22, #2d2, #22d, #d2d, #dd2, #2dd, #888, #8d2, #d82, #2d8, #d28, #82d, #28d` (13 colori; poi si ricicla). Nel test, tre Abberton Ruffian → "Abberton Ruffian 2/3/1" con badge verde/blu/rosso (`B2-07-tre-uguali.png`). Il numero è nel nome visualizzato; nel dato è `duplicateIndex`.
- Il numero si può cambiare con **doppio clic sul badge** → prompt `enter new creature number` (provato: 2 → 7).
- Impostazione "Creatures with the same name get the same initiative value" (default spenta): a parte l'effetto in B8, vale solo al momento dell'aggiunta (le creature successive copiano l'iniziativa di quella già presente).
- Aggiungere la stessa creatura più volte di fila (anche doppio clic veloce sul "+") funziona: un'aggiunta per clic; nel test 20 clic → 20 righe.

### Trascinamento per riordinare (provato)
Si trascina la maniglia `drag_indicator` e si lascia su un'altra riga (drag and drop HTML5). Funziona: il combattente trascinato prende l'iniziativa **dell'altro ± 0,01** (se veniva sopra: iniziativa del bersaglio − 0,01 → finisce subito sotto; se veniva sotto: +0,01 → finisce subito sopra) e poi la lista si riordina. Nel test: Bran II 15 trascinato su Aria 12 → 11,99 (sotto Aria); poi trascinato su Bran II 15 → 15,01. Conseguenze: l'iniziativa reale diventa frazionaria (nel dato 15.01) ma la colonna mostra il valore arrotondato (15), quindi due righe possono sembrare a pari e invece una ha il +0,01. Non si può trascinare in cima/fondo "oltre" gli estremi senza lasciare su una riga esistente.

### HP (provato)
- Campo di testo; **Invio** valuta l'espressione, **Tab / clic fuori NON la valutano** (il testo resta com'è, es. `20-5`, e viene salvato come stringa) — provato.
- Valutazione: il sito estrae tutti i pezzi del tipo `[+-]numero` e li somma. Quindi `20-5`→15, `50+10`→60, `50-10-5`→35, `20 - 5`→25, `+3`→3, `(5+5)`→10, `5+`→5, `20-`→20, `-`→0. Moltiplicazione e divisione NON esistono e producono risultati "strani": `3*4`→7, `10/2`→12, `2*3`→5 (il codice somma tutti i numeri che trova, ignorando i simboli), `1e1`→2, `0x10`→10, `1,5`→6, `100%`→100, `abc`→0, `--5`→NaN (salvato `null`).
- Non c'è un "danno/cura" relativo: scrivere `-4` NON toglie 4 ai PF attuali, imposta i PF a −4. Per sottrarre bisogna scrivere l'espressione completa (es. `30-4`).
- Valore più alto del massimo (45 su 30) e decimali (7.5) accettati; PF negativi accettati (-100).
- **Massimo dei PF**: per i PG salvati e per le creature c'è già; **per un PG aggiunto senza PF salvati il massimo resta 0** (provato, `hp:{value:0,max:0}`): scrivere un valore nel campo imposta solo il "valore", mai il massimo (nel codice c'è un handler `#change` che dovrebbe farlo ma è scritto male e non scatta). Senza massimo non c'è colore a barra e il PG non diventa mai "morto".
- Colore del riquadro HP in base alla frazione valore/massimo (soglie dal codice, confermate con max 100): verde > 87,5 %; giallo > 67,5 %; arancio > 37,5 %; rosso > 12,5 %; grigio ≤ 12,5 %; sotto 1 PF con massimo ≠ 0 → classe `dead` (riquadro quasi nero, e **il nome, la CA e le salvezze della riga si oscurano**). Provato con massimo 100: a −1 la riga diventa "dead"; **a 0 PF NON diventa "dead"** (resta grigia) per un difetto del codice (il controllo usa `valore != ''` e in JavaScript `0 == ''` è vero): la riga a 0 PF non si oscura anche se in realtà il combattente è a terra. Screenshot `B2-03-hp-15.png`, `B2-04-hp-25.png`, `B2-05-hp-negativo.png`.
- Per le creature gli HP iniziali sono quelli dello statblock (es. 8/8); lo statblock a destra mostra una barra HP rossa **collegata** al valore della riga (provato: la barra mostra "8/8" per la riga selezionata).

### CA (provato)
Campo numerico senza frecce. Accetta qualunque numero (−3, 0, 100, 12.5); `abc` svuota il campo (salvato come stringa vuota). Nessuna validazione, nessuna evidenza di modificatori manuali (solo i modificatori che arrivano dalle condizioni colorano la CA: classi `penalty`/`bonus`/`both`, vedi B4).

### Commenti (provato)
Area di testo multi-riga per riga (`commenttextarea`, ridimensionabile, si allarga da sola mentre si scrive), salvata a ogni battuta (nessun limite di lunghezza osservato: 200+ caratteri e a capo salvati). Cliccare o scrivere nel campo seleziona la riga (statblock a destra).

### Colore della riga
Il "colore" è solo il colore del **badge del numero** (non della riga né del nome): nasce automaticamente per gli omonimi e si cambia da menu (B3). Per un combattente senza omonimi il colore è `#fff` e il badge non compare.

### Note per il confronto col nostro pannello GM
- Per ogni combattente: iniziativa, nome, PF (valore) con colore a 4 soglie, CA, condizioni, commenti. Nessun pulsante "danno/cura" né "PF temporanei", nessun "dying/wounded".
- Doppio clic ovunque per rinominare/cambiare iniziativa; clic centrale per eliminare; trascinamento con ±0,01; tutto senza conferma.
- Iniziativa tirata automaticamente con formule semplici; un d20 che non arriva mai a 20 per i PG (bug).

---

## B3 — Menu della riga (Rename / Edit Initiative / Duplicate / Change Level / Select color / Delete)

Screenshot: `B3-01-menu-tre-puntini.png`, `B3-02-menu-clic-destro.png`, `B3-03-pressione-lunga-mouse.png`, `B3-04-dopo-touch-lungo.png`, `B3-05-duplicato.png`, `B3-06-colore.png`, `B3-07-badge-numero.png`, `B3-08-riga-pg-selezionata.png`, `B3-09-dopo-drag.png`.

### Come si apre (provato)
| Modo | Esito |
|---|---|
| Clic sulle tre puntini `more_vert` (ultima colonna; la colonna c'è solo con l'impostazione "Buttons for context menu's") | menu sotto/accanto al pulsante (nel test a x≈873) |
| **Clic destro** sulla riga | menu con le stesse 6 voci, posizionato a **sinistra del puntatore** (x = clic − 150 px, tetto a screen.height−350 in verticale): copre la riga e parte della colonna sinistra (`B3-02`) |
| **Pressione lunga** (≥ 300 ms) | con il mouse tenuto premuto il menu compare, ma al rilascio si richiude subito (il rilascio conta come clic altrove). Con tocco emulato (CDP, 500 ms) il menu compare e al rilascio parte un clic sulla **prima voce (Rename)**: appare la finestra `enter name` (la prima voce finisce sotto il dito). Non è un telefono vero: provato solo con emulazione |
| Pressione breve (< 300 ms) | niente |
- Si chiude: con clic su un'altra zona (intestazione, colonna sinistra, ecc.), con **Esc** (provato) e scegliendo una voce (tranne "Select color", che apre il selettore nativo).
- Il menu è un'unica istanza (`#contextmenuforcombatants`) per il clic destro/pressione lunga e uno per riga (`#contextmenu`) per le tre puntini: stesse voci.

### Le 6 voci (provate, tutte via finestre del browser `prompt`)
1. **Rename** → `enter name` (precompilato col nome). Accetta qualunque testo, **anche vuoto** (riga senza nome). Annulla = nessun cambio.
2. **Edit Initiative** → `enter new initiative value` (precompilato). Solo numeri: `abc` o vuoto = niente; decimali accettati (vedi B2); il tracker si riordina subito.
3. **Duplicate** → copia esatta del combattente (stessi PF attuali, stessa iniziativa, stesse condizioni) con badge numerato e colore diverso su entrambi gli omonimi (provato su un PG: "Aria 1 / Aria 2", entrambi con iniziativa 99). Nessun finestra.
4. **Change Level** → `enter new level` (precompilato col livello). Per le creature ricalcola CA (+/−2 per livello), PF max (tabella: −10/−15/−20/−30 per livello a seconda del livello di partenza), tiri/modificatori e cambia il nome. Provato su "Adept" (liv. −1): livello 3 → CA 14→22, PF 8→53 e nome "**elite elite elite elite** Adept" (una parola per ogni livello di scarto: 4); poi livello −1 → "**weak weak weak weak** Adept" con **PF −32/−32** e CA 6 (PF massimi negativi); livello 40 → accettato (nessun limite: CA 96, PF 983, nome con 41 "elite"); `abc` → niente. Il limite −1…25 esiste solo nel pulsante "Add as elite or weak" della colonna sinistra (area A). Su un **PG** il livello viene scritto (L2) ma non cambia nient'altro e non fa nulla (nel codice il PG non ha statblock né originale).
5. **Select color** → apre il selettore colore nativo del browser (un `<input type="color">` nascosto): scelto il colore, cambia il badge del numero. Provato impostando il valore via script (il selettore nativo non è visibile in headless): colore #ff8800 salvato nel dato `color`. Il colore compare solo se la riga ha un badge (cioè solo se c'è un omonimo).
6. **Delete** → elimina subito la riga, senza conferma; ricalcola XP.

### Altre scorciatoie sulla riga (provate)
- **Doppio clic sulla cella Init.** → Edit Initiative. **Doppio clic sul nome** → Rename. **Doppio clic sul badge numerico** → `enter new creature number`.
- **Clic centrale sulla riga** → Delete (senza conferma).
- Ogni modifica ricalcola l'XP della barra difficoltà (B6).

### Note per il confronto col nostro pannello GM
- Tutte le modifiche passano da finestre `prompt` del browser (nessuna modale dedicata): poco usabile su mobile, ma immediato.
- "Change Level" è il modo di fare elite/debole di un combattente già nel tracker, con effetti vistosi e anche bug (PF negativi, nome che accumula "elite").
- Delete/clear/middle-click senza conferma né annulla.
- Non esiste "annulla" (undo) in tutto il tracker.

---

## B4 — Condizioni (griglia, ricerca, valori, rimozione, effetti)

Screenshot: `B4-01-griglia-condizioni.png`, `B4-02-ricerca-fright.png`, `B4-03-ricerca-nessun-risultato.png`, `B4-04-frightened-aggiunta.png`, `B4-05-piu-condizioni-e-statblock.png`, `B4-06-dopo-rimozioni.png`, `B4-07-danno-persistente.png`, `B4-08-molte-condizioni.png`, `B4-09-condizioni-su-pg.png`.
Prerequisito: impostazione "Show conditions" (default attiva); senza di essa la colonna Cond. sparisce (B8).

### Griglia di scelta (provata)
- Si apre dal pulsante tondo `add_circle` nella colonna Cond. della riga; compare un pannello scuro largo ~12 em con in alto un campo di ricerca (con lente) e sotto una griglia di **74 icone** (5 per riga), scorrevole. Nessuna etichetta di testo sotto le icone: il nome si legge solo dal tooltip.
- **Tooltip** = attributo `title` del pulsante: prima riga il nome, poi `-----`, poi il testo completo della regola (es. Frightened: "You're gripped by fear…"). È un tooltip nativo del browser: non fotografabile in headless, ma il testo è letto dal DOM. Lo stesso testo compare come tooltip anche sull'icona della condizione già applicata.
- Le 74 condizioni, nell'ordine della griglia: Prone, Flat-Footed / Off-guard, Grabbed, Restrained, Immobilized, Sickened, Clumsy, Enfeebled, Stupefied, Frightened, Fleeing, Dazzled, Blinded, Deafened, Mute, Broken, Disarmed, Fascinated, Confused, Controlled, Paralyzed, Petrified, Fatigued, Encumbered, Persistent damage (acid / fire / poison / bleed), Slowed, Stunned, Unconscious, Dying, Wounded, Doomed, Drained, Drowning / Suffocating, Bon Mot'ed, Bon Mot'ed Critical, Marked, Recharge, Debuff, Buff, Raging, Quickened, Flying, Raise a shield +1/+2/+3, Lesser Cover +1, Standard Cover +2, Greater Cover +4, Observed, Concealed, Hidden, Undetected, Unnoticed, Invisible, Arcane / Divine / Occult / Primal Spell, Abjuration / Divination / Conjuration / Evocation / Enchantment / Transmutation / Necromancy / Illusion Spell, Helpful, Friendly, Indifferent, Unfriendly, Hostile. (Le ultime quattro famiglie — scuole e tradizioni di incantesimo, atteggiamenti — sono etichette senza effetto numerico; "Buff", "Debuff", "Marked", "Recharge", "Raging", "Flying" idem.) I nomi sono solo in inglese (altre lingue del browser: non provato).
- Colori delle icone nello screenshot: rosso = condizioni dannose, verde = positive/protezioni, blu = altre, giallo = faccine degli atteggiamenti.
- **Ricerca** (campo in alto, si digita subito): filtra per sottostringa nel nome, senza distinguere maiuscole (`fright` → solo Frightened; `per` → le 4 Persistent damage; `zzzz` → griglia vuota, nessun messaggio). **Invio** nel campo aggiunge il **primo** risultato e chiude la griglia (provato con `fright`). **Freccia giù** dal campo sposta il focus sul primo pulsante; **Freccia su** dal primo pulsante torna al campo; **Invio** (o clic) sul pulsante focalizzato aggiunge.
- Aggiungere una condizione **chiude la griglia**: per metterne più di una bisogna riaprirla ogni volta (provato). Si chiude anche con Esc e con un clic fuori.

### Aggiunta, valori, duplicati (provati)
- Le condizioni con valore partono da **1**: Sickened, Clumsy, Enfeebled, Stupefied, Frightened, Persistent damage (×4), Slowed, Stunned, Dying, Wounded, Doomed, Drained, Recharge, Quickened. Le altre non hanno valore (nessun badge).
- Alcune condizioni ne danno automaticamente altre ("alsoGives"): Prone → Flat-Footed / Off-guard; Grabbed e Restrained → Flat-Footed + Immobilized; Confused e Paralyzed → Flat-Footed; Encumbered → Clumsy; Unconscious e Dying → Flat-Footed, Prone, Unconscious (di nuovo) e Disarmed. Provato: aggiungere Prone dà due icone (Prone + Off-guard); aggiungere Dying dà 5 voci (Dying 1, Off-guard, Prone, Unconscious, Disarmed) e aggiungendo poi Unconscious a mano si ottiene **Unconscious due volte** (la lista non toglie doppioni).
- **Duplicati ammessi**: la stessa condizione si può aggiungere più volte (Frightened ×2 → due icone). Nel calcolo conta solo la più alta per tipo (ordinate dal valore maggiore). Rimuovere Prone NON toglie l'Off-guard che aveva dato (provato).
- **Cambiare il valore**: clic sull'icona → finestra `Enter condition value` (precompilata). Provato: `3` (Frightened → AC −3, tiri salvezza −3), `abc` → il valore diventa "abc" e la penalità smette di applicarsi (la condizione resta senza effetto), `2d6` accettato come testo (utile per il danno persistente: la riga mostra "2d6" sul badge), vuoto → il badge sparisce. Il valore è libero, non limitato.
- **Rimuovere**: **clic centrale** sull'icona la toglie; **clic destro** diminuisce il valore di 1 e, se è 1 o non numerico, la toglie (provato: 2→1→rimossa); **pressione lunga** (≥ 300 ms col mouse) toglie la prima icona premuta (provato). Nessuna conferma. Nessun "svuota tutte le condizioni" (solo cancellando il combattente o l'incontro).
- Le icone si dispongono a capo nella cella (con 11 condizioni la cella arriva a 3 righe di icone e la riga diventa alta), il badge numerico è un cerchietto bianco in basso a destra dell'icona (`B4-08`).

### Effetti numerici automatici (provati sulle creature)
Per le **creature** (non per i PG) le condizioni modificano davvero i numeri, e i valori cambiati compaiono **in rosso** nello statblock a destra e nella riga (CA con testo rosso, HP in rosso con PF max ridotti):
- Flat-Footed/Off-guard: CA −2 (circostanza). Prone: attacchi −2. Frightened/Sickened: −valore a CA, Percezione, TS, abilità, attacchi, CD incantesimi. Clumsy: CA, Riflessi, abilità e attacchi basati su Destrezza. Enfeebled: abilità/attacchi/danni basati su Forza. Stupefied: Percezione, Volontà, abilità Int/Sag/Car, incantesimi. Drained: Tempra −valore e PF max (e attuali) ridotti di max(1, livello) × valore (provato: creatura L−1 con 8 PF, Drained 1 → 7/7, Drained 3 → 5/5). Fatigued: CA e TS −1. Unconscious: CA, Percezione, Riflessi −4. Petrified: CA 9, nota "Hardness 8" negli HP. Raise a shield +1/+2/+3 e Lesser/Standard/Greater Cover: bonus di circostanza alla CA (e, per la copertura standard/maggiore, ai Riflessi e alla Furtività). Bon Mot'ed (−2) e Bon Mot'ed Critical (−3): Percezione e Volontà. Fascinated: Percezione −2. Immobilized: velocità "Immobilized". Penalità dello stesso tipo non si sommano (conta la maggiore); bonus e penalità di tipo diverso sì.
- Provato su Abberton Ruffian (CA 13, Tempra +5, Volontà +2): Prone → CA 11 (Off-guard); +Frightened 1 → CA 10, Tempra +4, Volontà +1; Frightened 3 → CA 8, Tempra +2, Volontà −1; Dying → CA 7 (Unconscious −4 e Off-guard −2 …); Petrified → CA 9. La riga mostra la CA modificata (numero rosso se c'è una penalità), e lo statblock mostra gli stessi valori **solo dopo aver cliccato la riga** (finché si guarda la creatura "dalla lista" o da hover lo statblock non si aggiorna: provato, subito dopo aver aggiunto Frightened lo statblock mostrava ancora CA 13).
- Danno persistente, Slowed, Stunned, Quickened, Wounded, Doomed, Dying, Blinded, ecc.: solo icona + valore + testo della regola, **nessun automatismo** (nessun danno applicato a fine turno, nessuna riduzione di azioni, nessun "recupero Dying" automatico).
- **Su un PG**: le condizioni si possono aggiungere (compare l'icona) ma **non hanno effetto numerico** (CA e TS del PG restano com'erano) e la pagina lancia errori nella console (`Cannot read properties of undefined (reading 'some')`: il codice cerca la creatura originale che il PG non ha). Provato: Frightened e Prone su "Aria" → CA 0, errori in console.
- Errore in console già al solo caricamento della pagina: `Cannot read properties of undefined (reading 'classList')` (innocuo; osservato in tutte le sessioni).

### Note per il confronto col nostro pannello GM
- Il sito ha un set molto ampio di condizioni (74, comprese etichette utili in gioco: coperture, scudo alzato, atteggiamenti, scuole di incantesimo) e applica automaticamente i modificatori alle creature, con tipo di bonus/penalità e statblock ricalcolato.
- Il valore è libero (anche testo), utile per "2d6 fuoco".
- Nessun conteggio di durata/round né rimozione automatica a fine turno: tutto manuale, anche con "Track initiative" attivo (vedi B7).
- Rimozione con clic centrale/destro/pressione lunga: poco scopribile (c'è solo la scritta nelle Impostazioni: "click to add, or change the number. Middle mouse click to remove a condition").

---

## B5 — Schede di incontro (crea, rinomina, duplica, elimina, cambio, persistenza)

Screenshot: `B5-01-due-schede.png`, `B5-02-nomi-strani.png`, `B5-03-menu-scheda.png`, `B5-04-duplicata.png`, `B5-05-tante-schede.png`, `B5-06-tante-schede-scroll.png`.

### Dove si trova
Barra delle schede sopra il campo "add player character": a sinistra le schede ("encounter 1", …), a destra il pulsante `+` **Add new encounter** (fisso, non scorre). Ogni scheda ha il proprio elenco di combattenti, il proprio numero di round, le proprie note (`{name, combatants, roundNum, showNotes, notes}`).

### Cosa fa ogni azione (provato)
| Azione | Esito |
|---|---|
| `+` | nuova scheda vuota chiamata `encounter <numero schede + 1>`, **diventa subito quella attiva**; la barra scorre da sola a destra |
| Clic su una scheda | la rende attiva (tracker, XP e note cambiano); i dati delle altre schede restano intatti (provato: scheda 2 con 2 PG, tornando alla 1 si vede 1 PG) |
| **Doppio clic** sulla scheda | finestra `enter name` precompilata col nome; nome **vuoto** accettato (scheda senza etichetta, ma cliccabile); nome di 60 caratteri accettato (la scheda si allarga, la barra scorre) |
| **Clic destro** sulla scheda | menu a 3 voci: Rename, Duplicate, Delete (`B5-03`) posizionato vicino al clic |
| **Pressione lunga** ≥ 300 ms (mouse tenuto) | il menu compare; al rilascio si richiude (come per le righe, B3) |
| Rename (menu) | stessa finestra `enter name` |
| **Duplicate** | copia profonda della scheda (combattenti con PF, condizioni, note, round) con nome `<nome> copy` (se si duplica una copia: `… copy copy`), **diventa la scheda attiva** |
| **Delete** (menu) | elimina senza conferma. Se era quella attiva passa alla precedente (o, se era la prima, alla seconda). Se era l'**unica** scheda: viene sostituita da una nuova vuota `encounter <n+1>`, mai zero schede |
| **Clic centrale** sulla scheda | elimina subito la scheda (stessa logica del Delete), senza conferma |
- Numerazione nomi: il nome automatico è "numero di schede + 1", quindi dopo aver cancellato una scheda di mezzo si possono avere **nomi doppi** (provato: schede 1,2,3 → elimino la 2 → premo `+` → `encounter 3` compare due volte).
- Con 17 schede la barra non ha scrollbar visibile ma **scorre con la rotella** del mouse (verticale e orizzontale vengono convertite in scorrimento orizzontale; provato: scrollLeft 1500 → 900 con la rotella) e il `+` resta visibile a destra. Nessun elenco/menu per saltare a una scheda lontana, nessun limite al numero di schede.

### Persistenza (provato, e dal codice)
- Le schede (con combattenti, note, round) si salvano in `localStorage.encounters` a ogni modifica e tornano dopo la ricarica.
- **La scheda attiva NON viene ricordata**: il sito scrive `CurEncIndex` a ogni cambio di scheda ma non lo legge mai; dopo ricarica è **sempre la prima scheda** quella attiva (provato: attiva la 3ª, ricarico → prima scheda attiva, `CurEncIndex` ancora 2). Nel codice la lettura non esiste.
- Cambiare scheda ricalcola subito XP/difficoltà della barra (B6).

### Note per il confronto col nostro pannello GM
- Concetto di "incontro" = scheda con propri combattenti/round/note, cambio con un clic, tutto locale. Il nostro pannello GM ha già una sessione per giocatori: l'equivalente qui sono più incontri preparati in anticipo (uno per scena).
- Operazioni distruttive senza conferma (Delete, clic centrale), rinomina solo con `prompt`, nessun riordino delle schede, nessun colore/archivio.

---

## B6 — Barra difficoltà (provata nel browser, sessione di completamento 2026-11-15)

Screenshot: `B6-00-avvio.png`, `B6-01-barra-vuota.png`, `B6-02-una-creatura.png`, `B6-03-soglia-extreme-140.png`, `B6-04-oltre-il-massimo-320.png`, `B6-05-impostazioni-xp.png`, `B6-06-tesoro-PL20-extreme.png`, `B6-07-pericoli-semplici-e-complessi.png`, `B6-08-riga-prima-di-change-level.png`, `B6-09-creatura-troppo-debole-PL4.png`, `B6-10-barra-PS2-moderate.png`, `B6-11-barra-PS2-modalita-modify.png`.
Metodo: Party Size/Level e radio con clic veri; la prima creatura con il `+` vero della lista (`B6-02`); per le matrici (soglie, tre modalità × dieci Party Size, tesoro per livello) ho caricato creature reali una volta e poi ricomposto l'incontro da script (stesso codice del `+`: `addToInitiative`, poi `calculateXP`), con i livelli ritoccati sulle copie. Le formule sono quindi provate sul vero ricalcolo della pagina; la composizione di ogni caso è fabbricata.

### Come è fatta (provato)
- Sotto il tracker: una barra a 5 segmenti colorati (grigio, verde, giallo, arancio, rosso: Trivial → Extreme); sopra, il riempimento `#expbar`: la parte riempita lascia vedere il colore della fascia, il resto è scuro. Etichetta centrata nel riempimento: `Fascia (N xp, M gp)`. A destra l'icona `edit_note` (note, B8). `B6-03`.
- Alla **prima apertura** (nessuna creatura mai aggiunta) l'etichetta è **vuota** e il riempimento è una riga sottile (0,2 %); appena si aggiunge o toglie qualcosa compare `Trivial (0 xp, 0 gp)` (dopo "clear encounter" resta così). Dopo una ricarica con creature salvate l'etichetta è subito corretta.
- I **confini dei segmenti** coincidono con le soglie per un gruppo da 4: grigio fino al 31 %, verde fino al 43,75 %, giallo fino al 62,5 %, arancio fino all'87,5 % (cioè 50/70/100/140 XP su 160). Con altri Party Size la larghezza del riempimento è `XP / (160 + 40 × (PS − 4))` e le soglie si spostano nello stesso modo, quindi i segmenti restano "veri" (provato con PS 2: 40 XP → riempimento 50 %, `B6-10`).
- L'**etichetta sta dentro il riempimento**: con pochi XP il riempimento è stretto (20 XP = 75 px a 1600 px), il testo va a capo e la seconda riga resta nascosta (si legge `Trivial (20 xp,`; a 768 e 390 px solo `Trivial`; `B6-02`, `B7-03`). Con più XP si legge intero.
- Il riempimento non supera il 100 % (320 e 400 XP → 100 %, etichetta coi valori reali `Extreme (320 xp, 170 gp)`, `B6-04`).

### XP per creatura (provato con creature reali, PL 3)
| Livello creatura − PL | XP |
|---|---|
| −5 o meno (es. lvl −1 a PL 4) | 0 |
| −4 | 10 |
| −3 | 15 |
| −2 | 20 |
| −1 | 30 |
| 0 | 40 |
| +1 | 60 |
| +2 | 80 |
| +3 | 120 |
| +4 | 160 |
| +5 o più | 0 (provato: lvl 8 a PL 3 → `Trivial (0 xp, 0 gp)`) |
- Una creatura troppo debole o troppo forte vale **0 XP** (`B6-09`): anche una creatura di +5 livelli, che è mortale, fa "Trivial (0 xp)". Nessun avviso.
- **Pericoli**: semplice (627 nel database, campo `simpleHazardXP` nel JSON) = 2, 3, 4, 6, 8, 12, 16, 24, 32 per diff −4…+4 (provato a PL 1: Deep Mud lvl −1 → 4 XP; Agitated Carnivorous Plants lvl 5 → 32 XP); **complesso** = come una creatura (Angry Victims lvl −1 → 20 XP). Somma provata: 4 + 20 + 32 = 56 → `Low (56 xp, 13 gp)` (`B6-07`).
- **PG** nell'incontro: non contano (lvl 3 + PG Kyra → ancora 40 XP).
- Il ricalcolo scatta con: aggiunta, Delete e clic centrale (provato), Duplicate (provato: 20 → 40), Change Level (provato: Ruffian lvl −1 → 3: `Moderate (80 xp, 18 gp)`; → −1: di nuovo 20; il nome resta "weak weak weak weak …", vedi B3), clear encounter, cambio scheda (provato: scheda 2 con Hidden Bog = 4 XP, tornando alla 1 = 20 XP), clic su Party Size/Level (provato: PL 1→4 con lvl −1: 20 → 15 → 10 → 0).

### Soglie e fasce (provate, PS 4, modalità "unmodified")
| Esempio (PL 3) | XP | Esito |
|---|---|---|
| 0 creature | 0 | `Trivial (0 xp, 0 gp)` |
| lvl 0 + lvl 2 | 45 | Trivial |
| lvl −1 + lvl 3 | 50 | **Low** (50 è già Low) |
| lvl 0 + 1 + 2 | 65 | Low |
| lvl 2 + 3 | 70 | **Moderate** |
| lvl 0 + lvl 5 | 95 | Moderate |
| lvl 3 + 4 | 100 | **Severe** |
| lvl 0 + lvl 6 | 135 | Severe |
| lvl 4 + 5 | 140 | **Extreme** (`B6-03`) |
| lvl 7 | 160 | Extreme |
Le soglie sono "meno di 50 / 70 / 100 / 140" (a metà fra i budget ufficiali 40-60-80-120-160).
- **Party Size** (modalità "unmodified"): le soglie diventano 50/70/100/140 + 12,5/17,5/25/35 per ogni PG sopra 4 (sotto 4, meno). Provato con incontri da 20/40/60/80/120/160 XP: PS 1 → 20 XP è già Moderate e 40 è Extreme; PS 2 → 40 Moderate, 60 Severe, 80 Extreme; PS 3 → 40 Low, 60 Moderate, 80 Severe; PS 5 → 80 Low, 120 Moderate, 160 Severe; PS 8 → 120 Low, 160 Moderate; PS 10 → solo 160 XP è Low. Party Size 1–10 (clic oltre i limiti: restano a 1 e 10, provato con 6 e 12 clic).
- **Party Level** 0–20 (clic oltre: restano a 0 e 20, provato con 25 clic): a PL 0 una creatura lvl −1 vale 30 XP. Party Size e Level si salvano (`partySize`, `partyLevel`) e tornano dopo la ricarica.

### Tre modalità XP (provate; Impostazioni → radio, `B6-05`, `B6-11`)
Le tre modalità cambiano solo il **numero** nell'etichetta; fascia e colore dipendono sempre dagli XP grezzi.
- **Do not adjust XP based on party size** (default): XP grezzi. A PS 1 una singola creatura di 20 XP mostra `Moderate (20 xp, 50 gp)`.
- **Adjust XP based on party size**: XP mostrati = grezzi − (12,5 / 17,5 / 25 / 35 / 40 secondo la fascia) × (PS − 4). Provato: PS 2, creatura da 40 XP → `Moderate (90 xp, 18 gp)`; PS 3, 20 XP → `Trivial (32.5 xp…)` (compaiono **decimali**: 32,5, 47,5, 22,5); PS 5, 10 XP → `Trivial (-2.5 xp…)` e PS 10 → fino a **−65 xp**: con gruppi grandi gli XP mostrati possono essere **negativi**. Con PS 4 identica alla prima modalità.
- **XP based on encounter threat level**: XP fissi per fascia: Trivial `10 or 30`, Low 60, Moderate 80, Severe 120, Extreme 160; per Extreme compare anche `(N xp total )` (con uno spazio di troppo prima della parentesi). Provato, es. PS 2 con 80 XP grezzi → `Extreme (160 xp, 170 gp) (80 xp total )`; con 40 XP → `Moderate (80 xp, 50 gp)`.
- La modalità si salva in `settings.xpMode` e resta dopo la ricarica (provato: dopo la ricarica `Low (160 xp, 38 gp)` con PS 10 e modalità "perthreat").

### Tesoro (provato per tutti i livelli 0–20, PS 4)
Il tesoro dipende **solo dal Party Level e dalla fascia**, mai da Party Size né dagli XP. Valori osservati (gp): Low da 3 (PL 0) a 36 800 (PL 20), PL 1 = 13, PL 3 = 38; Moderate da 8 a 49 000 (PL 1 = 18, PL 3 = 50); Severe: PL 0 = 16, PL 1 = 45, PL 3 = 130, … PL 19 = 73 500; Extreme: PL 0 = 25, PL 1 = 60, PL 3 = 170, … PL 19 = 98 000. Trivial: sempre `0 gp`.
**Difetto**: a **Party Level 20**, Severe ed Extreme mostrano `undefined gp` (le due tabelle hanno 20 valori invece di 21, `B6-06`). Low e Moderate hanno il valore anche a PL 20.

### Altro
- Condizioni, PF, colore e iniziativa non influenzano la barra: conta solo il livello (anche dopo Change Level).
- Nessun avviso quando l'incontro è sbilanciato; il Party Size/Level è un'impostazione a parte, non deriva dai PG aggiunti al tracker.
- Errore in console all'avvio (innocuo, già noto): `Cannot read properties of undefined (reading 'classList')`.

## B7 — Tracker del turno ("Track initiative") — provato nel browser (2026-11-15)

Screenshot: `B7-00-senza-track-initiative.png`, `B7-01-track-attivo-nessun-turno.png`, `B7-02-primo-turno.png`, `B7-03-turno-creatura-statblock.png`, `B7-04-aggiunte-a-turno-in-corso.png`, `B7-05-duplicato-del-turno.png`, `B7-06-turno-su-combattente-a-terra.png`, `B7-07-player-view-turno.png`, `B7-08-un-solo-combattente-round-3.png`, `B7-09-track-disattivato.png`, `B7-10-player-view-tracking-attivo.png`.
Metodo: attivazione con la casella vera nelle Impostazioni; avanzamento, "Set turn", clic sul round, Delete/Duplicate dal menu della riga, doppio clic sull'iniziativa con clic veri. Per aggiungere la creatura ho usato lo stesso codice del `+`; per leggere lo stato (turno, round) `mountedApp.currentencounter`.

### Come si attiva e che aspetto ha (provato)
- Impostazioni → **Track initiative** (prima casella di "Initiative table columns", default spenta). Si salva in `settings.trackInitiative` e resta dopo la ricarica. Non c'è altro modo di accenderla (nessun pulsante "inizia combattimento").
- Attiva: compare una **colonna in testa** alla tabella. Intestazione: pulsante `skip_next` ("Next person's turn") + un **numero tondo grigio** = round (parte da 1). In ogni riga: pulsante `play_arrow` ("Set turn"), grigio; **azzurro/blu pieno e tondo** sulla riga di turno (`B7-03`).
- La riga di turno **non cambia colore né sfondo**: l'unico segno è il pulsante blu (nello screenshot la riga appare un po' più chiara: è anche quella selezionata con lo statblock aperto). Con molti combattenti a schermo il segno è piccolo.
- Spenta: la colonna sparisce; **turno e round restano nei dati** e tornano riattivando (provato: spenta e riaccesa, stesso round 3 e stesso turno).

### Avanzamento (provato, 4 combattenti: Kyra 16, Bran 12, Abberton Ruffian 9, Aria 5)
| Azione | Esito |
|---|---|
| `skip_next` quando **nessuno** ha il turno | il turno va alla **prima riga** (Kyra), round resta 1; lo statblock mostra Kyra (per un PG semplice resta vuoto) |
| `skip_next` ancora | Bran → Ruffian → Aria, round 1; **per una creatura lo statblock a destra si apre da solo** (`B7-03`) |
| `skip_next` sull'**ultimo** | torna alla prima riga e **round + 1** (provato: round 2; 4 clic in più → round 3) |
| Clic sul **numero del round** | torna a 1 (il turno resta dov'è). Non esiste "−1 round", né un campo per scrivere un round, né "turno precedente" |
| `play_arrow` ("Set turn") su una riga | quella riga prende il turno, **round invariato**, statblock mostrato (provato: riga 3, poi `skip_next` → riga 4) |
| Invio con il focus sul pulsante | avanza (provato, tastiera) |
- Il round non ha limite superiore (provato fino a 3; il codice incrementa e basta).
- **Persistenza**: turno (`itsTheirTurn` sul combattente) e round (`roundNum` della scheda) si salvano con l'incontro e tornano dopo la ricarica (provato).
- **Il round è per scheda**: scheda 2 con un solo combattente → ogni `skip_next` lo rimette di turno e fa +1 al round (provato, 3 clic → round 3, `B7-08`); la scheda 1 resta con il suo round. Su una scheda **vuota** `skip_next` non fa nulla e non dà errori.
- **"Clear encounter" NON azzera il round** (provato: scheda con round 3, clear → 0 combattenti, round ancora 3). Solo il clic sul numero lo riporta a 1.

### Che cosa succede quando l'incontro cambia a turno in corso (provato)
- **Aggiungere** un combattente (anche con iniziativa più alta del turno corrente): il turno resta a chi lo aveva (il flag sta sul combattente); il nuovo si ordina in tabella ma **non ha il turno e non lo avrà fino al giro dopo** (Zed 30 aggiunto mentre toccava a Kyra: `skip_next` da Kyra va a quello sotto di lei, Zed salta il round). Un nuovo con iniziativa intermedia (Mid 14) viene raggiunto nel giro normale.
- **Modificare l'iniziativa** di chi ha il turno (doppio clic su Init.): il turno lo segue (flag sul combattente), `skip_next` va alla riga dopo la nuova posizione.
- **Eliminare chi ha il turno** (Delete): nessuno ha più il turno; il primo `skip_next` lo dà alla **prima riga** della lista, non a chi seguiva il cancellato.
- **Duplicate di chi ha il turno**: la copia eredita il turno (provato: due righe con il pulsante blu, `B7-05`); il `skip_next` seguente sposta il turno alla seconda copia e torna uno solo.
- **Combattente a terra** (PF < 1 con massimo ≠ 0, riga scurita): **riceve comunque il turno**, nessun salto automatico (provato, `B7-06`).
- **Condizioni e danni a fine turno**: nessun automatismo. Provato: Frightened 1 su Kyra, un giro completo di `skip_next` → valore ancora 1 (la regola dice che cala di 1 a fine turno). Nessun danno persistente applicato, nessun conto dei round di durata, nessuna riduzione di azioni per Slowed/Stunned, nessun promemoria per Dying/Wounded.

### Player view (provato, `B7-07`, `B7-10`)
- La Player view (`playerview.html`, apre in un'altra scheda, legge lo stesso `localStorage`) ha **la sua casella "Initiative Tracking"** fra le sue opzioni (Show Initiative, Show HP, Hide HP Number, Show AC, Show Saving Throws, Show Conditions, Show Comments), **spenta di default**: con la sola casella del GM accesa, i giocatori **non vedono** il turno (provato: nessuna riga evidenziata).
- Accesa lì, mostra colonna e pulsanti come il tracker e **si aggiorna da sola** quando il GM preme `skip_next` (provato senza ricaricare, entro ~2 s: turno 4 → 5, riga `highlighted`).
- La sua impostazione **non viene ricordata** dopo la ricarica della Player view (provato: torna spenta).
- Non provato: cosa fanno i pulsanti `skip_next` / `play_arrow` della Player view se cliccati (non li ho premuti).

### Note per il confronto col nostro pannello GM
- Il tracker del turno è minimale: un puntatore di turno (flag su un combattente) e un contatore di round per scheda; nessuna durata di condizioni, nessun "ritarda/aspetta" (Delay/Ready), nessuna iniziativa a più fasi, nessun salto dei morti/non coscienti.
- Il segno visivo del turno è solo un pulsante blu: poco evidente; il nome non è evidenziato.
- Comportamenti non intuitivi: i nuovi combattenti saltano il giro, la copia di chi ha il turno ha il turno, il clear non riporta il round a 1, la Player view ha una propria casella da accendere.
- Su incontri persistenti (round, turno e condizioni salvati) l'uso a più sessioni è comodo; il pulsante "Round 1" (clic sul numero) è nascosto e senza etichetta.

## B8 — Note, clear encounter, colonne opzionali, menu e layout — provato nel browser (2026-11-15)

Screenshot: `B8-00-colonne-default.png`, `B8-01-saves-e-percezione.png`, `B8-02-clic-su-salvezza.png` (il popup è già sparito, vedi sotto), `B8-03-solo-nome-hp-saves-perc-cond.png`, `B8-04-colonne-minime-senza-pulsanti.png`, `B8-05-popup-tiro-salvezza.png`, `B8-06-note-aperte-vuote.png`, `B8-07-note-compilate.png`, `B8-08-note-lunghe.png`, `B8-09-dopo-clear-note-restano.png`, `B8-10-layout-{1600,1280,1024,768,390}-colonne-tutte.png`, `B8-11-mobile-390-emulato.png`, `B8-12-mobile-390-tabella-scorsa.png`, `B8-13-mobile-390-fine-tabella.png`, `B8-14-mobile-390-menu-riga.png`, `B8-15-layout-768-menu-riga.png`, `B8-16-nota-lunga-dopo-ricarica.png`.
Metodo: caselle delle Impostazioni con clic veri (modale → casella → Esc), clic veri su icone e menu; le creature con lo stesso codice del `+`. La Tempra/Riflessi/Volontà di Kyra l'ho scritta da script (il PG nasce con salvezze 0 dal tracker; nella modale PG sono campi di testo, B1).

### Note dell'incontro (provato)
- Icona `edit_note` a destra della barra XP (`title` "show/hide encounter notes"). Un clic apre sotto il tracker una **textarea** `Encounter Notes...` (placeholder) con una **crocetta** `cancel` in alto a destra; un altro clic la chiude. Aperta di default: no (`showNotes` false).
- **Salvataggio**: a ogni battuta in `localStorage.encounters` (campo `notes` della scheda). Provato: 20 000 caratteri salvati per intero (nessun limite visibile). Il testo **resta anche a note chiuse** (chiudo e riapro: il testo c'è) e dopo la ricarica.
- **Per scheda**: ogni scheda ha le sue note **e il suo stato aperto/chiuso** (provato: scheda 1 aperta con testo, scheda 2 nuova chiusa; aperta e scritta, tornando alla 1 tutto separato).
- **Altezza**: si adatta mentre si scrive (3 righe → 82 px, 25 righe → 461 px: la textarea può occupare quasi tutta la colonna); **dopo una ricarica torna a 30 px** (una riga) anche con 25 righe salvate, con scroll interno (`B8-16`): per rivederle bisogna scrivere o ridimensionare. A 390 px la textarea è larga ~90 px.
- **Cancellare**: crocetta → svuota (provato); **clic centrale** nel campo → svuota (provato). Nessuna conferma, nessun annulla.
- Le note non entrano in nessun calcolo; se compaiono nella Player view non l'ho verificato (nella Player view aperta in B7 non ho visto un campo note).

### Clear encounter (provato)
- Icona cestino-`delete_sweep` nell'**ultima intestazione** della tabella (`title` "clear encounter"). **Compare solo se è accesa l'opzione "Buttons for context menu's"** (la stessa che dà la colonna `more_vert`): spenta quella, il clear sparisce del tutto (provato, 0 elementi), e in tutta la pagina non c'è altro modo di svuotare l'incontro tranne eliminare le righe a una a una.
- Un clic: **0 finestre di conferma**, righe a zero e barra XP `Trivial (0 xp, 0 gp)`; **Ctrl+Z non fa nulla** (nessun annullamento). Svuota **solo la scheda attiva** (provato con 2 schede). **Non toglie le note** (`B8-09`) **né azzera il round** (B7: round 3 resta 3).

### Colonne opzionali (Impostazioni → "Initiative table columns"; provato una per una)
Default: Init., Name, HP, AC, Cond., Comments + colonna del cestino. Ogni casella si salva in `settings` e cambia la tabella subito (nessun "applica").
| Opzione | Colonna/effetto | Note provate |
|---|---|---|
| Track initiative | colonna `skip_next`/`play_arrow` in testa | vedi B7 |
| Initiative value column | **Init.** (maniglia di trascinamento + valore arrotondato) | senza la colonna **non c'è più la maniglia: il riordino a trascinamento (B2) e il doppio clic sull'iniziativa spariscono** (resta il menu Edit Initiative) — letto dal codice (maniglia e doppio clic stanno dentro la cella Init.), non provato a mano. Nascosta da sola sotto ~993 px (classe `hide-on-med-and-down`; provato a 768/390) |
| AC column | **AC** (campo numerico) | |
| Saves columns | **Fort / Ref / Will**, valore `+9` ecc. in una pillola tonda | **Cliccabile**: tira 1d20 + bonus; il risultato appare come **popup nella pillola per 2,5 s** (provato: `13` per Tempra +9, `B8-05`; nat 20/nat 1 hanno una classe di colore) e va nella **cronologia dei tiri** (modale Roll history: `13:08 \| 1d20+9 = 13`). Nessun confronto con una CD. Per i PG semplici le salvezze sono `+0` finché non si inseriscono nella modale PG; per le creature vengono dallo statblock (Ruffian: +5/+5/+2). Una salvezza penalizzata da una condizione compare in rosso |
| Perception DC column | **Perc. DC** (10 + Percezione, es. Ruffian 14) | **vuota per i PG**; non cliccabile; la penalità di una condizione la mostra in rosso (Frightened 1 → 13, provato a 768). Intestazione su due righe |
| Comments column | **Comments** (textarea per riga) | |
| Buttons for context menu's | colonna **`more_vert`** + cestino `clear encounter` | spenta, il menu resta raggiungibile con clic destro/pressione lunga (provato: visibile), ma **sparisce il clear** |
| Show conditions | colonna **Cond.** | spenta, le condizioni restano nei dati ma non si vedono né si aggiungono dalla riga |
- Con **tutte** le colonne attive la tabella è larga ~680 px (Track + Init + Name + HP + AC + 3 salvezze + Perc. DC + Cond. + Comments): a 1600 px entra appena; per colonne minime (`Name, HP, Fort, Ref, Will, Perc. DC`) serve spegnere cinque opzioni.
- Non c'è un'opzione per scegliere l'**ordine** delle colonne né per le colonne HP/Name (sempre presenti).

### Layout a diverse larghezze (provato con `setViewportSize`, ricarica non necessaria)
Il sito **non ha un layout "mobile"**: la pagina resta sempre a **tre colonne affiancate** (lista creature, tracker, statblock) e rimpicciolisce.
| Larghezza | Colonne (px) | Tabella del tracker | Barra icone in alto | Altro |
|---|---|---|---|---|
| 1600 | 400 / 667 / 533 | entra (679 px in 644 di spazio: scorre di ~35 px) | 11 icone | `B8-10-…1600` |
| 1280 | 320 / 533 / 427 | spazio 511 px per una tabella da 679: **scorre in orizzontale dentro la colonna** | 8 icone + `more_vert` | |
| 1024 | 341 / 341 / 341 | spazio 320 px, tabella 668 px: scorre in orizzontale; nello screenshot si vedono Init., Nome, HP e metà AC | 5 icone + `more_vert` | colonna Init. ancora visibile |
| 768 | 256 / 256 / 256 | spazio 235 px, tabella 494 px | 4 icone + `more_vert` | colonna **Init. nascosta** (e con essa la maniglia); `B8-10-…768`, `B8-15` |
| 390 | 130 / 130 / 130 | spazio **109 px** per 494 px di tabella | solo `more_vert` | tab "encoun…" tagliata, controlli Party Size/Level compressi, textarea note ~90 px, statblock a 130 px (testo che va a capo parola per parola) |
- La tabella scorre in orizzontale (`overflow-x: auto` sul contenitore, provato scrollLeft 200 e 9999) e la pagina **non ha mai scroll orizzontale** (`documentElement.scrollWidth` = larghezza finestra a tutte le misure). A 390 px questo significa vedere solo ~109 px di tracker alla volta: i campi HP e AC (larghi 20 px per via del CSS < 1000 px) restano usabili ma il flusso a scorrimento è scomodo.
- **Emulazione mobile** (390 × 844, touch, `isMobile`): stessa impaginazione a tre colonne (il meta viewport c'è, `width=device-width`). Il menu del pulsante `more_vert` della riga si apre e **non esce dallo schermo** (provato a 390 e 768, `B8-14`, `B8-15`); è un tocco, non il clic destro.
- La **barra XP** a larghezze strette: l'etichetta va a capo dentro un riempimento stretto e la seconda riga resta nascosta (a 20 XP il testo si legge come `Trivial (20 xp,`; a 768 e 390 solo `Trivial`).
- Provato solo in Chromium emulato; non ho aperto la pagina su un telefono vero.

### Menu contestuali (richiamo)
Provati nelle aree precedenti (B3, B5): menu della riga (6 voci), menu della scheda (3 voci), griglia condizioni. Qui in più: il menu della riga è un `.contextmenu` per riga **e** uno condiviso per il clic destro; funziona con le colonne spente; a 390/768 si apre vicino al pulsante e resta sullo schermo.

### Note per il confronto col nostro pannello GM
- Tutte le impostazioni di vista sono interruttori immediati e persistenti; con 8 caselle si compone la tabella voluta. Nel nostro pannello c'è un'impostazione equivalente?
- Mancano per il GM: tiro automatico contro CD, ordine delle colonne, vista compatta per telefono.
- Il clear senza conferma né annulla e agganciato a una casella non correlata ("Buttons for context menu's") è una trappola per il GM.
- Le note sono un solo campo libero per scheda, senza formattazione, senza link ai combattenti.

---

## Percorsi non provati o provati solo in parte (riepilogo onesto)
- B1: "Import JSON file" (Pathbuilder) e "Import from file" (.pfdashpcs) non provati; "Import with ID" chiama `pathbuilder2e.com` (richiesta esterna partita con `id=NaN` per errore nel primo test: fallita, non ripetuta).
- B3: selettore colore nativo del browser non visibile in headless (valore impostato via script); pressione lunga su tocco provata solo con emulazione CDP, non su un telefono.
- B4: tooltip nativi (attributo `title`) letti dal DOM, non fotografati.
- B6: composizioni dell'incontro fabbricate da script nelle matrici (formule provate, non il clic sul `+` per ognuna); modalità colorblind/alto contrasto sulla barra non provate; mai più di 10 creature "vere" a schermo.
- B7: pulsanti `skip_next`/`play_arrow` della Player view non premuti; comportamento della Player view con una scheda diversa da quella attiva; nessun test su telefono vero.
- B8: popup di 20 naturale / 1 naturale (non usciti nelle prove, la classe è letta dal codice); maniglia e doppio clic assenti senza colonna Init. (letto dal codice); note nella Player view non verificate; layout provato solo in Chromium con viewport emulati (1600/1280/1024/768/390), non su dispositivi veri; creature con nomi lunghi o molte condizioni a 390 px non esaminate.

## Inventario riassuntivo (B1–B8 provati)

| Funzione | Dove si trova | Come si usa |
|---|---|---|
| Aggiungi PG da testo | campo sopra la tabella | `nome,iniziativa` + Invio o `person_add`; senza iniziativa la tira (d20 sbagliato 0–19 + bonus; bonus 0 → livello gruppo + 5) |
| Aggiungi tutti i PG salvati | icona `group_add` (solo se ci sono PG salvati) | un clic, tira per ognuno; aggiunge anche i già presenti (doppioni) |
| PG salvati | modale "Add Player Characters" (icona party) | nome, bonus iniziativa, PF max, CA, 3 salvezze; modo simple o pathbuilder; export/import `.pfdashpcs` |
| Auto-salvataggio PG | casella in Impostazioni e nella modale PG | ogni nome nuovo digitato viene salvato (default attivo) |
| Import Pathbuilder PG | modale PG, modo "pathbuilder" | "Import with ID" (chiama pathbuilder2e.com) o "Import JSON file" |
| Aggiungi creatura | `+` nella colonna sinistra | iniziativa = d20 + Percezione |
| Ordinamento iniziativa | automatico | decrescente a ogni aggiunta/modifica |
| Modifica iniziativa | doppio clic su Init. / menu Edit Initiative | prompt numerico |
| Riordino a trascinamento | maniglia `drag_indicator` | trascina su un'altra riga: prende iniziativa ±0,01 |
| Rinomina | doppio clic sul nome / menu Rename | prompt (anche vuoto) |
| Numero omonimo | badge tondo colorato | automatico; doppio clic per cambiarlo |
| Colore badge | menu Select color | selettore colore nativo |
| PF | campo HP della riga | Invio valuta somme/sottrazioni; colore a 4 soglie; < 1 = "dead" (non a 0) |
| CA | campo AC | numero libero |
| Commenti | area di testo | libera, salvata a ogni battuta |
| Menu riga | `more_vert`, clic destro, pressione lunga | Rename, Edit Initiative, Duplicate, Change Level, Select color, Delete |
| Elimina riga | menu Delete / clic centrale sulla riga | senza conferma |
| Duplica riga | menu Duplicate | copia con badge numerati |
| Cambia livello | menu Change Level | prompt; ricalcola CA/PF/modificatori; nessun limite; bug nome/PF |
| Condizioni | `add_circle` nella colonna Cond. | griglia 74 icone + ricerca; clic o Invio aggiunge |
| Valore condizione | clic sull'icona | prompt libero |
| Rimuovi condizione | clic centrale / clic destro (−1) / pressione lunga | nessuna conferma |
| Effetti condizioni | automatici sulle creature | modificano CA, TS, Percezione, abilità, attacchi, PF max; non sui PG |
| Schede incontro | barra schede + `+` | clic per cambiare, doppio clic rinomina, clic destro menu, clic centrale elimina |
| Duplica/Elimina scheda | menu della scheda | `copy` aggiunto al nome; ultima scheda sostituita da una vuota |
| Persistenza | `localStorage` | tutto salvato; la scheda attiva non è ricordata |
| Barra difficoltà | sotto il tracker | 5 fasce da XP grezzi (<50/70/100/140 a PS 4), soglie scalate da Party Size, XP per livello −4…+4 (10…160), 0 fuori; pericoli semplici 2…32; tesoro dipende solo da PL (PL 20 Severe/Extreme: `undefined gp`) |
| Modalità XP | Impostazioni, 3 radio | cambia solo il numero mostrato: grezzi / scalati per PS (decimali e negativi possibili) / fissi per fascia |
| Party Size / Level | in alto a sinistra | 1–10 e 0–20 con − e +; salvati; ricalcolano la barra |
| Tracker del turno | Impostazioni → Track initiative | `skip_next` avanza e +1 round al giro; `play_arrow` assegna; clic sul numero azzera il round; solo un flag sul combattente, niente automatismi |
| Player view e turno | `playerview.html` | ha una propria casella "Initiative Tracking" (spenta, non ricordata); si aggiorna da sola |
| Note incontro | `edit_note` sotto il tracker | textarea per scheda (aperta/chiusa per scheda), salvata a ogni battuta, cancella con crocetta o clic centrale, altezza solo mentre si scrive |
| Colonne opzionali | Impostazioni, 8 caselle | Track, Init., AC, Saves (cliccabili: 1d20+bonus, popup 2,5 s + Roll history), Perc. DC, Comments, Buttons (colonna `more_vert` + clear), Conditions |
| Layout stretto | tutte le larghezze | sempre tre colonne affiancate: sotto 1330 px icone in `more_vert`, sotto ~993 px Init. nascosta, a 390 px il tracker è ~109 px con scroll orizzontale |
| Clear encounter | `delete_sweep` (solo con "Buttons for context menu's") | svuota la scheda attiva, senza conferma né annulla; non tocca note e round |

## Dati di prova
Creati solo nel profilo Playwright temporaneo (cartelle `pB` e `pBtouch` nello scratchpad), mai nel browser dell'utente: PG di prova (Kyra, Bran, Aria…), incontri di prova. Nessun account. A fine lavoro le cartelle dei profili sono state eliminate.


Sessione di completamento B6–B8: profili Playwright `prof-B6`, `prof-B7`, `prof-B8` nello scratchpad (PG di prova Kyra/Bran/Aria/Zed/Mid/Solo, incontri di prova, note); eliminati a fine lavoro, nessun account, nessun dato personale.
