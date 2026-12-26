# Creature N3: nomi di Monster Core 2 (tabella da approvare)

Stato: **approvati dall'utente 2026-12-03** (riferito dal coordinatore: Lovecraft «Traduci», casi dubbi «Sì, tutti» con le opzioni consigliate, resto della tabella «Sì, in blocco») e **scritti**: `creatures-summon.json` (135 nomi, 18 qualificatori, 91 Colpi), `creatures-original.json` (131 nomi, 28 tratti), `TRAIT_IT` (3 tratti), `docs/GLOSSARIO-IT.md`, 4 frasi allineate nei testi del bestiario. Test nuovo `src/utils/creatureN3.test.ts`. Esito dei controlli in fondo («Dopo l'approvazione»).

Misura sul codice vero (`creatureNameIt`, `strikeNameIt`, `traitNameIt`, `isLeftOriginal`) sulle 445 creature del pacchetto `pathfinder-monster-core-2`, script di sola lettura nello scratchpad (`n3extract.mjs`, `n3qual.cjs`, `n3reuse.cjs`, `n3words.cjs`, `n3check.cjs`, adattati da quelli di N2). Base: `claude/creature-n3` = `f1e854762` (branch di N2, quindi con i suoi nomi).

| Cosa | Mancanti misurati | Già decisi | **Da approvare qui** |
|---|---|---|---|
| Nomi di creatura (righe) | 299 | 15 con voce uguale all'inglese (Brownie, Doru, Esipil, Festrog, Fuath, Golem, Grimple, Haniver, Kelpie, Leprechaun, Mimic, Myceloid, Nixie, Ostovite, Silvanshee); 17 «Shade (…)» e «Soulrider (Monitor)» hanno già il nome base e chiedono solo il qualificatore | **266 nomi**: 135 tradotti (di cui 1 «uguale», Mandragora), 131 in originale |
| Qualificatori tra parentesi | 18 (17 piani degli Shade + Monitor, che serve anche a «Spawning Soulrider (Monitor)», oggi «Soulrider Proliferante (Monitor)») | — | **18** |
| Colpi | 97 | 6 armi con lo stesso nome in `equipment.it.json` (Kukri, Shuriken, Khopesh, Khakkhara, Kama, Ranseur) | **91** |
| Tratti | 31 | — | **31** (3 tradotti, 28 in originale) |

