# Prerequisiti "Unknown prerequisite" (audit prereqValidator)

Generato il 2026-11-08 con un test Vitest temporaneo (poi rimosso) che valuta con `checkPrerequisites` i prerequisiti di tutti i 6366 talenti caricati da `getFeats()`, con un personaggio minimo di livello 20 (senza classe) e con uno con una specializzazione di classe (si contano solo le stringhe unknown in entrambi i casi). Riferimento: `src/utils/prereqValidator.ts`, fallback finale a riga ~590 (`{met:false, reason:'Unknown prerequisite: ...'}`).

## Sintesi

- Stringhe prerequisito distinte che producono "Unknown prerequisite": **1235** (3162 occorrenze talento/stringa).
- **871** stringhe (2591 occorrenze) sono in realta' nomi di talenti ("werecreature dedication", "dandy dedication", ...): il controllo di possesso funziona (con il talento posseduto la stringa e' soddisfatta), ma quando il talento manca il motivo mostrato e' "Unknown prerequisite: ..." invece di "Requires ...". Problema di messaggio, non di blocco errato.
- **364** stringhe (571 occorrenze) non corrispondono a nessun talento e non sono riconosciute da nessun pattern: restano bloccate finche' non sono trattate. Sono la parte da sistemare, elencata sotto.
- Il parser usa `prereq.toLowerCase()`: le stringhe qui sono minuscole.
- Caveat: alcuni privilegi di classe risultano soddisfatti per certe classi (verificato: Magus con "spellstrike" e "arcane cascade" = met) ma NON per altre. Verificato con personaggio della classe giusta a livello 20: "champion's aura" (Champion), "debilitating strike" (Rogue), "healing font" (Cleric), "warden spells" (Druid), "arcane bond" (Wizard), "exploit vulnerability" (Investigator), "alchemical sciences methodology" (Alchemist) restano tutte Unknown/bloccate. Le altre non sono state provate con la classe corrispondente; non e' stato verificato se la UI di scelta dei talenti di classe applichi comunque questo validatore.

## Caso richiesto: "trained by a Hellknight Order"

