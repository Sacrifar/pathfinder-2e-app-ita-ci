# Atteso indipendente: Chierico e Guerriero, livelli 1-20

Seconda coppia dopo [Ladro e Bardo](atteso-ladro-bardo.md): stesso formato, qui solo ciò che è nuovo. Scritto senza leggere il
codice dell'app né lanciare la scheda: solo manuali .txt, JSON di `src/data/pf2e/` e, dove i due non coincidono, Archives of
Nethys (AoN).

File:

- [cleric.json](../../src/certificazione/atteso/cleric.json) e [fighter.json](../../src/certificazione/atteso/fighter.json): tabelle
  per livello, sottoclassi, archetipi di classe, situazioni, interpretazioni, elenchi delle scelte.
- `src/certificazione/atteso/talenti/`: 222 voci nuove in `cleric-1-8`, `cleric-10-20`, `fighter-1-6`, `fighter-8-12`,
  `fighter-14-20` e `archetipi-chierico-guerriero`. I talenti già scritti per Ladro e Bardo restano nei loro file (per il
  Chierico Reach Spell, Cantrip Expansion e Steady Spellcasting; per il Guerriero Twin Parry, Haft Striker Stance, Blind-Fight,
  Dazzling Display, Haft Beatdown, Twin Riposte e Improved Twin Riposte): si cerca per slug in tutta la cartella.
- [atteso.schema.ts](../../src/certificazione/atteso.schema.ts), [atteso.test.ts](../../src/certificazione/atteso.test.ts),
  [atteso.schema.test.ts](../../src/certificazione/atteso.schema.test.ts),
  [talenti.test.ts](../../src/certificazione/talenti.test.ts): schema esteso e controlli di trascrizione contro i JSON.

## Cosa cambia nel formato

Solo aggiunte: le tabelle di Ladro e Bardo non sono cambiate.

| Chiave | Contenuto |
|---|---|
| `state.divineFont` | Chierico: numero e rango degli slot della fonte divina, separati da `slots` |
| `state.weaponGroup`, `state.combatFlexibility` | Guerriero: gradi del gruppo d'arma scelto; livello massimo di ogni talento della flessibilità |
| `base`, abilità con `chooseOne` | abilità iniziale a scelta fra due (Acrobazia o Atletica) |
| `subclasses[].rankOverlay` | ora vale per ogni competenza, più `deityFavoredWeapon`; il grado **sostituisce** quello di `state` dal livello scritto |
| `subclasses[].saveUpgradesOverlay`, `slotsOverlay`, `divineFontOverlay`, `features` | dottrine: tiri salvezza migliorati, slot e fonte del Battle Creed, privilegi per livello |
| `grants[].feature`, `grants[].when` | privilegio che concede e condizione |
| `classArchetypes[]` | anche `slotCap`, `suppresses`, `rankOverlay`, `trainedSkills`, `weaponGroups`, `grants`, `choices`, `additionalClassFeats`, `archetypeFeats` |
| `choiceLists` | `doctrines`, `deities`, `domains` (Chierico); `weaponGroups` (Guerriero) |
| `delta[].restricted` (talenti) | slot in più che accettano solo gli incantesimi elencati (Creed Magic) |

## Fonti per capitolo

Numeri = righe di `PF 2e - Player Core.txt`, salvo dove è scritto un altro libro.

