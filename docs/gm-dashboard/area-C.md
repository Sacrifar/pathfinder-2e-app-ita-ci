# Area C: statblock e tiri (colonna destra) — Pathfinder Dashboard

Data: 2026-11-15. Sito: https://pathfinderdashboard.com/ (v2.0). Metodo: Playwright headless (Chromium 1248), profilo pulito, viewport 1600x900 (alcuni scatti a viewport più alto per vedere lo statblock intero). Oltre a provare a mano ho letto la funzione `roll()` e il DOM dello statblock (codice pubblico della pagina), per spiegare i comportamenti. Dove una cosa non l'ho provata lo dico. Screenshot in `img/area-C/`.

Convenzione: «IT» = nota utile al confronto col nostro pannello GM (il nostro codice non è stato letto).

Impostazioni di partenza (profilo pulito, valori predefiniti letti da `localStorage.settings`): `clickToSeeStatblocks: true`, `darkmode: true`, `standardDice: false`, `classicMode` assente (= falso).

---

## Percorso 1 — Comparsa dello statblock: hover contro clic, cambio creatura, creatura custom con immagine

### Stato vuoto
- All'apertura la colonna destra è vuota: solo la barra delle icone in alto e la ricerca rapida in basso (`img/00-home.png`). Non c'è testo guida.