- Prerequisito `trained by a hellknight order` -> **Unknown**, blocca `Hellknight Dedication` (1 talento, archetipo). Verificato: `{met:false, reasons:['Unknown prerequisite: trained by a hellknight order']}`.
- Categoria: **narrativo non bloccante**. Proposta: aggiungere `\btrained by\b` a `NARRATIVE_PREREQ` cosi' diventa warning.
- Correlati (famiglia Hellknight, 2 talenti ciascuno, tutti archetipo): "passed the hellknight test" (Hellknight Preferment, Hellknight Signifer Preferment); "order of the godclaw / rack / scourge / nail / pyre / chain" (talenti dell'ordine: richiedono l'ordine scelto con la Dedizione, narrativo oppure verificabile se la Dedizione salva l'ordine in `choiceMap`); "hellknight signifer dedication" e' invece un nome di talento (Signifer Armor Expertise).
- "You're from Old Cheliax"-tipo (`you're ...`): gia' gestito da `NARRATIVE_PREREQ` (`^you`) -> met:true + warning (verificato).

## Stringhe non-talento per categoria

Colonne: prerequisito normalizzato | n. talenti | di cui archetipo | esempi. Categoria assegnata con euristica sul testo: rivedere a mano le righe ambigue.

### narrativo non bloccante (warning) (57 stringhe, 75 occorrenze)

Trattamento proposto: Aggiungere a NARRATIVE_PREREQ (met:true + warning), eventualmente con toggle di conferma manuale.

| Prerequisito | n. talenti | archetipo | Esempi |
|---|---|---|---|
| at least 100 years old | 3 | 0 | Ancestral Linguistics; Ancestral Longevity; Old Soul |
| hero-god accomplishment | 3 | 3 | Heroic Weakness; Myth of Quick-Thinking; Myth of Realm-Walking |
| order of the godclaw | 2 | 2 | Blessing of the Five; Dedication to the Five |
| order of the rack | 2 | 2 | Disillusionment; Silence Heresy |
| order of the scourge | 2 | 2 | Fear No Law, Fear No One; Seek Injustice |
| nidalese ethnicity | 2 | 0 | Gloomseer; Shadow Pact |
| follower of a specific religion | 2 | 0 | Pilgrim's Token; Exhort the Faithful |
| order of the nail | 2 | 2 | Reveal Beasts; Trailblazing Stride |
| order of the pyre | 2 | 2 | Righteous Resistance; Spiritual Disruption |
| athamasi or xyloshi | 2 | 0 | Scuttle Up; Skilled Climber |
| order of the chain | 2 | 2 | Shackles of Law; Sturdy Bindings |
| snaptongue tripkee | 2 | 0 | Long Tongue; Tongue Tether |
| cascade bearers affiliation | 2 | 2 | Cascade Bearer's Flexibility; Cascade Bearer's Spellcasting |
| emerald boughs affiliation | 2 | 2 | Emerald Boughs Accustomation; Emerald Boughs Hideaway |
| passed the hellknight test | 2 | 2 | Hellknight Preferment; Hellknight Signifer Preferment |
| budding speaker centaur heritage or speaker in training | 2 | 0 | Speaker's Defense; Merge with the Source |
| yaksha heritage with an edict that requires you to confront a certain type of creature | 1 | 0 | Avowed Insight |
| tian-dan ethnicity | 1 | 0 | Dragon Spit |
| bakuwa lizardfolk heritage or tian xia origin | 1 | 0 | Spirit Coffin |
| half moon sarangay | 1 | 0 | Traveler's Counsel |
| trained by a hellknight order | 1 | 1 | Hellknight Dedication |
| runelord | 1 | 1 | Runelord Dedication |
| seneschal witch | 1 | 1 | Seneschal Witch Dedication |
| iruxi armaments (fangs) | 1 | 0 | Envenom Fangs |
| puncturing horn or xyloshi | 1 | 0 | Fighting Horn |
| at least one innate spell from a kitsune heritage or ancestry feat | 1 | 0 | Kitsune Spell Mysteries |
| at least one innate spell from a nagaji heritage or ancestry feat | 1 | 0 | Nagaji Spell Mysteries |
| paddler shoony | 1 | 0 | Practiced Paddler |
| iruxi armaments (tail) | 1 | 0 | Shed Tail |
| new moon sarangay | 1 | 0 | Smoke Through Bamboo |
| budding speaker centaur heritage or the ability to cast a divine or primal spell | 1 | 0 | Speaker in Training |
| cel rau, straveika, svetocher, or another lineage from a vampire with the drink blood ability | 1 | 0 | Taste Blood |
| arcane dragonblood, divine dragonblood, occult dragonblood, or primal dragonblood | 1 | 0 | Traditional Resistances |
| windweb tripkee | 1 | 0 | Tripkee Glide |
| bonuwat ethnicity | 1 | 0 | Wavetouched Paragon |
| at least one innate spell from a kashrishi heritage or ancestry feat that shares a tradition with at least one of your focus spells | 1 | 0 | Well of Potential |
| rain scribes affiliation | 1 | 1 | Rain-Scribe Sustenance |
| tempest-sun mages affiliation | 1 | 1 | Tempest-Sun Redirection |
| uzunjati affiliation | 1 | 1 | Uzunjati Storytelling |
| plunderer of the hive's riches | 1 | 0 | As a Thousand Soldiers |
| of verse unbroken or peerless under heaven | 1 | 0 | Battle Hymn to the Lost |
| trespasser in death's realm | 1 | 0 | Forward Gaze Into Life |
| born of the bones of the earth or restless as the tide | 1 | 0 | Raise Island |
| whose cry is thunder or dancer in the seasons | 1 | 0 | Rejoice in Solstice Storm |
| venomous anadi | 1 | 0 | Disorienting Venom |
| iruxi armaments (claws) | 1 | 0 | Hone Claws |
| brine may, snow may, veil may, or virga may | 1 | 0 | Invoke the Elements |
| quillcoat shisk or quill unarmed attack | 1 | 0 | Quill Spray |
| garundi, mauxi, or tian-uae ethnicity | 1 | 0 | Shory Aeromancer |
| rain-scribes affiliation | 1 | 1 | Rain-Scribe Mobility |
| exposure to the well of axuma | 1 | 0 | Axuma's Awakening |
| hellknight signifer dedication | 1 | 1 | Signifer Armor Expertise |
| jadwiga ethnicity | 1 | 0 | Irriseni Ice-Witch |
| garundi, mauxi, or tian-yae ethnicity | 1 | 0 | Shory Aerialist |
| rivethun practitioner | 1 | 1 | Rivethun Adept |
| consults the spirits | 1 | 1 | Emboldened with Glorious Purpose |
| demonstrated skill at swordplay by winning a duel using only a sword in the presence of an aldori swordlord. | 1 | 1 | Aldori Swordlord |

### verificabile: compagno/famiglio/pet del personaggio (24 stringhe, 43 occorrenze)

Trattamento proposto: Usare hasAnyCompanion/hasCompanionFeat e i pet del personaggio.

| Prerequisito | n. talenti | archetipo | Esempi |
|---|---|---|---|
| an animal companion | 5 | 0 | Heal Companion; Magic Hide; Companion's Cry |
| a familiar | 5 | 0 | Enhanced Familiar; Familiar's Language; Divine Emissary |
| incredible companion | 5 | 1 | Primal Howl; Paragon Companion; Specialized Companion (Druid) |
| horse animal companion | 3 | 1 | Nidalese Horselord Dedication; Chiardmar Steed; Nidarrmar Steed |
| call companion | 3 | 3 | Swift Guardian; Beastmaster's Call; Their Master's Call |
| mature animal companion | 3 | 0 | Incredible Companion (Druid); Incredible Companion (Ranger); Chorus Companion |
| construct companion | 2 | 0 | No! No! I Created You!; Advanced Construct Companion |
| animal companion or familiar | 1 | 1 | Minion Guise |
| dragon companion with the mount special ability | 1 | 1 | Winged Leap |
| an animal companion or familiar | 1 | 0 | Undead Companion |
| animal companion that's large or greater | 1 | 1 | Bestial Protection |
| animal companion with an agile or finesse unarmed attack | 1 | 1 | Nature's Precision |
| dragon companion with a support benefit that includes damage | 1 | 1 | War Rider Stance |
| animal companion with antlers, head, or horn unarmed attack | 1 | 1 | Ferocious Charge |
| animal companion with a foot, hoof, or talon unarmed attack | 1 | 1 | Running Kick |
| animal companion with a jaws or fangs unarmed attack | 1 | 1 | Sinking Jaws |
| animal companion with a tail unarmed attack | 1 | 1 | Sweeping Tail |
| animal companion with a claw, fist, pincer, or talon unarmed attack | 1 | 1 | Vicious Rend |
| spirit familiar | 1 | 0 | Apparition Cloud |
| a mature animal companion or an advanced construct companion | 1 | 1 | Beast Lord Dedication |
| animal companion with wings | 1 | 1 | Billowing Wings |
| at least one inactive undead companion whose remains or anchor are currently in your possession. | 1 | 1 | Their Master's Call |
| animal companion, pet, or bonded animal | 1 | 0 | Ferocious Beasts |
| familiar or nimble or savage animal companion | 1 | 1 | Reincarnated Companion |

### verificabile: incantesimi/capacita' di lanciare (53 stringhe, 75 occorrenze)

Trattamento proposto: Estendere checkSpellcastingPrereq con lookup per nome incantesimo in repertorio/libro/innati.

| Prerequisito | n. talenti | archetipo | Esempi |
|---|---|---|---|
| warden spells | 7 | 1 | Magic Hide; Snare Hopping; Natural Conduit |
| counterspell | 6 | 2 | Shrink Spell; Sin Counterspell; Clever Counterspell |
| divine spells | 3 | 0 | Prayer-Touched Weapon; Consecrate Spell; Purifying Breeze |
| bloodline spell | 3 | 0 | Advanced Bloodline; Greater Bloodline; Bloodline Focus |
| ability to cast fireball | 3 | 3 | Lingering Flames; Scattered Fire; Smoldering Explosion |
| bloodline that grants divine spells | 2 | 0 | Blessed Blood (Sorcerer); Divine Evolution |
| ability to cast mage hand | 2 | 2 | Agile Hand; Forceful Push |
| ability to cast shield | 2 | 2 | Barrier Shield; Cautious Word |
| initial revelation spell | 2 | 0 | Advanced Revelation; Greater Revelation |
| ability to cast obscuring mist | 2 | 2 | Drenching Mist; Obscured Terrain |
| flexible spell preparation | 1 | 1 | Flexible Spellcaster Dedication |
| at least one spell with the air, cold, earth, fire, plant, or water trait | 1 | 1 | Geomancer Dedication |
| bloodline that grants arcane spells | 1 | 0 | Arcane Evolution |
| ability to cast harm | 1 | 1 | Command Corpse |
| reach spell or widen spell | 1 | 0 | Knowledge of Shapes |
| curriculum spells | 1 | 0 | Linked Focus |
| bloodline the grants occult spells | 1 | 0 | Occult Evolution |
| bloodline that grants primal spells | 1 | 0 | Primal Evolution |
| ability to cast light | 1 | 1 | Shining Arms |
| ability to cast summon instrument | 1 | 1 | Summon Ensemble |
| ability to cast sigil | 1 | 1 | Tracing Sigil |
| ability to cast dancing lights | 1 | 1 | Wild Lights |
| animal feature warden spell | 1 | 0 | Animal Strength |
| ability to cast animate rope | 1 | 1 | Animate Net |
| ability to cast mirror image | 1 | 1 | Confounding Image |
| ability to cast floating disk | 1 | 1 | Disk Rider |
| ability to cast summon undead | 1 | 1 | Necrologist Dedication |
| ability to cast sleep | 1 | 1 | Uneasy Rest |
| ability to cast grease | 1 | 1 | Volatile Grease |
| necromancer initial school spell or death initial domain spell | 1 | 1 | Advanced Hallowed Spell |
| ability to cast a ritual | 1 | 1 | Familiar Ritualist |
| at least one summon spell in your spellbook or repertoire | 1 | 0 | Mythic Allies |
| ability to cast vampiric touch | 1 | 1 | Siphoning Touch |
| bloodline that grants divine or occult spells | 1 | 0 | Soulsight (Sorcerer) |
| ability to cast vampiric feast | 1 | 1 | Steal Vitality |
| at least one primal innate spell | 1 | 0 | First World Adept |
| devotion spells | 1 | 0 | Devoted Focus |
| dimensional assault focus spell | 1 | 0 | Dimensional Disappearance |
| ability to cast wall of fire | 1 | 1 | Surrounding Flames |
| ability to cast black tentacles | 1 | 1 | Toppling Tentacles |
| ki spells | 1 | 0 | Wronged Monk's Wrath |
| conflux spells | 1 | 0 | Conflux Focus |
| ability to cast cloudkill | 1 | 1 | Directed Poison |
| one or more domain spells | 1 | 0 | Domain Focus |
| grave spells | 1 | 0 | Grave Focus |
| link spells | 1 | 0 | Link Focus |
| ability to cast the detect magic cantrip | 1 | 0 | Arcane Sight |
| shory aeromancer or ability to cast fly | 1 | 0 | Shory Aerialist |
| spell repertoire or ability to prepare spells | 1 | 1 | Absorb Spell |
| spellbook | 1 | 1 | Drain Soul Cage |
| dispel magic in your spell repertoire | 1 | 0 | Interweave Dispel |
| ability to cast heal | 1 | 0 | Twist Healing |
| miraculous spell | 1 | 0 | Maker of Miracles |

### verificabile: statistiche/sensi/attacchi/taglia/lignaggio (27 stringhe, 39 occorrenze)

Trattamento proposto: Leggere character.senses/speeds/size/attacchi naturali derivati.

| Prerequisito | n. talenti | archetipo | Esempi |
|---|---|---|---|
| ardande trait, plant trait, or wood trait | 7 | 0 | Caustic Nectar; Wilderness Born; Quick Root |
| claw unarmed attack | 3 | 0 | Accursed Claws; Aggravating Scratch; Spiteful Rake |
| holy or unholy trait | 2 | 0 | Divine Castigation; Sanctify Armament |
| acute scent or scent | 2 | 0 | Supernatural Senses; Instinctive Strike |
| jaws unarmed attack | 2 | 0 | Tenacious Jaws; Energize Bite |
| fly speed of at least 20 feet | 2 | 2 | Dive of the Divine; Glory on High |
| any heritage except strong oak | 1 | 0 | Flexible Form |
| swimming animal heritage, aquatic | 1 | 0 | Land Legs |
| at least one firearm | 1 | 1 | Alkenstar Agent Dedication |
| darkvision | 1 | 0 | Defy the Darkness |
| tusks unarmed attack | 1 | 0 | Demonblood Frenzy |
| tiny size | 1 | 0 | Scurry! |
| tailless alternate form | 1 | 0 | Shifting Faces |
| nagaji venomous spit unarmed attack | 1 | 0 | Venom Gulp |
| fox alternate form | 1 | 0 | Vulpine Scamper |
| expert with at least one type of firearm | 1 | 1 | Beast Gunner Dedication |
| low-light vision or scent | 1 | 0 | Nocturnal Senses |
| unarmed attack with your tongue | 1 | 1 | Slurp Up |
| unarmed attack with your tail | 1 | 1 | Tail Guard |
| fangs unarmed attack | 1 | 0 | Bloodletting Fangs |
| strongjaw kobold heritage, venomtail kobold heritage, dracomancer, or kobold breath | 1 | 0 | Dragonblood Paragon |
| medium size | 1 | 0 | Eerie Compression |
| any feat with the oath trait | 1 | 0 | Enforce Oath |
| medium or small size | 1 | 0 | Enlarged Chassis |
| any nephilim lineage feat | 1 | 0 | Summon Nephilim Kin |
| change shape with a fox alternate form | 1 | 0 | Rampaging Form |
| vivacious speed | 1 | 0 | Vivacious Afterimage |

### verificabile: scelta di classe/sottoclasse/archetipo nei dati del personaggio (102 stringhe, 138 occorrenze)

Trattamento proposto: Leggere la scelta salvata (classSpecializationId, choiceMap del talento, scelta della Dedizione) o il talento di classe collegato.

| Prerequisito | n. talenti | archetipo | Esempi |
|---|---|---|---|
| champion's aura | 6 | 0 | Aura of Courage; Aura of Despair; Expand Aura |
| healing font | 4 | 0 | Healing Hands; Restorative Channel; Heroic Recovery |
| harmful font or healing font | 4 | 0 | Versatile Font; Sacred Ground; Cast Down |
| harmful font | 3 | 0 | Harming Hands; Command Undead; Improved Command Undead |
| alchemical sciences methodology | 3 | 0 | Personalized Poisoning; Alchemical Discoveries; Share Tincture |
| cleric with a negative font, oracle of bones, or necromancer wizard | 3 | 0 | Undying Conviction; Necromancer's Visage; Sepulchral Sublimation |
| acrobat, celebrity, dandy, or gladiator dedication | 3 | 3 | Operatic Adventurer; Costume Change; More Real Than Real |
| ruffian racket | 2 | 0 | Brutal Beating; Vicious Debilitations |
| mastermind racket | 2 | 0 | Clever Gambit; Methodical Debilitations |
| scoundrel racket | 2 | 0 | Distracting Feint; Tactical Debilitations |
| thief racket | 2 | 0 | Unbalancing Blow; Precise Debilitations |
| forensic medicine methodology | 2 | 0 | Scalpel's Point; Surgical Shock |
| puppeteer fatal method | 2 | 0 | Conjurer of Corpses; Beckoning Dirge |
| way of the drifter | 2 | 0 | Drifter's Juke; Disruptive Blur |
| way of the vanguard | 2 | 0 | Phalanx Breaker; Blast Tackle |
| guardian's calling | 2 | 0 | Repel Assault; Windborne Shove |
| way of the sniper | 2 | 0 | Sniper's Aim; Headshot |
| way of the triggerbrand | 2 | 0 | Triggerbrand Salvo; Triggerbrand Blitz |
| heaven stance | 2 | 2 | Skyseeker; Cross the Final Horizon |
| redemption causes) | 2 | 0 | Blessed Counterstrike; Instrument of Zeal |
| empiricism methodology | 2 | 0 | Empiricist's Eye; Forensic Countermeasures |
| obedience causes) | 2 | 0 | Gruesome Strike; Instrument of Slaughter |
| fiendsbane oath | 2 | 0 | Anchoring Aura; Banishing Blow |
| acrobat or gladiator dedication | 2 | 2 | Tempo Shift; Fight Choreography |
| grandeur cause | 1 | 0 | Brilliant Flash |
| gunslinger or dual-weapon warrior dedication | 1 | 0 | Dual-Weapon Reload |
| obedience cause | 1 | 0 | Iron Repercussions |
| justice cause | 1 | 0 | Nimble Reprisal |
| desecration cause | 1 | 0 | Ongoing Selfishness |
| liberation cause | 1 | 0 | Unimpeded Step |
| iniquity cause | 1 | 0 | Vicious Vengeance |
| redemption cause | 1 | 0 | Weight of Guilt |
| acrobat's calling | 1 | 0 | Feet That Stride the Sky |
| can't have a patron deity | 1 | 0 | Godless Healing |
| thief's calling | 1 | 0 | Hands That Unweave Disaster |
| guardian or knight vigilant dedication | 1 | 0 | Phalanx Formation |
| way of the spellshot | 1 | 1 | Spellshot Dedication |
| handler's calling | 1 | 0 | Storied Companion |
| paladin cause | 1 | 0 | Vengeful Oath |
| demagogue's calling or thespian's calling | 1 | 0 | Cutting Rebuke |
| empiricism or interrogation methodology | 1 | 0 | Lie Detector |
| hunter's calling | 1 | 0 | Read the Wind |
| celebrity archetype | 1 | 1 | You're an Embarrassment! |
| awakened mind | 1 | 0 | Natural Ambassador |
| weremoose | 1 | 1 | Antler Rush |
| werebear | 1 | 1 | Bear Hug (Werecreature) |
| reaper fatal method | 1 | 0 | Bind Heroic Spirit |
| werecrocodile | 1 | 1 | Death Roll |
| werebat | 1 | 1 | Echolocation |
| weretiger | 1 | 1 | Fearful Symmetry |
| wereshark | 1 | 1 | Feeding Frenzy |
| tangled forest stance) | 1 | 1 | Five-Breath Vanguard Dedication |
| sage's calling | 1 | 0 | Mythic Counterspell |
| werewolf | 1 | 1 | Pack Attack |
| way of the pistolero | 1 | 0 | Pistolero's Challenge |
| wererat | 1 | 1 | Plague Rat |
| wereboar | 1 | 1 | Rushing Boar |
| deity who grants heal divine font | 1 | 0 | Bless Tonic |
| deity who grants harm divine font | 1 | 0 | Bless Toxin |
| arcane school | 1 | 0 | Advanced School Spell |
| divine font | 1 | 0 | Martyr |
| guardian or sentinel dedication | 1 | 0 | Mighty Bulwark |
| at least two other class feats from the oozemorph archetype | 1 | 1 | Ooze Empathy |
| divine or occult patron | 1 | 0 | Spirit Familiar (Witch) |
| arcane or primal patron | 1 | 0 | Stitched Familiar |
| hunter automaton | 1 | 0 | Arcane Camouflage |
| warrior automaton | 1 | 0 | Arcane Slam |
| mage automaton | 1 | 0 | Core Attunement |
| sharpshooter automaton | 1 | 0 | Rain of Bolts |
| caretaker's calling | 1 | 0 | Call From Death's Door |
| wandering reverie subconscious mind | 1 | 0 | Dream Guise |
| eldritch trickster racket | 1 | 0 | Eldritch Debilitations |
| emotional acceptance subconscious mind | 1 | 0 | Emotional Surge |
| precise discipline subconscious mind | 1 | 0 | Impose Order (Psychic) |
| artisan's calling | 1 | 0 | Mythic Containment |
| at least one stance feat | 1 | 0 | Prevailing Position |
| gathered lore subconscious mind | 1 | 0 | Scour the Library |
| spirit grim fascination | 1 | 0 | Become as Spirit |
| champion's reaction that grants an ally resistance to an enemy's damage (including the grandeur, justice, liberation, | 1 | 0 | Blessed Counterstrike |
| arcane evolution or primal evolution | 1 | 0 | Greater Physical Evolution |
| divine evolution or occult evolution | 1 | 0 | Greater Spiritual Evolution |
| redeemer cause | 1 | 0 | Lasting Doubt |
| liberator cause | 1 | 0 | Liberating Stride |
| interrogation methodology | 1 | 0 | Make 'Em Sweat |
| celebrity or dandy dedication | 1 | 1 | Perfect Pitch |
| bone grim fascination | 1 | 0 | Reinforced Skeleton |
| ricochet stance | 1 | 0 | Ricochet Feint |
| blood grim fascination | 1 | 0 | Sanguine Mastery |
| flesh grim fascination | 1 | 0 | Thick Skin |
| acrobat or dandy dedication | 1 | 1 | Fit for the Role |
| celebrity or gladiator dedication | 1 | 1 | It's Not Over |
| at least two stances | 1 | 0 | Fuse Stance |
| arcane evolution or occult evolution | 1 | 0 | Greater Mental Evolution |
| divine evolution or primal evolution | 1 | 0 | Greater Vital Evolution |
| one or more stance impulses that affect your kinetic aura | 1 | 0 | Imperious Aura |
| blessed counterstrike feat or retributive strike reaction, champion's reaction that grants an ally resistance to an enemy's damage (including the grandeur, justice, liberation, | 1 | 0 | Instrument of Zeal |
| opening stance (fighter) | 1 | 0 | Master of Many Styles |
| reflexive stance (monk) | 1 | 0 | Master of Many Styles |
| liturgist practice, at least one animist stance | 1 | 0 | Cycle of Souls |
| hunter's edge | 1 | 0 | Manifold Edge |
| bloodline paragon | 1 | 0 | Bloodline Perfection |
| patron's gift | 1 | 0 | Patron's Truth |

### verificabile: privilegio di classe o nome di azione/feature (non riconosciuto) (101 stringhe, 201 occorrenze)

Trattamento proposto: Verificare il privilegio di classe (nome in classFeatures al livello) oltre a hasClassGrantedPrerequisite.

| Prerequisito | n. talenti | archetipo | Esempi |
|---|---|---|---|
| spellstrike | 21 | 0 | Magus's Analysis; Expansive Spellstrike; Devastating Spellstrike |
| focus pool | 11 | 1 | Force Fang; Dissolution's Clarity; Energized Font |
| debilitating strike | 8 | 0 | Eldritch Debilitations; Methodical Debilitations; Precise Debilitations |
| arcane cascade | 7 | 0 | Convergent Tides; Burning Cascade; Student of the Staff |
| exploit vulnerability | 6 | 0 | Esoteric Warden; Breached Defenses; Sympathetic Vulnerabilities |
| envenom | 5 | 0 | Lesser Enhance Venom; Debilitating Venom; Restoring Blood |
| holy | 5 | 0 | Aura of Courage; Sense Unholiness; Aura of Righteousness |
| unholy | 5 | 0 | Aura of Despair; Sense Holiness; Pale Horse |
| arcane bond | 5 | 0 | Call Wizardly Tools; Linked Focus; Bond Conservation |
| class granting no more hit points per level than 8 + your constitution modifier | 5 | 5 | Champion Resiliency; Exemplar Resiliency; Fighter Resiliency |
| intercept attack | 4 | 0 | Energy Interceptor; Disarming Intercept; Get Behind Me! |
| living hair | 4 | 0 | Syu Tak-nwa's Skillful Tresses; Syu Tak-nwa's Deadly Hair; Syu Tak-nwa's Hexed Locks |
| breath of the dragon | 4 | 0 | Energize Bite; Formidable Breath; Debilitating Breath |
| offensive boost | 4 | 0 | Distracting Explosion; Helpful Tinkering; Boost Modulation |
| opportune riposte | 3 | 0 | Reflexive Riposte; Impossible Riposte; Parry and Riposte |
| masterful hunter | 3 | 0 | Manifold Edge; Masterful Companion; Legendary Shot |
| inner upheaval | 2 | 0 | Elemental Fist; Ki Cutting Sight |
| mastery of life | 2 | 0 | Invert Harm; Overwhelming Harm |
| death | 2 | 0 | Invert Harm; Overwhelming Harm |
| class granting no more hit points per level than 10 + your constitution modifier | 2 | 2 | Barbarian Resiliency; Guardian Resiliency |
| aggressive block or brutish shove | 2 | 0 | Powerful Shove; Flinging Shove |
| mortal weakness or personal antithesis | 2 | 0 | Sympathetic Vulnerabilities; Twin Weakness |
| sky | 2 | 2 | Skyseeker; Cross the Final Horizon |
| poisoned sticks | 2 | 2 | Venomous Weapons; Deathblow |
| stones | 2 | 2 | Venomous Weapons; Deathblow |
| blessed armament | 2 | 0 | Radiant Armament; Armament Paragon |
| blessed shield | 2 | 0 | Shield of Reckoning; Shield Paragon |
| blessed swiftness | 2 | 0 | Spectral Advance; Swift Paragon |
| guiding shot or set-up strike | 2 | 0 | Targeting Strike; Fortunate Blow |
| startling appearance | 2 | 2 | Frightening Appearance; Stunning Appearance |
| champion's reaction that grants extra damage with your strikes (including the desecration, iniquity, | 2 | 0 | Gruesome Strike; Instrument of Slaughter |
| predictive purchase | 2 | 0 | Implausible Purchase (Investigator); Implausible Purchase (Rogue) |
| ability to select ancestry feats from multiple ancestries | 1 | 0 | Different Worlds |
| precise strike | 1 | 0 | Flying Blade |
| assurance in that skill | 1 | 0 | Automatic Knowledge |
| battle creed | 1 | 1 | Battle Harbinger Dedication |
| permanent unarmed claw or talon attack (such as one granted by your ancestry or a graft) | 1 | 1 | Clawdancer Dedication |
| elemental magic | 1 | 1 | Elementalist Dedication |
| courtly graces or streetwise | 1 | 0 | Leverage Connections |
| connections or criminal connections | 1 | 0 | Quick Contacts |
| deity that allows clerics to have both fonts | 1 | 0 | Versatile Font |
| warrior of legend | 1 | 1 | Warrior of Legend Dedication |
| wellspring magic | 1 | 1 | Wellspring Mage Dedication |
| beastkin | 1 | 1 | Beastkin Resilience |
| touch of the void | 1 | 0 | Cruelty |
| expert overdrive | 1 | 0 | Dual-Form Weapon |
| shields of the spirit | 1 | 0 | Security |
| able to create or control undead | 1 | 0 | Undying Conviction |
| ability to communicate with some type of animals (such as bats or arthropods) | 1 | 0 | Animal Speaker |
| hidden thorn or thorned rose | 1 | 0 | Murderous Thorns |
| confident finisher | 1 | 0 | Precise Finisher |
| animal empathy or the ability to speak with a type of animal | 1 | 1 | Wild Speech |
| ruffian rogue | 1 | 0 | Ambushing Knockdown |
| bomber's field discovery, directional bombs, or expanded splash | 1 | 1 | Controlled Blast |
| weapon specialization | 1 | 0 | Deadly Aim |
| pickpocket skill feat | 1 | 1 | Larcenous Hand |
| initial modification | 1 | 0 | Manifold Modifications |
| overdrive | 1 | 0 | Overdrive Ally |
| perpetual infusions | 1 | 0 | Perpetual Breadth |
| bravery | 1 | 0 | Resounding Bravery |
| blessing of the devoted | 1 | 0 | Second Blessing |
| benefactor's strike, dracomancer, or kobold breath | 1 | 0 | Draconic Paragon |
| efficient alchemy | 1 | 0 | Advanced Efficient Alchemy |
| drilled reactions | 1 | 0 | Drilled Reflexes |
| strategic strike | 1 | 0 | Ongoing Strategy |
| powerful alchemy | 1 | 0 | Potent Poisoner |
| mortal weakness | 1 | 0 | Share Weakness |
| holy or unholy | 1 | 0 | Aura of Faith |
| inevitable return | 1 | 0 | Endless Return |
| ability to create or control undead | 1 | 0 | Necromancer's Visage |
| soulsight | 1 | 0 | Shared Sight |
| grit | 1 | 0 | Unshakable Grit |
| tenacity | 1 | 0 | Unshakable Grit |
| eclectic sword training | 1 | 0 | Eclectic Sword Mastery |
| exalt | 1 | 0 | Aura of Vengeance |
| drain bonded item | 1 | 1 | Drain Soul Cage |
| exalted reaction | 1 | 0 | Exalted Greatness |
| strike as a single action (such as pounce) or have identified a creature with such an ability in combat | 1 | 1 | Pounce Mimicry |
| dragon shape, elemental shape, plant shape, or soaring shape | 1 | 0 | Reactive Transformation |
| ability to permanently create or control undead | 1 | 0 | Sepulchral Sublimation |
| come | 1 | 0 | Vengeful Strike |
| get me | 1 | 0 | Vengeful Strike |
| initial deed that allows you to interact to draw a weapon | 1 | 0 | Hair Trigger |
| draconic exemplar associated with a specific plane (such as a diabolic dragon or empyreal dragon) | 1 | 0 | Ascendant Blood |
| harm | 1 | 0 | Twist Healing |
| hatchling flight | 1 | 0 | Wyrmling Flight |
| embodiment of balance or cleric | 1 | 0 | Echoing Channel |
| precise strike 6d6 | 1 | 0 | Lethal Finisher |
| greater weapon specialization | 1 | 1 | Mythic Weapon Specialization |
| perfect ki expert or perfect ki exemplar | 1 | 1 | Perfect Ki Grandmaster |
| intercept attack or shield block | 1 | 0 | Quick Vengeance |
| celebrity or dandy | 1 | 1 | Tragic Lament |
| archwizard's spellcraft | 1 | 0 | Archwizard's Might |
| wholeness of body | 1 | 0 | Endurance of the Rooted Tree |
| epitaph | 1 | 0 | Mortem Ultimatum |
| oracular clarity | 1 | 0 | Oracular Providence |
| magnum opus | 1 | 0 | Perfect Encore |
| dueling riposte, mirror shield, or twin riposte | 1 | 0 | Reflecting Riposte |
| improved flexibility | 1 | 0 | Ultimate Flexibility |
| unimpeded journey | 1 | 0 | Ultimate Skirmisher |
| stunning fist | 1 | 0 | Vitality-Manipulating Stance |

## Stringhe che sono nomi di talento (solo motivo di rifiuto fuorviante)

Totale 871 stringhe. Trattamento proposto: nel fallback finale, se `getFeatById(slug)` esiste, restituire `reason: 'Requires <nome talento>'` invece di "Unknown prerequisite". Le 40 piu' frequenti (quasi tutte Dedizioni o talenti di archetipo):

| Prerequisito | n. talenti | archetipo | Esempi |
|---|---|---|---|
| werecreature dedication | 28 | 28 | Animal Fleetness; Beastkin Resilience; Feral Senses |
| pathfinder agent dedication | 24 | 24 | Careful Explorer; Dead Reckoning; Deft Cooperation |
| mortal herald dedication | 23 | 23 | Domain Embodiment; Fear of God; Flash of Omnipresence |
| spell trickster dedication | 22 | 22 | Agile Hand; Barrier Shield; Forceful Push |
| lastwall sentry dedication | 21 | 21 | Always Ready; Bless Shield; Eye of Ozem |
| knight vigilant dedication | 20 | 20 | Divine Healing; Interrupt Charge; Unshakable Idealism |
| beastmaster dedication | 19 | 19 | Additional Companion; Heal Animal; Mature Beastmaster Companion |
| vigilante dedication | 19 | 19 | Executioner Weapon Training; Harsh Judgement; Hidden Magic |
| cavalier dedication | 18 | 18 | Born in the Saddle; Cavalier's Banner; Cavalier's Charge |
| swordmaster dedication | 18 | 18 | Improvised Crafting; Physical Training; Protect Ally |
| marshal dedication | 17 | 17 | Devrin's Cunning Stance; Dread Marshal Stance; Inspiring Marshal Stance |
| broken chain dedication | 16 | 14 | Bloc Tactics; Break the Cycle; Release Me! |
| eternal legend dedication | 16 | 16 | Demolishing Knockback; Earth to Heavens Strike; Faultless Defense |
| apocalypse rider dedication | 15 | 15 | Behold, a Pale Horse; History of Violence; Jousting Mount |
| wildspell dedication | 15 | 15 | Burning Surge; Extend Surge; Invigorating Surge |
| dandy dedication | 14 | 14 | Ivy District Influencer; Distracting Flattery; Gossip Lore |
| clawdancer dedication | 14 | 14 | Claw Snag; Dashing Pounce; Talon Sweep |
| pactbinder dedication | 14 | 14 | Pact of Fey Glamour; Pact of Huldra's Renewal; Sociable Vow |
| knight reclaimant dedication | 14 | 14 | Ashen Veil; Voice Cold as Death; Invoke the Crimson Oath |
| heroic scion dedication | 14 | 14 | Avoid Fate's Gaze; I've Been Here Before; Internal Dialogue |
| prophesied monarch dedication | 14 | 13 | Bloom of Health; Decree of Banishment; Decree of Prosperity |
| marine marauder dedication | 13 | 13 | Aquatic Pirouette; Like a Fish in Water; Marine Combat Training |
| winged warrior dedication | 13 | 13 | Battering Wings; Gusting Spell; Wing Bounce |
| iridian choirmaster dedication | 13 | 13 | Lesson of the Broken Wing; Lesson of the Circling Gale; Ensnaring Disarm |
| fan dancer dedication | 13 | 13 | Petal Step; Solo Dancer; Twirl Through |
| ascended celestial dedication | 13 | 13 | Aegis for the Innocent; Ascend; Channel Divine Spark |
| godling dedication | 13 | 13 | Claim Cardinal Domains; Divine Invulnerability; Heroic Weakness |
| aldori duelist dedication | 12 | 12 | Dueling Acumen; Aldori Parry; Duelist's Edge |
| undersea privateer dedication | 12 | 12 | Anchor Stance; Fast Swimmer; Trained Swimmer |
| hellknight dedication | 12 | 12 | Ardent Armiger; Armiger's Protection; Diabolic Certitude |
| dragon disciple dedication | 12 | 12 | Claws of the Dragon; Draconic Scent (Dragon Disciple); Dragon Arcana |
| veil dancer dedication | 12 | 12 | Contingency Leap; Dimensional Pilfer; Gossamer Blade |
| bellflower tiller dedication | 12 | 12 | Crop Protection; Harvest Moon; Unassuming Laborer |
| qi spells | 12 | 0 | Harmonize Self; Advanced Qi Spells; Align Qi |
| spirit warrior dedication | 12 | 12 | Kaiju Defense Oath; Sacred Wilds Oath; Tricksterbane Oath |
| worm caller dedication | 12 | 12 | Worm Sense; Wormskin; Inexorable |
| living nexus dedication | 11 | 11 | Inspired Memory; Aether Blast; The Taste of Magic |
| wrestler dedication | 11 | 11 | Disengaging Twist; Elbow Breaker; Suplex |
| wild mimic dedication | 11 | 11 | Ferocity Mimicry; Rend Mimicry; Electrogenesis |
| thlipit contestant dedication | 11 | 11 | Fly Swat; Lassoing Lash; Powerful Lash |