| Capitolo | Manuale | JSON e AoN |
|---|---|---|
| Chierico: competenze, tabella, slot, privilegi | 8597-9000 (pp. 108-113) | `classes/cleric.json`, `class-features/`, pagina Cleric in `journals/classes.json`; [Classes 33](https://2e.aonprd.com/Classes.aspx?ID=33) |
| Dottrine Cloistered Cleric e Warpriest | 8840-8900 | `class-features/` omonimi |
| Battle Creed e talenti di Battle Harbinger | Divine Mysteries 18861-19105 (pp. 273-275) | [Battle Harbinger](https://2e.aonprd.com/Archetypes.aspx?ID=304), `battle-creed`, i sette `*-creed`, `feats/archetype/` |
| Divinità (20) e domini (37) | 3160-3545 (pp. 35-39) | `deities/` |
| Incantesimi di dominio | 28630-29460 (pp. 372-381) | `spells/` |
| Talenti del Chierico | 8960-9650 (pp. 113-121) | `feats/class/cleric/` |
| Guerriero: competenze, tabella, privilegi | 10700-10945 (pp. 136-140) | `classes/fighter.json`, `class-features/`; [Classes 35](https://2e.aonprd.com/Classes.aspx?ID=35) |
| Gruppi d'arma | p. 283 | valori `group` delle armi |
| Talenti del Guerriero | 10947-11900 (pp. 140-151) | `feats/class/fighter/` |
| Warrior of Legend | War of Immortals 3065-3215 (pp. 66-67) | `warrior-of-legend`, `feats/archetype/` |
| Hero-God's Bond, Martyr's Parry, Grief's Fury | Titanbane (#218), senza .txt | JSON e [Warrior of Legend](https://2e.aonprd.com/Archetypes.aspx?ID=286) |
| Flexible Spell Preparation | Secrets of Magic 17806-17880 | `flexible-spell-preparation` (legacy) |
| Talenti aggiuntivi degli archetipi | regola: 16720-16735; Clear the Way: Player Core 2, 12556 | `feats/` |

Privilegi per livello (riga del testo):

| Liv. | Chierico | Guerriero |
|---|---|---|
| 1 | Deity, Cleric Spellcasting, Doctrine, First Doctrine, Divine Font (8813) | Reactive Strike, Shield Block |
| 3 | Second Doctrine (8865, 8880) | Bravery (10829) |
| 5 | Perception Expertise (8954) | Fighter Weapon Mastery (10865) |
| 7 | Third Doctrine (8868, 8881) | Battlefield Surveyor (10882), Weapon Specialization |
| 9 | Resolute Faith (8960) | Battle Hardened (10904), Combat Flexibility (10911) |
| 11 | Reflex Expertise (8968), Fourth Doctrine (8851, 8889) | Armor Expertise (10923), Fighter Expertise (10932) |
| 13 | Divine Defense (8973), Weapon Specialization (8980) | Weapon Legend (10937) |
| 15 | Fifth Doctrine (8858, 8893) | Greater Weapon Specialization (10918), Improved Flexibility (10926), Tempered Reflexes (10937) |
| 17 | nessuno | Armor Mastery |
| 19 | Final Doctrine (8860, 8898), Miraculous Spell (8989) | Versatile Legend |

Fonti dei talenti fuori dal Player Core:

| Libro | Talenti |
|---|---|
| Confrontati con il .txt | Knights of Lastwall (13 fra Chierico e Guerriero), Book of the Dead (Undying Conviction, Necromancer's Visage, Sepulchral Sublimation), High Seas (Cheaters Always Prosper, Rock the Boat, Cannonball Fall, Halyard Strike, Think Twice), Divine Mysteries (Splinter Faith, Expanded Domain Initiate), Character Guide (Everstand Stance, Everstand Strike, Impassable Wall Stance), Society Guide (Farabellus Flip), Gods & Magic (Syncretism, righe 6019 e seguenti), War of Immortals |
| **Solo JSON** (.txt non disponibile o non cercato) | Core Rulebook: Command Undead, Improved Command Undead. Advanced Player's Guide: Through Spell, Dragging Strike. Adventure Path: False Faith, Dance of Intercession, Denier of Destruction, Emblazon Divinity, Inured to Alchemy, Pain Tolerance, Sever Space, Reflecting Riposte, Hero-God's Bond |

## Ambiguità: le due letture

Le prime stanno anche in `interpretations`, le altre nel campo `divergence` della voce. Un rosso su una di queste righe non è
per forza un bug: va prima decisa la lettura.

| # | Punto | Lettura scelta | Altra lettura |
|---|---|---|---|
| A1 | **Rango della fonte divina al 19°-20°** (Player Core 8798-8823) | 10°: la tabella segna gli slot della fonte sul 10° rango e il testo dice «rango più alto» | 9°: Miraculous Spell esclude lo slot di 10° dalle capacità che danno slot in più |
| A2 | **Battle Creed, Final Creed**: «unarmed defense» | difesa senza armatura a maestro dal 19° | solo armature leggere e medie (è ciò che fanno le regole del JSON) |
| A3 | **Battle Creed, Volontà** | esperto fino al 15° (True Creed): Resolute Faith non arriva | nessuna trovata |
| A4 | **Weapon Legend del Guerriero, 13°** | scelta nuova del gruppo, che può essere diverso da quello del 5° | lo stesso gruppo del 5° diventa leggendario |
| A5 | **Bravery** | i successi diventano critici solo contro la paura: è una situazione, non un miglioramento fisso | miglioramento di Volontà dal 3° |
| A6 | **Warrior of Legend, danno extra pari a doomed** | vale sempre con lance e armi ad asta | solo senza armatura pesante e senza scudo, come il tratto parare della stessa frase |
| A7 | **Clear the Way per il Warrior of Legend** | il prerequisito Mauler Dedication resta: la regola dei talenti aggiuntivi toglie solo il tratto di classe e cambia il livello | essere nell'elenco basta |
| A8 | **Bespell Strikes per il Battle Creed** | il tratto che l'arma riceve non è scritto per il chierico | divino, per analogia con l'oracolo |
| A9 | **Syncretism con il Battle Creed** | non deciso: il testo lascia la scelta al GM | la parte del Warpriest (seconda arma preferita) |
| A10 | **CD di classe del Chierico** | addestrata a tutti i livelli, tranne Battle Creed | nessuna trovata |

## Divergenze tra le fonti

| # | Dove non coincidono | Scelto |
|---|---|---|
| D1 | **Deadly Simplicity data dalla dottrina.** Il testo di Warpriest e Battle Creed la dà solo se l'arma preferita è semplice o un attacco senz'armi. JSON: per il Warpriest la concede sempre, per il Battle Creed non ha una regola. | Il testo, con la condizione. |
| D2 | **Aggressive Block.** Player Core .txt: reazione. JSON e AoN (Feats 4776): azione gratuita. | AoN e JSON. |
| D3 | **Prerequisiti che il JSON ha in più.** Cast Down (una fonte divina), Martyr (fonte divina), Domain Focus (un incantesimo di dominio): Player Core e AoN (Feats 4661, 4669, 4681) non ne hanno. Cambia qualcosa per il Battle Creed, che non ha la fonte divina. | Manuale e AoN. Il campo `prerequisites` ricopia comunque i dati, come vuole il test. |
| D4 | **Dedizione del Battle Creed.** Il testo di Battle Creed nel .txt chiede «Battle Herald Dedication», che non esiste; il titolo del talento e il JSON dicono Battle Harbinger Dedication. | Battle Harbinger Dedication: refuso del manuale. |
| D5 | **Warrior of Legend, armatura pesante.** Il manuale toglie l'addestramento a tutti i livelli; il JSON non ha una regola. | Manuale. |
| D6 | **Remediate.** La regola del JSON si applica a Courageous Anthem, il testo a harm e heal. | Il testo: refuso dei dati. |
| D7 | **Master of Many Styles.** Il JSON elenca Opening Stance e Reflexive Stance (monaco). | Sono alternative per classe: al guerriero basta Opening Stance. |
| D8 | **Echoing Channel.** Il JSON e AoN (Feats 4699) hanno un prerequisito che riguarda l'animista. | Per il chierico nessun prerequisito. |
| D9 | **Cannonball Fall.** High Seas richiede di essere sopra il nemico; il JSON non lo riporta. | Manuale. |
| D10 | **Premonition of Avoidance.** Player Core e AoN (Feats 4647) hanno anche i tratti divino e predizione. | Manuale e AoN; nessun effetto sui numeri. |
| D11 | **Allineamento.** Command Undead, Improved Command Undead, Holy Light, Prayer-Touched Weapon e Syncretism (legacy) lo chiedono o lo usano. | Nel remaster non c'è: l'app deve decidere come trattarlo, la voce lo segnala. |

In War of Immortals il .txt mescola due colonne: il prerequisito e la frequenza di Know Thy Doom compaiono sotto Needle in the
Gods' Eyes. JSON e senso del testo sono d'accordo, quindi non è una divergenza.
| D12 | [Sleek Reposition](https://2e.aonprd.com/Feats.aspx?ID=4786) | La deroga alla mano libera con arma ad asta è una nota PFS su AoN, nel testo Foundry. Non giudicarla fuori da PFS. |
| D13 | [Barreling Charge](https://2e.aonprd.com/Feats.aspx?ID=4787) | Vale AoN. Colpo facoltativo anche dopo il fallimento, senza il vincolo di mischia del .txt. |
| D14 | [Improved Dueling Riposte](https://2e.aonprd.com/Feats.aspx?ID=4836) e [Crashing Slam](https://2e.aonprd.com/Feats.aspx?ID=4821) | AoN precisa rispettivamente una sola arma a una mano e due attacchi per la penalità. |

A1 è risolta. Al 19° e 20° il Warpriest e il Claustrale hanno sei slot di fonte di 10° rango come in [tabella](https://2e.aonprd.com/Classes.aspx?ID=33). Il banco segnala il 9° come errore per entrambi. Battle Creed conserva la sua progressione separata.
Restano fuori dai verdetti A2 (2 o 3 senza armatura), A7, A8 (solo tratto), A9, D9 (solo requisito) e D11 (solo allineamento).
In `choices`, `when` distingue le scelte condizionali e giornaliere dalle permanenti, anche per Cantrip Expansion.

## Scelte di modello da sapere

- **Incantesimi di dominio.** Domain Initiate, Expanded Domain Initiate e Advanced Domain hanno `focusPoints +1` (tetto 3) e una
  riga `note`: quale incantesimo compare dipende dal dominio (`choiceLists.domains[].initial` e `.advanced`).
- **Effetti che crescono di livello.** Warpriest's Armor e Harbinger's Protection danno `proficiency:heavy` 1; il grado che
  segue l'armatura media è in `situational` (esperto al 13°, maestro al 19° per il Battle Creed). Creed Magic parte da due slot di
  2°, che salgono a 3° e 4° al 10° e 14°. La Dedizione dell'incantatore flessibile dà un trucchetto al 2° e un altro al 4°.
- **Reazioni in più ed esaltato.** Quick Shield Block, Tactical Reflexes, Improved Dueling Riposte, Boundless Reprisals e Weapon
  Supremacy sono `delta` con `stat: other`: permanenti ma senza un numero di scheda.
- **Emblazon Armament e le sue varianti**, Eternal Blessing e Eternal Bane sono situazioni, non numeri fissi.
- **Talenti senza effetti numerici** hanno `delta` vuoto e almeno una riga in `added`, `choices` o `situational`: nessuna delle
  222 voci iniziali è vuota.
- **Concessioni del Credo aggiunte dopo il giro bancocg4.** In `archetipi-chierico-guerriero.json` ci sono anche
  Robustezza (Player Core p. 263) e Colpo Reattivo (talento condiviso di 6°). Divine Mysteries pp. 273–274 li concede
  rispettivamente con la Dedizione al 2° e con Moderate Creed al 9°. Il livello del talento e quello della concessione
  restano distinti. I PF di Robustezza aumentano del livello del PG una sola volta, anche con due fonti.

## Cosa non è coperto

- Le divinità fuori dalle 20 del Player Core, i domini alternativi e le caratteristiche divine: sono nei dati, non nelle tabelle.
  I domini degli altri libri non sono elencati.
- Il gruppo delle armi da fuoco (Guns & Gears) nell'elenco dei gruppi del Guerriero.
- I talenti «Solo JSON» della tabella sopra: se il banco trova un rosso su uno di questi, la regola va riletta prima.
- AoN è stato aperto per le due pagine di classe e per i talenti citati nelle divergenze, non per tutti.
- Il test **non** controlla il testo di `situational`, i filtri di `choices`, gli `effects` e i valori di `delta` senza una regola
  corrispondente nei dati: vengono solo dalla lettura.
- Il confronto con i copioni e i limiti riscontrati sulle tre schede sono nel [report del banco](../report/banco-classi-codex.md).
