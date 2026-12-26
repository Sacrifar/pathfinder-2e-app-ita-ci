# Matrice di test archetipi

Generato da `src/audit/archetype-testmatrix.audit.test.ts` (`npm run audit:effects -- src/audit/archetype-testmatrix.audit.test.ts`). Non modificare a mano.

Archetipi (dedizioni): 237; talenti archetipo totali: 2211; talenti senza alcun finding: 2211/2211.

Controlli per talento (base Mago L=max(2,livello talento); percorso UI parseFeatChoices + calculateDedicationAdditionalChoices + parseGrantedItems + applyFeatSelection): slot di classe e slot Archetipo Gratuito, NaN/abilita fasulle/proprieta undefined, slot class==FA, coerenza regole Foundry (ActiveEffectLike abilita, Sense, BaseSpeed, Resistance, MartialProficiency, GrantItem) e testi (TEXT_*), gate di livello (PG L2 con talento di livello piu alto). Per archetipo: rimozione Dedizione (A1) e livello su-giu (maxL->1->maxL, maxL->2->maxL) con tutti i membri (max 80).

Regole con `predicate` sono classificate "situazionali" (toggle/tavolo) e non producono finding: vedi sezione Eccezioni.

## Bug per codice

| Codice | Bug | Gravita | Occorrenze | Descrizione |
|---|---|---|---|---|

## Per archetipo