### Modo «Click to see statblocks» (predefinito: attivo)
- Passare il mouse sulle righe del selettore creature **non fa nulla** (`01a-hover-con-clic-attivo.png`).
- Clic su una riga (zona nome/tratti) = mostra lo statblock (`01b`, `01c`). Clic su un'altra riga lo sostituisce. Non c'è cronologia, né «indietro», né più statblock aperti insieme.
- Lo statblock resta quando il mouse esce dalla colonna; passare il mouse su altre righe non lo cambia.
- Il pulsante «+» (a destra della riga) aggiunge la creatura al tracker **e mostra subito il suo statblock** (l'ultima aggiunta). L'icona «Add as elite, or weak version» è nella stessa riga (vedi sotto).
- Clic sulla riga della creatura **nel tracker** (cella del nome) mostra lo statblock di quella creatura (l'istanza, con i suoi PF correnti). Passare il mouse sulla riga del tracker non cambia lo statblock.
- Riga evidenziata al passaggio del mouse (sfondo più chiaro) e a clic avvenuto la riga del tracker prende la classe `highlighted`.

### Modo hover (impostazione disattivata) (`01d`, `01e`)
- Lo statblock compare al passaggio del mouse sulla riga e cambia a ogni riga.
- Uscendo dalla lista lo statblock **resta** quello dell'ultima riga toccata: non c'è «uscita dal passaggio».
- **Il «+» sparisce** dalla riga (resta solo l'icona élite/debole) e **un clic sulla riga aggiunge la creatura al tracker** (provato: «Angry Fox» aggiunta con iniziativa tirata automaticamente, PF e CA precompilati). Quindi nel modo hover il clic cambia significato: non mostra, aggiunge.
- La descrizione dell'impostazione dice «required for touchscreens» per il modo clic: il modo hover non è usabile su touch (non provato su touch vero).

### Scorciatoia da tastiera
- Con focus nell'app il tasto `\` sposta il focus sul blocco statblock (`document.activeElement` = `DIV.statblocks.statblock`). `[` e `]` portano alla 1ª e 2ª colonna (testo dell'impostazione). Provato solo `\`.

### Iniziativa tirata in automatico
- Aggiungendo creature, la colonna Init. prende un valore casuale (es. Adept 24, Abberton 14, Angry Fox 15), compatibile con d20 + Percezione (ipotesi non confermata). Ordine del tracker per iniziativa decrescente. (Dettaglio del tracker: area B.)

### Layout della colonna
- Intestazione: nome grande a sinistra; a destra un'icona-livello (testa di creatura con il livello, es. «-1», «14»). Il pannello è la stessa colonna delle icone in alto: la ricerca rapida è fissa in basso e **sovrappone** il fondo dello statblock quando è lungo; lo statblock scorre nella colonna.
- Lo statblock è un'unica colonna di sezioni (vedi percorso 2). Nel layout `hide-on-med-and-down` AC/Fort/Ref/Will passano a una seconda tabella sotto (testo del DOM; layout mobile non provato).

### Creatura custom con immagine (modale «Custom Creatures», `06a`–`06i`)
Campi della riga: Name\*, Traits (separati da spazio), Level\*, HP, AC, Fort., Ref., Will, Statblock Image / link\* (campo link + pulsante «Upload» che carica un file immagine). «Add Creature» aggiunge una riga; ✕ la toglie. In fondo: indicatore memoria «Local Storage: 0.1 / 5.0 MB», «Import file», «Overwrite?», «Export as file», «Save and Apply».
- Provato con nome «Test Goblin», tratti «small goblin», livello 2, HP 20, AC 17, 8/6/4 e un'immagine come URL `data:image/png;base64,…` (non ho usato link esterni).
- «Save and Apply» chiude la modale e la creatura compare nel selettore (ricerca per nome, livello 2 con pallino colorato, tratti «small, goblin»). Salvata in `localStorage.custombestiary` come `{name, level, traits[], type:"Custom", imageUrl, source:"homebrew", path:"custom", initiativebonus, hp{value,max}, ac, fortitude/reflex/will}`.
- **Validazione debole**: «Save and Apply» con una riga vuota (nome vuoto) **salva comunque** una creatura con nome vuoto e livello 0, e scrive solo un errore in console (« doesn't have an image, or URL »); nessun avviso a schermo (`06c`). Lo stesso messaggio compare in console a ogni caricamento della pagina.
- **Lo statblock custom è solo un'immagine**: nessun testo, nessun tiro cliccabile. L'immagine (a larghezza piena) appare solo se si clicca la riga **nel tracker** (`06h`); dalla riga del **selettore** compare un `<img>` vuoto senza `src` (`06i`): limite/bug.
- Nel tracker la creatura custom ha PF 20 e CA 17 precompilati; l'iniziativa è tirata (21 = d20 + 8: il bonus iniziativa è il valore del campo Fort.? nel record `initiativebonus` = 8, pari al primo bonus di salvezza inserito; ipotesi non confermata).

IT: tre ingressi per «aprire» uno statblock (clic riga, «+», clic riga tracker) e due modi (clic/hover) con significato del clic diverso: da non replicare l'ambiguità del modo hover. Statblock custom = solo immagine: nel nostro pannello lo statblock può essere strutturato.

---

## Percorso 2 — Anatomia dello statblock su creature diverse

Creature provate (testo in `img/area-C/c-*.png`, tutte a pagina alta per vedere l'intero statblock): Adept (caster NPC, livello -1), Zombie Shambler (-1), Werewolf (3), Mimic (4), Doppelganger (3), Red Dragon (Adult, Spellcaster) (14), Weak Cunning Vampire Spawn (3), Cleric (Warpriest) 3 (NPC generico), hazard Angry Victims (-1, Haunt complesso), hazard Lichen Monstrosity (11). Più 60 creature campionate a passo regolare per il percorso 7.

### Ordine delle sezioni (creatura normale)
1. **Titolo**: nome grande + icona-livello a destra (`statblocktitle`; per un hazard l'icona è diversa).
2. **Riga tratti** a sinistra: taglia, tratti (ognuno con **tooltip al passaggio del mouse** che spiega il tratto, es. «Medium creatures are the size of an adult human…»). Il tratto fittizio **«(caster)»** è un tag che aggiunge l'autore per la ricerca: «This creature has a spellcasting entry (added by Ashley…)». A destra, in grigio corsivo, la **fonte** (es. «NPC Core», «Monster Core», «Bestiary», «#151: The Show Must Go On», «Society Scenario #1-06…»). Rarità (Uncommon…) tra i tratti.
3. **Tabella principale**: Perception, Speed, AC, Fort, Ref, Will, Skills. Percezione e salvezze sono cliccabili (tiro d20+bonus). La CA **non è cliccabile** (è un DC). Sotto Perception stanno i sensi (es. «darkvision», «scent 60 ft imprecise»); la Speed mostra «25 ft, fly 150 ft,» (una virgola finale rimasta sempre dopo l'ultimo elemento). Le abilità sono in corpo piccolo, ognuna con bonus cliccabile, più «Flat Check» in grigio (d20 secco, vedi percorso 3). Bonus speciali dei tiri compaiono sotto (es. «+1 status to all saves vs. magic»).
4. **Tabella HP**: Languages (con tooltip per lingua), **HP** (barra rossa con «corrente/massimo»), immunities/resistances/weaknesses, **Items** (ogni oggetto ha un tooltip con prezzo, livello e testo; quantità tra parentesi, es. «Arrows (20)»).
5. **Abilità passive** (carta bianca/grigia con icona ∞): nome + tratti a destra + testo (es. Smoke Vision, Slow, Wolf Empathy, Frightful Presence, Dragon Heat con aura).
6. **Defense** (intestazione di sezione con icona scudo): reazioni (carta **blu** con icona di reazione: «Reactive Strike», «Attack of Opportunity (Jaws Only)», «Object Lesson» con Trigger/Effect/Requirements in grassetto) e passive difensive.
7. **Offense** (icona spade): 
   - **Strike** come barra **nera**: icona azione ◆, icona mischia (spade) o a distanza, nome, bonus di attacco cliccabile + penalità multi-attacco tra parentesi quadre `[+6, +1]` (entrambe cliccabili), tratti a destra (agile, reach-15, deadly-d10, reload-0…). Sotto la barra una riga grigia con **danno cliccabile** (es. `1d8+8` slashing) + eventuali effetti («plus Grab», «plus Improved-grab», «2d6 fire») e il pulsante **crit** (percorso 3).
   - **Azioni** a pagamento (carta **verde** con icona 1/2/3 azioni; es. Breath Weapon: 3d6 ◆◆◆; Change Shape: ◆) con testo e tiri nel testo (es. `15d6`, `1d4` rounds cliccabili).
   - **Incantesimi** (carta **viola** con bacchetta): «Arcane Prepared Spells +29 [+24, +19] DC 35» (attacco di incantesimo cliccabile con MAP, CD in testo), poi righe per rango (6th, 5th … cantrips) con **chip** per ogni incantesimo (`Teleport`, `Dispel Magic`…); «Arcane Innate Spells», «Divine Font +12 […] DC 20 3/3» (con contatore usi). Al passaggio del mouse su un chip compare una **carta rosa-fucsia** con il testo completo dell'incantesimo (azioni, tratti, Range/Targets, testo, esiti) (`12-hover-incantesimo.png`). Nota: la carta mostra il rango base dell'incantesimo («spell 2» per Dispel Magic anche se preparato di 6°): non mostra il potenziamento.
8. **Other**: riga caratteristiche «Str +7 Dex +3 Con +6 Wis +4 Int +3 Cha +5»; **Recall Knowledge: Arcana, DC: 32** (abilità e CD in base al livello); eventuali **«See rules…»** (vedi percorso 6).
9. **«description»** (freccia ▸ a scomparsa) con il testo narrativo di flavor e note del bestiario (percorso 6).

### Colori e simboli (codice grafico fisso)
Passiva = bianco/grigio con ∞; reazione = blu; azione = verde con icone 1/2/3 azioni; incantesimo = viola; strike = nero con riga danno grigia; sezioni hazard (Disable/Description/Routine/Reset) = rosso scuro. Tratti e tooltip dappertutto.

### Differenze per tipo (provate)
- **Caster** (Adept, Dragon Spellcaster, Doppelganger, Cleric): voci «Prepared/Innate/Spontaneous Spells» con chip per rango, attacco e CD; il Doppelganger ha «Arcane Innate Spells +13 […] DC 21» con «3rd Mind Reading (At Will)».
- **Mostro con passive/reazioni** (Werewolf, Mimic, Zombie): passiva «Slow» (permanentemente rallentato, niente reazioni) nello Zombie; «Object Lesson» reazione nel Mimic; «Swallow Whole» con «See rules…».
- **Più forme** (Werewolf «Change Shape», Doppelganger, Mimic «Mimic Object»): l'azione verde elenca le forme in elenco puntato (Human: Melee fist +11 Damage 1d4+8 / Animal: Speed 40 feet, Melee jaws with Knockdown) **solo come testo** (il «fist +11» e «1d4+8» sono cliccabili, ma non esiste un pulsante «assumi forma» e lo statblock non cambia). «Knockdown (Animal Shape)» appare come voce senza testo.
- **Hazard** (percorso 8).
- **Creatura «Weak/Elite» già nel bestiario**: «Weak Cunning Vampire Spawn» è una voce a sé con stats ridotte (PF 25), non una trasformazione; `weaknesses vampire-weaknesses 0` mostra il nome tecnico non risolto (vedi percorso 7).

### Difetti di layout notati
- Barra HP del Werewolf e del Dragon «63/63», «305/305» intera; con PF 0 la barra diventa grigia e vuota con testo «0/8».
- Le righe «immunities / weaknesses / resistances» sono sotto la barra HP in una tabella a sinistra con etichette a destra (`rtl`); capitalizzazione mista («void healing», «vitality 5 , slashing 5 ,») con virgole finali pendenti.
- Su nomi lunghi («Red Dragon (Adult, Spellcaster)») il titolo e l'icona livello stanno ancora su una riga a 1600 px.
- **Immagini**: nel DOM il blocco immagine del bestiario (aonprd.com) è **commentato**: nessuna immagine di creatura nello statblock normale (solo per le custom).

---

## Percorso 3 — Numeri cliccabili e tiri

Fonte: funzione `roll(sender, override)` letta dal codice della pagina e provata a mano (`03a`, `07a`, `07b`, `07c`).

### Come funziona
- Gli elementi `.roll` hanno `onclick="roll(this)"`. Se il testo inizia con `+` o `-` è un **bonus**: si tira `1d20` + bonus. Altrimenti il testo è la stringa di dadi (`1d8+4`, `2d8`, `15d6`).
- Il risultato (solo il totale) compare in un **fumetto bianco sopra il numero** (`.popup`), per **2,5 secondi**, poi sparisce. Non c'è animazione di dadi, né 3D, né suono; il fumetto non mostra il dettaglio del d20 (nel fumetto dei dadi standard sì, vedi percorso 5).
- **Nat 20 / nat 1**: sui tiri d20 il fumetto prende la classe `nat20`/`nat1` (colore diverso) quando il d20 = 20/1. Nel mio campione: percezione +9 → 29 con `nat20`. Su 300 tiri di +14: 12 `nat20`, 18 `nat1`, min 15, max 34 (coerente con d20 reale).
- Cliccare un altro numero **non toglie** il fumetto del primo: possono coesistere più fumetti su numeri diversi (5 contemporanei provati, `07c`); ognuno sparisce dopo 2,5 s.
- **Doppio clic** sullo stesso numero: due tiri (due righe nello storico), ma resta un solo fumetto (il secondo sostituisce il primo, il codice rimuove prima i vecchi `.popup` dello stesso elemento).
- Il fumetto è un figlio del numero: ogni tiro aggiunge una riga allo **storico** (percorso 4).

### Cosa è cliccabile (provato)
| Elemento | Tiro |
|---|---|
| Percezione, Tempra, Riflessi, Volontà, abilità (anche Lore) | 1d20 + bonus |
| Bonus di attacco di uno Strike e le due penalità MAP tra `[ ]` | 1d20 + il bonus mostrato (es. `+14`, `+9`, `+4`) |
| Danno di Strike (`1d8+4`, `2d8`) | totale dei dadi (es. 11, 14) |
| Dadi dentro il testo di azioni (`15d6`, `1d4`, `2d4`, `1d6`) | totale |
| Attacco di incantesimo (`+29 [+24, +19]`) | 1d20 + bonus |
| **crit** (pulsante grigio accanto al danno) | **doppio del danno** del Strike corrispondente. Nel DOM non ha `onclick` ma funziona (listener a parte). Riga in storico: `(2d8+4)*2 piercing = 24 piercing`; il fumetto mostra «24 piercing» (con il tipo di danno) |
| **Flat Check** (pulsante piccolo grigio) | d20 secco (override `+20` → nessun bonus), 1–20 uniforme (60 tiri provati); nello storico `+20 = n` (etichetta poco chiara) |
| **CA e CD** (14, DC 15, DC 35, DC 33) | **non cliccabili** (testo normale) |
| Caratteristiche (Str +7 …) | non cliccabili |
| HP della barra | non cliccabile (vedi percorso 6) |
| Recall Knowledge DC | non cliccabile |

- Il fumetto del danno **non mostra il dettaglio** («2d8+4 → 6+5+4»): solo il totale.
- Nessuna distinzione grafica nel fumetto tra successo/fallimento, né confronto con CA/CD del bersaglio.
- Non ci sono tiri «vantaggio/svantaggio», né modifiche situazionali, né «tira per tutti»: un clic = un tiro.
- Una stringa col tipo di danno dopo i dadi (es. `piercing`) è gestita solo dal pulsante crit; nel DOM le due `.roll` crit/numero sono elementi separati.

IT: tiro a un clic, nessuna animazione, nessun dettaglio dei dadi, nessun bersaglio. Il **crit = danno ×2** è l'unica scorciatoia di regola. Nat1/nat20 solo colorati (il nostro pannello potrebbe avere già i dadi 3D e i dettagli).

---

## Percorso 4 — Roll History

- Si apre dall'icona «Roll history» (orologio) o dal menu «⋮» sotto ~620 px. Modale «Roll History» con **solo testo**: un blocco `<pre id="history">`; **nessun pulsante** (né «cancella», né «copia», né filtri) (`08a-storico-tiri-pieno.png`).
- Una riga per tiro: `HH:MM | <stringa dadi> = <risultato>`, es. `12:44 | 1d20+14 = 27`, `12:44 | 1d8+4 = 11`, `12:44 | (2d8+4)*2 piercing = 24 piercing`, `12:45 | +20 = 7` (flat check). Ordine: **più recente in cima**. Nessun nome della creatura, nessun nome del tiro (non si sa a cosa si riferisca), nessun tipo di tiro.
- **Nessun limite** di lunghezza (60 tiri e poi 300 di fila: righe sempre aggiunte), nessuna paginazione; la modale scorre.
- **Non persiste**: è solo testo nel DOM; dopo ricarica la pagina riparte vuota (0 righe). Non è salvato in `localStorage` (chiavi viste: filters, settings, cookieversion, encounters, custombestiary).
- **I dadi standard** (percorso 5) **non** finiscono nello storico: nessuna riga dopo 6 clic (verificato).
- Non ho verificato se la Player view mostri lo storico (non provato; l'elenco delle sue opzioni non include i tiri).

IT: storico minimo (testo), non persistente, senza chi/che cosa. Il nostro pannello potrebbe fare molto meglio (persistente, legato alla creatura/tiro).

---

## Percorso 5 — Dadi standard sotto lo statblock e modalità classica

### Pulsanti dadi standard (impostazione «Standard dice roll buttons underneath statblocks», disattivata di default)
- Attivandoli compare, in fondo alla colonna destra sopra la ricerca rapida, una barra con **6 pulsanti tondi: d20, d12, d10, d8, d6, d4** (in quest'ordine, da sinistra a destra) con tooltip «Roll a d20…» (`09a`).
- Il clic tira 1 dado e mostra un **fumetto bianco** sopra il pulsante con tre righe: `1d20 = [13] = 13`, `half = 6`, `double = 26` (colorati rosso/verde) per 2,5 s (`09c`). È l'unico punto del sito con **dettaglio, metà e doppio** (utile per danni dimezzati/doppi).
- **Non** scrivono nello storico. Non c'è d100, né dadi multipli, né bonus manuale.

### Classic statblock mode (impostazione sperimentale, «work in progress»)
- Cambia solo la presentazione (`10a`, `10b`): il layout imita lo statblock cartaceo Paizo: **tratti come tag rossi** (Medium, Beast, Human…), titolo «Werewolf — Creature 3» (livello a destra in testo), niente colori per tipo di abilità (azioni, reazioni, passive tutte sullo stesso sfondo scuro, titolo in grassetto con i tratti tra parentesi), niente intestazioni «Defense»/«Offense», Strike scritto «Melee ◆ Battle Axe +11 [+6, +1] (sweep)» con danno sotto, niente fonte in alto a destra.
- I numeri restano cliccabili (22 `.roll` con onclick nel Werewolf, come nel modo normale). HP, tooltip e «description» restano.
- Il bottone di Impostazioni lo salva in `settings.classicMode`.

---

## Percorso 6 — HP nello statblock e descrizioni espandibili

### HP
- La barra HP dello statblock è **di sola lettura**: non si può cliccare né modificare lì (`.hpbar`, click non cambia nulla).
- È **collegata all'istanza nel tracker**: la barra mostra «corrente/massimo» dell'istanza selezionata. Provato: PF 8 → scritto `8-3` nel campo HP del tracker → tracker mostra 5 e la barra diventa «5/8» con larghezza 62,5% (`05b`); PF 0 → «0/8», barra grigia e vuota (`05c`), campo tracker grigio. Da selettore (senza istanza) la barra mostra «max/max» (es. «8/8», «305/305») e per hazard «0/0».
- Colore della barra: rosso su pieno; il tracker colora il campo (verde pieno, grigio a 0; gli intermedi giallo/arancio vedi area B).
- Al PF 0 la creatura **non viene rimossa** né segnata «morta» e non c'è stato (nessuna condizione automatica).

### «description» (freccia ▸ in fondo)
- Elemento `<details>`: «▸ description», chiuso di default; si apre con clic e mostra il testo del bestiario (flavor, tattiche, ambientazione, note). Provato sul Red Dragon (testo lungo con più paragrafi) (`11a`). I `@UUID`/`@Check`/`@Damage` possono restare grezzi (percorso 7).
- Non c'è altra sezione descrittiva (es. «habitat», «tesoro»).

### «See rules…»
- Dove un'abilità rimanda a regole generiche (Frightful Presence, Swallow Whole, Change Shape) compare un secondo `<details>` «See rules…» (grigio corsivo) che espande il testo della regola, con **esiti a gradi** in grassetto (Critical Success/Success/Failure/Critical Failure) (`11b`). Provato su Frightful Presence.

### Tooltip
- Al passaggio del mouse: tratti (spiegazione), taglia, lingue (spiegazione), oggetti (carta con prezzo/livello/testo), chip incantesimo (carta fucsia con testo completo).
- Il passaggio del mouse è CSS-only (nessun clic); niente su touch (non provato).

---

## Percorso 7 — Conversione dei link Foundry in testo (campione di 60 creature)

Campione: 60 creature prese a passo regolare su tutta la lista (indice ≈ 67, 201, 336 … 8010), testo dello statblock e HTML analizzati con espressioni regolari per `@UUID`, `@Check`, `@Damage`, `[[/`, `{…}`, `null`, `undefined`, entità HTML.

Risultato: i link `@UUID[...]`/`@Check[...]`/`@Damage[...]` **sono convertiti** nel testo delle abilità dello statblock normale. Resti trovati:
| Dove | Creatura | Resto grezzo |
|---|---|---|
| Descrizione espandibile | Meokdan | `attempt a @Check[flat|dc:11]—on a success…` |
| Descrizione espandibile | Kasesh (Stone) | `grants @UUID[Compendium.pf2e.spells-srd.Item.Shadow Blast] and @UUID[...Umbral Journey]…`, `@UUID[...Darkness] (×2)` |
| Descrizione espandibile | Soulbound Mauler (Neutral) | `@UUID[Compendium.pf2e.spells-srd.Item.Heal]`, `Jump`, `Haste`, `Blindness` |
| Resistenze | Oriole | `resistances {item|flags.system.rulesSelections.ganziResistance} 15` (valore dinamico non risolto) |
| Salvezze | Soul-Ripper (hazard), Hidden Pit (BB) | `+null +null +null` (Fort/Ref/Will assenti) |
| Velocità/sensi | Ausken Dast | `darkvision null ft` |
| Debolezze | Weak Cunning Vampire Spawn | `vampire-weaknesses 0` (nome tecnico) |

Frequenza sul campione: 8 su 60 creature con resti (≈13%): 3 con link grezzi nelle descrizioni a scomparsa (Meokdan, Kasesh, Soulbound Mauler), 1 con `{item|flags…}` (Oriole), 4 con `null` a schermo (Hidden Pit, Soul-Ripper, Ausken Dast ispezionati; «Shriveled Leaf of Talhindir» segnalato dalla ricerca ma non ispezionato). Il sito ammette gli errori nella FAQ.

**Recall Knowledge vuoto**: 14 su 60 creature mostrano «Recall Knowledge: , DC: n» o «Recall Knowledge:» senza abilità (tutti hazard, NPC generici «Cleric/Champion», alcuni mostri): la riga resta ma senza testo utile.

Altre incoerenze viste: speed «25 ft,» con virgola, weakness «vitality 5 ,» con virgola finale; «DC 18(or DC 0 Perception check if the trapdoor is disabled or broken)» tra le righe di Hidden Pit; spazi doppi.

IT: l'inventario dei difetti di conversione per le nostre traduzioni: «null», chiavi dinamiche `{item|…}`, link grezzi, campi vuoti.

---

## Percorso 8 — Hazard e creature «Class creatures»/NPC

### Hazard (Angry Victims, Lichen Monstrosity, Hidden Pit, Soul-Ripper, Rockslide Trap…) (`c-hazard-angry-victims.png`, `c-hazard-lichen.png`)
- Titolo con **icona livello diversa**; tratti «Hazard, Complex, Unique, Large, Haunt»; fonte in alto a destra.
- **Tabella** ridotta: «Stealth» con «DC 36 (expert)» (CD e rango), AC, Fort, Ref (Will se presente); **nessuna Percezione/Speed/Skills**. Le salvezze mostrano `+null` quando mancano (difetto).
- **HP** con la barra «80/80» (Soul-Ripper «0/0»), poi **Hardness 20, BT 40**, immunities, weaknesses.
- Sezioni **rosso scuro**: **Disable** (testo con CD per abilità), **Description**, **Routine** («(3 actions) The lichen monstrosity uses 3 actions to move…») con danno cliccabile (`2d10+10`), **Reset**.
- Intestazioni di sezione «Offense», **«Workings»** (per le routine) al posto di Defense.
- Reazioni dell'hazard come carte blu (Trigger/Effect); le azioni delle routine con tiri Reflex a gradi.
- Il testo di alcuni hazard complessi dice «The hazard rolls initiative»; lo statblock non offre nulla di speciale per la routine. L'aggiunta di un hazard al tracker con «+» non l'ho provata (non provato).
- Recall Knowledge: «, DC: 13» (vuoto) sull'hazard.

### NPC generici / «Class creatures» (Cleric (Warpriest) 3, Champion 23, Fighter, …) (`c-npc-chierico3.png`)
- Fonte «Generic Creatures (see GMG p.73)» (o «NPC Core»); livello ripetuto «3 3».
- Strike **senza nome dell'arma**: «Melee +10 [+5, +0] 1d8+6» e «Ranged +10 … range-increment-30».
- Azioni di classe come voci (es. «Raise Shield», «Healing/Harming Hands»), incantesimi con rango e «Divine Font +12 […] DC 20 3/3».
- **Recall Knowledge vuoto** (nessuna abilità/DC).
- Livello dedicato nel nome (es. «Cleric (Warpriest) 3» è una voce per livello: ogni livello è una creatura a sé, nessun selettore di livello nello statblock).

### Elite/Weak
- L'icona «Add as elite, or weak version» nella riga del selettore: al clic la riga si evidenzia ma **non è comparso alcun menu** nei miei test (`13a`); non provato il risultato. Il comportamento di élite/debole è dell'area A (percorso 7) e non l'ho esplorato a fondo qui: **non provato**.

---

## Inventario riassuntivo

| Funzione | Dove si trova | Come si usa |
|---|---|---|
| Mostrare statblock | Colonna destra | Clic sulla riga della creatura (modo predefinito); in modo hover basta passare il mouse |
| Cambiare modo clic/hover | Impostazioni → «Click to see statblocks» | Casella: attiva = clic mostra, «+» aggiunge; disattiva = hover mostra, clic sulla riga aggiunge |
| Aggiungere al tracker mostrando lo statblock | «+» a destra della riga (modo clic) | Clic: aggiunge, tira iniziativa (d20+Percezione), mostra statblock |
| Statblock istanza | Cella nome nel tracker | Clic: mostra lo statblock con i PF dell'istanza |
| Focus tastiera sullo statblock | Tasto `\` | Sposta il focus sul blocco (`[` e `]` sulle colonne) |
| Tiro d20 con bonus | Numeri con sfondo grigio (Percezione, salvezze, abilità, attacchi, MAP, attacco incantesimo) | Clic: fumetto col totale 2,5 s; storico |
| Tiro danni / dadi nel testo | Numeri `1d8+4`, `15d6`… | Clic: totale (nessun dettaglio) |
| Danno critico | Pulsante «crit» accanto al danno | Clic: tira il danno ×2 con tipo di danno |
| Flat Check | Pulsante grigio sotto le abilità | Clic: d20 secco (1–20) |
| Nat 1 / nat 20 | Fumetto del tiro d20 | Colorato automaticamente |
| Roll History | Icona orologio / menu ⋮ | Apre modale con testo `HH:MM | dadi = risultato`, recenti in cima; non persiste; nessun pulsante |
| Dadi standard | Impostazione «Standard dice roll buttons» → barra in basso | d20/d12/d10/d8/d6/d4: fumetto con totale, metà e doppio; non entra nello storico |
| Classic statblock | Impostazione «Classic statblock mode» | Layout cartaceo con tag rossi; stessi tiri |
| Barra HP | Statblock, riga HP | Solo lettura, collegata al campo HP del tracker |
| «description» | In fondo allo statblock | `▸`: apre/chiude il testo di flavor |
| «See rules…» | Sotto alcune azioni | `▸`: apre le regole dell'abilità con gradi di successo |
| Tooltip | Tratti, taglia, lingue, oggetti, incantesimi | Passaggio del mouse: spiegazione/testo completo |
| Ricerca rapida | Casella in basso a destra (area D) | Invio: mostra il dettaglio (non analizzata qui) |
| Creatura custom | Modale «Custom Creatures» (icona) | Riga: nome\*, tratti, livello\*, PF, CA, Fort/Ref/Will, immagine/link\*; «Save and Apply»; statblock = solo immagine (visibile dal tracker) |
| Hazard | Elenco creature (tratto Hazard) | Stessa colonna; tabella ridotta (Stealth CD, AC, salvezze), Disable/Routine/Reset |

---

## Problemi/limiti individuati (per il confronto)

1. Modo hover: clic = aggiunge al tracker (cambia significato); modo clic: clic = mostra.
2. Statblock custom = solo immagine e mostrata solo da riga del tracker; riga vuota salvabile senza avviso.
3. Nessun dettaglio dei dadi nel fumetto degli statblock; il dettaglio c'è solo nei dadi standard (con half/double).
4. Storico solo testo, non persistente, senza creatura/azione, senza pulsanti.
5. Flat Check mostrato nello storico come `+20 = n` (etichetta fuorviante).
6. Resti di conversione: `null`, `{item|…}`, `@UUID/@Check` nelle descrizioni, Recall Knowledge vuoto (14/60), virgole finali, nomi tecnici di debolezza.
7. Il rango degli incantesimi nella carta tooltip è quello base, non quello preparato.
8. Forme (Change Shape) solo come testo.
9. CA e CD non cliccabili (nessun «tira contro CA»); nessun confronto bersaglio.

## Non provato

- Layout mobile/touch (hover non usabile su touch per costruzione, non verificato).
- Risultato del menu «Add as elite, or weak version» (clic senza menu visibile nei miei test, area A).
- `[` e `]` da tastiera (solo `\` verificato).
- Immagini/link esterni per le creature custom (usato solo `data:`; nessun accesso a siti esterni).
- Ricerca rapida (area D).
- Hover su tutti i tooltip degli oggetti e delle lingue (provati taglia, tratto, incantesimo; oggetti e lingue letti dal DOM).
- Tiro dei dadi nelle tracker row condizioni/persistent damage (area B).
- La sorgente del bonus iniziativa delle creature custom (ipotesi).

I dati di prova stanno solo nel profilo Playwright dello scratchpad (non nel browser integrato); vengono cancellati a fine lavoro.
