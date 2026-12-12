# Fix dei fuori lista bassi del QA n246

Branch `claude/fix-qa-n246` da `origin/lavoro/migliorie-6` (331b862d8).

## 1. Azioni collegate senza etichetta: a schermo l'infinito dove serve il verbo coniugato
**Causa.** Un collegamento senza etichetta, per esempio `@UUID[Compendium.pf2e.actionspf2e.Item.Tumble Through]`, a schermo diventa il nome italiano dell'azione (`parseUUIDAnnotation`), che è all'infinito: «Rotolare Attraverso». Dopo «Quando» la frase vuole il verbo coniugato.

**Correzione.** Ho aggiunto l'etichetta con la forma giusta per la frase, per esempio `@UUID[…Tumble Through]{Rotoli Attraverso}`. Il codice non cambia: solo i testi.

**Misura.** Script nello scratchpad su tutti i `*.it.json` (azioni, talenti, equipaggiamento, incantesimi, testi delle creature e gli altri). Cercava i collegamenti senza etichetta subito dopo queste parole, anche con «ti» in mezzo: «Quando/quando», «Se/se», «Ogni volta che», «Mentre/mentre», «finché (non)», «Dopo che», «qualora», «non appena». Ha trovato 66 casi. Nei moduli `.ts` (`classFeatureDescriptionsIt` ecc.) nessun caso vero.

