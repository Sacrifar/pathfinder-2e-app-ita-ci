# Creature N2: nomi di Monster Core 1 (tabella da approvare)

Stato: **approvati dall'utente 2026-12-03** (comunicato dal coordinatore: D1 «Ruolo prima», D2-D13 «Sì, tutti», resto della tabella «Sì, in blocco») e **scritti**: `creatures-summon.json` (153 nomi, 1 tipo di drago, 14 qualificatori, 69 Colpi), `creatures-original.json` (96 nomi, 1 Colpo, 17 tratti), `TRAIT_IT` (19 tratti), `docs/GLOSSARIO-IT.md`, una sostituzione in `creatures-bestiary-texts/lotto-1.it.json`. Test nuovo `src/utils/creatureN2.test.ts`. Esito dei controlli in fondo («Dopo l'approvazione»).

Misura sul codice vero (`creatureNameIt`, `strikeNameIt`, `traitNameIt`, `isLeftOriginal`) sulle 492 creature del pacchetto `pathfinder-monster-core`, script di sola lettura nello scratchpad (`n2extract.mjs`, `n2reuse.cjs`). Base: `claude/creature-n2-26e656` = `72bfef5d3`.

| Cosa | Mancanti misurati | Già decisi (voce uguale all'inglese) | **Da approvare qui** |
|---|---|---|---|
| Nomi di creatura (righe) | 285 | 19 (Gorilla, Orca, Wight, Jann, Poltergeist, Redcap, Homunculus, Cacodaemon, Cassisian, Jinkin, Lyrakien, Mitflit, Nosoi, Ort, Pugwampi, Sprigjack, Zoaem, …) | **266 righe = 250 nomi base** (6 draghi cornuti con un solo tipo di drago, 11 bambole e 2 manticore con un nome base e i qualificatori) |
| Qualificatori tra parentesi | 14 | — | **14** (tra cui «Ancient», che manca anche ai 16 draghi già tradotti di MC1: oggi «Drago Adamantino (Ancient)») |
| Colpi | 76 | 6 armi già uguali in `equipment.it.json` (Glaive, Katana, Ranseur, Bola, Tetsubo, Wakizashi) | **70** |
| Tratti | 36 | — | **36** |

Nessun nome base mancante di MC1 compare anche in MC2 (controllato): N3 non si sovrappone. I qualificatori e i Colpi sono tabelle **globali**: le voci nuove valgono anche per MC2 e per le creature fuori tranche con lo stesso nome (voluto: «Ancient» → «Antico» sistema tutti i draghi antichi).

Legenda «Origine»: **già nei testi** = il nome compare così nei testi già tradotti dei lotti (bestiario, evocati, descrizioni: controllato a mano su ogni occorrenza); **dati** = composto da nomi già in tabella (`equipment.it.json`, `translations.ts`, `it.ts`, tratti, Colpi esistenti); **nuova** = proposta di questa sessione; **in originale** = va in `creatures-original.json` (nome proprio di Golarion o nome che l'italiano usa com'è); **uguale** = parola italiana identica all'inglese: voce in `names` con lo stesso valore (come Gorilla e Orca).

## Casi dubbi (con l'opzione consigliata)

| # | Questione | Consiglio | Alternativa |
|---|---|---|---|
| D1 | **Ordine «stirpe + ruolo»** (Dwarf Warrior, Kobold Scout, Orc Veteran, Hobgoblin Soldier… 68 creature, famiglia E sotto) | **ruolo prima, stirpe come aggettivo**: «Guerriero Nano», «Esploratore Coboldo». Coincide con i testi già tradotti («il guerriero coboldo», «l'esploratore coboldo», «un guerriero boggard», «il vampiro stratega») e con «Condottiero Troll», «Conte Vampiro Evasivo» della tabella | stirpe prima, come «Ghoul Soldato», «Scheletro Guerriero», «Fantasma Mago» (tabella) e i retaggi («Androide Guerriero»): allora 4 testi già tradotti vanno corretti. Con il consiglio restano diverse solo quelle voci vecchie della tabella, che non si toccano |
| D2 | **Boggard e Xulgath**: Scout, Swampseer, Warrior; Leader, Skulker, Warrior | tradurre il ruolo, «Boggard»/«Xulgath» restano: «Esploratore Boggard», «Veggente delle Paludi Boggard», «Guerriero Boggard», «Capo Xulgath», «Furtivo Xulgath», «Guerriero Xulgath». Tre testi del bestiario (lotto 1) scrivono «il boggard swampseer»: da allineare a «il veggente delle paludi boggard» nello stesso lotto (3 sostituzioni in `creatures-bestiary-texts/lotto-1.it.json`) | Swampseer in originale come «Boggard Dreadknot» (N1): nessun testo da correggere |
| D3 | **Tratti con lo slug pre-Remaster**: `gnoll` (sui Kholo), `duergar` (sugli Hryngar), `locathah` (sull'Athamaru) | mostrare il nome Remaster: gnoll → «Kholo», duergar → «Hryngar», locathah → «Athamaru» (nomi di stirpe già usati così in `translations.ts`) | lasciare la parola dello slug («Gnoll», «Duergar», «Locathah») in originale |
| D4 | **Tratto `zombie`**: la tabella dei nomi usa «Zombie» (13 creature), le Conoscenze «Zombi» | **«Zombie»**, come i nomi delle creature | «Zombi» |
| D5 | **Tratti `ghost` e `phantom`** (diversi nelle regole) | ghost → «Fantasma» (come «Fantasma Mago»), phantom → «Fantasmatico» | phantom → «Spettrale» |
| D6 | **Gargoyle** | in originale (i testi già tradotti scrivono «gargoyle») | «Doccione» |
| D7 | **Choral** (angelo) | in originale, come gli altri angeli (Balisse, Cassisian, Tabellia) | «Corale» |
| D8 | **Pipefox** | in originale | «Volpe da Pipa» |
| D9 | **Witchwarg** | «Warg Stregato» (Warg resta, come i testi) | in originale |
| D10 | **Qualificatori delle bambole** (`qualifiers`, globali): Gentle e Kind | Gentle → «Gentile», Kind → «Buona» (servono due parole diverse: la guardia dei nomi doppi) | Kind → «Gentile», Gentle → «Mite» |
| D11 | **Megalodon** (nome scientifico) | «Megalodonte», come «Pachicefalosauro» e «Terizinosauro» di N1 | in originale |
| D12 | **Ifrit, Jaathoom, Jabali, Faydhaan** (geni) | in originale (nomi propri; Jann e Janni lo sono già) | — |
| D13 | **Sea Serpent**: «Serpente Marino» è già il Sea Snake della tabella (guardia dei nomi doppi) | «Serpente di Mare» | «Grande Serpente Marino» |

## Famiglie regolari (approvazione in blocco)

### A. Draghi e qualificatori (`dragonKinds`, `qualifiers`)

| Inglese | Proposta | Tipo | Origine | Nota |
|---|---|---|---|---|
| Horned (Dragon) | Cornuto | tipo di drago | già nei testi | «il drago cornuto» (2 testi); rende le 6 righe Horned Dragon (Young/Adult/Ancient, Spellcaster) |
| Ancient | Antico | qualificatore | nuova | rende anche i 16 draghi «(Ancient)» già tradotti di MC1 e quelli di MC2 |
| Quill Tail | Coda di Aculei | qualificatore | nuova | Manticore (Quill Tail); «Quills» = «Aculei» (N1) |
| Scorpion Tail | Coda di Scorpione | qualificatore | nuova | Manticore (Scorpion Tail) |
| Brave | Coraggiosa | qualificatore | nuova | Soulbound Doll (…): femminile, «Bambola» |
| Calm | Calma | qualificatore | nuova |  |
| Careful | Prudente | qualificatore | nuova |  |
| Cruel | Crudele | qualificatore | nuova |  |
| Gentle | Gentile | qualificatore | nuova | D10 |
| Impish | Dispettosa | qualificatore | nuova |  |
| Jolly | Gioviale | qualificatore | nuova |  |
| Kind | Buona | qualificatore | nuova | D10 |
| Rash | Avventata | qualificatore | nuova |  |
| Sassy | Sfacciata | qualificatore | nuova |  |
| Timid | Timida | qualificatore | nuova |  |

Nomi base delle stesse famiglie: **Soulbound Doll** → «Bambola Vincolata all'Anima» (già nei testi: «una bambola vincolata all'anima»; 11 righe), **Manticore** → «Manticora» (già nei testi; 2 righe).

### B. Progenie dei peccati (7, nuova; «progenie» come «Progenie d'Ombra» dei testi)

| Inglese | Proposta |
|---|---|
| Envyspawn | Progenie dell'Invidia |
| Gluttonyspawn | Progenie della Gola |
| Greedspawn | Progenie dell'Avidità |
| Lustspawn | Progenie della Lussuria |
| Pridespawn | Progenie della Superbia |
| Slothspawn | Progenie dell'Accidia |
| Wrathspawn | Progenie dell'Ira |

### C. Megere, oni, linnorm, mannari (16)

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| Cuckoo Hag | Megera Cuculo | nuova | «Megera Notturna» in tabella |
| Iron Hag | Megera di Ferro | nuova |  |
| Sea Hag | Megera del Mare | nuova |  |
| Sweet Hag | Megera Dolce | nuova |  |
| Caldera Oni | Oni della Caldera | nuova | Oni resta (come tratto) |
| Island Oni | Oni delle Isole | nuova |  |
| Mountain Oni | Oni delle Montagne | nuova |  |
| Snow Oni | Oni delle Nevi | nuova |  |
| Crag Linnorm | Linnorm delle Rupi | nuova | Linnorm resta (testi: «linnorm della taiga») |
| Ice Linnorm | Linnorm di Ghiaccio | già nei testi |  |
| Tarn Linnorm | Linnorm dei Laghi Montani | nuova | tarn = laghetto di montagna |
| Tor Linnorm | Linnorm dei Picchi | nuova | tor = altura rocciosa |
| Werebear | Orso Mannaro | dati | `it.ts` «Orso mannaro» (forme di licantropo) |
| Wererat | Ratto Mannaro | dati |  |
| Weretiger | Tigre Mannara | dati |  |
| Werewolf | Lupo Mannaro | dati |  |

### D. Varianti superiori, regine, giganti (nuova salvo nota)

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| Ankhrav Hive Mother | Madre dell'Alveare Ankhrav | nuova | Ankhrav in originale (N1) |
| Dryad Queen | Regina delle Driadi | nuova | «Driade» in tabella |
| Naiad Queen | Regina delle Naiadi | nuova | «Naiade» in tabella |
| Vescavor Queen | Regina Vescavor | nuova | Vescavor nome proprio |
| Vescavor Swarm | Sciame di Vescavor | nuova |  |
| Lamia Matriarch | Lamia Matriarca | nuova |  |
| Great Cyclops | Grande Ciclope | nuova |  |
| Greater Herexen | Herexen Superiore | nuova | Herexen in originale (testi) |
| Greater Shadow | Ombra Superiore | nuova |  |
| Lesser Death | Morte Minore | nuova |  |
| Larval Ofalth | Ofalth Larvale | nuova | Ofalth in originale |
| Winged Chupacabra | Chupacabra Alato | nuova | Chupacabra in originale (testi) |
| Rune Giant | Gigante Runico | già nei testi | «un gigante runico» |
| Giant Eagle | Aquila Gigante | dati | «Aquila» in tabella |
| Giant Hippocampus | Ippocampo Gigante | nuova |  |

### E. Stirpe + ruolo (68; ruolo prima secondo D1; stirpi come in `translations.ts`)

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| Aapoph Serpentfolk | Uomo Serpente Aapoph | nuova | «uomini serpente» nei testi; Aapoph resta |
| Aapoph Granitescale | Aapoph Squamagranito | nuova | varietà di aapoph |
| Zyss Serpentfolk | Uomo Serpente Zyss | nuova |  |
| Aiuvarin Elementalist | Elementalista Aiuvarin | nuova |  |
| Athamaru Hunter | Cacciatore Athamaru | nuova |  |
| Azarketi Crab Catcher | Pescatore di Granchi Azarketi | nuova |  |
| Azarketi Tide Tamer | Domatore di Maree Azarketi | nuova |  |
| Boggard Scout | Esploratore Boggard | nuova | D2 |
| Boggard Swampseer | Veggente delle Paludi Boggard | nuova | D2 |
| Boggard Warrior | Guerriero Boggard | già nei testi | D2 |
| Bugbear Prowler | Predatore Bugbear | nuova |  |
| Bugbear Tormentor | Tormentatore Bugbear | nuova |  |
| Caligni Dancer | Danzatore Caligni | nuova |  |
| Caligni Hunter | Cacciatore Caligni | nuova |  |
| Caligni Skulker | Furtivo Caligni | nuova |  |
| Catfolk Pouncer | Balzatore Felinide | nuova |  |
| Centaur Herbalist | Erborista Centauro | nuova |  |
| Changeling Exile | Esule Cangiante | nuova |  |
| Dero Magister | Magister Dero | nuova | magister = titolo dei dero |
| Dero Stalker | Inseguitore Dero | nuova | stalker = «Inseguitore» come «Ghoul Inseguitore» |
| Dero Strangler | Strangolatore Dero | nuova |  |
| Dhampir Wizard | Mago Dhampir | nuova |  |
| Dromaar Mountaineer | Alpinista Dromaar | nuova |  |
| Duskwalker Ghost Hunter | Cacciatore di Fantasmi Camminatore del Crepuscolo | dati + nuova | stirpe come in `translations.ts` |
| Dwarf Stonecaster | Incantapietre Nano | nuova |  |
| Dwarf Warrior | Guerriero Nano | nuova |  |
| Elf Ranger | Ranger Elfo | nuova |  |
| Gnome Bard | Bardo Gnomo | nuova |  |
| Goblin Commando | Commando Goblin | nuova |  |
| Goblin Pyro | Piromane Goblin | nuova |  |
| Goblin War Chanter | Cantore di Guerra Goblin | nuova |  |
| Goblin Warrior | Guerriero Goblin | nuova |  |
| Halfling Street Watcher | Sentinella di Strada Halfling | nuova |  |
| Halfling Troublemaker | Attaccabrighe Halfling | nuova |  |
| Hobgoblin Archer | Arciere Hobgoblin | nuova |  |
| Hobgoblin General | Generale Hobgoblin | nuova |  |
| Hobgoblin Soldier | Soldato Hobgoblin | nuova |  |
| Hryngar Bombardier | Bombardiere Hryngar | nuova | Hryngar resta (nome di stirpe) |
| Hryngar Sharpshooter | Tiratore Scelto Hryngar | nuova |  |
| Hryngar Taskmaster | Sorvegliante Hryngar | nuova |  |
| Kholo Bonekeeper | Custode delle Ossa Kholo | nuova |  |
| Kholo Hunter | Cacciatore Kholo | nuova |  |
| Kholo Sergeant | Sergente Kholo | nuova |  |
| Kobold Cavern Mage | Mago delle Caverne Coboldo | nuova |  |
| Kobold Scout | Esploratore Coboldo | già nei testi |  |
| Kobold Warrior | Guerriero Coboldo | già nei testi |  |
| Lawbringer Warpriest | Guerriero Sacro Portatore della Legge | dati | Warpriest = «Guerriero Sacro» (dottrine del Chierico), Lawbringer = «Portatore della Legge» (retaggio) |
| Lizardfolk Defender | Difensore Lucertoloide | nuova |  |
| Lizardfolk Scout | Esploratore Lucertoloide | nuova |  |
| Lizardfolk Stargazer | Astrologo Lucertoloide | dati | «Occhi dell'Astrologo» (Stargazer's Eyes, talenti) |
| Merfolk Warrior | Guerriero Marinide | nuova |  |
| Merfolk Wavecaller | Richiamaonde Marinide | nuova |  |
| Minotaur Hunter | Cacciatore Minotauro | nuova |  |
| Orc Commander | Comandante Orco | nuova |  |
| Orc Scrapper | Rissaiolo Orco | nuova |  |
| Orc Veteran | Veterano Orco | nuova |  |
| Pitborn Adept | Adepto Nato nell'Abisso | dati | Pitborn approvato 2026-11-25 |
| Ratfolk Grenadier | Granatiere Rattoide | nuova |  |
| Sedacthy Marauder | Predone Sedacthy | nuova |  |
| Sedacthy Scout | Esploratore Sedacthy | nuova |  |
| Sedacthy Speaker | Oratore Sedacthy | nuova |  |
| Tengu Sneak | Ladruncolo Tengu | nuova |  |
| Umbral Gnome Rockwarden | Custode della Roccia Gnomo Umbrale | nuova | «Gnomo Umbrale» in `translations.ts` |
| Umbral Gnome Scout | Esploratore Gnomo Umbrale | nuova |  |
| Umbral Gnome Warrior | Guerriero Gnomo Umbrale | nuova |  |
| Xulgath Leader | Capo Xulgath | nuova | D2 |
| Xulgath Skulker | Furtivo Xulgath | nuova | D2 |
| Xulgath Warrior | Guerriero Xulgath | nuova | D2 |

## Altre creature tradotte (singole)

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| Basilisk | Basilisco | nuova | (l'unico testo trovato parla del dracolisco) |
| Bone Prophet | Profeta delle Ossa | nuova | uomo serpente |
| Charnel Creation | Creazione del Carnaio | nuova |  |
| Chimera | Chimera | uguale | testi: «la chimera» |
| Clay Effigy | Effigie d'Argilla | nuova |  |
| Cockatrice | Coccatrice | nuova |  |
| Coil Spy | Spia delle Spire | nuova | uomo serpente |
| Cyclops | Ciclope | nuova |  |
| Doldrums Heap | Cumulo della Bonaccia | nuova |  |
| Fey Dragonet | Draghetto Fatato | dati | dragonet = «Draghetto» (tratto, «Draghetto delle Pozze di Marea») |
| Firewyrm | Wyrm di Fuoco | nuova |  |
| Graveknight | Cavaliere Tombale | già nei testi | 3 testi |
| Grim Reaper | Tristo Mietitore | nuova |  |
| Harpy | Arpia | già nei testi |  |
| Hydra | Idra | già nei testi |  |
| Iron Warden | Custode di Ferro | nuova | warden = «custode» come «custodi radianti» nei testi |
| Lamia | Lamia | uguale |  |
| Living Tar | Catrame Vivente | nuova |  |
| Magma Worm | Verme di Magma | nuova | come «Verme di Lava» |
| Medusa | Medusa | uguale | testi: «la medusa» |
| Megalodon | Megalodonte | nuova | D11 |
| Mummy Pharaoh | Mummia Faraone | nuova | come «Mummia Guardiana» |
| Noxious Needler | Iniettore Nocivo | nuova | costrutto alchemico con siringa |
| Norn | Norna | già nei testi |  |
| Pegasus | Pegaso | nuova |  |
| Phantom Beast | Bestia Fantasma | nuova |  |
| Phantom Knight | Cavaliere Fantasma | nuova |  |
| Phoenix | Fenice | nuova |  |
| Sargassum Heap | Cumulo di Sargassi | nuova |  |
| Sea Serpent | Serpente di Mare | nuova | D13 |
| Sewer Ooze | Melma di Fogna | già nei testi |  |
| Shadow | Ombra | già nei testi | 19 testi |
| Shadow Spawn | Progenie d'Ombra | già nei testi |  |
| Shining Child | Fanciullo Splendente | nuova |  |
| Skulltaker | Raccoglitore di Teschi | nuova |  |
| Sphinx | Sfinge | nuova |  |
| Stone Bulwark | Bastione di Pietra | già nei testi | «il bastione» |
| Stone Mauler | Sbranatore di Pietra | nuova | elementale della terra |
| String Slime | Melma Filamentosa | nuova |  |
| Succubus | Succube | già nei testi | 6 testi |
| Tomb Jelly | Gelatina della Tomba | già nei testi |  |
| Vampire Count | Conte Vampiro | dati | «Conte Vampiro Evasivo» in tabella |
| Vampire Mastermind | Vampiro Stratega | già nei testi |  |
| Warsworn | Votato alla Guerra | nuova |  |
| Witchwarg | Warg Stregato | nuova | D9 |

## Creature in originale (`creatures-original.json`, 96)

Nomi propri di Golarion, di creature del folklore o di mostri che i testi già tradotti lasciano così (T = scritto così nei testi). Raggruppati per tipo.

- **Celestiali e monitor**: Aeolaeka, Aesra, Akhana, Balisse, Choral (D7), Gancanagh, Giylea, Kanya, Morrigna, Pleroma, Qarna, Rekhep, Tabellia, Vanth, Yamaraj, Azuretzi, Keketar.
- **Immondi**: Astradaemon, Augnagar, Brimorak (T), Coarti, Cythnigot, Gongorinan, Gylou, Leukodaemon, Nessari, Omox, Phistophilus, Pusk (T), Sarglagon, Seraptis, Shemhazian (T), Thulgant, Treerazer, Venedaemon, Vordine, Vrolikai, Raja-Krodha, Raktavarna.
- **Elementali e geni**: Faydhaan, Ifrit, Jaathoom, Jabali, Phade, Quatoid, Elananx (D12).
- **Aberrazioni e melme**: Bogwid, Globster, Gogiteth, Gosreg, Grikkitog, Grindylow, Grothlut, Irnakurse, Jah-Tohl, Nilith, Ofalth, Quelaunt, Reefclaw (T), Rhu-Chalik, Ugothol (T), Vidileth, Xoarian, Zecui.
- **Bestie e mostri**: Bandersnatch, Barghest (T), Cauthooj, Chupacabra (T), Gargoyle (D6), Kraken, Mukradi, Pipefox (D8), Poracha, Quai Dau To, Quetz Coatl, Shuln (T), Smaranava, Vicharamuni, Warg (T), Yeti.
- **Folletti**: Draxie, Gimmerling, Nuckelavee, Pukwudgie, Twigjack (T), Vilderavn (T).
- **Non morti e spiriti**: Banshee, Dullahan, Dybbuk, Herexen (T), Lich (T).
- **Costrutti, piante, funghi**: Aolaz, Guthallath (T), Paleohemoth, Dezullon, Terotricus.

## Colpi (70)

Rune e armi composte dai nomi di `equipment.it.json` (Frost = «Gelida», Keen = «Affilata», Holy = «Sacro», Returning = «del Ritorno», Wounding = «Ferente»); parti del corpo come la tabella dei Colpi (Jaws = «Fauci», Tendril = «Tentacolo», Quills = «Aculei»). Uno solo in originale.

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| Acid Maw | Fauci Acide | nuova | Mukradi |
| Adamantine Claw | Artiglio d'Adamantio | dati | Shuln |
| Adamantine Fangs | Zanne d'Adamantio | dati |  |
| Alchemical Grenade | Granata Alchemica | nuova |  |
| Animated Weapon | Arma Animata | nuova | Warsworn |
| Baton | Manganello | nuova | Caligni Dancer |
| Binding Contract | Contratto Vincolante | nuova | Phistophilus |
| Black Flame Knife | Coltello della Fiamma Nera | nuova | Vrolikai |
| Bomb | Bomba | nuova |  |
| Bone Javelin | Giavellotto d'Osso | nuova |  |
| Candy Cane Claw | Artiglio di Bastoncino di Zucchero | nuova | Sweet Hag |
| Caustic Blood | Sangue Caustico | nuova |  |
| Corpse | Cadavere | nuova | Zombie Hulk |
| Corpse Wave | Ondata di Cadaveri | nuova |  |
| Crashing Wind | Vento Fragoroso | nuova |  |
| Digestive Spew | Getto Digestivo | nuova |  |
| Dragon Jaws | Fauci di Drago | già nei testi | Chimera |
| Euphoric Spark | Scintilla Euforica | nuova |  |
| Fire Ray | Raggio di Fuoco | nuova |  |
| Flame Maw | Fauci di Fiamma | nuova |  |
| Flame of Justice | Fiamma della Giustizia | nuova | Aesra |
| Flaming Coal | Carbone Ardente | nuova |  |
| Flaming Sword | Spada Fiammeggiante | nuova |  |
| Frost Composite Longbow | Arco Lungo Composito Gelido | dati |  |
| Frost Greatsword | Spadone Gelido | dati |  |
| Goat Horns | Corna di Capra | già nei testi |  |
| Hand | Mano | nuova | Banshee, Lich |
| Hand Crossbow (Serpentfolk Venom) | Balestra a Mano (Veleno di Uomo Serpente) | dati |  |
| Hand Crossbow (Spider Venom) | Balestra a Mano (Veleno di Ragno) | dati |  |
| Hand Of Fate | Mano del Fato | nuova | Norn |
| Holy Lance | Lancia da Cavaliere Sacra | dati | Lance = «Lancia da Cavaliere» |
| Holy Warhammer | Martello da Guerra Sacro | dati |  |
| Hunk Of Meat | Pezzo di Carne | nuova |  |
| Ice Dart | Dardo di Ghiaccio | nuova |  |
| Iron Boot | Stivale di Ferro | già nei testi | «Colpo di stivale» (Redcap) |
| Keen Longsword | Spada Lunga Affilata | dati |  |
| Keen Returning Hatchet | Accetta Affilata del Ritorno | dati |  |
| Keen Scythe | Falce Affilata | dati |  |
| Larval Spit | Sputo di Larve | nuova |  |
| Leachate | Percolato | nuova |  |
| Leaves | Foglie | nuova | Dryad Queen |
| Lion Jaws | Fauci di Leone | già nei testi |  |
| Norn Shears | Cesoie della Norna | nuova |  |
| Offal | Frattaglie | nuova |  |
| Phantom Bow | Arco Fantasma | nuova |  |
| Phantom Horn | Corno Fantasma | nuova |  |
| Phantom Sword | Spada Fantasma | nuova |  |
| Piercing Hymn | Inno Perforante | nuova | Choral |
| Quill | Aculeo | dati | «Quills» = «Aculei» |
| Scrap Ball | Palla di Rottami | nuova |  |
| Shock Maw | Fauci Folgoranti | nuova |  |
| Silver Rapier | Fioretto d'Argento | dati | Rapier = «Fioretto» |
| Slime Ball | Palla di Melma | nuova |  |
| Sludge Tendril | Tentacolo di Fanghiglia | dati |  |
| Snake Fangs | Zanne di Serpente | già nei testi | Medusa |
| Spike | Spuntone | dati | «Spuntone del Pollice» (N1) |
| Spores | Spore | nuova |  |
| Stone Longsword | Spada Lunga di Pietra | dati |  |
| Syringe | Siringa | nuova |  |
| Tail Lash | Sferzata di Coda | nuova |  |
| Taravari | Taravari | in originale | arma vudrana, non in `equipment.it.json` |
| Telekinetic Object | Oggetto Telecinetico | nuova |  |
| Tentacle Arm | Braccio Tentacolare | nuova |  |
| Thunderbolt | Saetta | nuova | «Fulmine» è già Lightning |
| Tongue of Flame | Lingua di Fiamma | nuova |  |
| Touch of Creation | Tocco della Creazione | nuova |  |
| Touch of Destruction | Tocco della Distruzione | nuova |  |
| Water Spout | Tromba d'Acqua | nuova | «Getto d'Acqua» è già Water Jet |
| Web Wrappings | Bende di Ragnatela | nuova |  |
| Wounding Scimitar | Scimitarra Ferente | dati |  |

Già decisi (non in tabella): Glaive, Katana, Ranseur, Bola, Tetsubo, Wakizashi hanno in `equipment.it.json` lo stesso nome italiano.

## Tratti (36)

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| aeon | Eone | già nei testi | «eone» 87 volte |
| aiuvarin | Aiuvarin | in originale | stirpe |
| azarketi | Azarketi | in originale | stirpe |
| bugbear | Bugbear | in originale | stirpe |
| caligni | Caligni | in originale |  |
| couatl | Couatl | in originale |  |
| dero | Dero | in originale |  |
| dhampir | Dhampir | in originale | stirpe |
| dromaar | Dromaar | in originale | stirpe |
| duergar | Hryngar | dati | D3 |
| ethereal | Etereo | già nei testi |  |
| genie | Genio | già nei testi | «Geni» nelle Conoscenze |
| ghost | Fantasma | dati | D5 |
| ghoul | Ghoul | in originale | come il nome in tabella |
| gnoll | Kholo | dati | D3 |
| graveknight | Cavaliere Tombale | già nei testi |  |
| hag | Megera | già nei testi |  |
| locathah | Athamaru | dati | D3 |
| mummy | Mummia | già nei testi |  |
| mutant | Mutante | già nei testi |  |
| oni | Oni | in originale |  |
| phantom | Fantasmatico | nuova | D5 |
| protean | Proteano | nuova | «proteani» in un testo |
| psychopomp | Psicopompo | già nei testi |  |
| qlippoth | Qlippoth | in originale |  |
| rakshasa | Rakshasa | in originale |  |
| sedacthy | Sedacthy | in originale |  |
| serpentfolk | Uomo Serpente | già nei testi |  |
| soulbound | Vincolato all'Anima | già nei testi |  |
| tane | Tane | in originale |  |
| troll | Troll | in originale | come i nomi in tabella |
| vampire | Vampiro | già nei testi |  |
| werecreature | Mannaro | dati | forme di licantropo in `it.ts` |
| wight | Wight | in originale | come il nome in tabella |
| wraith | Wraith | in originale | il nome in tabella è «Wraith» |
| zombie | Zombie | dati | D4 |

## Da fare dopo l'approvazione

1. `creatures-summon.json`: `names` (151 creature tradotte, di cui 3 «uguale», più Soulbound Doll e Manticore come nome base: 153 voci), `dragonKinds` (Horned), `qualifiers` (14), `strikes` (69).
2. `creatures-original.json`: 96 nomi, 1 Colpo (Taravari), 17 tratti (quelli «in originale»).
3. `TRAIT_IT` in `src/utils/traitLabel.ts`: 19 tratti tradotti.
4. Se D2 passa come consigliato: le sostituzioni «boggard swampseer» in `creatures-bestiary-texts/lotto-1.it.json`. **Corretto dopo il controllo**: nei campi `it` ce n'è una sola («Terrifying Croak»); le altre occorrenze stanno nei campi `en`/`creatures`, e il lotto 2 scrive già «il veggente delle paludi boggard» (2 testi).
5. Test (`creatureN2.test.ts` come `creatureN1`), guardie dei nomi (`creatureNames.unique`, `creatureOriginal`), `docs/GLOSSARIO-IT.md`, `npm run test:guardie`, PR in bozza verso `lavoro/migliorie-6`.

## Comandi eseguiti

- `npx vite-node <scratchpad>/n2extract.mjs`: 492 creature MC1, 285 nomi mancanti, 76 Colpi, 36 tratti (prima dei filtri sopra).
- `node <scratchpad>/n2reuse.cjs`: occorrenze dei nomi nei testi già tradotti (42 nomi trovati, letti a mano).
- Nessun test, nessuna modifica ai dati (solo questo report).

## Dopo l'approvazione

### Esito

Fatto. Branch `claude/creature-n2-26e656`, commit del report `e96b77e87`, dati `a08f05127` e questo aggiornamento.

### Comandi eseguiti (con risultato)

- Test dell'area, `maxForks=2`: `creatureN2`, `creatureN1`, `creatureOriginal`, `creatureNames.unique`, `summonLocalization`, `GMAddCreaturePopover` (si aspettava già «Guerriero Goblin»), `creatureSearch`, `traitLabel`, `monsterTextIt`, `glossarioVietati`, `nomiDuplicati`, `SummonPickerModal`, `SummonCard`, `gmCreatureBrowserLogic`, `GMMonsterStatBlock.resaItaliana`, `GMMonsterStatBlock.eliteNamesIt`, `summonPickerLogic.summary`: **verdi**.
- `npx eslint src/utils/traitLabel.ts src/utils/creatureN2.test.ts`: pulito. `npx tsc -b`: 0 errori.
- `npm run test:guardie`: **verde** (principale 63 file, 4.276 test; audit 12 file, 160; isolati 1 file, 2), lanciato a PC libero dopo l'audit del coordinatore.

test:guardie: esito verde.

### Test visti rossi prima del fix

`creatureN2.test.ts` è nato dopo i dati: **non visto rosso**. Lotto di sole tabelle approvate; i casi del test (ordine dei nomi, «Antico» sui draghi già tradotti, qualificatori delle bambole, slug pre-Remaster dei tratti) sono rese che prima del lotto restavano in inglese.

### Checklist

1. Test rosso prima del fix: **no** (sopra). 2. Stringhe in due lingue: **n.a.** (solo tabelle di resa). 3. Nomi inglesi nell'interfaccia italiana: **sì**, ogni creatura di MC1 ha ora una resa italiana o una voce «in originale»; il controllo della copertura è nello script dello scratchpad (`n2check.cjs`, nessuna voce mancante). 4. Slug e `_id`: **n.a.** 5. Livello: **n.a.** 6. Pannello situazionale: **n.a.** 7. Dati calcolati non salvati: **sì**, solo tabelle di resa, la creatura salvata resta in inglese. 8. Desktop e mobile: **n.a.** (stesse funzioni di resa). 9. Doppia applicazione: **n.a.** 10. Il report dice quello che fa il codice: **sì**, conteggi ricontrollati con script; corretto «3 sostituzioni» in 1. 11. Regola dal manuale: **n.a.** 12. Advisor: **sì**, una consultazione prima della tabella; nessuna nuova scelta di design dopo l'approvazione. 13. Estensione ad altri oggetti: **sì**, qualificatori e Colpi sono globali (voluto, scritto sopra). 14. Test di tutta l'area: **sì**, grep dei nomi nei test (elenco sopra). 15. Tutte le strade: **sì**, nomi da `creatureNameIt` (anche la regola «<creatura> Venom» di `abilityNameIt`, che ora rende per esempio «Veleno di Basilisco»), Colpi da `strikeNameIt`, tratti da `traitNameIt`. 16. Collisioni: **sì**, `creatureNames.unique` e `nomiDuplicati` verdi; tre collisioni trovate prima (Sea Serpent, Thunderbolt, Water Spout) e risolte nella tabella approvata.

### Misure CSS

Nessun CSS toccato.

### Da ricontrollare nel browser

Preparazione comune a ogni riga: account GM, server della sessione fissa con login sulla porta **5181** (larghezza 1440; poi la stessa riga a 375). Lingua: aprire `/` (home) e premere in fondo alla pagina il pulsante con il globo finché l'etichetta indica l'italiano (in alternativa `pf2e-language=it` nel localStorage e ricarica). Poi aprire `/gm/monsters` e la linguetta «Archivio creature». La ricerca si scrive nel campo «Cerca» in cima all'archivio (segnaposto «Nome o tratto, es. goblin warrior o dragon -ancient»); la ricerca accetta nomi inglesi e italiani. Il clic sulla riga della creatura apre la sua scheda: nome nel titolo, tratti sotto il titolo, Colpi nella sezione degli attacchi.

- **Stirpe + ruolo.** Cercare `kobold warrior`, aprire la riga. Atteso: nella riga e nel titolo «Guerriero Coboldo»; tratti «Coboldo, Umanoide» (più la taglia).
- **Draghi cornuti e «Antico».** Cercare `horned dragon`. Atteso: sei righe «Drago Cornuto (Giovane)», «Drago Cornuto (Giovane, Incantatore)», «Drago Cornuto (Adulto)», «Drago Cornuto (Adulto, Incantatore)», «Drago Cornuto (Antico)», «Drago Cornuto (Antico, Incantatore)». Poi cercare `adamantine dragon`: la riga Ancient si legge «Drago Adamantino (Antico)» (prima del lotto «(Ancient)»).
- **Bambole.** Cercare `soulbound doll`, aprire la riga «Kind». Atteso: titolo «Bambola Vincolata all'Anima (Buona)», tratto «Vincolato all'Anima»; la riga «Gentle» si legge «Bambola Vincolata all'Anima (Gentile)».
- **Tratto pre-Remaster.** Cercare `kholo hunter`, aprire la riga. Atteso: titolo «Cacciatore Kholo», tra i tratti «Kholo» (non «Gnoll»).
- **Colpi con rune (creatura in originale).** Cercare `dullahan`, aprire la riga. Atteso: titolo «Dullahan»; Colpi «Spada Lunga Affilata» e «Accetta Affilata del Ritorno».

### Non verificato

Suite completa, `test:isolated`, audit `testoIt` e QA nel browser: controlli del coordinatore. Le righe di `testoIt.known.ts` e `lingua-layout-noti.json` non sono state toccate: se qualche nome di MC1 vi compariva in inglese, l'audit potrebbe segnalarle come chiuse.

## Advisor

Una consultazione prima di scrivere: ha fatto controllare i qualificatori («Ancient» mancante, bambole e manticore come nome base), cercare le rese dei Colpi e dei tratti nei testi e in `it.ts` (mannari), e mettere in cima D1-D4 (ordine dei nomi, boggard/xulgath, slug pre-Remaster, «Zombie»).
