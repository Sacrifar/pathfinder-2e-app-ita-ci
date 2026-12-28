# QA browser archetipi, lotto 1/3

Data: 2026-11-08. HEAD con fix E1 committati ed E2 non committati. Dev server porta 5191, Chromium 1366x768, lingua IT. Lotto: i primi 84 file di `docs/audit/overrides/archetype-*.json` in ordine alfabetico (da `acrobat` a `gladiator`, indici 0..83 su 254).

Esito: 54 archetipi OK (solo note LOW al piu), 30 con bug MEDIUM/HIGH.

## Metodo
- Per ogni archetipo: personaggio Guerriero (Ladro per la Dedizione Guerriero), Umano, livello = massimo livello dei talenti. Dedizione + tutti i talenti elencati nel registro `overrides/archetype-<slug>.json` assegnati a slot distinti (Archetipo Gratuito + talento di classe, livelli pari) tramite le stesse funzioni dell'app (`parseFeatChoices`, `calculateDedicationAdditionalChoices`, `applyFeatSelection`, `recalculateCharacter`) caricate nel browser, con scelte automatiche (prima opzione); se i talenti superano gli slot fino a L20 viene creato un secondo personaggio. In piu un talento di classe L1 e Tempra (Toughness) generale.
- Scheda aperta in `/sheet/<id>` in IT: errori console (`pageerror`/`console.error`), chiavi i18n grezze, `undefined/NaN/[object`, nome EN al posto del nome IT, avvisi requisiti.
- Effetti: confronto del personaggio con un baseline senza talenti sui campi skills/senses/speed/resistances/immunities/weaknesses/languages/weaponProficiencies/armorProficiencies/spellcasting/saves/perception/classDCs; le regole Foundry non condizionate (ActiveEffectLike abilita, Sense, BaseSpeed, Resistance, MartialProficiency, Immunity, Weakness) devono produrre una variazione.
- Builder-mode: click reali su "Scendi di livello" fino a L1 e "Sali di livello" fino al livello iniziale; confronto di `feats[]` con `choices` prima/dopo.
- Rimozione Dedizione: `removeDedicationAndArchetypeFeats` (la stessa usata dalla scheda) chiamata nel browser su uno snapshot; i talenti non archetipo (classe L1, generale) devono restare e gli effetti tornare al baseline. (Non cliccata dalla UI.)

## Bug confermati (sintesi, verificati a mano)

### Q1 [HIGH] La scheda va in crash con personaggi che hanno Dedizioni Capitano (Captain) e Dandy
- Passi: personaggio Guerriero L18-20, Dedizione Dandy (o Captain) con le scelte automatiche (prima opzione) e gli altri talenti dell'archetipo; aprire `/sheet/<id>` in IT.
- Esito: pagina vuota / "Personaggio non trovato"; console: `TypeError: value.toLowerCase is not a function` (Dandy) e `Cannot read properties of undefined (reading 'toLowerCase')` (Captain), da `optionLabel` in `src/utils/featPlanChoices.ts` (riga ~176, `s.name.toLowerCase() === value.toLowerCase()`), chiamata da `DesktopCharacterLayout`. Nessun error boundary: l'intera scheda e' inutilizzabile.
- Dati che lo provocano: `Dandy Dedication` salvata con `choices = ["2","2"]` (la prima opzione offerta dalla scelta e' "2": opzioni numeriche invece di abilita/valori sensati) e `Captain Dedication` con `choices = ["intimidation","Compendium.pf2e.feats-srd.Item.Group Coercion"]` (opzione che e' un UUID Foundry non risolto, non un talento). Due problemi: (a) le opzioni offerte dalla scelta contengono valori grezzi/non validi; (b) `optionLabel` non e' difensivo con valori non stringa / skill senza `name`.
- Verifica che si tratti di dato reale e non di artefatto: la prima opzione e' presa con `getChoiceOptions`, la stessa funzione usata dal selettore della UI.

