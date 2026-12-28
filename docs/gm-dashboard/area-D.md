# Area D: ricerca rapida e cheat sheet — Pathfinder Dashboard

Data: 2026-11-15. Sito: https://pathfinderdashboard.com/ (v2.0). Metodo: Playwright headless (Chromium 1248, playwright-core 1.64.1), profilo pulito nello scratchpad, viewport 1600x900 (D6 anche 1024 e 390). Per sapere cosa provare ho letto anche il codice pubblico (`index.html`, `js/mainvue.js`, l'indice `assets/feats_and_spells_index.json`), ma ogni voce qui sotto è stata provata nel browser salvo dove scritto «non provato». Screenshot in `docs/gm-dashboard/img/area-D/` (`D1-xx`, `D2-xx`, …).

Convenzione: «IT» = nota utile al confronto col nostro pannello GM (il nostro codice non è stato letto). Testi lunghi di regole non riportati: solo struttura ed esempi brevi.

---

## Percorso D1 — Ricerca rapida

### Dove sta e com'è fatta (`D1-00-vuoto.png`)
- Campo `input[type=search]` in basso a destra, sotto la colonna dello statblock (a 1600x900: x≈1082, y≈864, 500x32 px), placeholder «Quick lookup spells, feats, features, actions, conditions, equipment (work in progress)». A destra del campo una piccola «x» (`span.clear-input`, 14x21 px, testo «cancel») svuota il campo.
- Nessun menu, nessun filtro per categoria, nessun pulsante «cerca»: si scrive e basta. Nessuna scorciatoia da tastiera dedicata (le `[` `]` `\` del tracker non portano qui).
- Senza testo non compare nulla sopra il campo.

### Come cerca
- Indice di **18.000 voci** (`assets/feats_and_spells_index.json`, 4,6 MB, caricato all'avvio) cercato con Fuse.js (soglia 0,4, chiave `searchString` = «nome tipo tratti», es. «Fireball spell concentrate fire»). Ogni voce ha un suo file JSON (`assets/quickLookupDatabase/<nome> <tipo>.json`) scaricato al momento della selezione.
- Categorie nell'indice (conteggi veri): talenti (feat) 6856, equipaggiamento 2411, consumabili 1724, incantesimi (spell) 1730, azioni 1432, armi 1021, privilegi (feature) 865, background 540, eredità (heritage) 334, armature 215, munizioni 216, tesori 153, rituali 167, trucchetti (cantrip) 120, scudi 126, zaini 46, condizioni 44. Nell'indice **non c'è il tipo «kit»** (il template lo prevede, non esiste nei dati).
- La ricerca parte a ogni lettera digitata (evento `input`); la «debounce» da 500 ms è creata di nuovo a ogni chiamata, quindi non annulla le precedenti: ogni lettera lancia una ricerca dopo 0,5 s (letto dal codice; osservato: risultato definitivo dopo ~0,6-1 s dall'ultima lettera, singola ricerca ~100 ms).
- Maiuscole/minuscole ignorate (`FIREBALL` = `fireball`). Spazio finale tollerato (`fireball ` → 33 risultati contro 35).
- **Il primo risultato** del ranking viene mostrato per intero; tutti i risultati (primo compreso) sono nella lista «Other Results».
- **Non c'è limite al numero di risultati**: una sola lettera «a» dà 17.691 righe nella lista (render pesante, ~4 s).

### Categorie coperte (provato con esempi)
| Query | Primo risultato | Righe «Other Results» | Note |
|---|---|---|---|
| fireball | Fireball (Spell 3) | 35 | seguono 9 «Necklace of Fireballs I–IX» (equipment) |
| ignition | Ignition (Cantrip 1) | 196 | il trucchetto ha tipo `cantrip` (etichetta «Cantrip 1») |
| anima invocation | Anima Invocation (Modified) (**Ritual 10**) | – | i rituali (167 nell'indice) hanno etichetta propria «Ritual N» (`D2-26-rituale.png`) |
| wizard dedication | Wizard Dedication (Feat 2) | 195 | |
| rage | Rage (Feature 1, barbarian) | 1243 | anche Rage action in 2ª posizione |
| strike | Strike (Action) | 352 | |
| frightened / dying / grabbed | condizione (Condition) | 50 / 478 / 6 | 44 condizioni nell'indice |
| healing potion | Healing Potion (Greater) (Consumable 12) | 37 | ordine: Greater, Lesser, Major, Minor, Moderate (alfabetico, non per livello) |
| longsword / full plate / steel shield | Weapon 0 / Armor 2 / Shield 0 | 16 / 11 / 106 | |
| arrows / gold pieces / backpack | Ammo 0 / Treasure 0 / Backpack 0 | 104 / 4 / 63 | |
| acolyte | Acolyte (Background) | 6 | |
| elixir of life | Elixir of Life (Greater) (Consumable 13) | 22 | |
- Il testo dell'etichetta a destra del titolo è `<tipo> <livello>` con tipo in maiuscoletto («Spell 3», «Feat 2», «Condition», «Action», «Background»); per le voci senza livello (`null`) resta il solo tipo.
- Gli incantesimi e i talenti **non sono distinti da icone o colori**: l'unica distinzione è la parola del tipo. Nessun raggruppamento per categoria nella lista.
- **Ordine di rilevanza strano**: spesso il primo risultato non è quello che ci si aspetta. Esempi: «healing potion» → Greater prima di Lesser/Minor; «heal» → Healer's Toolkit (equipment), non l'incantesimo Heal; «magic missile» → Magical Misfit (background) perché nel Remaster l'incantesimo si chiama Force Barrage (che esiste: 12 risultati); «fiyerbal» → Herbalist (background) e solo secondo Fireball.
- **Solo inglese**: «palla di fuoco» → 0 risultati e pannello assente. IT: niente supporto alla ricerca nella nostra lingua.

### Risultati vuoti e anomalie
- Nessun risultato (`zzzzqqqxxx`, `palla di fuoco`): **non compare nulla**, né un messaggio «nessun risultato», né una lista vuota (il pannello `.lookup` è nascosto se `currentLookup` è nullo). Il campo resta com'è.
- **Bug riprodotto** (`D1-06-ridigita-stessa-query.png`): se si cancella il campo (con la «x», con il clic centrale o con Esc) e si riscrive una ricerca il cui primo risultato è **lo stesso** dell'ultima mostrata (es. `fireball` → cancella → `fireball`, oppure `firebal`), il pannello **non riappare** (0 risultati visibili) finché non si cerca qualcosa di diverso: il sito ricorda l'ultimo percorso caricato (`lastLookupPath`) e non ricarica il dettaglio, ma lo svuotare ha azzerato `currentLookup`. Provato 3 volte (fireball, firebal, rage dopo Esc). Il click su un risultato dell'elenco invece funziona sempre.
- Per sbaglio di battitura: «firebal» (7 lettere giuste) 32 risultati; «fireblal» 35 (Fireball in testa); «irebal» 116 (Fireball primo); «fire ball» 46 (Fireball primo). La tolleranza è buona sul nome ma peggiora con la lunghezza: «fiyerbal» non è sufficiente per il primo posto.
- Spazi soli (`   `) → «Cast a Spell» e altre 146 azioni (nessun filtro sul contenuto vuoto).
- «level 3» → trova per nome/tratti, non per livello (Clever Improviser…): non si cerca per livello né per tratto come filtro.
- «fire evocation» (parole di tratto) → cerca nel testo di searchString (nome, tipo, tratti) ma con risultati poco pertinenti (Divine Evolution…).

### Interazione (`D1-04`, `D1-05`)
- **Clic su una riga di «Other Results»**: carica quella voce nel dettaglio, **scrive il nome nel campo** e rimette il fuoco nel campo; la lista **non si ricalcola** (resta quella della ricerca originale). Se poi si preme Invio o si modifica il campo, la ricerca ricomincia dal testo (che adesso è il nome completo).
- **Invio** nel campo: nessun effetto (non c'è gestore). **Frecce su/giù**: nessun effetto (il cursore resta nel campo, il dettaglio non cambia). **Tab**: il fuoco passa fuori dal campo (sul body), non sui risultati. La lista non è navigabile da tastiera.
- **Clic sulla «x» (cancel)**: svuota il campo e sparisce il pannello; il fuoco va sul body.
- **Esc** nel campo: lo svuota (comportamento nativo del tipo `search`) e il pannello sparisce.
- **Clic centrale** sul campo: svuota (come sopra).
- Nessuna cronologia delle ricerche, nessun «preferiti»; nessun pulsante per aggiungere il risultato all'incontro o ai commenti.
- Il campo non si salva tra le ricariche (nessuna chiave `localStorage`; non verificata una per una, vedi E6).

### Aspetto del pannello (`D1-01-fireball.png`, `D1-07-rage-feature.png`, `D1-08`)
- Pannello ancorato in basso a destra sopra il campo, altezza max `calc(100vh − 400px)` per il dettaglio (scorre dentro, barra sottile), poi una riga divisoria, il titolo «Other Results:» e una lista con altezza max 200 px e bordo, scorrevole. Il pannello può coprire gli statblock sopra di esso; si apre solo quando c'è un risultato.
- Titolo: nome a sinistra (con icone di azione accanto), `tipo livello` a destra; sotto una riga con i tratti come chip rosso scuro con maiuscola iniziale e la **fonte** in corsivo grigio a destra.
- Su un'altezza finestra di 900 px il dettaglio è alto circa 250-300 px per i testi brevi (Fireball) e scorre per quelli lunghi (Summoner Spellcasting: 2176 caratteri).

### Ricerca rapida a 1024 e 390 px (`D1-1024-01`, `D1-390-01`)
- A **1024 px** il campo sta in basso a destra (698,732, 310x31) e il pannello si apre sopra (larghezza ~338 px): usabile.
- A **390 px** (mobile) il campo è un riquadro stretto in basso a destra (99x30 px, «Quick lookup» troncato) e il pannello si apre sopra largo solo **~130 px**: titolo «FireballSpell 3» (nome e tipo incollati e tagliati), tratti tagliati, testo in colonna di 3-4 parole per riga, righe «Other Results» che si accavallano («Fireballspell 3», «Necklaceequipr…»). Non c'è scorrimento orizzontale ma il testo è tagliato: sul telefono la funzione è di fatto inutilizzabile. IT: la nostra ricerca dovrebbe usare una larghezza utile a 390 px.
- L'altezza massima del dettaglio è `calc(100vh − 400px)` (a 390x844 ≈ 444 px, a 1024x768 ≈ 368 px) con scorrimento interno; «Other Results» sempre max 200 px con scorrimento interno. Una lista di 352 risultati («strike») ha altezza scorrevole 16.546 px.

### Percorsi D1 non provati
- Premere Invio con la ricerca ancora in corso; query lunghissime; digitazione molto rapida su dispositivi lenti. La ricerca con lettere accentate o caratteri speciali (`'`, `,`) non provata (solo «half-elf» e «Strike, Breathe, Rend» come risultati visti).

---

## Percorso D2 — Dettaglio di un esempio per categoria

### Struttura comune del dettaglio (tutti i tipi)
Titolo con nome (+ icona azione) e `Tipo livello`; riga tratti (chip rossi, con tooltip) + fonte; blocco specifico dell'equipaggiamento; descrizione HTML. Tutto il resto del JSON (campi `castingTime`, `range`, `area`, `targets`, `save`, `duration`, `cost`, `primaryCheck`, `bulk`, `hp`/`bt`/`hardness` degli oggetti non-scudo) **esiste nei dati ma non è mostrato** (tranne hp/bt/hardness/price/usage per gli oggetti): per Fireball non si vedono gittata (500 feet), area (20 ft burst), tiro salvezza (basic reflex), che invece sono nel JSON. Verificato a schermo (`D2-01-spell.png`: solo titolo, tratti, fonte, testo e potenziamento). IT: nel nostro dettaglio sono utili i campi strutturati (gittata/area/TS/durata).

### Esempi provati (campi visti nel JSON → cosa si vede)
| Categoria | Esempio | Cosa si vede |
|---|---|---|
| Incantesimo | Fireball (`D2-01`) | titolo + icona «2 actions», «Spell 3», tratti Concentrate, fire; fonte «Pathfinder Player Core»; testo con tiro `6d6` cliccabile; linea divisoria; «Heightened (+1) … 2d6» con tiro cliccabile. |
| Trucchetto | Ignition (`D2-03`) | «Cantrip 1», 4 tratti (Attack, concentrate, fire, manipulate), testo con 4 tiri cliccabili e righe «Critical Success/Success» (grassetto), potenziamento. |
| Incantesimo focus | Revel in Retribution | tratti uncommon, concentrate, focus, manipulate, mental; icona 1 azione. |
| Rituale | Anima Invocation (Modified) (`D2-26`) | «Ritual 10», nessun tratto, fonte «Pathfinder #150: Broken Promises», testo con Critical Success/Success… e un tiro `1d10` cliccabile. **Non mostrati**: `primaryCheck` («Occultism (Legendary)»), `secondaryCasters` (4), `secondaryChecks` («Arcana, Religion»), `cost`, `castingTime`, `range`, `duration` (tutti nel JSON). |
| Talento | Wizard Dedication (`D2-06`) | «Feat 2», tratti archetype, dedication, multiclass; testo senza icone. |
| Talento antenato | Halfling Luck | «Feat 1», tratti fortune, halfling; `actions: 0`; nel testo «Frequency once per day» e «Trigger …» in grassetto. |
| Privilegio | Sneak Attack, Rage (`D2-08`) | tipo `feature`, livello di acquisizione, un solo tratto = nome della classe (tooltip: «This indicates abilities from the rogue class»). Sneak Attack ha un tiro `1d6`. |
| Azione | Power Attack, Reactive Strike, Raise a Shield | tipo `action`, **nessun livello**, nessun tratto (chip assenti); icona azione 1/2/3 oppure reazione (`reaction`); i valori sono quelli del bestiario (testo «The monster makes…»). |
| Condizione | Frightened, Dying, Stunned, Drained | tipo `condition`, senza tratti (il campo `traits` è `[null]`, non genera chip), fonte «Pathfinder Player Core», testo base senza tiri. |
| Equipaggiamento | Necklace of Fireballs VII (`D2-15`) | «Equipment 17», tratti invested, magical; riga «Price 9600 gp» e «Usage worn»; testo con 3 tiri e un'icona di azione dentro il testo («Activate [Interact]» come immagine). |
| Arma / Armatura | Longsword, Full Plate | «Weapon 0 / Armor 2», tratti (Versatile-P, Bulwark con tooltip), Price, Usage («held in one hand»); **mancano** Bulk, danno, dado, gruppo, CA, Dex cap, forza (non nei campi mostrati). |
| Scudo | Steel Shield | «HP 20 BT 10 Hardness 5» in riga + **tabella** nel testo (Hardness/HP/BT). Unico caso con `hp`/`bt`/`hardness` diversi da 0. |
| Consumabile | Healing Potion (Greater) | tratti consumable, healing, magical, potion, vitality; prezzo; testo con tiro `6d8+20` e icona azione. |
| Tesoro / Zaino / Munizioni | Gold Pieces, Backpack, Arrows | tesoro: solo titolo, fonte, prezzo (nessun testo); zaino: Price + Usage «wornbackpack» (testo grezzo, non tradotto); munizioni: tratto consumable. |
| Background | Acolyte | tipo `background`, nessun livello/tratti; testo con scelte di attributi e abilità. |
| Eredità | Cliffscale Lizardfolk | tipo `heritage`, nessun livello/tratti. |
| Kit | (nessuna voce nei dati) | il template prevede il tipo «kit» ma l'indice non ne contiene. |

### Dettagli dell'aspetto del testo
- Il testo è HTML dell'originale Foundry: `<p>`, `<strong>`, `<hr>` (linea divisoria), liste e tabelle (solo scudi/tabelle di oggetti), nessun link. Ho cercato `<a ` in tutti gli esempi (0 link). Nessun `@UUID`/`@Check`/`@Damage` residuo nel testo (0 nei campioni).
- **Tiri cliccabili**: ogni formula di dado è uno `<span class="roll" onclick="roll(this)">` (grigio, bordo arrotondato). Il clic tira: un **cerchietto bianco con il totale** (es. 21) compare sopra la formula per ~2,5 s (`D2-27-tiro-cliccato.png`), e il risultato entra nella **Roll History** con ora e formula («13:34 | 6d6 = 21»); i totali non vengono contati in nessun incontro. Il tiro cliccato dal pannello è lo stesso meccanismo degli statblock. Non ci sono tiri d20 con CD (le CD sono testo semplice).
- **Potenziamento** (Heightened): sempre in grassetto, seguito dal testo, con un `<hr>` prima; il tiro del potenziamento è cliccabile ma **tira solo la formula del potenziamento** (`2d6`), non somma al livello base.
- **Tooltip dei tratti**: passando il mouse sul chip si legge la definizione (attributo `title`, dal dizionario `trait_dictionary.json`), es. «Concentrate → An action with this trait requires a degree of mental concentration…»; non esiste per i tratti di classe/ascendenza in tutti i casi (Rogue sì, Fortune sì).
- Nessuna immagine d'oggetto; le icone di azione (1/2/3/reazione/azione libera) provengono dal campo `actions` (talenti, azioni) o `castingTime` (incantesimi) e compaiono accanto al nome (`D2-01`); nel testo possono comparire anche come immagini (`<img src="assets/images/actions/1.png">`).
- Nessun pulsante «aggiungi» o «copia» accanto ai dettagli; nessun link alla fonte; il nome della fonte è solo testo.

### Percorsi D2 non provati
- Il tipo «kit» (nessuna voce nei dati); equipaggiamento con tabelle di livelli; descrizioni con liste lunghe (solo osservate nel JSON); il tooltip dei tratti su ogni tratto possibile (provato solo sugli esempi sopra).

---

## Percorso D3 — Cheat sheet: tabelle numeriche

### Come si apre e com'è fatta la modale (`D3-00-apertura-modale.png`)
- Si apre con l'icona «cheat sheet» (barra icone in alto a destra, `a[title="cheat sheet"]`, href `#cheatsheetmodal`); sotto 500 px sta nel menu a tre puntini come voce testuale «Cheat sheet». A 1600x900 la modale è 1440x720 px (margine 80/90 px) e scorre dentro sé stessa (altezza del contenuto ~29.750 px).
- Struttura: colonna sinistra **indice** (sticky, larghezza ~350 px a 1600) con 15 voci principali + 19 sotto-voci (Basic, Perception, le 16 abilità, poi «Earn Income» di nuovo a livello principale); colonna destra il **contenuto**, tabelle larghe 800 px, tutto in un unico scorrimento. Titoli di sezione `h4` grandi. Nessuna ricerca nel cheat sheet e nessun pulsante di chiusura visibile (si chiude con Esc o clic fuori, vedi D6).
- Sezioni, nell'ordine: DCs by Level, Simple DCs, DC adjustments, Accomplishment XP, Cover, Falling Damage, Terrain, Environmental Damage, Climbing and Demolishing DCs, Force Open DCs, Conditions, Death and Dying, Unconscious, Detecting Creatures, Basic and Skill Actions, Earn Income. Tabelle a righe alternate (grigio chiaro/scuro), intestazione in grassetto.

### Tabelle (valori letti dalla pagina)
| Sezione | Struttura | Contenuto |
|---|---|---|
| **DCs by Level** (`D3-01`) | **2 tabelle affiancate** «Level \| DC» (13 righe l'una) | 0→14, 1→15 … 25→50; il rango degli incantesimi è annotato in riga: «1 (spell lv1)», «3 (spell lv2)», «5 (spell lv3)» … «19 (spell lv10)». Valori standard PF2e (14…50). |
| **Simple DCs** (`D3-02`) | «Rank \| DC», 5 righe | Untrained 10, Trained 15, Expert 20, Master 30, Legendary 40. |
| **DC adjustments** (`D3-03`) | «Difficulty \| Adjustment», 6 righe | Incredibly easy −10, Very easy −5, Easy −2, Hard (uncommon) +2, Very hard (rare) +5, Incredibly hard (unique) +10. |
| **Accomplishment XP** (`D3-04`) | «Accomplishment \| XP Award», 3 righe | Minor 10 XP, Moderate* 30 XP, Major* 80 XP. Gli asterischi **non hanno nota** (nessun testo di spiegazione nella sezione). |
| **Falling Damage** (`D3-06`) | solo testo | oltre 5 piedi: danno contundente pari a metà della distanza; se prendi danno cadi prono; in acqua/superficie morbida calcola come se la caduta fosse 20 piedi più corta. |
| **Environmental Damage** (`D3-08`) | «Category \| Damage», 4 righe | Minor 1d6–2d6, Moderate 4d6–6d6, Major 8d6–12d6, **Massive 16d6–24d6**; gli 8 estremi di dado sono tiri cliccabili (vedi D4). |
| **Climbing and Demolishing** (`D3-09`) | 1 tabella a 3 colonne con **3 sotto-intestazioni** «Door», «Wall», «Portcullis» (colonne «… \| Climb DC \| Hardness, HP (BT)») | Door: Wood 20 «10, 40 (20)», Stone 30 «14, 56 (28)», Reinforced wood 15 «15, 60 (30)», Iron 30 «18, 72 (36)». Wall: Crumbling masonry 15 e Wooden slats 15 (10, 40 (20)), Masonry 20 e Hewn stone 30 (14, 56 (28)), Iron 40 (18, 72 (36)). Portcullis: Wood 10 «10, 40 (20)», Iron 10 «18, 72 (36)». Formato «durezza, PF (soglia di rottura)». |
| **Force Open** (`D3-10`) | «Structure \| Force Open DC», 5 righe | Stuck door or window 15, Exceptionally stuck 20, Lift wooden portcullis 20, Lift iron portcullis 30, Bend metal bars 30. |
| **Earn Income** (`D5-20-earnincome`, ultima sezione) | 7 colonne «Task Level \| DC \| Failed \| Trained \| Expert \| Master \| Legendary», 21 righe | livelli 0-20 più una riga «20 (critical success)» con DC e Failed «—». Esempi: livello 0 DC 14, Failed 1 cp, tutte le altre 5 cp; livello 10 DC 27, Failed 7 sp, 4 gp, 5 gp, 6 gp, 6 gp; livello 20 DC 40, Failed 8 gp, 40/75/150/200 gp; riga critica 50/90/175/300 gp. |

- Tutte le tabelle sono **statiche** (HTML scritto a mano): nessun legame con il livello del gruppo, nessuna evidenziazione, nessun controllo. Valori coerenti con le tabelle ufficiali Remaster (Player Core/GM Core), salvo l'incoerenza qui sotto.
- **Incoerenza interna**: «Massive» è 16d6–24d6 in Environmental Damage ma 18d6–24d6 in Terrain («Hazardous Terrain», D4).

### Percorsi D3 non provati
- Nessuno di rilievo: le tabelle non hanno controlli. (Gli estremi di dado cliccabili sono in D4.)

---

## Percorso D4 — Cheat sheet: regole testuali

Tutte le sezioni sono testo breve in blocchi `<p>`/`<div>` con parole chiave in grassetto (formato «Termine: spiegazione»). Provate: apertura, lettura, tiri cliccabili. Testi lunghi non riportati.

| Sezione | Struttura | Elementi notevoli |
|---|---|---|
| **Cover** (`D3-05`) | breve frase («traccia una linea dal centro dell'attaccante al centro del bersaglio») + 3 voci: Lesser Cover (+1 CA se la linea passa per creature ma non oggetti), Cover (+2 CA, Riflessi contro aree, Furtività per Nascondersi/Muoversi furtivi), Greater Cover (+4) | rimando a «Take Cover (**Core 471**)» = pagina del manuale pre-Remaster. |
| **Terrain** (`D3-07`) | 6 voci: Difficult (+5 ft per quadretto), Greater Difficult (+10 ft), Hazardous (danni per categoria: Minor 1d6–2d6, Moderate 4d6–6d6, Major 8d6–12d6, Massive 18d6–24d6), Narrow Surface, Uneven Ground, Incline | **8 estremi di dado cliccabili** (1d6, 2d6, 4d6, 6d6, 8d6, 12d6, 18d6, 24d6); usa «Flat-footed/Off-guard» (nome vecchio e nuovo insieme). |
| **Conditions** (`D3-11`) | **1 tabella a una colonna** (colspan 5, 54 righe = 27 condizioni × 2): riga «nome» (sfondo grigio) + riga «testo» | 27 condizioni in ordine alfabetico: Blinded, Broken, Clumsy, Confused, Controlled, Dazzled, Deafened, Drained, Encumbered, Enfeebled, Fascinated, Fatigued, Flat-Footed / Off-guard, Fleeing, Frightened, Grabbed, Immobilized, Paralyzed, Persistent Damage, Petrified, Prone, Quickened, Restrained, Sickened, Slowed, Stunned, Stupefied. **Assenti** (hanno sezioni proprie o mancano): Doomed, Dying, Wounded, Unconscious (sezione Death and Dying/Unconscious); Concealed, Hidden, Observed, Undetected, Unnoticed, Invisible (sezione Detecting Creatures); atteggiamenti (Friendly, Helpful, Hostile, Indifferent, Unfriendly); Cursed. Testi riassunti in una o due frasi (non il testo ufficiale). **7 tiri «flat check»** cliccabili. |
| **Death and Dying** (`D3-12`) | 5 paragrafi: Knocked Out, Dying (+ Recovery Checks con lista di 4 gradi con icone svg di critico/successo/fallimento), Wounded, Doomed, Hero points | **1 «flat check»** cliccabile (CD 10 + valore dying; il tiro è un d20 e il sito non confronta con la CD). |
| **Unconscious** (`D3-13`) | 1 paragrafo + lista di 5 modi di svegliarsi (danno senza arrivare a 0, cura, scossone/Interagire, rumore con prova di Percezione, riposo notturno) | nessun tiro. |
| **Detecting Creatures** (`D3-14`) | 5 stati: Observed, Concealed (CD 5 flat), Hidden (CD 11 flat), Undetected, Unnoticed + riga «Invisible» | **3 «flat check»** cliccabili. |

- **Come funzionano i tiri cliccabili del cheat sheet** (provati): «flat check» è un `span.roll` con `onclick="roll(this,'+20')"`; tira un d20 (valori visti 19, 9, 18, 13, 3, 13: nessun +20 aggiunto); il risultato compare in un cerchio bianco sopra la parola per ~2,5 s (`D4-05-flat-check-clic.png`) e **non** evidenzia 1 e 20 naturali (la colorazione nat1/nat20 vale solo per formule «1d20+N» degli statblock); il tiro entra nella Roll History. Gli estremi di dado (Terrain/Environmental Damage) e le formule di Treat Wounds (4d8, 4d8+10…) usano lo stesso `roll(this)` già visto in D2. **Non c'è confronto con la CD**: il sito mostra solo il numero.
- Nessun testo ha tooltip, tranne le abbreviazioni delle tabelle di azioni (D5).
- IT: il cheat sheet è tutto in inglese, riassunto/abbreviato (con «Flat-Footed / Off-guard» misto vecchio/nuovo), ma ha il vantaggio di avere tutto a portata di una finestra e tiri cliccabili sulle CD più usate.

### Percorsi D4 non provati
- Clic su ogni singolo estremo di dado di Terrain/Environmental Damage (contati ma non cliccati uno per uno); testo integrale di ognuna delle 27 condizioni (letti solo i campioni Blinded, Broken, Clumsy, Confused, Fatigued, Persistent Damage, Quickened).

---

## Percorso D5 — Cheat sheet: Basic and Skill Actions

### Struttura (`D3-15-basicactions`, `D5-01…19`, `D5-20-earnincome`)
- **19 tabelle** (`table.striped`): `#basic` (56 righe), `#perception` (8), `#acrobatics` (12), `#arcana` (12), `#athletics` (20), `#crafting` (12), `#deception` (10), `#diplomacy` (8), `#intimidation` (6), `#lore` (6), `#medicine` (12), `#nature` (10), `#occultism` (10), `#performance` (6), `#religion` (10), `#society` (10), `#stealth` (10), `#survival` (10), `#thievery` (10). Larghezza 800 px a 1600.
- Ogni azione = **2 righe**: riga principale a 5 colonne «Nome \| Mode / Duration \| Prof req. \| DC \| Most important trait» e (se presente) una riga di dettaglio a colonna unica (colspan 5) con descrizione sintetica e i gradi di successo con icone (`critical_success.svg` 54, `success.svg` 72, `failure.svg` 37, `critical_failure.svg` 59 occorrenze in tutto il cheat sheet).
- **Mode / Duration** usa abbreviazioni: «C» = Combat (con icona 1/2/3 azioni o reazione), «E» = Exploration (es. «E cont.» = continua, «E 10m.»), «D» = Downtime (es. «D 4d+»). Le abbreviazioni hanno **tooltip** (`<abbr title>`, letti dagli attributi `title`; non provati con il mouse reale): `C` → Combat; `E cont.` → Exploration, Continuous; `E con mod *10m.` → «Exploration, 10 minutes per Constitution modfier» (sic); `D` → Downtime; `Move`/`Manipulate` → «This action can trigger Attacks of Opportunity» (termine pre-Remaster: ora Reactive Strike); `Attack` → «This action increases your Multiple Attack Penalty»; `Secret` → «The GM rolls this check in secret for the player»; per Treat Wounds `E/M/L` → «If you're an Expert/Master/Legendary in Medicine» e `T/E/M/L` per le CD 15/20/30/40 («If you used the Trained DC (15)»…).
- Icone di azione nelle celle: 1 azione (45 occorrenze), 2 (8), 3 (2), reazione (3), libera (2).

### La tabella «Basic» (`D3-15`)
- Due intestazioni nella stessa tabella: «Basic Actions (**no rolls apply**)» e (riga 45) «Basic Actions (**special rolls apply**)».
- «No rolls apply» (21 azioni): Stride/fly/burrow, Crawl, Drop prone, Stand, Leap (tutte «Move»), Raise a shield, Take cover, Avert gaze, Delay, Ready («C / C», Concentrate), Interact, Release (Manipulate), Defend, Hustle («E con mod *10m.»), Scout, Follow the expert («E cont.», Prof req. «E for target»), Repeat a spell, Refocus («E 10m.», Concentrate), Sustain a Spell, Dismiss (magic) (Concentrate), Retrain («D 1week/1month+»).
- «Special rolls apply» (5): Strike (Attack Roll vs AC), Escape (Unarmed attack roll vs Athletics / ?), Grab an edge (Reflex Save vs Climb DC / ?), Aid («? vs DC 20 / ?»), Investigate (rimando a Recall Knowledge, «E cont.»).
- Le righe di dettaglio sono brevissime («Req. prone & speed of at least 10'. Move 5' and stay prone.», «Horizontal: 10' if speed≥15'…»).

### Per abilità (tutte e 19 le tabelle aperte e fotografate)
- **Perception**: Seek («C / E ?», Stealth DC, Secret; 30' cone / 15' burst / 10' square), Sense Motive (Deception DC), Search («E cont.», Stealth DC).
- **Acrobatics**: Balance (Balance DC / ?), Tumble Through (Reflex DC), Arrest a fall (15 / ?), Maneuver in flight (Trained), Squeeze («E ?», Trained).
- **Arcana**: Recall Knowledge (CD «Simple/Level DC + adjustment»), Borrow Arcane spell («E prep.»), Decipher writing (1 min per pagina), Identify Magic (10 min), Learn a Spell (1 h per livello) — tutte «Req. Trained» tranne Recall Knowledge.
- **Athletics** (9 azioni): Climb, Swim, Long jump, High jump (CD 30), Force open (vs AC), Grapple, Shove (Fortitude), Trip (Reflex DC), Disarm (Trained, Reflex DC).
- **Crafting**: Recall Knowledge, Repair («E 10m.»), Identify Alchemy, Craft («D 4d+»), Earn Income.
- **Deception**: Lie, Create a diversion, Feint (Trained), Impersonate («E 10m.+»). **Diplomacy**: Gather Information (E ±2h), Make an Impression (E 1m.+), Request. **Intimidation**: Demoralize (Will DC; −4 se non capiscono; frightened 2), Coerce (E 1m.+).
- **Lore**: Recall Knowledge, Earn Income. **Medicine**: Recall Knowledge, Administer First aid (CD 15 + dying / Bleed Effect DC), Treat Poison, Treat Wounds («E 10m.+», «DC 15 or (optional E:20, M:30, L:40)»), Treat Disease («D 8h.+»). **Nature**: Recall Knowledge, Command an Animal, Identify Magic, Learn a Spell. **Occultism**, **Religion**: Recall Knowledge, Decipher writing, Identify Magic, Learn a Spell. **Performance**: Perform (CD «?»), Earn Income. **Society**: Recall Knowledge, Decipher writing, Create Forgery («D 1d./1w.»), Subsist («D 8h.+»). **Stealth**: Hide, Sneak, Conceal Object, Avoid Notice. **Survival**: Sense Direction, Cover Tracks, Track, Subsist. **Thievery**: Palm an object, Steal, Disable a device, Pick a lock (Lock DC).
- Le CD sono per lo più **testuali** («Perception DC», «Reflex DC», «Simple/Level DC + adjustment», «Spell Level DC + adjustment», «?» quando decide il GM): nessun numero calcolato sul livello del gruppo.
- **Tiri cliccabili** in «Treat Wounds»: `4d8`, `4d8+10`, `4d8+30`, `4d8+50`, `2d8`, `2d8+10`, `2d8+30`, `2d8+50` (8 pillole; 4 occorrenze di «4d8» nel cheat sheet).
- Il testo è un **riassunto abbreviato** non ufficiale con inglese compresso e simboli («/ ?», «±»). Alcune righe si ripetono tra abilità (Earn Income, Decipher writing, Identify Magic, Learn a Spell, Subsist) con campi leggermente diversi (es. Society: «Decipher writing» senza «Simple/Level DC»).

### Earn Income (sezione finale)
- Tabella 7 colonne (vedi D3). Nessun controllo né calcolo dell'abilità del PG: è solo la tabella.

### Percorsi D5 non provati
- Il testo esatto delle righe di dettaglio di tutte le 19 tabelle (letto come struttura e campioni); i tooltip con il mouse reale (solo attributi `title`).

---

## Percorso D6 — Navigazione della modale (1600, 1024, 768, 390 px)

### Apertura e chiusura
- Si apre dall'icona (≥ 500 px) o dalla voce «Cheat sheet» del menu a tre puntini (< 500 px, `D6-390-01-menu.png`); la modale è la stessa a tutte le larghezze.
- **Esc** chiude; il **clic fuori** dalla modale chiude (provato a 1600, 1024, 768); nessun «×» né pulsante «Chiudi».
- L'URL **non** apre la modale: `…/#cheatsheetmodal` e `…/#earnincome` caricati direttamente non la aprono. Dopo un clic sull'indice l'URL **riceve l'hash** (`#conditions`, `#cover`), che resta anche dopo la chiusura. Nessuna memoria dell'ultima sezione vista alla riapertura (riapre in cima).

### Dimensioni e layout
| Larghezza | Modale (x,y,w,h) | Indice sinistro | Indice a «pillole» in cima | Altro |
|---|---|---|---|---|
| 1600x900 | 80,90, 1440x720 | **visibile**, sticky, 353x702 px, 15+19 voci con scorrimento interno | nascosto | tabelle 800 px |
| 1024x768 | 51,77, 922x614 | **visibile**, 223x599 px | nascosto | nessun overflow |
| 768x1024 | 38,102, 691x819 | **nascosto** | **visibile**, titolo «Navigation» + **16 pillole** (solo sezioni principali, senza le singole abilità) | nessun overflow |
| 390x844 (mobile) | 20,84, 351x675 | nascosto | visibile (16 pillole), `D6-390-02-aperta.png` | **overflow orizzontale** (sotto) |
- Il passaggio indice laterale → pillole avviene tra 1024 e 768 (soglia 993 px).
- **A 390 px**: la modale scorre anche in orizzontale perché alcune tabelle non entrano: `#basic` 455 px, la tabella Conditions 422 px, `society` 367, `medicine` 355, `nature` 351 (su ~320 px utili); in `D6-390-04-basicactions.png` la tabella «Basic Actions» è tagliata a destra (colonne DC e tratto fuori schermo). Le due tabelle di «DCs by Level» si impilano in una colonna.

### Navigazione
- **Clic su una voce dell'indice** (1600/1024) o su una pillola (768/390): scorrimento **fluido** (`scroll-behavior: smooth`) fino a portare il titolo in cima alla modale (per Conditions scrollTop 4962 a 1600, 4390 a 1024, 4053 a 768, 5381 a 390).
- **Dopo un clic sull'indice la tastiera scorre l'indice, non il contenuto** (1600 e 1024): dopo un clic su «Cover» PageDown/End muovono lo scroll dell'**indice** (614, 786 px) e il contenuto resta fermo (2245). Aprendo la modale e premendo subito PageDown, ArrowDown, Spazio, End, Home il contenuto scorre (630, 670, 1300, 29029, 0). A 768 (pillole) i tasti scorrono il contenuto. Tab porta il fuoco dentro la modale (indice o «Navigation»).
- **Rotellina**: scorre il contenuto (+800 → 5762 da 4962).
- L'indice **non evidenzia la sezione corrente** (nessun scrollspy); nessun pulsante «torna su»; nessuna ricerca nel cheat sheet.
- I tooltip delle abbreviazioni sono `title` nativi: **non compaiono su touch**.

### Percorsi D6 non provati
- Ordine completo di Tab e screen reader; scorrimento a dito (usati solo `tap`); landscape mobile; zoom del browser; stampa.

---

## Percorsi non provati (riassunto)
- D1: Invio con ricerca in corso, caratteri speciali/accentati nelle query, ricerche molto lunghe, prestazioni su dispositivi lenti.
- D2: tipo «kit» (nessuna voce nel database), tooltip di ogni tratto possibile, oggetti con tabelle di livelli, descrizioni con liste lunghe.
- D3/D4: clic su ogni estremo di dado di Terrain/Environmental Damage; testo integrale di ognuna delle 27 condizioni.
- D5: testo esatto delle righe di dettaglio delle 19 tabelle; tooltip con mouse reale.
- D6: ordine completo di Tab, screen reader, scorrimento a dito, landscape, stampa.
- **Visto solo nel codice, non provato nel browser**: la debounce da 500 ms che non annulla (D1) — il comportamento osservato (risultato dopo ~0,6-1 s) è coerente ma non ho misurato più ricerche sovrapposte; formato dei file JSON per voce (letti con curl, poi confermati dagli esempi del browser).

## Inventario riassuntivo

**Ricerca rapida**
- 18.000 voci, 17 tipi, indice Fuse.js (soglia 0,4), solo inglese; un campo in basso a destra + pannello con il dettaglio del 1° risultato e la lista «Other Results» (nessun limite di righe, fino a ~17.700).
- Nessun filtro per categoria, nessuna tastiera dedicata (frecce/Invio inerti, Tab esce dal campo), nessun messaggio per risultato vuoto, nessuna cronologia.
- **Bug**: dopo aver cancellato il campo, riscrivere una query con lo stesso primo risultato non riapre il pannello.
- Il dettaglio mostra titolo, tipo e livello, icona azione, tratti (con tooltip), fonte, prezzo/uso/PF/BT/durezza degli oggetti e il testo HTML con tiri cliccabili e potenziamenti; **non mostra** gittata, area, TS, durata, bersagli, costo, prove dei rituali, Bulk, danno dell'arma, CA dell'armatura (esistono nei dati).
- Tiri `.roll` cliccabili: totale in cerchio per 2,5 s + riga nella Roll History.
- Mobile 390: il pannello è largo ~130 px e illeggibile.

**Cheat sheet** (16 sezioni)
- Tabelle: DCs by Level (0–25), Simple DCs, DC adjustments, Accomplishment XP, Environmental Damage, Climbing and Demolishing, Force Open, Earn Income (livelli 0–20 + critico).
- Testi: Cover, Falling Damage, Terrain, Death and Dying, Unconscious, Detecting Creatures; Conditions in forma tabellare (27 condizioni).
- Basic and Skill Actions: 19 tabelle (Basic + Perception + 16 abilità + …), ogni azione con modo C/E/D, icone azione, prof, CD testuale, tratto con tooltip, gradi di successo con icone.
- Tiri cliccabili: 8 estremi in Terrain, 8 in Environmental Damage, «flat check» in Conditions (7), Death and Dying (1), Detecting Creatures (3), 8 formule in Treat Wounds.
- Navigazione: indice sticky a sinistra ≥ 993 px, pillole sotto; Esc e clic fuori chiudono; scorrimento fluido; hash nell'URL; nessuna ricerca né scrollspy; mobile con tabelle larghe tagliate.
- **IT (confronto col nostro pannello GM)**: il nostro pannello potrebbe offrire gli stessi riferimenti (CD per livello, CD semplici, danni ambientali, Earn Income) legati al livello del gruppo, con tiri cliccabili e CD confrontata; il sito li dà solo come tabelle statiche in inglese. La ricerca rapida del sito non legge nulla dal tracker (non aggiunge risultati a incontro/commenti).

## Nota sugli screenshot
103 file in `docs/gm-dashboard/img/area-D/`. Nomi D2 con contenuto diverso dall'etichetta (la ricerca rapida ha dato un altro primo risultato): `D2-02-spell2` = Healer's Toolkit (equipment), `D2-11-action-3` = privilegio Rage, `D2-24-heritage` = armatura Half Plate, `D2-25-kit` = talento Operatic Adventurer, `D2-26-rare` = Wall Of Mirrors (incantesimo raro), `D2-26-rituale` = Anima Invocation (Modified). Per D6 a 768 px non ho salvato lo screenshot (solo le misure); a 1024 e 1600 ci sono `D6-<larghezza>-02/03/04`.