**Etichette aggiunte: 73 in 5 file** (conteggio dei `]{` prima e dopo): `feats.it.json` 60, `equipment.it.json` 7, `spells.it.json` 3, `actions.it.json` 2, `equipment-combat.it.json` 1. Il conto comprende anche gli altri schemi corretti più sotto.
- **`feats.it.json`.** I 13 del QA, più gli altri casi dopo le stesse congiunzioni. Forme usate, sempre il nome italiano dell'azione coniugato alla seconda persona:
  - Rotoli Attraverso (Capriola alle Spalle (Spadaccino));
  - Fabbrichi («kit da guaritore», «un oggetto alchemico», «un veleno alchemico», «consumabili alchemici», «Fabbrichi o Guadagni Reddito»);
  - Spingi, Rubi (Furto Sottile), Ricordi Conoscenza (Occhio per il Punto Debole);
  - Menti, Afferri, Sopravvivi, Costringi;
  - Nascondi (un oggetto), Escogiti uno Stratagemma, Segui una Pista, Raccogli Informazioni;
  - Cerchi, Perquisisci, Perlustri, Segui le Tracce, Segui l'Esperto;
  - Rifocalizzi, Lanci un Incantesimo, Congedi;
  - Aiuti, Impersoni, Decifri uno Scritto, Identifichi la Magia, Consumi la Carne;
  - Eviti Attenzioni, Strisci, Guadagni Reddito;
  - talenti collegati: Devii (Deflect Projectile), Blocchi (Shield Block), Prepari Medicina Elementale, Cedi il Controllo.
  - Con «ti» fuori dal collegamento: «Quando ti Esibisci» (3 volte), «quando ti Metti al Riparo» (2).
  - In terza persona: «finché non Prende Fiato» (l'alleato).
  - Catena: «quando Eviti Attenzioni, ti Nascondi, ti Muovi Furtivamente o…» (2 volte).
- **`actions.it.json`.** Hunt Prey: «quando Cerchi la tua preda» e «quando Segui le Tracce **della** tua preda»; qui ho aggiunto «della» perché la frase regga.
- **`equipment.it.json`.**
  - «quando Curi un Veleno o Curi una Malattia» ×2;
  - «mentre Cerchi»;
  - «ogni volta che Salti»;
  - «Ogni volta che Aiuti».
- **`spells.it.json`.** «quando Salti» e «finché non Fuggono» (le creature Immobilizzate).

**Altri schemi, trovati allargando la ricerca** (soggetto o pronome prima del collegamento). Casi chiari, corretti:
- «Se la **Spinta** la farebbe urtare» (`feats.it.json`): qui serve il nome, non il verbo.
- «effetti che ti **Spingono** o ti fanno cadere» (`equipment-combat.it.json`): prima era «che Spingere te o ti fanno».
- «la prima volta ogni round che **Alterni la Postura Elementale**» (`feats.it.json`).
- «la prima volta ogni round che **Sostieni** questo incantesimo» (`spells.it.json`).
- «ti **Muovi Furtivamente** via» e «la **Monti**» (Mount; `feats.it.json`).
- «Esegui un **Passo**, un **Salto** o ti **Alzi**» (`feats.it.json`): qui servono nomi e verbo, non tre infiniti.

**Lasciati com'erano (corretti):**
- «scegli se Spingere o Sbilanciare tutti e tre»: l'infinito è giusto.
- «Finché/Mentre Resilienza della Quercia dura»: l'incantesimo è il soggetto.
- «Quando Blocco col Ventaglio impedisce…»: il talento è il soggetto.
- «Se Pharasma ha deciso…».
- «Quando riesci a usare Nascondersi o Muoversi Furtivamente»: l'infinito è giusto.

**Dubbio, non toccato:** `equipment.it.json`, descrizione con «qualsiasi creatura che @UUID[…Grapple] o Afferra chi lo indossa». A schermo diventa «che Afferrare o Afferra»: l'azione Grapple è già «Afferrare», quindi le due parole coincidono e serve la frase inglese per decidere la resa (per esempio «che lo Afferra o lo Ghermisce»). Da decidere con la fonte.

**Guardia nuova:** `src/i18n/collegamentiAzioniConiugati.test.ts`, aggiunta a `test:guardie`.
- **Cosa controlla:** in tutti i testi dei `*.it.json`, nessun collegamento a un'**azione** (`actionspf2e`) senza etichetta subito dopo una di queste parole, con «ti» facoltativo: «Quando/quando», «Ogni volta che», «ogni round che», «Mentre/mentre», «Se» maiuscolo, «finché non», «Dopo che».
- **Falsi positivi esclusi:**
  - «se» minuscolo («scegli se Spingere» vuole l'infinito);
  - talenti e incantesimi, che dopo «Quando» possono essere il soggetto.
- **Prova sui file di prima:** 56 casi, che coincidono con quelli corretti; ora 0. Frasi giuste e sbagliate nel test.
- **Limite:** guarda solo il primo collegamento dopo la congiunzione. Le catene «A, B o C» vanno controllate a occhio; quelle trovate sono corrette.

## 2. Pescatore di Nebbia: «Harpoon Hook» = «Gancio ad Arpione»
- Voce `"Harpoon Hook": "Gancio ad Arpione"` nella tabella `strikes` di `creatures-summon.json`, letta da `strikeNameIt`: vale per ogni creatura con quel Colpo. Oggi c'è solo il Fogfisher.
- Glossario aggiornato.
- Test in `summonLocalization.test.ts`: `strikeNameIt('Harpoon Hook')` e lo stat block vero del Pescatore di Nebbia.

**In più: «Hand of Fate»** (Chained Norn) restava in inglese solo per una maiuscola. La tabella aveva «Hand Of Fate» = «Mano del Fato», scritto come nel Monster Core, e la ricerca distingue le maiuscole. Ho aggiunto la stessa voce con «of» minuscolo: nessun nome nuovo.

### Altri Colpi senza traduzione nelle creature già tradotte
**Misura.** Test temporaneo, cancellato prima del commit, sul vero `localizeMonsterForDisplay`. Ha guardato tutte le **2681 creature** con il nome italiano e preso gli attacchi che a schermo restano in inglese.
- Il ripiego del n244 (attacco = capacità omonima) è già compreso.
- Tolti 16 nomi d'arma che in italiano restano uguali, perché `equipment.it.json` li ha così: Aklys, Bola, Glaive, Kama, Katana, Khopesh, Kukri, Machete, Main-Gauche, Nunchaku, Ranseur, Sai, Shuriken, Sukgung, Tetsubo, Wakizashi.
- Tolti anche Antenna e Radula, che la tabella traduce con lo stesso nome.

**Risultato: 226 nomi** (più Harpoon Hook e Hand of Fate, corretti sopra), sopra la soglia di 30. Come da brief, **non li ho tradotti**: l'elenco completo è in fondo, per un lotto dedicato. Osservazioni utili per quel lotto:
- Alcuni sono armi con un materiale o una qualità davanti al nome: «Cold Iron Dagger», «Silver Dagger», «Ghostly Rapier», «Ghostly Shortsword», «Star Greatsword», «Keen Striking Arquebus». Una regola «materiale + arma» ne coprirebbe parecchi con i nomi già approvati.
- Molti sono oggetti di scena dei PNG (Pewter Mug, Book, Gavel, Quill Pen, Scalpel, Bottle…): nomi comuni, facili.
- I restanti sono nomi propri di attacchi magici (Arcane Bolt, Void Tendril, Spectral Jaws…) e servono nomi da approvare.

## Nomi DA DIRE
- **Harpoon Hook** = «Gancio ad Arpione» (scelta consigliata del coordinatore).
- **Hand of Fate** = «Mano del Fato» (nome già approvato, differenza solo di maiuscola).
- **Etichette coniugate** delle azioni collegate (elenco al punto 1): sono forme coniugate dei nomi italiani già in uso, nessun termine nuovo. Unica scelta di parola: Treat Poison / Treat Disease nella frase = «Curi un Veleno» / «Curi una Malattia».

## Ricette QA (italiano, 1440 e 375)
1. **Capriola alle Spalle (Spadaccino).** Creare uno Spadaccino di livello 2, aprire lo slot del talento di classe di livello 2 e la descrizione di «Capriola alle Spalle (Spadaccino)». **Atteso:** «Quando Rotoli Attraverso con successo, il nemico attraverso cui hai rotolato è…»; nessun «Rotolare Attraverso» dopo «Quando».
2. **Furto Sottile** (Subtle Theft, talento di abilità di livello 1). Sfoglia → Talenti, cercare «Furto Sottile» e aprire la descrizione. **Atteso:** «Quando Rubi con successo qualcosa, gli osservatori…».
3. **Ricercatore Medico** (Medical Researcher). Sfoglia → Talenti, aprirlo. **Atteso:** «Quando Fabbrichi kit da guaritore, vaccini…».
4. **Occhio per il Punto Debole** (Eye for Weakness). Sfoglia → Talenti. **Atteso:** «Quando Ricordi Conoscenza con successo su una creatura che puoi vedere…».
5. **Pescatore di Nebbia.** GM → Archivio creature, cercare «Pescatore di Nebbia» (Fogfisher) e aprire la scheda. **Atteso:** sotto «Attacchi» la riga «Gancio ad Arpione»; in inglese «Harpoon Hook».
6. **Norna Incatenata** (Chained Norn). GM → Archivio creature, «Chained Norn», aprire la scheda. **Atteso:** l'attacco «Mano del Fato».
7. **Controllo a campione degli incantesimi.** Sfoglia → Incantesimi, cercare «Evoca Custode della Natura Selvaggia» (Summon Warden of the Wild) e aprire la descrizione. **Atteso:** «…diventano Immobilizzate finché non Fuggono (la CD è la CD del tuo incantesimo)».

## Revisione della PR #529: spazi mangiati dopo le etichette
**Rilievo.** Due sostituzioni avevano perso lo spazio finale: «{Fabbrichi} unoggetto alchemico» e «{Fabbrichi} unveleno alchemico».

**Ricontrollo di tutte le etichette aggiunte.** Script nello scratchpad. Per ogni stringa cambiata (65 in 5 file), il testo senza le etichette `{…}` dei collegamenti deve essere identico a quello della base (`origin/lavoro/migliorie-6`).
- **Prima della correzione: 9 differenze.**
  - 6 sono volute: «Quando **ti** Esibisci» ×3, «che **ti** Spingono», «**ti** Nascondi, **ti** Muovi Furtivamente», «Segui le Tracce **della** tua preda».
  - 3 erano il difetto: «unoggetto», «unveleno» e un terzo che il rilievo non nominava, «la @UUID[…Mount]{Monti}.Considera la caduta».
- **Dopo: restano solo le 6 volute.**

**Guardia.** Nuove regole in `collegamentiAzioniConiugati.test.ts`, su tutti i collegamenti di tutti i `*.it.json`, non solo le azioni:
- nessuna lettera subito dopo l'etichetta (`…]{Monti}Considera`);
- nessuna punteggiatura seguita da una lettera senza spazio (`…]{Monti}.Considera`, `…].Devi`);
- nessuna lettera attaccata prima di `@UUID`.

Oggi tutte e tre sono a 0, dopo aver corretto un caso preesistente della base: «@UUID[…Wall of Force].Devi prima» in `equipment.it.json`, ora «. Devi».

**Limite dichiarato.** Due parole fuse *dopo* lo spazio («un oggetto» → «unoggetto») non si vedono senza il testo di prima. Per quelle serve il confronto con la base, che non sta nella suite perché il test non ha il branch base.
- **Metodo:** per ogni chiave cambiata, togliere le etichette con `/(@UUID\[[^\]]*\])\{[^}]*\}/ → $1` e confrontare con la stessa chiave in `git show <base>:<file>`.
- **Candidato strumento:** uno script `scripts/` che fa questo confronto contro il branch base, da lanciare a mano dopo le sostituzioni in blocco.

## Comandi eseguiti
- Script di misura nello scratchpad (`n246/scan.py`, `chains.py`, `wider.py`): 66 casi prima, 6 dopo, tutti corretti così come sono.
- Test temporaneo di misura dei Colpi (`src/utils/zzTmpScanColpiN246.test.ts`), cancellato prima del commit.
- `npx vitest --run src/i18n/collegamentiAzioniConiugati.test.ts src/i18n/glossarioVietati.test.ts src/i18n/formeTestiIt.test.ts src/i18n/scansioneIt.test.ts src/utils/summonLocalization.test.ts src/utils/pf2eAnnotationParser.test.ts src/utils/richDescription.test.ts --poolOptions.forks.maxForks=2`: 7 file, 249 test verdi.
- `npx eslint` sui file `.ts` toccati: pulito.
- `npm run test:guardie -- --skip-audit`, da solo: verde in 279 s (74 file / 4332 test, 30 saltati, con la guardia nuova; più gli isolati: 1 file / 2 test). È partito prima della voce «Hand of Fate» nella tabella dei Colpi: una riga JSON, che nessuna guardia legge.

## Non verificato
- Nessuna prova nel browser: le ricette sopra sono per il QA.
- `tsc -b` completo, suite intera, `test:isolated` e audit non lanciati sul PC (regola dei controlli pesanti).
- Il caso dubbio di Grapple «che Afferrare o Afferra» (punto 1).

## Elenco: Colpi senza traduzione nelle creature tradotte (226)
| Colpo | Creature (al massimo 3) |
|---|---|
| [Two Actions] Water Jet | Barnacle Ghoul |
| Acid Flask | Apothecary |
| Alchemical Bomb | Swarm Voice |
| Anchor | Capstan Swabbie |
| Ancient Stone | Lithic Locus |
| Annihilation Ray | The Ashen Man |
| Apostate's Shroud | Path Maiden, Path Maiden (Spring's Path) |
| Apple | Farmer |
| Arcane Beam | Eldritch Emeritus |
| Arcane Bolt | Roiling Incant (Evocation) |
| Arcane Tendril | Roiling Incant (Evocation) |
| Arm Gun | Glass Buccaneer |
| Astral Silk | The Weaver in Dreams |
| Ballista | Fleshforged Dreadnought |
| Barbed Trident | Sea Devil Impaler |
| Battering Ram | Fleshforged Dreadnought |
| Bile | Bauble Beast |
| Birch Bundle | Krampus Celebrant |
| Blast | Gunpowder Ooze, Pyronite Ooze |
| Bloody Pear | Blood-Pear Tree |
| Bloody Spew | Excorion Paragon |
| Bolt | Chaos Falcon |
| Bolt of Darkness | Shadow Lesolethe |
| Bone Cannon | Bone Ship |
| Bonesaw | Surgeon |
| Book | Librarian |
| Boot | Redcap Cavalry |
| Bore | Clockwork Cannoneer |
| Bottle | Dockhand |
| Bottled Lightning | Amateur Chemist |
| Branchy Maw | Coiled Conifer |
| Breath | The Great Flood |
| Breath-Seared Greatsword | Dragonscarred Dead |
| Brick | Construction Worker |
| Brimstone Tendrils | Hellshadow |
| Burning Mace | Remnant of Barzillai |
| Cannonball | Clockwork Cannoneer |
| Card | High Roller |
| Chelicerae | Bee Borer |
| Chirp | Warden of Caverns and Burrows |
| Cleaver | Faceless Butcher |
| Clingy Octopus | Sedacthy Scout |
| Cold Iron Dagger | Ekujae Guardian |
| Cold Iron Wakizashi | Tengu Bladesmith |
| Conductor's Baton | Conductor |
| Corrupted Radiant Beam | Demongate Colossus |
| Corrupting Touch | Etioling Blightmage |
| Cranium Remover | Cranium Preserver |
| Crusher Claw | Coralclaw |
| Cube Face | Gelatinous Cube |
| Cutlass | Pirate |
| Deadly Spark | Corrupted Blade Spirit, Corrupted Relic |
| Debris Toss | Oliphaunt of Jandelay |
| Decaying Flesh | Swamp Blight |
| Decorative Sword of Station | Mayor |
| Dish | Animated Tea Cart |
| Doors | Ravenous Crypt |
| Draining Touch | Dread Wisp |
| Drawer | Apothecary's Cabinet |
| Dream Barb | Dreamscraper |
| Dreamscythe | Terrorguard |
| Drumstick | Skeletal Drummer |
| Ectoplasm | Ectoplasmic Amalgam |
| Ectoplasmic Web | Voidglutton |
| Electrical Discharge | Synthetic Khismar (5-6), Synthetic Khismar (7-8) |
| Elemental Blast | Mountain Guardian |
| Embalming Fluid | Cranium Preserver |
| Enchanting Wisps | Enchanting Ritualist |
| Entrenching Tool | Combat Engineer |
| Ephemeral Claw | Seething Spirit |
| Eye | Flaming Eye (1-2), Flaming Eye (3-4) |
| Feather | Ascendant Griffon |
| Feigned Strike | Sublime Breath |
| Femur Head | Floating Femur |
| Fetch Weapon | Risen Fetch |
| Fin | Benthic Reaver |
| Fire Blast | Flaming Eye (1-2), Flaming Eye (3-4) |
| Fishing Line | Fisher |
| Flaming Cannon | Toilforged Sentinel |
| Flaming Mace | The Ascendant (3-4), The Ascendant (5-6) |
| Flaming Sap | Corrupted Wildfire (3-4), Corrupted Wildfire (5-6) |
| Fleshwarping Concoction | Fleshwarper |
| Fleshy Slap | Shanrigol Behemoth |
| Fling Offal | Ofalth Zombie |
| Force Blast | Grand Defender |
| Foreleg | Leviathan Louse |
| Frost Dagger | Globetrotting Scholar |
| Frost Vial | Amateur Chemist |
| Fungal Lash | Sporespawn of Treerazer |
| Fungal Spores | Local Herbalist |
| Gavel | Judge |
| Ghost Claw | Spirit Binder |
| Ghostly Composite Longbow | Moonstalker |
| Ghostly Jaws | Spirit Hound |
| Ghostly Rapier | Ghostly Guard |
| Ghostly Shortsword | Moonstalker |
| Grasping Claw | Toilforged Sentinel |
| Grass Lash | Lomori Sprout |
| Gut Lash | Dirge Piper |
| Harrow Card | Harrow Doll, The Rabbit Prince |
| Hearth | Animated Fireplace |
| Heavy Wrench | Gadgeteer, Mechanic, Rocketeer |
| Horn Sweep | Shadow Leydroth |
| Horned Crown | Warden of Caverns and Burrows |
| Hull | Bone Ship |
| Hunk of Wet Meat | Soggy Zombie Hulk |
| Hurled Bone | Tanglebones |
| Illusory Scratch | Phantom of Desire |
| Impromptu Props | Theater Phantasm |
| Improvised Weapon | Drunken Brawler |
| Incalculable Fangs | Ouroboros |
| Infested Touch | Infested Clockwork Heap |
| Infesting Seed | Briargeist |
| Ink Blade | Tattoo Guardian |
| Inkwell | Court Historian |
| Integrated Commercial Laser Pistol | Cybernetic Zombie |
| Intrusive Thought | Phantom of Desire |
| Jagged Ribs | Scrabbling Ribcage |
| Keen Striking Arquebus | Headless Rustler |
| Launched Blade | Consonite Choir |
| Leaded Bone-fused Hammer | Leaded Skeleton |
| Leaded Claw | Leaded Skeleton |
| Limb | Torn Quartet, Torn Trio |
| Longrifle | Shobhad Sniper |
| Magma Jet | Warden of Caverns and Burrows |
| Manacle | Prince of Propaganda |
| Manacles | Duergar Raider |
| Maw | Mutant Gnoll Hulk, Ouroboros |
| Medical Textbook | Physician |
| Memory Shard | Intellect Assemblage |
| Musket Staff | Gunwitch |
| Naval Pike | Captain Conziva |
| Necrotic Pustule | Rotbomber |
| Negative Ray | Queen Sluagh |
| Nightmare Vision | Manifestation of Nightmare |
| Noxious Hand | Smog Wraith |
| Obsidian Sliver | Obsidian Golem |
| Ooze Globule | Soul Slime |
| Oxidizing Spit | Ore Louse |
| Painful Caress | Defaced Naiad Queen |
| Pallid Touch | Child of Urgathoa |
| Paper Cut | Origami Cockroach |
| Peck | Pyrefowl |
| Pen | Obsessive Researcher |
| Pewter Mug | Barkeep, Drunkard, Innkeeper … |
| Phantom Hand | Muse Phantom |
| Piercer Claw | Coralclaw |
| Pinions | The Ascendant (3-4), The Ascendant (5-6) |
| Pinpoint Shriek | Conductor |
| Pistol Whip | Pale Stranger |
| Poison Bottle | Apothecary's Cabinet |
| Psychic Scream | Cocoon of Lucid Potential |
| Quill Pen | Aiuvarin Translator |
| Radiant Ray | Bright Walker |
| Radiant Touch | Bright Walker |
| Ram | Animated Flame, Weak Animated Flame |
| Rapier Hand | Clockwork Assassin |
| Resonating Note | Muse Phantom |
| Rosebriar Lash | Pale Sovereign |
| Runelord's Polearm | Risen Runelord Karzoug |
| Rusty Blade | Animated Blade |
| Scalpel | Fleshwarper, Surgeon, The Saboteur (3-4) … |
| Scamp | Old Thornbarker |
| Scream | Spite-Screamer |
| Scything Blade | Child of Urgathoa |
| Searing Ray | Runic Warmaw |
| Shadow Blade | Shadow Lesolethe |
| Shadow Staff | Shadow Guardian |
| Shadow Tendril | Shadow Wisp |
| Shell Spikes | Graveshell |
| Shiv | Urchin |
| Silver Dagger | Ekujae Guardian |
| Slagblade | Temperbrand |
| Slap | Offended Gambler |
| Soft Touch | Sublime Breath |
| Songblade | Dreadsong Dancer |
| Sonic Missile | Shadow Yai |
| Spectral Claw | Elder Wyrmwraith |
| Spectral Jaws | Elder Wyrmwraith |
| Spectral Roar | Iruxi Masked Mummer |
| Spinning Blade | Clockwork Assassin |
| Spiralling Tails | Voidworm Ouroboros |
| Spirit Pitch | Spirit Binder |
| Spirit Splinter | Second Spawn |
| Spirit Web | Stone Spider |
| Spit Poison | Viper Bat |
| Splatter | Living Mural |
| Splorch | Abyssal Drool |
| Squelchy Corpse | Soggy Zombie Hulk |
| Staff of Office | Infernal Registrar |
| Star Composite Longbow | Crownbound Constellation |
| Star Greatsword | Crownbound Constellation |
| Stomp | Skeletal Drummer |
| Stone Pestle | Apothecary |
| Storm-fist | Synthetic Khismar (5-6), Synthetic Khismar (7-8) |
| Sulfur Spout | Sulfuric Slime |
| Sunfire | Sunburst Corpse |
| Tarsal Claw | Weaver of Webs |
| Temporal Blast | Nornhound |
| Textbook | Exuberant Apprentice |
| Thorny Branch | Arboreal Tar Tree |
| Thousand Wounds | Crimson Acolyte |
| Thrown Debris | Charau-ka Butcher |
| Thrown Rock | Charau-ka Dragon Priest |
| Thrown Scrap | Scrapborn |
| Thundering Maul | King Harral |
| Thunderous Beat | Skeletal Drummer |
| TWANG! | Wordsmith |
| Vacuum Sickle | Wind Malevolent (3-4), Wind Malevolent (5-6) |
| Venom Stream | Gigantic Bee Royal Guardian, The Stabbing Beast |
| Venomous Spit | Najra Lizard |
| Void Bolt | Protosoul |
| Void Tendril | Protosoul |
| Wax Glob | Scented Candle Homunculus |
| Wax Spray | Waxen Effigy |
| Web Bola | Maze-Weaver |
| Web War Flail | Maze-Weaver |
| Wheel | Caterpillar Carriage |
| Witchflame Bolt | Witchfire Warden |
| Witchflame Caress | Witchfire Warden |
| Wooden Sword | Traveling Actor |
| Wrathful Toss (bludgeoning) | Infested Clockwork Heap |
| Wrathful Toss (piercing) | Infested Clockwork Heap |
| Wrathful Toss (slashing) | Infested Clockwork Heap |
| Wretched Claw | The Ashen Man |