### Q2 [MEDIUM] Dopo la rimozione della Dedizione restano gli effetti di incantesimo
- Passi: personaggio con Dedizione di una classe/archetipo incantatore (Cleric, Bard, Druid, Animist, Archaeologist, Beastmaster, Blessed One, Bright Lion, Captivator, Cathartic Mage, Corpse Tender, Crystal Keeper, Cultivator, Draconic Acolyte, Dragon Disciple, Eldritch Archer, Eldritch Researcher, Ghost Eater, Ghost Hunter, Beast Gunner...), rimuovere la Dedizione (stessa sequenza della scheda: `removeDedicationAndArchetypeFeats` + `recalculateCharacter`).
- Esito: `character.spellcasting` non torna al baseline. Esempio Cleric: dopo la rimozione resta `tradition: divine, spellcastingType: prepared, keyAbility: wis, proficiency: master` (baseline: arcane/spontaneous/cha/trained di un Guerriero senza incantesimi). Il recalcolo non rigenera il blocco `spellcasting` dedicato dalle Dedizioni. Archetipo Bard: restano anche `skills` fuori baseline; Archfiend/Ascended Celestial/Avenging Runelord: restano resistenze/velocita'/sensi/immunita'/lingue.
- Nota: la differenza `hitPoints` e' attesa (talento Toughness aggiunto dal test) e non e' conteggiata.