| Archetipo | Talenti (incl. dedizione) | Esito | Bug ID |
|---|---|---|---|
| (senza-dedizione:gelid-shard) | 10 | OK | - |
| (senza-dedizione:sanguimancer) | 4 | OK | - |
| (senza-dedizione:splinter-of-finality) | 10 | OK | - |
| (senza-dedizione:ursine-avenger-hood) | 10 | OK | - |
| Acrobat | 16 | OK | - |
| Alchemist | 6 | OK | - |
| Aldori Duelist | 14 | OK | - |
| Alkenstar Agent | 4 | OK | - |
| Alter Ego | 11 | OK | - |
| Animal Trainer | 6 | OK | - |
| Animist | 7 | OK | - |
| Archaeologist | 6 | OK | - |
| Archer | 6 | OK | - |
| Artillerist | 7 | OK | - |
| Assassin | 8 | OK | - |
| Avenger | 5 | OK | - |
| Barbarian | 6 | OK | - |
| Bard | 9 | OK | - |
| Bastion | 5 | OK | - |
| Battle Harbinger | 12 | OK | - |
| Beast Gunner | 6 | OK | - |
| Beastmaster | 24 | OK | - |
| Bellflower Tiller | 13 | OK | - |
| Blackjacket | 8 | OK | - |
| Blessed One | 4 | OK | - |
| Bloodrager | 8 | OK | - |
| Bounty Hunter | 5 | OK | - |
| Bright Lion | 8 | OK | - |
| Bullet Dancer | 5 | OK | - |
| Butterfly Blade | 6 | OK | - |
| Campfire Chronicler | 9 | OK | - |
| Captain | 11 | OK | - |
| Captivator | 11 | OK | - |
| Cathartic Mage | 7 | OK | - |
| Cavalier | 22 | OK | - |
| Celebrity | 14 | OK | - |
| Champion | 7 | OK | - |
| Chelaxian Scion | 4 | OK | - |
| Chronoskimmer | 11 | OK | - |
| Clawdancer | 15 | OK | - |
| Cleric | 7 | OK | - |
| Clockwork Reanimator | 10 | OK | - |
| Commander | 6 | OK | - |
| Corpse Tender | 5 | OK | - |
| Crossbow Infiltrator | 9 | OK | - |
| Crystal Keeper | 5 | OK | - |
| Cultivator | 10 | OK | - |
| Curse Maelstrom | 8 | OK | - |
| Dandy | 17 | OK | - |
| Demolitionist | 5 | OK | - |
| Draconic Acolyte | 12 | OK | - |
| Dragon Disciple | 14 | OK | - |
| Drake Rider | 10 | OK | - |
| Druid | 18 | OK | - |
| Dual-Weapon Warrior | 5 | OK | - |
| Duelist | 5 | OK | - |
| Eagle Knight | 11 | OK | - |
| Edgewatch Detective | 4 | OK | - |
| Eldritch Archer | 11 | OK | - |
| Eldritch Researcher | 11 | OK | - |
| Elementalist | 11 | OK | - |
| Exemplar | 6 | OK | - |
| Exorcist | 5 | OK | - |
| Familiar Master | 6 | OK | - |
| Familiar Sage | 11 | OK | - |
| Fan Dancer | 14 | OK | - |
| Field Propagandist | 9 | OK | - |
| Fighter | 6 | OK | - |
| Firebrand Braggart | 8 | OK | - |
| Firework Technician | 6 | OK | - |
| Five-Breath Vanguard | 5 | OK | - |
| Flexible Spellcaster | 1 | OK | - |
| Folklorist | 5 | OK | - |
| Game Hunter | 3 | OK | - |
| Geomancer | 10 | OK | - |
| Ghost | 13 | OK | - |
| Ghost Eater | 4 | OK | - |
| Ghost Hunter | 6 | OK | - |
| Ghoul | 17 | OK | - |
| Gladiator | 8 | OK | - |
| Golden League Xun | 5 | OK | - |
| Golden Legionnaire | 13 | OK | - |
| Golem Grafter | 5 | OK | - |
| Guardian | 7 | OK | - |
| Guerrilla | 12 | OK | - |
| Gunslinger | 7 | OK | - |
| Halcyon Speaker | 16 | OK | - |
| Hallowed Necromancer | 7 | OK | - |
| Harrower | 8 | OK | - |
| Hedge Mage | 12 | OK | - |
| Hellbound Aspirant | 10 | OK | - |
| Hellbreaker | 11 | OK | - |
| Hellknight | 24 | OK | - |
| Herbalist | 6 | OK | - |
| Horizon Walker | 7 | OK | - |
| Infernal Pactbreaker | 14 | OK | - |
| Inventor | 6 | OK | - |
| Investigator | 7 | OK | - |
| Iridian Choirmaster | 15 | OK | - |
| Jalmeri Heavenseeker | 7 | OK | - |
| Juggler | 6 | OK | - |
| Kineticist | 7 | OK | - |
| Kitharodian Actor | 10 | OK | - |
| Knight Reclaimant | 17 | OK | - |
| Knight Vigilant | 21 | OK | - |
| Lastwall Sentry | 25 | OK | - |
| Lepidstadt Surgeon | 10 | OK | - |
| Lich | 7 | OK | - |
| Linguist | 7 | OK | - |
| Lion Blade | 11 | OK | - |
| Living Monolith | 7 | OK | - |
| Living Nexus | 12 | OK | - |
| Living Vessel | 7 | OK | - |
| Loremaster | 5 | OK | - |
| Magaambyan Attendant | 19 | OK | - |
| Magic Warrior | 4 | OK | - |
| Magus | 8 | OK | - |
| Mammoth Lord | 11 | OK | - |
| Marine Marauder | 13 | OK | - |
| Marshal | 19 | OK | - |
| Martial Artist | 9 | OK | - |
| Mauler | 5 | OK | - |
| Medic | 6 | OK | - |
| Midnight Illusionist | 9 | OK | - |
| Mind Smith | 11 | OK | - |
| Monk | 7 | OK | - |
| Mortal Herald | 29 | OK | - |
| Mummy | 12 | OK | - |
| Munitions Master | 6 | OK | - |
| Nantambu Chime-Ringer | 5 | OK | - |
| Necrologist | 12 | OK | - |
| Necromancer | 9 | OK | - |
| Nidalese Horselord | 11 | OK | - |
| Oatia Skysage | 12 | OK | - |
| Oozemorph | 8 | OK | - |
| Oracle | 8 | OK | - |
| Ostilli Host | 12 | OK | - |
| Overwatch | 9 | OK | - |
| Pactbinder | 15 | OK | - |
| Pactbound | 6 | OK | - |
| Palatine Detective | 9 | OK | - |
| Pathfinder Agent | 24 | OK | - |
| Pirate | 11 | OK | - |
| Pistol Phenom | 7 | OK | - |
| Poisoner | 6 | OK | - |
| Prophet of Kalistrade | 9 | OK | - |
| Provocator | 6 | OK | - |
| Psychic | 7 | OK | - |
| Psychic Duelist | 4 | OK | - |
| Pure Legion Enforcer | 10 | OK | - |
| Ranger | 5 | OK | - |
| Razmiran Priest | 5 | OK | - |
| Reanimator | 6 | OK | - |
| Red Mantis Assassin | 11 | OK | - |
| Ritualist | 6 | OK | - |
| Rivethun Emissary | 10 | OK | - |
| Rivethun Invoker | 7 | OK | - |
| Rivethun Involutionist | 6 | OK | - |
| Rogue | 6 | OK | - |
| Rose Warden | 9 | OK | - |
| Runelord | 9 | OK | - |
| Runescarred | 4 | OK | - |
| Runesmith | 7 | OK | - |
| Scion of Domora | 8 | OK | - |
| Scout | 6 | OK | - |
| Scroll Trickster | 5 | OK | - |
| Scrollmaster | 13 | OK | - |
| Scrounger | 4 | OK | - |
| Seneschal Witch | 9 | OK | - |
| Sentinel | 4 | OK | - |
| Shadowcaster | 7 | OK | - |
| Shadowdancer | 7 | OK | - |
| Shieldmarshal | 4 | OK | - |
| Sister of the Golden Erinys | 8 | OK | - |
| Sixth Pillar | 5 | OK | - |
| Sleepwalker | 10 | OK | - |
| Snarecrafter | 11 | OK | - |
| Sniping Duo | 9 | OK | - |
| Sorcerer | 8 | OK | - |
| Soul Warden | 8 | OK | - |
| Soulforger | 5 | OK | - |
| Spell Trickster | 26 | OK | - |
| Spellmaster | 14 | OK | - |
| Spellshifter | 8 | OK | - |
| Spellshot | 6 | OK | - |
| Spirit Warrior | 13 | OK | - |
| Staff Acrobat | 6 | OK | - |
| Stalwart Defender | 13 | OK | - |
| Starlit Sentinel | 6 | OK | - |
| Starstone Aspirant | 11 | OK | - |
| Steel Falcon | 10 | OK | - |
| Stellar Dancer | 10 | OK | - |
| Sterling Dynamo | 7 | OK | - |
| Stone Brawler | 6 | OK | - |
| Stonebound | 8 | OK | - |
| Student of Perfection | 8 | OK | - |
| Summoner | 9 | OK | - |
| Swarmkeeper | 11 | OK | - |
| Swashbuckler | 6 | OK | - |
| Swordmaster | 20 | OK | - |
| Talisman Dabbler | 4 | OK | - |
| Tattooed Historian | 6 | OK | - |
| Thaumaturge | 6 | OK | - |
| Thlipit Contestant | 12 | OK | - |
| Time Mage | 9 | OK | - |
| Trapsmith | 6 | OK | - |
| Trick Driver | 7 | OK | - |
| Turpin Rowe Lumberjack | 5 | OK | - |
| Twilight Speaker | 7 | OK | - |
| Twilight Talon | 10 | OK | - |
| Ulfen Guard | 7 | OK | - |
| Undead Master | 3 | OK | - |
| Undead Slayer | 9 | OK | - |
| Undersea Privateer | 14 | OK | - |
| Unexpected Sharpshooter | 8 | OK | - |
| Unicorn Rider | 5 | OK | - |
| Vampire | 12 | OK | - |
| Vehicle Mechanic | 7 | OK | - |
| Veil Dancer | 13 | OK | - |
| Venture-Gossip | 7 | OK | - |
| Verduran Shadow | 6 | OK | - |
| Vigilante | 22 | OK | - |
| Viking | 6 | OK | - |
| Vindicator | 4 | OK | - |
| Wandering Chef | 8 | OK | - |
| War Mage | 10 | OK | - |
| Warrior of Legend | 10 | OK | - |
| Weapon Improviser | 6 | OK | - |
| Wellspring Mage | 4 | OK | - |
| Werecreature | 29 | OK | - |
| Wild Hunter | 11 | OK | - |
| Wild Mimic | 12 | OK | - |
| Winged Warrior | 15 | OK | - |
| Witch | 7 | OK | - |
| Wizard | 8 | OK | - |
| World Rouser | 11 | OK | - |
| Worm Caller | 13 | OK | - |
| Wrestler | 12 | OK | - |
| Wylderheart | 8 | OK | - |
| Zephyr Guard | 5 | OK | - |
| Zombie | 11 | OK | - |