Nessun nome di MC2 coincide con uno di N1 o N2 (le voci di quei lotti risultano già tradotte dall'estrazione). Qualificatori e Colpi sono tabelle **globali**: valgono anche per le creature di altri pacchetti con lo stesso nome.

Legenda «Origine»: **testi** = il nome compare così nei testi già tradotti (bestiario, evocati, descrizioni: ogni occorrenza letta); **dati** = composto da nomi già in tabella o nelle altre tabelle dell'app (`translations.ts`, `equipment.it.json`, `it.ts`, tratti, Colpi, titoli «Incarnazione Planare - …»); **nuova** = proposta di questa sessione; **in originale** = va in `creatures-original.json`; **uguale** = parola italiana identica all'inglese, voce in `names` con lo stesso valore.

## Casi dubbi (con l'opzione consigliata)

| # | Questione | Consiglio | Alternativa |
|---|---|---|---|
| D1 | **Deep One** (3: Deep One, Deep One Elder, Deep One Hybrid; creature di Lovecraft) | «Abitatore del Profondo», «Abitatore del Profondo Anziano», «Ibrido degli Abitatori del Profondo» (la resa delle traduzioni italiane di Lovecraft; Elder = «Anziano» come «Tsunami Elementale Anziano») | in originale «Deep One» (nessun testo tradotto lo usa ancora) |
| D2 | **Nightgaunt** (Lovecraft) | «Magro Notturno» (la resa delle traduzioni di Lovecraft) | in originale |
| D3 | **Mist Stalker**: N2 ha fissato Stalker = «Inseguitore» (Inseguitore Dero, Ghoul Inseguitore), 2 testi del bestiario scrivono «lo stalker della foschia» | «Inseguitore della Foschia» e le 2 frasi allineate («l'inseguitore della foschia») | «Stalker della Foschia», come i testi, senza sostituzioni |
| D4 | **Shambler Troop** (truppa di zombie): «Shambler» in tabella è la creatura vegetale, «Zombie Shambler» = «Zombie Barcollante»; i 2 testi si contraddicono («la truppa di shambler», «una truppa di barcollanti») | «Truppa di Barcollanti» e 1 frase allineata («la truppa di barcollanti») | «Truppa di Shambler» e l'altra frase allineata |
| D5 | **Winter Hag**: i 2 testi scrivono «megera dell'inverno» e «megera invernale» | «Megera dell'Inverno» (come «Megera del Mare») e 1 frase allineata | «Megera Invernale» (come «Megera Notturna») e l'altra frase allineata |
| D6 | **Outer Rifts** (qualificatore di «Shade (Outer Rifts)»): `feats.it.json` scrive 2 volte «Fratture Esterne» e 1 volta «Spaccature Esterne»; il titolo «Incarnazione Planare - Abyss» per le stesse larve dice «Abisso», ma il nome inglese qui è un altro | «Fratture Esterne» (la forma più usata) | «Spaccature Esterne» |
| D7 | **Velstrac con titoli latini o inglesi**: Eremite, Evangelist, Interlocutor, Ostiarius, Sacristan | tradurli come l'Augur già in tabella («Augure»): «Eremita», «Evangelista», «Interlocutore», «Ostiario», «Sagrestano» | in originale |
| D8 | **Jotunborn Sage**: N2 (D1) mette il ruolo prima («Guerriero Nano»); il glossario (riga «DA RIVEDERE») scrive i retaggi al contrario («Nato dai Jotun Saggio») | «Saggio Nato dai Jotun», come le altre creature stirpe + ruolo | «Nato dai Jotun Saggio», come il retaggio |
| D9 | **Lampad** (ninfa delle caverne; in tabella Naiad = «Naiade», Dryad = «Driade») | «Lampade», «Regina delle Lampadi» (la forma italiana del mito) | in originale «Lampad» (evita l'omonimia con la lampada) |
| D10 | **Hekatonkheires Titan** | «Titano Ecatonchiro» (gli Ecatonchiri del mito) | «Titano Hekatonkheires» |
| D11 | **Topiary** (3: Hippopotamus, Hound, Tiger Topiary) | aggettivo: «Ippopotamo Topiario», «Segugio Topiario», «Tigre Topiaria» | «Topiaria a forma di Ippopotamo» ecc. (più lunghi) |
| D12 | **Piggy Clod** (Colpo del Gigante di Cenere: palla di ferraglia che esplode, così la descrizione) | «Grumo di Ferraglia» («Scrap Ball» = «Palla di Rottami» è già usato) | in originale |
| D13 | **Raggi**: in tabella Eye Ray = «Raggio Oculare», Sun Beam = «Raggio di Sole»; MC2 porta Eye Beam, Energy Beam, Energy Ray, Radiant Beam | Eye Beam = «Fascio Oculare», Energy Beam = «Raggio di Energia», Energy Ray = «Raggio Energetico», Radiant Beam = «Raggio Radiante» (nomi tutti diversi: guardia dei doppioni) | Beam sempre «Fascio» (Fascio di Energia, Fascio Radiante) |
| D14 | **Brainchild**: i 2 testi tradotti lo lasciano così («un brainchild») | in originale, come i testi | «Figlio della Mente» e 2 frasi allineate |
| D15 | **Aphorite e Ganzi** (stirpi nefilim, assenti da `translations.ts`) | in originale: «Tiratore Scelto Aphorite», «Artista Marziale Ganzi» | Aphorite = «Aforita» |
| D16 | **Poppet**: la stirpe è già «Bambola» (`translations.ts`), accanto a Soulbound Doll = «Bambola Vincolata all'Anima» (N2) | «Inserviente Bambola», «Mago Bambola» (nomi diversi, nessun doppione) | — |

## Famiglie regolari (approvazione in blocco)

### A. Qualificatori (18, `qualifiers`)

Tutti dai titoli «Incarnazione Planare - …» già tradotti (i talenti dell'Animista con gli stessi piani) e dalla tabella delle Conoscenze degli Shade in `translations.ts`, che lasciano uguali Abaddon, Axis, Dead Vault, Maelstrom e Nirvana.

| Inglese | Proposta | Tipo | Origine | Nota |
|---|---|---|---|---|
| Abaddon | Abaddon | qualificatore | uguale | Shade (Abaddon) |
| Astral Plane | Piano Astrale | qualificatore | dati |  |
| Axis | Axis | qualificatore | uguale | come «Incarnazione Planare - Axis» |
| Creation's Forge | Fucina della Creazione | qualificatore | dati | i titoli e le Conoscenze dicono «Fucina» |
| Dead Vault | Dead Vault | qualificatore | uguale |  |
| Dreamlands | Terre dei Sogni | qualificatore | dati |  |
| Ethereal Plane | Piano Etereo | qualificatore | dati |  |
| Maelstrom | Maelstrom | qualificatore | uguale |  |
| Nirvana | Nirvana | qualificatore | uguale |  |
| Outer Rifts | Fratture Esterne | qualificatore | dati | D6 |
| Plane of Air | Piano dell'Aria | qualificatore | dati |  |
| Plane of Earth | Piano della Terra | qualificatore | dati |  |
| Plane of Fire | Piano del Fuoco | qualificatore | dati |  |
| Plane of Metal | Piano del Metallo | qualificatore | dati |  |
| Plane of Water | Piano dell'Acqua | qualificatore | dati |  |
| Plane of Wood | Piano del Legno | qualificatore | dati |  |
| Universe | Universo | qualificatore | dati |  |
| Monitor | Monitor | qualificatore | dati | tratto «Monitor» (`traitLabel.ts`); rende anche «Soulrider Proliferante (Monitor)» |

### B. Stirpe o tipo + ruolo (44; ruolo prima, regola D1 di N2; stirpi come in `translations.ts`)

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| Aphorite Sharpshooter | Tiratore Scelto Aphorite | dati | D15; Sharpshooter come «Tiratore Scelto Hryngar» |
| Caligni Caller | Invocatore Caligni | nuova | invoca i Dimenticati |
| Caligni Vanguard | Avanguardia Caligni | nuova |  |
| Dragonblood Occultist | Occultista Sangue di Drago | dati | stirpe «Sangue di Drago» |
| Fetchling Scout | Esploratore Fetchling | testi | «l'esploratore fetchling» |
| Ganzi Martial Artist | Artista Marziale Ganzi | nuova | D15 |
| Girtablilu Seer | Veggente Girtablilu | nuova |  |
| Girtablilu Sentry | Sentinella Girtablilu | nuova |  |
| Graveknight Captain | Capitano Cavaliere Tombale | dati | come «Capitano Scheletro» |
| Graveknight Champion | Campione Cavaliere Tombale | dati |  |
| Graveknight Warmaster | Maestro di Guerra Cavaliere Tombale | nuova |  |
| Grioth Cultist | Cultista Grioth | nuova |  |
| Grioth Scout | Esploratore Grioth | nuova |  |
| Jotunborn Sage | Saggio Nato dai Jotun | dati | D8 |
| Kitsune Trickster | Imbroglione Kitsune | dati | Trickster = «Imbroglione» (Imbroglione Magico) |
| Maftet Guardian | Guardiano Maftet | nuova |  |
| Morlock Tinkerer | Armeggiatore Morlock | nuova |  |
| Munavri Spellblade | Spadaccino Arcano Munavri | nuova |  |
| Naari Pyrochemist | Pirochimico Naari | nuova |  |
| Nagaji Soldier | Soldato Nagaji | dati |  |
| Nosferatu Malefactor | Malfattore Nosferatu | nuova |  |
| Nosferatu Overlord | Signore Supremo Nosferatu | nuova |  |
| Nosferatu Thrall | Schiavo Nosferatu | dati | Thrall = «Schiavo» (Schiavo Muschiato Giallo) |
| Oread Guard | Guardia Oread | dati |  |
| Owb Prophet | Profeta Owb | nuova | Owb in originale |
| Ozthoom Shadow Double | Doppio d'Ombra Ozthoom | nuova | Ozthoom in originale |
| Poppet Attendant | Inserviente Bambola | dati | D16 |
| Poppet Mage | Mago Bambola | dati | D16 |
| Samsaran Anchorite | Anacoreta Samsarano | dati |  |
| Strix Aerialist | Acrobata Aereo Strix | nuova |  |
| Strix Kinmate | Consanguineo Strix | nuova |  |
| Suli Dune Dancer | Danzatore delle Dune Suli | nuova | Dancer come «Danzatore Caligni» |
| Sylph Sneak | Ladruncolo Silfo | dati | Sneak = «Ladruncolo» (Ladruncolo Tengu), Sylph = «Silfo» |
| Tanuki Village Hero | Eroe del Villaggio Tanuki | nuova |  |
| Tripkee Rain-Caller | Richiamapioggia Tripkee | dati | come «Richiamaonde Marinide» |
| Tripkee Scout | Esploratore Tripkee | dati |  |
| Undine Hydromancer | Idromante Ondina | dati | Undine = «Ondina» |
| Urdefhan Tormentor | Tormentatore Urdefhan | dati | come «Tormentatore Bugbear» |
| Urdefhan Warrior | Guerriero Urdefhan | dati |  |
| Vanara Disciple | Discepolo Vanara | nuova |  |
| Vishkanya Infiltrator | Infiltrato Vishkanya | nuova |  |
| Wayang Whisperblade | Lama Sussurrante Wayang | nuova |  |
| Wyrwood Sneak | Ladruncolo Wyrwood | dati |  |
| Champion Automaton | Automa Campione | dati | Automaton = «Automa» |

### C. Famiglie di MC2 (34)

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| Blood Hag | Megera del Sangue | dati | Hag = Megera X (N2) |
| Moon Hag | Megera della Luna | dati |  |
| Storm Hag | Megera della Tempesta | dati |  |
| Winter Hag | Megera dell'Inverno | testi | D5 |
| Danava Titan | Titano Danava | dati | Titan = «Titano» (Titano Scheletrico) |
| Elysian Titan | Titano Elisio | dati | Elysium = «Elisio» |
| Hekatonkheires Titan | Titano Ecatonchiro | nuova | D10 |
| Thanatotic Titan | Titano Tanatotico | nuova |  |
| Clockwork Dragon | Drago a Orologeria | dati | Clockwork X = «X a Orologeria» (oggetti) |
| Clockwork Mage | Mago a Orologeria | dati |  |
| Clockwork Soldier | Soldato a Orologeria | dati |  |
| Clockwork Spy | Spia a Orologeria | dati |  |
| Stalker Automaton | Automa Inseguitore | dati | Stalker = «Inseguitore» |
| Hippopotamus Topiary | Ippopotamo Topiario | nuova | D11 |
| Hound Topiary | Segugio Topiario | nuova | D11 |
| Tiger Topiary | Tigre Topiaria | nuova | D11 |
| Hesperid | Esperide | nuova | ninfa del tramonto |
| Hesperid Queen | Regina delle Esperidi | nuova | come «Regina delle Naiadi» |
| Lampad | Lampade | nuova | D9 |
| Lampad Queen | Regina delle Lampadi | nuova | D9 |
| Eremite | Eremita | nuova | D7 |
| Evangelist | Evangelista | nuova | D7 |
| Interlocutor | Interlocutore | nuova | D7 |
| Ostiarius | Ostiario | nuova | D7 |
| Sacristan | Sagrestano | nuova | D7 |
| Deep One | Abitatore del Profondo | nuova | D1 |
| Deep One Elder | Abitatore del Profondo Anziano | nuova | D1 |
| Deep One Hybrid | Ibrido degli Abitatori del Profondo | nuova | D1 |
| Stone Lion | Leone di Pietra | dati |  |
| Stone Lion Cub | Cucciolo di Leone di Pietra | nuova |  |
| Amoeba Swarm | Sciame di Amebe | dati | Swarm = «Sciame di X» |
| Giant Amoeba | Ameba Gigante | dati |  |
| Gutter Ooze | Melma di Grondaia | dati | come «Melma di Fogna» |
| Verdurous Ooze | Melma Verdeggiante | nuova |  |

## Altre creature tradotte (singole, 57)

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| Adamant Sentinel | Sentinella d'Adamantio | dati | Adamantine = «d'Adamantio» |
| Ambush Copse | Boschetto dell'Agguato | nuova | elementale del legno |
| Anguished Flame | Fiamma Angosciata | nuova |  |
| Animate Dream | Sogno Animato | testi | 2 testi |
| Assault Alloy | Lega d'Assalto | nuova | elementale del metallo |
| Attic Whisperer | Sussurratore della Soffitta | nuova |  |
| Beetle Carapace | Carapace di Scarabeo | nuova |  |
| Blizzardborn | Nato dalla Bufera | nuova | -born = «Nato da» (Nato dai Jotun) |
| Blood Painter | Pittore di Sangue | nuova |  |
| Carbuncle | Carbonchio | nuova | la creatura del mito |
| Carnivorous Blob | Massa Carnivora | nuova |  |
| Catoblepas | Catoblepa | nuova | forma italiana del mito |
| Cunning Fox | Volpe Scaltra | nuova | guida spirituale |
| Destiny Tempest | Tempesta del Destino | nuova |  |
| Dig-Widget | Congegno Scavatore | nuova |  |
| Divine Warden of Pharasma | Custode Divino di Pharasma | dati | Warden = «Custode» (Custode di Ferro) |
| Drainberry Bush | Cespuglio delle Bacche Prosciuganti | nuova |  |
| Ether Spider | Ragno Etereo | dati | come «Spiritello Etereo» |
| Feathered Bear | Orso Piumato | nuova | guida spirituale |
| Filth Fire | Fuoco del Sudiciume | nuova |  |
| Ghostly Mob | Folla Spettrale | dati | Mob = «Folla» (Folla di Leshy), Ghostly = «Spettrale» |
| Gobmob Snake | Serpente Gobmob | nuova | gioco di parole goblin + mob, resta |
| Green Man | Uomo Verde | nuova |  |
| Grisantian Lion | Leone Grisantiano | nuova |  |
| Hellbound Attorney | Avvocato Votato all'Inferno | nuova | -sworn/-bound come «Votato alla Guerra» |
| Hound of Tindalos | Segugio di Tindalos | testi | 2 testi; Tindalos resta (glossario) |
| Iceberg Clam | Vongola Iceberg | nuova |  |
| Icewyrm | Wyrm di Ghiaccio | dati | come «Wyrm di Fuoco» |
| Icicle Snake | Serpente Ghiacciolo | dati | Icicle = «Ghiacciolo» |
| Jotund Troll | Troll Jotund | nuova |  |
| Lovelorn | Cuorinfranto | nuova | non morto a forma di cuore |
| Mandragora | Mandragora | uguale | 2 testi |
| Melody on the Wind | Melodia nel Vento | nuova |  |
| Mist Stalker | Inseguitore della Foschia | nuova | D3 |
| Nightgaunt | Magro Notturno | nuova | D2 |
| Radiant Warden | Custode Radiante | testi | «custodi radianti» |
| Ravener Husk | Guscio di Ravener | dati | Husk = «Guscio»; Ravener resta (testi) |
| Sand Sentry | Sentinella di Sabbia | nuova |  |
| Shambler Troop | Truppa di Barcollanti | testi | D4 |
| Skittering Slayer | Sterminatore Brulicante | nuova | sciame |
| Skull Peeler | Scuoiacrani | nuova |  |
| Slithering Pit | Fossa Strisciante | nuova |  |
| Smoke Creeper | Strisciante di Fumo | nuova |  |
| Spark Moth | Falena Scintilla | dati | come «Troll Scintilla» |
| Spiral Centurion | Centurione a Spirale | nuova |  |
| Striding Fire | Fuoco Incedente | nuova |  |
| Swordkeeper | Custode delle Spade | nuova |  |
| Terra Carver | Scultore della Terra | nuova |  |
| Thousand Thieves | Mille Ladri | nuova |  |
| Totum Font | Fonte del Tutto | nuova | nato dai sei elementi |
| Trollhound | Segugio dei Troll | testi | 1 testo |
| Two-Headed Troll | Troll a Due Teste | nuova |  |
| Unrisen | Non Risorto | testi | «un non risorto» |
| Valkyrie | Valchiria | testi | 4 testi, «Carica della Valchiria» |
| War Wraith | Wraith della Guerra | nuova | Wraith resta |
| Water Orm | Orm delle Acque | nuova |  |
| Worm Prophet | Profeta dei Vermi | nuova |  |

## Creature in originale (`creatures-original.json`, 131)

Nomi propri di Golarion, nomi di creature del folklore o di mostri che l'italiano usa così (T = scritto così nei testi già tradotti). Raggruppati per tipo.

- **Celestiali e monitor**: Bythos, Catrina, Draconal, Einherji (T), Eseneth, Esobok, Exscinder, Garuda, Gnokesh, Imentesh, Izfiitar, Kadamel, Kuribu, Naunet, Ninkonda, Okenevem, Procyal, Raelis, Shoki, Sramana, Tennin, Theletos, Venator, Veranallia (T), Vigilia, Vulpinal, Yamah, Zhuraita, Akizendri.
- **Immondi**: Abrikandilu, Aghash (T), Ayngavhaul, Bikkhasura, Deimavigga, Ferrugon, Garadasura, Hārakasura, Katpaskir, Kimenhul, Kithangian (T), Lacridaemon, Levaloch (T), Meladaemon, Nucol, Obcisidaemon, Pairaka (T), Pakalchi, Phasmadaemon, Sepid, Shokasura, Sordesdaemon, Thanadaemon, Urglid, Vermlek, Vloriak, Wihsaak (T), Ximtal, Zebub (T).
- **Aberrazioni, melme e mostri del Vuoto**: Aqudel, Argorth, Atrixyl, Baomal, D'ziriak, Dibrasgorth, Divoynik, Doprillu, Gug, Hadrinnex, Hyakume, Incutilis, Irlgaunt, Mi-Go, Narrik, Nymolus, Penanggalan, Praskith, Sceaduinar, Shoggoth, Shriezyx, Sumbreiva, Vaspercham.
- **Non morti e ombre**: Draugr, Nasurgeth, Owb, Shae, Skaveling, Sykever, Totenmaske, Tzitzimitl, Urveth, Vanyver, Ravener (T), Brainchild (D14).
- **Folletti e spiriti**: Bodach, Domovoi, Dvorovoi, Grodair, Kodama, Larabay, Marrmora, Millindemalion, Ovinnik, Ozthoom, Rusalka, Sakugami, Shikigami, Stygira, Betobeto-San, Zuishin.
- **Umanoidi, giganti e bestie**: Adlet, Ahuizotl, Aigamuxa, Berberoka, Calikang, Dweomercat, Hodag (T), Jorogumo (T), Jyoti, Kappa, Mix Coatl, Mobogo, Munsahir, Sabosan, Sorvuth-Ka, Tatzlwyrm, Tikbalang, Tupilaq, Volnagur, Wemmuth, Witchwyrd, Xiuh Coatl.

## Colpi (91)

Rune e armi dai nomi di `equipment.it.json` (Holy = «Sacro», Flaming = «Infuocata» sulle armi con la runa, Ghost Touch = «Tocco Spettrale», Lesser Alchemist's Fire come l'oggetto); le parti del corpo e le armi naturali come la tabella dei Colpi (Jaws = «Fauci», Tendril = «Tentacolo», Flaming Sword naturale = «Spada Fiammeggiante»). Kukri, Shuriken, Khopesh, Khakkhara, Kama e Ranseur restano come in `equipment.it.json`.

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| Adamantine Jaws | Fauci d'Adamantio | dati | Drago a Orologeria |
| Barbed Chain | Catena Uncinata | dati | Barbed = «Uncinata» |
| Befuddling Gaze | Sguardo Confondente | nuova |  |
| Benthic Wave | Onda Bentonica | dati | come «Verme Bentonico» |
| Binding Chains | Catene Vincolanti | dati |  |
| Blazing Sigil | Sigillo Ardente | nuova |  |
| Body Strike | Colpo di Corpo | nuova | il Doprillu usa la creatura afferrata come arma |
| Bone | Osso | nuova | Titano Scheletrico |
| Bony Hand | Mano Ossuta | nuova |  |
| Burning Cold | Freddo Ustionante | nuova | danno da freddo |
| Caber | Tronco da Lancio | nuova | tronco scagliato (Boschetto dell'Agguato); «Tronco» è già Log |
| Cinder | Tizzone | nuova | Shade del Piano del Fuoco |
| Cirrus | Cirro | nuova |  |
| Corkscrew | Cavatappi | nuova |  |
| Crystallized Blood | Sangue Cristallizzato | nuova |  |
| Current | Corrente | nuova |  |
| Cutting Gale | Burrasca Tagliente | nuova |  |
| Drill | Trivella | nuova |  |
| Echoblade | Lama dell'Eco | nuova |  |
| Elegant Cane | Bastone da Passeggio Elegante | dati | Cane = «Bastone da Passeggio» |
| Empty Weapon | Arma Vuota | nuova |  |
| Energy Beam | Raggio di Energia | nuova | D13 |
| Energy Ray | Raggio Energetico | nuova | D13 |
| Enraged Home (Bludgeoning) | Casa Infuriata (Contundente) | nuova | Domovoi |
| Enraged Home (Piercing) | Casa Infuriata (Perforante) | nuova |  |
| Enraged Home (Slashing) | Casa Infuriata (Tagliente) | nuova |  |
| Entrails | Interiora | nuova | «Viscere» è già Guts |
| Eye Beam | Fascio Oculare | nuova | D13 |
| Felt Shears | Cesoie di Feltro | dati | Shears = «Cesoie» |
| Firebolt | Dardo di Fuoco | dati | come «Dardo di Tempesta» |
| Flaming Ghost Touch Longspear | Lancia Lunga Infuocata del Tocco Spettrale | dati |  |
| Flaming Wing | Ala Fiammeggiante | dati | arma naturale, come «Spada Fiammeggiante» |
| Forehead | Fronte | nuova | Teschio Fiammeggiante |
| Foxfire | Fuoco di Volpe | nuova | kitsune |
| Freezing Wave | Onda Gelida | nuova |  |
| Glowing Touch | Tocco Luminoso | nuova |  |
| Gory Tendril | Tentacolo Sanguinolento | dati |  |
| Holy Composite Longbow | Arco Lungo Composito Sacro | dati |  |
| Holy Katana | Katana Sacra | dati |  |
| Humbling Word | Parola Umiliante | dati | come «Tocco Umiliante» |
| Hurled Debris | Detriti Scagliati | dati |  |
| Ice Claw | Artiglio di Ghiaccio | dati |  |
| Ice Staff | Bastone di Ghiaccio | dati |  |
| Illusory Weapon | Arma Illusoria | nuova |  |
| Iron Feather | Piuma di Ferro | nuova |  |
| Lance Arm | Braccio Lancia | nuova |  |
| Lesser Alchemist's Fire | Fuoco dell'Alchimista Inferiore | dati |  |
| Light Wisp | Wisp di Luce | dati | Wisp resta (Wisp del Fuoco) |
| Looseleaf | Foglio Sciolto | nuova | Zhuraita |
| Magma Spit | Sputo di Magma | dati |  |
| Metal Needle | Ago di Metallo | nuova |  |
| Mountain Sword | Spada della Montagna | nuova |  |
| Nail Blast | Raffica di Chiodi | nuova |  |
| Nailed Fist | Pugno Chiodato | nuova |  |
| Nightmare Tendril | Tentacolo d'Incubo | dati |  |
| Piercing Flash | Lampo Perforante | nuova |  |
| Piggy Clod | Grumo di Ferraglia | nuova | D12 |
| Pitchfork | Forcone | nuova |  |
| Proboscis Tongue | Lingua a Proboscide | dati |  |
| Radiant Beam | Raggio Radiante | nuova | D13 |
| Razor Tongues | Lingue Affilate | nuova |  |
| Searing Words | Parole Roventi | nuova |  |
| Shadow Whip | Frusta d'Ombra | dati |  |
| Slithering Whisper | Sussurro Strisciante | nuova |  |
| Smoke Mandibles | Mandibole di Fumo | dati |  |
| Solid Refrain | Ritornello Solido | nuova |  |
| Spade | Vanga | nuova | Shikigami (attrezzo) |
| Spherical Body | Corpo Sferico | dati |  |
| Spiked Tail | Coda Chiodata | nuova |  |
| Spirit Blade | Lama Spirituale | dati | danno spirituale |
| Spirit Needle | Ago Spirituale | dati |  |
| Spitfire | Sputafuoco | nuova |  |
| Stone Axe | Ascia di Pietra | dati |  |
| Stone Tool | Attrezzo di Pietra | nuova |  |
| Sumbreiva Huntblade | Lama da Caccia Sumbreiva | nuova |  |
| Sunset Ray | Raggio del Tramonto | nuova |  |
| Sunset Ribbon | Nastro del Tramonto | nuova |  |
| Tail Claw | Artiglio della Coda | dati |  |
| Tail Sting | Puntura di Coda | dati | Sting = «Puntura» |
| Thesis | Tesi | nuova |  |
| Tome | Tomo | nuova |  |
| Tresses | Chiome | nuova |  |
| Tsunami Jet | Getto di Tsunami | dati |  |
| Umbral Breath | Soffio Umbrale | dati |  |
| Upper Jaw | Mascella Superiore | nuova |  |
| Venom Spit | Sputo Velenoso | dati |  |
| Vermin Dart | Dardo di Parassiti | dati | Vermin = «Parassiti» |
| Void Chunk | Frammento di Vuoto | nuova |  |
| Water Blast | Esplosione d'Acqua | nuova | «Getto d'Acqua» è già Water Jet |
| Weapon Arm | Braccio Arma | nuova |  |
| Wind Gust | Folata di Vento | dati | Gust = «Folata» |

## Tratti (31)

| Inglese | Proposta | Origine | Nota |
|---|---|---|---|
| aesir | Aesir | in originale |  |
| agathion | Agathion | in originale | 6 testi |
| asura | Asura | in originale |  |
| darvakka | Darvakka | in originale |  |
| div | Div | in originale | glossario: div = div |
| fetchling | Fetchling | in originale | stirpe |
| girtablilu | Girtablilu | in originale |  |
| grioth | Grioth | in originale |  |
| kami | Kami | in originale |  |
| kitsune | Kitsune | in originale | stirpe |
| maftet | Maftet | in originale |  |
| munavri | Munavri | in originale |  |
| naari | Naari | in originale | stirpe |
| nagaji | Nagaji | in originale | stirpe |
| oread | Oread | in originale | stirpe |
| sahkil | Sahkil | in originale |  |
| shade | Shade | in originale | come il nome in tabella |
| strix | Strix | in originale | stirpe |
| suli | Suli | in originale | stirpe |
| summoned | Evocato | dati | `it.ts`: «i tratti servitore ed evocato» |
| tanggal | Tanggal | in originale |  |
| tanuki | Tanuki | in originale | stirpe |
| time | Tempo | dati | `it.ts` lo ha già (commentato) |
| titan | Titano | dati | Titano Scheletrico |
| tripkee | Tripkee | in originale | stirpe |
| urdefhan | Urdefhan | in originale | glossario |
| vanara | Vanara | in originale | stirpe |
| velstrac | Velstrac | in originale |  |
| vishkanya | Vishkanya | in originale | stirpe |
| wayang | Wayang | in originale | stirpe |
| wyrwood | Wyrwood | in originale | stirpe |

## Da fare dopo l'approvazione

1. `creatures-summon.json`: `names` (135 nomi tradotti, di cui 1 «uguale»), `qualifiers` (18), `strikes` (91).
2. `creatures-original.json`: 131 nomi, 28 tratti.
3. `TRAIT_IT` in `src/utils/traitLabel.ts`: 3 tratti tradotti.
4. Sostituzioni nei testi secondo D3-D5 (e D14 se passa l'alternativa): solo le frasi indicate.
5. Test (`creatureN3.test.ts` come `creatureN2`), guardie dei nomi, `docs/GLOSSARIO-IT.md`, `npm run test:guardie`, PR in bozza verso `lavoro/migliorie-6`.

## Comandi eseguiti

- `npx vite-node <scratchpad>/n3extract.mjs`: 445 creature MC2, 299 nomi mancanti, 97 Colpi, 31 tratti.
- `node <scratchpad>/n3qual.cjs`: 18 qualificatori mancanti, nessun nome base già presente in altre tabelle.
- `node <scratchpad>/n3reuse.cjs` (e con elenco di nomi): occorrenze nei testi già tradotti, lette a mano.
- `node <scratchpad>/n3check.cjs`: controllo del report contro l'estrazione. Esito finale: 135 tradotti + 131 in originale = 266, nessuna chiave doppia, nessun mancante o extra, nessun doppione di resa con la tabella né interno (prima del controllo: Caber «Tronco» = Log e Entrails «Viscere» = Guts, corretti in «Tronco da Lancio» e «Interiora»); 18 qualificatori, 91 Colpi, 31 tratti, tutti coperti.
- Nessun test, nessuna modifica ai dati.

## Dopo l'approvazione

### Esito

Fatto. PR in bozza [#465](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/465) verso `lavoro/migliorie-6`. Branch `claude/creature-n3`: report `eb7123fc2`; unione di `lavoro/migliorie-6` locale con la #460 di N2 (`317174334`); dati `d68a1c515`; unione con N4/#464 (`7a01f575f`); veleni pre-Remaster `8e1468d95`. Il diff della PR mostra anche N2/N4 finché il ref locale `lavoro/migliorie-6` non è pushato.

### File e comportamento

- `src/data/i18n/creatures-summon.json`: 135 nomi in `names`, 18 voci in `qualifiers` (piani degli Shade, Monitor), 91 Colpi in `strikes`, in coda alle voci di N2.
- `src/data/i18n/creatures-original.json`: 131 nomi e 28 tratti in coda agli elenchi.
- `src/utils/traitLabel.ts`: `summoned` = «Evocato», `time` = «Tempo», `titan` = «Titano».
- Testi del bestiario: `lotto-2.it.json` «Mist Cloud» (2 occorrenze) e «Mist Vision» del Mist Stalker → «l'inseguitore della foschia»; «Snow Vision» della Winter Hag → «una megera dell'inverno»; `lotto-1.it.json` «Grave Tide» → «La truppa di barcollanti».
- `docs/GLOSSARIO-IT.md`: una riga N3 dopo quella di N2.
- **Dopo l'unione di N4 (#461) e #464** (richiesta del coordinatore): 3 voci in più in `names` per chiudere i residui «<creatura> venom» di `monsterRowsItScan.test.ts`. Sono gli slug pre-Remaster dei veleni delle creature stesse: `azure-worm-venom` sul Benthic Worm (MC1), `pit-fiend-venom` sul Nessari (MC1), `mix-couatl-venom` sul Mix Coatl (MC2). Non erano nella tabella approvata (nessuna è una creatura di MC2 con quel nome).
  - **Azure Worm = «Verme Bentonico»**: regola D3 di N2, decisione del coordinatore dopo la prima consegna (la prima versione era «Verme Azzurro», dal nome dell'oggetto Azure Worm Repellent = «Repellente per Vermi Azzurri», che resta com'è). È lo stesso valore di Benthic Worm, quindi il doppione è ammesso con il motivo in `SAME_NAME_OK` di `creatureNames.unique.test.ts`. Resa sul Verme Bentonico: «Veleno di Verme Bentonico».
  - **Pit Fiend = «Nessari»** e **Mix Couatl = «Mix Coatl»**: regola D3 di N2 approvata (lo slug pre-Remaster mostra il nome Remaster, come gnoll → Kholo); entrambi i nomi Remaster restano in originale. Resa: «Veleno di Nessari», «Veleno di Mix Coatl».
  - `src/utils/creatureNames.unique.test.ts`: una voce in `SAME_NAME_OK` («verme bentonico»).
  - `src/utils/monsterRowsItScan.test.ts` (area N4, modifica prevista dal coordinatore): tolte le 3 voci da `KNOWN_RESIDUE`; lo scan resta verde, quindi il cricchetto scende.
- `src/utils/creatureN3.test.ts`: nomi (ordine, famiglie, dubbi), qualificatori degli Shade e di Monitor, in originale, Colpi (raggi distinti, collisioni evitate), tratti.

Altri lettori controllati: `creatureNameIt`/`strikeNameIt`/`traitNameIt` sono le sole vie di resa (stesse di N2); i testi del bestiario cambiati sono letti per nome della capacità e creatura, che non cambiano. `monsterRowsIt.ts`/`monsterTextIt.ts` (area di N4) non toccati.

### Comandi eseguiti (con risultato)

- `npx vite-node <scratchpad>/n3extract.mjs` dopo la scrittura: restano «mancanti» solo le 22 voci decise uguali all'inglese (15 nomi, Mandragora, 5 Shade con qualificatore uguale, Soulrider (Monitor)) e i 6 Colpi uguali in `equipment.it.json`; 0 tratti.
- Test pertinenti, `maxForks=2`: `creatureN3`, `creatureN2`, `creatureN1`, `creatureOriginal`, `creatureNames.unique`, `summonLocalization`, `traitLabel`, e quelli che citano i nomi toccati (`creatureShadeAstral`, `monsterTextIt`): **verdi** (9 file, 90 test).
- Dopo l'unione: `monsterRowsItScan`, `creatureN3`, `creatureOriginal`, `creatureNames.unique`, `monsterTextIt` **verdi** (5 file, 39 test). `npx eslint src/utils/traitLabel.ts src/utils/creatureN3.test.ts`: pulito.
- test:guardie: esito **verde** due volte, a PC libero. Prima dell'unione: principale 63 file, 4.276 test; audit 12 file, 160; isolati 1 file, 2. Dopo l'unione con N4/#464 e le 3 voci dei veleni: principale 64 file, 4.278 test (circa 2,5 min); audit 12 file, 160 (circa 50 s); isolati 1 file, 2.

### Test visti rossi prima del fix

`creatureN3.test.ts` è nato dopo i dati: **non visto rosso**. Lotto di sole tabelle approvate; i casi del test sono nomi che prima del lotto restavano in inglese (l'estrazione prima/dopo lo mostra: 299 → 22 voci, tutte decise uguali).

### Checklist

1. Test rosso prima del fix: **no** (sopra). 2. Stringhe in due lingue: **n.a.** (solo tabelle di resa). 3. Nomi inglesi nell'interfaccia italiana: **sì**, ogni creatura di MC2 ha una resa italiana o una voce «in originale» (estrazione dopo la scrittura). 4. Slug e `_id`: **n.a.** 5. Livello: **n.a.** 6. Pannello situazionale: **n.a.** 7. Dati calcolati non salvati: **sì**, solo tabelle di resa. 8. Desktop e mobile: **n.a.** (stesse funzioni di resa). 9. Doppia applicazione: **n.a.** 10. Il report dice quello che fa il codice: **sì**, conteggi dallo script. 11. Regola dal manuale: **n.a.** 12. Advisor: **sì**, una consultazione prima della tabella; nessuna scelta nuova dopo l'approvazione. 13. Estensione ad altri oggetti: **sì**, qualificatori e Colpi sono globali (Monitor rende anche Spawning Soulrider). 14. Test di tutta l'area: **sì**, grep dei nomi nei test (`creatureShadeAstral`, `monsterTextIt`). 15. Tutte le strade: **sì**, nomi, Colpi, tratti e le frasi dei testi del bestiario che nominavano le stesse creature. 16. Collisioni: **sì**, `creatureNames.unique` verde; due collisioni dei Colpi (Caber, Entrails) trovate e risolte prima dell'approvazione.

### Misure CSS

Nessun CSS toccato.

### Da ricontrollare nel browser

Preparazione come in N2: account GM, porta **5181** (1440, poi 375), lingua italiana, `/gm/monsters`, linguetta «Archivio creature», campo «Cerca».

- **Ruolo prima.** Cercare `jotunborn sage`, aprire la riga. Atteso: titolo «Saggio Nato dai Jotun».
- **Shade e piani.** Cercare `shade`. Atteso: righe «Shade (Fucina della Creazione)», «Shade (Piano del Legno)», «Shade (Fratture Esterne)», «Shade (Axis)».
- **Testo allineato.** Cercare `mist stalker`, aprire la riga. Atteso: titolo «Inseguitore della Foschia»; nell'aura «Nube di Foschia» il testo «L'inseguitore della foschia è circondato dalla foschia».
- **Colpi.** Cercare `zuishin`, aprire la riga. Atteso: titolo «Zuishin»; Colpi «Katana Sacra» e «Arco Lungo Composito Sacro»; tratto «Kami».

### Non verificato

Suite completa, `test:isolated`, audit `testoIt`, `tsc -b` e QA nel browser: controlli del coordinatore. Le righe di `testoIt.known.ts` e `lingua-layout-noti.json` non sono state toccate.

## Advisor

Una consultazione prima di scrivere: ha fatto estrarre i qualificatori su tutte le 445 creature (Monitor serve anche a Spawning Soulrider), separare i già decisi, prendere i piani degli Shade dai titoli «Incarnazione Planare» invece di metterli tra i dubbi, mettere in cima i contrasti testi/tabella con il numero di frasi da correggere (D3-D5), controllare Poppet = Bambola e il glossario dei Jotunborn (D8, D16), cercare la resa già usata per `summoned` e controllare i doppioni dei Colpi (D13).