### Q3 [MEDIUM] Le Dedizioni degli archetipi mitici (destiny/mythic) non sono riconosciute come Dedizioni
- Archetipi: apocalypse-rider, archfiend, ascended-celestial, avenging-runelord, beast-lord, broken-chain, eternal-legend (stessa causa probabile per tutti i mitici). Le loro Dedizioni hanno tratti `destiny`,`mythic` ma non `archetype`; `isArchetypeDedication()` (richiede il tratto `archetype`) risponde false.
- Conseguenze osservate: `removeDedicationAndArchetypeFeats` non rimuove nulla (nessun talento mitico viene tolto insieme alla Dedizione); nessun tracking Dedizioni/limite dei due talenti. Gli effetti restano applicati dopo la rimozione (vedi Q2).
- Gli effetti attivi in scheda (resistenze/velocita'/sensi) si applicano comunque con i talenti presenti.

### Q4 [LOW] Archetipo "gelid-shard" non verificabile
- Il registro `overrides/archetype-gelid-shard.json` non contiene una Dedizione (primo talento "Expert Snowcasting") e nei dati non esiste una Dedizione con tratto archetipo: il test automatico non ha costruito il personaggio. Non verificato.

### Note LOW
- Talenti senza nome IT: Primadonna (celebrity), Klingegeist (ghost).
- Avviso "dedica mancante" per Vista Sepolcrale (ghoul) con tutto l'archetipo: potenziale requisito su altro talento/Dedizione non soddisfatto nello slot scelto (da verificare, probabile artefatto di ordine slot del test).
- Le righe "regola Foundry senza variazione in scheda" (Aldori Duelist, Archer, Avenging Runelord, Bounty Hunter, Bullet Dancer, Crossbow Infiltrator, Gladiator, Captain/Dandy skills) sono coerenti con lo stato audit P/C/D (parziale/da fare): non nuove.
- "Battle Harbinger: Toughness perso" nell'automatico era un falso positivo (confronto slug/_id): dopo la rimozione restano i 2 talenti non archetipo.

## Tabella

| # | Archetipo | Pg | Esito | Note |
|---|---|---|---|---|
| 0 | acrobat | 1 | OK | - |
| 1 | alchemist | 1 | OK | - |
| 2 | aldori-duelist | 1 | OK | 1 voci |
| 3 | alkenstar-agent | 1 | OK | - |
| 4 | alter-ego | 1 | OK | - |
| 5 | animal-trainer | 1 | OK | - |
| 6 | animist | 1 | bug MEDIUM | 1 voci |
| 7 | apocalypse-rider | 3 | bug MEDIUM | 1 voci |
| 8 | archaeologist | 1 | bug MEDIUM | 1 voci |
| 9 | archer | 1 | OK | 1 voci |
| 10 | archfiend | 2 | bug MEDIUM | 3 voci |
| 11 | artillerist | 1 | OK | - |
| 12 | ascended-celestial | 3 | bug MEDIUM | 4 voci |
| 13 | assassin | 1 | OK | - |
| 14 | avenger | 1 | OK | - |
| 15 | avenging-runelord | 2 | bug MEDIUM | 3 voci |
| 16 | barbarian | 1 | OK | - |
| 17 | bard | 1 | bug MEDIUM | 1 voci |
| 18 | bastion | 1 | OK | - |
| 19 | battle-harbinger | 1 | OK | - |
| 20 | beast-gunner | 1 | bug MEDIUM | 2 voci |
| 21 | beast-lord | 2 | bug MEDIUM | 1 voci |
| 22 | beastmaster | 2 | bug MEDIUM | 1 voci |
| 23 | bellflower-tiller | 1 | OK | - |
| 24 | blackjacket | 1 | OK | - |
| 25 | blessed-one | 1 | bug MEDIUM | 1 voci |
| 26 | bloodrager | 1 | OK | - |
| 27 | bounty-hunter | 1 | OK | 1 voci |
| 28 | bright-lion | 1 | bug MEDIUM | 1 voci |
| 29 | broken-chain | 2 | bug MEDIUM | 1 voci |
| 30 | bullet-dancer | 1 | OK | 1 voci |
| 31 | butterfly-blade | 1 | OK | - |
| 32 | campfire-chronicler | 1 | OK | - |
| 33 | captain | 0 | bug HIGH | 2 voci |
| 34 | captivator | 1 | bug MEDIUM | 1 voci |
| 35 | cathartic-mage | 1 | bug MEDIUM | 1 voci |
| 36 | cavalier | 2 | OK | - |
| 37 | celebrity | 1 | OK | 2 voci |
| 38 | champion | 1 | OK | - |
| 39 | chelaxian-scion | 1 | OK | - |
| 40 | chronoskimmer | 1 | OK | - |
| 41 | clawdancer | 1 | OK | - |
| 42 | cleric | 1 | bug MEDIUM | 1 voci |
| 43 | clockwork-reanimator | 1 | OK | - |
| 44 | commander | 1 | OK | - |
| 45 | corpse-tender | 1 | bug MEDIUM | 1 voci |
| 46 | crossbow-infiltrator | 1 | OK | 1 voci |
| 47 | crystal-keeper | 1 | bug MEDIUM | 1 voci |
| 48 | cultivator | 1 | bug MEDIUM | 1 voci |
| 49 | curse-maelstrom | 1 | OK | - |
| 50 | dandy | 0 | bug HIGH | 2 voci |
| 51 | demolitionist | 1 | OK | - |
| 52 | draconic-acolyte | 1 | bug MEDIUM | 1 voci |
| 53 | dragon-disciple | 1 | bug MEDIUM | 2 voci |
| 54 | drake-rider | 1 | OK | - |
| 55 | druid | 1 | bug MEDIUM | 1 voci |
| 56 | dual-weapon-warrior | 1 | OK | - |
| 57 | duelist | 1 | OK | - |
| 58 | eagle-knight | 1 | OK | - |
| 59 | edgewatch-detective | 1 | OK | - |
| 60 | eldritch-archer | 1 | bug MEDIUM | 1 voci |
| 61 | eldritch-researcher | 1 | bug MEDIUM | 1 voci |
| 62 | elementalist | 1 | OK | - |
| 63 | eternal-legend | 4 | bug MEDIUM | 1 voci |
| 64 | exemplar | 1 | OK | - |
| 65 | exorcist | 1 | OK | - |
| 66 | familiar-master | 1 | OK | - |
| 67 | familiar-sage | 1 | OK | - |
| 68 | fan-dancer | 1 | OK | - |
| 69 | field-propagandist | 1 | OK | - |
| 70 | fighter | 1 | OK | - |
| 71 | firebrand-braggart | 1 | OK | - |
| 72 | firework-technician | 1 | OK | - |
| 73 | five-breath-vanguard | 1 | OK | - |
| 74 | flexible-spellcaster | 1 | OK | - |
| 75 | folklorist | 1 | OK | - |
| 76 | game-hunter | 1 | OK | - |
| 77 | gelid-shard | 0 | bug HIGH | 1 voci |
| 78 | geomancer | 1 | OK | - |
| 79 | ghost-eater | 1 | bug MEDIUM | 1 voci |
| 80 | ghost-hunter | 1 | bug MEDIUM | 1 voci |
| 81 | ghost | 1 | OK | 1 voci |
| 82 | ghoul | 1 | OK | 2 voci |
| 83 | gladiator | 1 | OK | 1 voci |

## Dettaglio per archetipo con voci

### aldori-duelist
- **LOW** regola Foundry su weaponProficiencies senza variazione in scheda (stato audit): Aldori Duelist Dedication(P)

### animist
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### apocalypse-rider
- **MEDIUM** la Dedizione non e' riconosciuta come archetipo (manca il tratto archetype): la rimozione non toglie nulla e non c'e' tracking dedizioni

### archaeologist
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### archer
- **LOW** regola Foundry su weaponProficiencies senza variazione in scheda (stato audit): Archer Dedication(C), Archer Dedication(C)

### archfiend
- **MEDIUM** la Dedizione non e' riconosciuta come archetipo (manca il tratto archetype): la rimozione non toglie nulla e non c'e' tracking dedizioni
- **MEDIUM** dopo rimozione Dedizione effetti residui [pg 2]: resistances, hitPoints
- **LOW** regola Foundry su immunities senza variazione in scheda (stato audit): Fiend Eternal(D)

### ascended-celestial
- **MEDIUM** dopo rimozione Dedizione effetti residui [pg 1]: speed, hitPoints
- **MEDIUM** dopo rimozione Dedizione effetti residui [pg 2]: senses, hitPoints
- **MEDIUM** la Dedizione non e' riconosciuta come archetipo (manca il tratto archetype): la rimozione non toglie nulla e non c'e' tracking dedizioni
- **MEDIUM** dopo rimozione Dedizione effetti residui [pg 3]: immunities, hitPoints

### avenging-runelord
- **MEDIUM** la Dedizione non e' riconosciuta come archetipo (manca il tratto archetype): la rimozione non toglie nulla e non c'e' tracking dedizioni
- **MEDIUM** dopo rimozione Dedizione effetti residui [pg 2]: languages, hitPoints
- **LOW** regola Foundry su weaponProficiencies senza variazione in scheda (stato audit): Avenging Runelord Dedication(D), Avenging Runelord Dedication(D)

### bard
- **MEDIUM** dopo rimozione Dedizione effetti residui: skills, spellcasting, hitPoints

### beast-gunner
- **LOW** dopo rimozione restano talenti archetipo: expert-beast-gunner-spellcasting, master-beast-gunner-spellcasting
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### beast-lord
- **MEDIUM** la Dedizione non e' riconosciuta come archetipo (manca il tratto archetype): la rimozione non toglie nulla e non c'e' tracking dedizioni

### beastmaster
- **MEDIUM** dopo rimozione Dedizione effetti residui [pg 1]: spellcasting, hitPoints

### blessed-one
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### bounty-hunter
- **LOW** regola Foundry su weaponProficiencies senza variazione in scheda (stato audit): Tools of the Trade(C)

### bright-lion
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### broken-chain
- **MEDIUM** la Dedizione non e' riconosciuta come archetipo (manca il tratto archetype): la rimozione non toglie nulla e non c'e' tracking dedizioni

### bullet-dancer
- **LOW** regola Foundry su weaponProficiencies senza variazione in scheda (stato audit): Bullet Dancer Dedication(D)

### captain
- **HIGH** harness: TimeoutError: page.waitForFunction: Timeout 180000ms exceeded.
- **LOW** regola Foundry su skills senza variazione in scheda (stato audit): Captain Dedication(P)

### captivator
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### cathartic-mage
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### celebrity
- **LOW** talenti senza nome IT: Primadonna
- **LOW** dopo rimozione restano talenti archetipo: you're-an-embarrassment!

### cleric
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### corpse-tender
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### crossbow-infiltrator
- **LOW** regola Foundry su weaponProficiencies senza variazione in scheda (stato audit): Crossbow Infiltrator Dedication(D), Crossbow Infiltrator Dedication(D), Crescent Cross Training(D)

### crystal-keeper
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### cultivator
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### dandy
- **HIGH** harness: TimeoutError: page.waitForFunction: Timeout 180000ms exceeded.
- **MEDIUM** regola Foundry su skills senza variazione in scheda (stato audit): Dandy Dedication(A), Dandy Dedication(A), Gossip Lore(P)

### draconic-acolyte
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### dragon-disciple
- **MEDIUM** possibili chiavi grezze: flags.system.dragonBloodline.damageType
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### druid
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### eldritch-archer
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### eldritch-researcher
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### eternal-legend
- **MEDIUM** la Dedizione non e' riconosciuta come archetipo (manca il tratto archetype): la rimozione non toglie nulla e non c'e' tracking dedizioni

### gelid-shard
- **HIGH** build: dedication not found Expert Snowcasting

### ghost-eater
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### ghost-hunter
- **MEDIUM** dopo rimozione Dedizione effetti residui: spellcasting, hitPoints

### ghost
- **LOW** talenti senza nome IT: Klingegeist

### ghoul
- **LOW** avvisi requisiti: ⚠ Vista Sepolcrale (dedica mancante)
- **LOW** dopo rimozione restano talenti archetipo: grave-sight

### gladiator
- **LOW** regola Foundry su weaponProficiencies senza variazione in scheda (stato audit): Performative Weapons Training(D)