## Dettaglio finding

## Eccezioni (regole passive non applicate per scelta)

| Talento | Motivo |
|---|---|
| Animal Fleetness | BaseSpeed con predicato (situazionale) |
| Animist Dedication | B3 situazionale: abilita dell apparizione solo quando si e in sintonia (toggle giornaliero dell Animista), non permanenti |
| Aristocratic Arms | MartialProficiency con predicato (situazionale) |
| Armiger's Protection | MartialProficiency con predicato (situazionale) |
| Armor Specialist | Resistance con predicato (situazionale) |
| Armored Resistance | Resistance con predicato (situazionale) |
| Battle Scars | Resistance con predicato (situazionale) |
| Beastmaster Dedication | B9 falso positivo: concede il compagno animale; i focus spell arrivano da altri talenti beastmaster (gia registrati) |
| Benefactor's Wings | BaseSpeed con predicato (situazionale) |
| Bounty Hunter Dedication | ActiveEffectLike con predicato (situazionale) |
| Canopy Predator | BaseSpeed con predicato (situazionale) |
| Captivator Dedication | ActiveEffectLike con predicato (situazionale) |
| Cathartic Focus Spell | B9 non modellabile: lo spell focus dipende dalla tabella delle emozioni (voce del giornale non presente nei dati) |
| Close Formation | Sense con predicato (situazionale) |
| Crystal Keeper Dedication | Resistance con predicato (situazionale) |
| Disturbing Defense | Resistance con predicato (situazionale) |
| Endure Death's Touch | Resistance con predicato (situazionale) |
| Equitable Defense | Resistance con predicato (situazionale) |
| Eyes of Night (Midnight Illusionist) | Sense con predicato (situazionale) |
| Feral Senses | Sense con predicato (situazionale) |
| Game Hunter Dedication | ActiveEffectLike con predicato (situazionale) |
| Ghostly Resistance | Resistance con predicato (situazionale) |
| Guerrilla Dedication | ActiveEffectLike con predicato (situazionale) |
| Hellknight Preferment | Resistance con predicato (situazionale) |
| Inked Panoply | Resistance con predicato (situazionale) |
| Innate Magical Intuition | B9 falso positivo: Ricordare Conoscenze su incantesimi innati altrui |
| Klingegeist | BaseSpeed con predicato (situazionale) |
| Knight Reclaimant Dedication | B9 falso positivo: abilita Furtivita/Sopravvivenza (ActiveEffectLike) e bonus ai TS; nessun incantesimo |
| Magic Warrior Dedication | B9 falso positivo: Animal Form e solo il riferimento alla maschera; nessun incantesimo |
| Marshal Dedication | ActiveEffectLike con predicato (situazionale) |
| Only My Doom May Claim Me | B7 non applicabile al Mago della matrice: la resistenza dipende dal tipo di danno maledetto del Guerriero (Character.fighterWarriorOfLegend); verificata in dragonDiscipleLabels.test.ts |
| Pirate's Pet | B9 non modellabile: sceglie un incantesimo comune di 1°/2° grado che ha come bersaglio il famiglio (o Phase Familiar); scelta libera su filtro non esprimibile |
| Reactive Resilience | Resistance con predicato (situazionale) |
| Rise Up! | BaseSpeed con predicato (situazionale) |
| Rope Runner | BaseSpeed con predicato (situazionale) |
| Scarred Hide | Resistance con predicato (situazionale) |
| Senses of the Bear | Sense con predicato (situazionale) |
| Sentinel's Orbit | BaseSpeed con predicato (situazionale) |
| Shieldmarshal Dedication | ActiveEffectLike con predicato (situazionale) |
| Soaring Dynamo | BaseSpeed con predicato (situazionale) |
| Soulforger Dedication | B9 falso positivo: armamento soulforged; nessun incantesimo |
| Stalwart Chant | Resistance con predicato (situazionale) |
| Stand for the Fallen | Resistance con predicato (situazionale) |
| Tactile Magic Feedback | B9 falso positivo: senso impreciso spellsense (non un incantesimo) |
| The Devil Inside | Resistance con predicato (situazionale) |
| Uncanny Suction | BaseSpeed con predicato (situazionale) |
| Unshaken in Iron | Resistance con predicato (situazionale) |
| Unstable Patronage | B9 non applicabile: la creatura che lancia la magia e un altro essere (il protetto), non il personaggio |
| Vessel's Form | BaseSpeed con predicato (situazionale) |
| Werecreature Dedication | BaseSpeed con predicato (situazionale) |
| Wylderheart Dedication | B9 falso positivo: concede Additional Lore e iniziativa; i focus spell arrivano da altri talenti wylderheart |
| You Don't Smell Right | Sense con predicato (situazionale) |
| Zephyr Guard Dedication | ActiveEffectLike con predicato (situazionale) |

Tabella esplicita `TABLE_EXCEPTIONS` (slug -> motivo): 1 voci.
