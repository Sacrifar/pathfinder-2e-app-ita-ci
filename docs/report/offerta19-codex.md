# Offerta e scelte dei talenti

## Esito

Corretti 16 dei 19 punti sul ramo `claude/codex-offerta`. Il 19 era già risolto, verificato senza modificare la gestione delle rinomine. Restano aperti il 15 e il 16, entrambi fuori dalle funzioni disponibili. Registro da B1722 a B1740, compreso il requisito di Eldritch Calm emerso nel controllo. Nessun commit.

## File e comportamento

1. `prereqValidator.ts` legge le alternative di caratteristica da destra, estende la soglia alle sole caratteristiche che ne sono prive e conserva il controllo a tre esiti. Confronto prima e dopo tramite `checkSlotFeatPrerequisites` su tutte le 341 occorrenze con «or», isolate una alla volta, con otto profili al 20° (una caratteristica a 14, nessuna, tutte a 18). Su 2.728 giudizi cambiano solo i nove rifiuti sotto, tutti diventati sì. Nessun avviso diventa un blocco. Le altre condizioni restano indipendenti. Test in `featOffers.alternatives.test.ts`.

| Dedizione | Prerequisito Foundry | Nuovi casi validi | Riscontro |
|---|---|---|---|
| Edgewatch Detective | Intelligence +2 or Wisdom +2 | Sag | #157, assente dai txt |
| Exemplar | Strength +2 or Dexterity +2 | Des | War of Immortals r. 2595 |
| Hedge Mage | Intelligence or Wisdom +2 | Int | Impossible Magic r. 6512 |
| Magus | Strength or Dexterity +2 | For, sempre con Int +2 | Impossible Magic r. 5984 |
| Psychic | Intelligence +2 or Charisma +2 | Car | Dark Archive Remastered r. 3478 |
| Spellmaster | Intelligence, Wisdom or Charisma +2 | Int, Sag | Lost Omens Character Guide r. 8399, punteggio 14 |
| Swordmaster | Strength, Dexterity, or Constitution +2 | For, Des | stesso libro r. 8477, punteggio 14 |

### Scelte del piano

`featChoiceParsing.ts`, `featChoiceOptions.ts` e `featPlanChoices.ts` mantengono le posizioni delle risposte e i valori salvati. Verifica in `featPlanChoices.offerta.test.ts`.

| N. | Talento | Testo Foundry e conseguenza |
|---|---|---|
| 8 | Skill Mastery | «from expert to master and in another of your skills from trained to expert». Si offre il grado di partenza, distinto nelle due caselle. Player Core r. 17159 e Player Core 2 r. 10992 |
| 8 | Mortal Possibility | «Choose a skill you have master proficiency in». Solo maestro. Hellfire Dispatches r. 3993 |
| 8 | Officer's Education | «become an expert in one skill you are currently trained in». Solo addestrato, prima della copia in esame. Battlecry! r. 1976 |
| 13 | Perfection's Path | «Choose one saving throw (Fortitude, Reflex, or Will) in which you are an expert». Il tiro scelto sale a maestro nel ricalcolo, torna al grado precedente sotto il 12° e risale con il livello. Player Core 2 r. 11036 |
| 10 | Parallel Breakthrough | «a 1st-rank psi cantrip for a conscious mind other than your own». I due comuni e l'unico di superficie per mente, 15 nel caso The Distant Grasp. Piano e PsychicAmpPanel usano lo stesso valore. Dark Archive Remastered r. 1702 |
| 9 | Diverse Mystery | «Select one revelation spell from a mystery other than your own». Le sole rivelazioni iniziali e avanzate di `getOtherMysteryRevelationOptions`, come in OracleModal. `oracleChoices.ts` riconosce anche l'ID Foundry. Player Core 2 r. 8783 |
| 11 | Domain Initiate, Deity's Domain | «from your deity's list», «one of your deity's domains». `clericDomainSystem.ts` distingue la divinità ancora da scegliere da una fede con zero domini. Player Core pp. 113–114, Player Core 2 r. 5826 |
| 14 | Bloodline Mutation | «the appropriate trait or traits for those types of creatures». Le due scelte hanno nomi localizzati e non possono coincidere. Player Core 2 r. 9585 | Le famiglie derivano dai tratti delle creature nei JSON, ad esempio `einherji` e `valkyrie` per aesir e monitor, `phoenix` per beast e fire, `ifrit` per elemental e genie.
| 17 | Mortal Herald Dedication | «if you “must be” holy or unholy you gain the trait automatically». Divinità chiesta solo se manca, santificazione facoltativa secondo le opzioni della divinità o automatica quando obbligatoria. `activeRules.ts` esclude una risposta non più ammessa. Divine Mysteries r. 19374 |
| 18 | Elemental Evolution | «Choose a second damage type for your element». Lo sceglie già BarbarianModal con `elementalEvolution` |
| 18 | Intense Implement | «the adept benefit for your third implement». La scelta è già in ThaumaturgeModal |
| 18 | Psi Development | «another psi cantrip from your conscious mind». La scelta è già in PsychicArchetypeModal |
| 12 | Lesser e Greater Augmentation | «the enhancement benefits of one of your … automaton ancestry feats». La descrizione viene dal talento scelto, compresi Reinforced e Hardened Chassis. Guns & Gears Remastered rr. 2862, 3000 |

### Offerta nel posto

Prove in `featOffers.origins.test.ts`. `featOffers.ts` e `ignoredFeats.ts` distinguono l'accesso a una serie condivisa dall'appartenenza a una stirpe.

- 2. Fey Influence, Fey Ascension, Drain Emotion, Cannibalize Magic, Eldritch Calm, Glamour, Fey Transcendence riportano «This feat gains the trait appropriate for your ancestry». Impossible Lands pp. 126–128, tutte le stirpi. Nel JSON di Eldritch Calm manca il requisito Fey Influence. Lo confermano r. 8770 e [Archives of Nethys](https://2e.aonprd.com/Feats.aspx?ID=4051). Integrato in `featSupplementRules.ts`.
- 3. Caustic Nectar, Wilderness Born, Quick Root, Grow Tool, Pollinate, Unfettered Growth, Irresistible Bloom, One with the Wild e Potent Nectar riportano «This feat gains the trait for your ancestry». #202 Severed at the Root, non presente nei txt. Contano ardande, plant o wood, anche da lignaggio o regola attiva. Le ultime due voci richiedono solo, rispettivamente, Wilderness Born e Caustic Nectar.
- 4. Versatile Performance dice «prerequisites of skill feats». Il grado di Intrattenere non sblocca Pirate Dedication né Ulfen Guard Dedication. Il tratto skill resta leggibile anche nei posti di classe.
- 5. Flowering Path e Wood Ward restano ardande. «Vitality and elemental wood» e «vines and roots» descrivono gli effetti. Il tratto plant di Respite of Loam and Leaf non conferisce il lignaggio. Rage of Elements rr. 3493 e 3537.
- 6. Surface Rush, «a dedicated dash to enter the water», richiede Marine Marauder Dedication. High Seas rr. 7153–7156 stampa il tratto Archetype, ripristinato dal loader con `errataSystem.ts`.
- 7. Munitions Master Dedication, «drilled enough with your light mortar». Battlecry! r. 4262. Un nome localizzato vuoto non prova la specializzazione. Resta un avviso.


### Confronto aggiuntivo dei prerequisiti

Secondo confronto con `HEAD` sull'intero catalogo, un requisito alla volta, a livello 20. Bardo con Versatile Performance e Intrattenere leggendario, da solo e insieme a ciascuna tra Atletica, Inganno, Diplomazia e Intimidire. Anche un Liturgista con lo stesso talento per verificare le specializzazioni senza traduzione. Qui si confrontano i **singoli requisiti**, prima del filtro per classe, del possesso degli altri talenti e del livello. Una riga non implica che tutti questi talenti siano disponibili allo stesso personaggio.

- Per i primi 83 casi manca il tratto skill. Neppure nelle alternative «or» il testo di Versatile Performance autorizza a usare Intrattenere. Per Alkenstar Agent il blocco riguarda la mancanza verificabile di Inganno. La clausola sulle armi da fuoco resta un avviso quando Inganno è presente.
- Gli ultimi tre richiedono «animal instinct or untamed order». Liturgist non è nessuno dei due. Per gli altri «or» intercettati per il nome italiano vuoto la scelta rimane possibile e compare un avviso. Il nome di una pratica animistica non dimostra l'innovazione, il mistero, le rune, gli elementi, la filosofia o l'attacco dell'eidolon richiesti.
- Per i sette talenti della prima tabella si applica il confronto mirato sulle caratteristiche, qui tenute ferme.

| Requisito che ora manca | Slug dei talenti |
|---|---|
| trained in Diplomacy | empathetic-plea, one-for-all, dandy-dedication, unicorn-rider-dedication, inspiring-marshal-stance |
| trained in Deception | goading-feint, overextending-feint, stumbling-stance, twisting-petal-stance, assassin-dedication, pistol-phenom-dedication, pistol-twirl, razmiran-priest-dedication, vigilante-dedication, devrin's-cunning-stance, devrin's-dazzling-diversion, grovel, devil-in-disguise, opportune-trickster, i-meant-to-do-that, one-on-one |
| trained in Intimidation | terrifying-croak, you're-next, pirate-dedication, warning-shot, decry-thief, dread-marshal-stance, frighten-undead, gray-corsair-training, stoic-as-hell, watch-your-back, deimatic-display, eerie-environs, eerie-traces |
| trained in Deception and at least one firearm | alkenstar-agent-dedication |
| trained in Deception or Diplomacy | captivator-dedication, manipulative-charm |
| trained in Deception and Diplomacy | field-propagandist-dedication |
| expert in Diplomacy | steel-falcon-dedication |
| expert in Deception | twilight-talon-dedication, convincing-illusion, stumbling-feint, bravo's-determination, beneath-notice |
| expert in Intimidation | voice-of-authority, gorilla-pound, symphony-of-agony, mask-of-pain, predator's-growl, dazzling-display, menacing-prowess, frightening-appearance, get-used-to-disappointment, rearing-display, crush-their-spirits, think-twice |
| Trained in Deception | wolf-in-sheep's-clothing |
| expert in Deception, Diplomacy, or Intimidation | boaster's-challenge |
| master in Deception | quick-change, many-guises-vigilante, two-truths, hidden-intentions, costume-change, showstopper |
| master in either Diplomacy or Intimidation | seasoned-command |
| master in Intimidation | reminder-of-the-greater-fear, laughing-kholo, flash-your-badge, strident-command, do-you-know-who-i-am?, gladiator's-roar, talmandor's-shout, terrifying-mien, frightful-aura |
| expert in Deception or Intimidation | snare-commando |
| master in Diplomacy | define-“report”, emissary-of-peace, tense-negotiator, guiding-words |
| legendary in Deception | blank-slate, perfect-distraction, reactive-distraction |
| member of the Ulfen Guard, trained in Athletics and Intimidation | ulfen-guard-dedication |
| animal instinct or untamed order | brutal-crush, creature-comforts, rip-and-tear |

<details>
<summary>Avvisi aggiuntivi sul Liturgista, senza esclusione (140 casi)</summary>

| Requisito non dimostrato | Slug dei talenti |
|---|---|
| trickster muse | bamboozling-performance, double-take, misdirecting-composition, faceless-trickster, just-a-flesh-wound, theatrical-throwdown, infectious-joke |
| enigma muse | bardic-lore, loremaster's-etude, ritual-researcher, assured-knowledge, know-it-all, true-hypercognition, studious-capacity, deep-lore |
| dragon instinct | draconic-arrogance, dragon's-rage-breath, dragon's-rage-wings |
| maestro muse | lingering-composition, uplifting-overture, in-tune, harmonize, fortissimo-composition, resounding-finale, eternal-composition |
| warrior muse | martial-performance, song-of-strength, courageous-advance, defensive-coordination, reflexive-courage, courageous-assault, triumphant-inspiration |
| polymath muse | versatile-performance, esoteric-polymath, versatile-signature, eclectic-skill, unusual-composition, ultimate-polymath |
| zoophonia muse | zoophonic-communication, bestial-snarling, zoophonic-composition, ears-of-the-forest, songbird's-call, chorus-companion, musical-summons, pack-performance |
| armor innovation | collapse-armor, oil-fire, diving-armor, electrify-armor, geobukseon-retaliation, soaring-armor, negate-damage |
| construct innovation | collapse-construct, duo-dragon-kick, construct-shell, lock-on, engine-of-destruction |
| elemental instinct | elemental-evolution, elemental-explosion |
| a bloodline that corresponds with a creature trait | entreat-with-forebears |
| light mortar innovation | munitions-master-dedication |
| warpriest doctrine | warpriest's-armor |
| weapon innovation | wukong-extension, dual-form-weapon, celestial-cacophony, explosive-maneuver, devastating-weaponry |
| inexorable iron hybrid study | devastating-spellstrike, sustaining-steel |
| aloof firmament hybrid study | distant-waterbird's-poise, unsheathing-the-sword-light |
| laughing shadow hybrid study | distracting-spellstrike, dimensional-disappearance |
| water is in your elemental philosophy | dousing-spell |
| sparkling targe hybrid study | emergency-targe, dazzling-block |
| volatile spark hybrid study | exploding-bullet, killshot's-report |
| spirit instinct | ghost-wrangler, spiritual-guides, inner-strength, spirits'-interference, spirit's-wrath |
| unfurling brocade hybrid study | heaven-earth-encompassing-sleeves, vermillion-threads |
| armor, construct, or weapon innovation | megaton-strike, clockwork-celerity, silk-bracelet, guardian-lion-roar, full-automation |
| twofold tine hybrid study | recharging-flurry, split-spellstrike |
| Fury Instinct | scars-of-steel |
| resurgent maelstrom hybrid study | shattering-spellstrike, surface-tension, whirlpool's-pull, maelstrom-flow |
| starlit span hybrid study | starlit-eyes, meteoric-spellstrike |
| twisting tree hybrid study | student-of-the-staff, lunging-spellstrike |
| Animal Instinct | animal-skin, animalistic-brutality |
| fire is in your elemental philosophy | burning-spell |
| toxicologist research field | combustible-poison |
| exactly one kinetic element | counter-element, elemental-overlap, elemental-transformation, elemental-apotheosis |
| one or more Diacritic runes | diacritic-fluency |
| giant instinct | giant's-stature, giant's-lunge |
| superstition instinct | mage-hunter, sunder-spell |
| your eidolon is a phantom | phase-out |
| an instinct that allows you to change your additional damage from Rage to a different damage type | scouring-rage |
| two or more kinetic elements | two-element-infusion |
| follower of a specific religion or philosophy | evangelize |
| animal instinct | animal-rage, predator's-pounce |
| mutagenist research field | blazing-mutagen |
| wood is in your elemental philosophy | growth-spell |
| bomber research field | lingering-bomb |
| time mystery | on-borrowed-time |
| metal is in your elemental philosophy | reverberating-spell |
| earth is in your elemental philosophy | rockslide-spell |
| bones or lore mystery | roll-the-bones-of-fate |
| ancestors or battle mystery | the-dead-walk |
| cosmos or flames mystery | trial-by-skyfire |
| life or tempest mystery | waters-of-creation |
| Your eidolon has an unarmed attack with the shove or trip trait | weighty-impact |
| chirurgeon research field | balm-bomb |
| an implement that grants a reaction | esoteric-reflexes |
| reflow elements | rapid-reattunement, omnikinesis |
| air is in your elemental philosophy | wind-tossed-spell |
| any oracle mystery | conduit-of-void-and-vitality |
| fury instinct | furious-vengeance |
| a bloodline based on a specific type of creature | bloodline-mutation |

</details>


## Valori attesi nuovi ricontrollati

Confronto con i testi Foundry e con i manuali disponibili, per i nove casi della [tabella originale](banco-offerta.md#valori-attesi-nuovi-da-controllare). I numeri di riga rimandano ai txt locali.

| Caso | Esito e fonte |
|---|---|
| Versatile Performance | Confermato per Inganno, Diplomazia e Intimidire nei soli talenti di abilità. Player Core rr. 8100, 8115–16 |
| Snarecrafter Dedication | Confermato per il Ranger. Lo Special consente Sopravvivenza al posto di Artigianato per requisiti e funzioni dell'archetipo. Player Core 2 rr. 12997–99 |
| Magical Trickster | Confermato al 2° per Eldritch Trickster dal JSON del racket e da [AoN](https://2e.aonprd.com/Rackets.aspx?ID=4). Manca il txt di Advanced Player's Guide |
| Form Lock | Confermato per il Monaco. Il JSON comune indica Wrestler Dedication. Player Core 2 pp. 125 e 223 e [AoN](https://2e.aonprd.com/Feats.aspx?ID=6031) distinguono i due accessi. La presa riguarda l'uso |
| Nimble Strike | Confermato come decisione dell'app B856. Nel JSON manca Nimble Roll, che Player Core p. 175 e [AoN](https://2e.aonprd.com/Feats.aspx?ID=4962) richiedono. Il banco verifica l'avviso |
| Fey Influence | Confermato per le sette voci, con i requisiti individuali. Impossible Lands pp. 126–128 |
| Reincarnated | Confermata la condizione di almeno una reincarnazione, senza vincolo di stirpe. La scheda non la registra, il banco sospende il giudizio. [AoN, Season of Ghosts p. 318](https://2e.aonprd.com/Traits.aspx?ID=903), txt assente |
| Dedizione multiclasse | Confermato il divieto per chi ha già la classe. Player Core r. 16717 e Player Core 2 r. 10663, regola comune alle Dedizioni |
| Domini | Confermata la lista della divinità. Gli alternativi restano fuori dal confronto. Le sette liste vuote sono Atheists and Free Agents, God Calling, Laws of Mortality, Prophecies of Kalistrade, Sangpotshi, Shoanti Animism e Whispering Way |

## Banco e limiti

- 18. Il primo giro di `catalogo.cert.test.ts` ha preteso tre caselle generiche dopo averle viste vuote sul ramo iniziale. Ripristinarle contraddice il caso 18. In `src/certificazione/contratti/catalogo.ts` ho documentato in `SENZA_CASELLA` le tre scelte già gestite da BarbarianModal, ThaumaturgeModal e PsychicArchetypeModal. La prova dedicata controlla che non ricompaiano. Nessuna deroga alle caselle vuote.
- 19. B1714, sola verifica del controllo doppioni in italiano su Advanced Deific Power, Esoteric Spellcasting, Otherworldly Acumen e Transcendent Realization. Nessuna modifica alle denominazioni.
- 15. B1736 aperto. Awakened Power e Greater Awakened Power leggono `flags.system.deviantAbilities.awakenedChoices`. Manca il calcolo dei risvegli A/B disponibili per capacità deviante e dello stato già ottenuto, anche per più copie. Il testo da solo non dà una lista applicabile.
- 16. B1737 aperto. Ascended Dragonet Heritage richiede un secondo lignaggio con tutti i benefici. Draconic Codex rr. 12627 e 12791–99 distingue la scelta iniziale del dragonet versatile dall'acquisizione dei benefici al 5°. `dragonetBreath.ts` legge il riferimento per il soffio. Per far funzionare il secondo lignaggio servono anche concessioni, regole attive e prerequisiti.

Altri lettori controllati: `getInvalidAncestryFeats`, `getSetAsideFeats`, `checkSlotFeatPrerequisites`, `getFeatPlanChoices`, `recalcDefenses`, `buildSheetFacts`, `getParallelBreakthroughCantrip`, `getOracleChosenRevelationSpellIds`, `isRuleOfUnchosenOracleSpell`, pannelli delle cinque classi interessate. Aggiornata la mappa in §2.9. Per i salvataggi storici `classFeatSpell.ts` risolve le risposte attive anche senza campo di classe. Il campo aggiornato dalla finestra ha la precedenza, anche quando il giocatore lo svuota. `recalcAbilitiesSkills.ts` tiene conto degli aumenti del livello del posto.


## Test visti rossi prima del fix

- `featOffers.alternatives.test.ts` › le sette Dedizioni e «soglie distinte, punteggi vecchi e alternativa non verificabile». Otto rossi, poi verdi.
- `featOffers.origins.test.ts` › Fey Influence e seguito, serie di Severed at the Root, Intrattenere, retaggio dello yaksha, Surface Rush, Munitions Master. Poi i casi isolati Eldritch Calm, One with the Wild e Potent Nectar. Per Five-Breath Vanguard ho corretto la prova aggiuntiva al 6° dopo aver visto il blocco di livello al 2°. Il passaggio da avviso a blocco era emerso prima della correzione nel confronto temporaneo al 20°.
- `featPlanChoices.offerta.test.ts` › grado da aumentare (quattro caselle), Perfection's Path (due ID), Parallel Breakthrough e Diverse Mystery (due ID). Per l'Oracolo ho corretto il confronto con l'ID effettivo e rivisto il rosso sulla rivelazione del proprio mistero.
- Stesso file › fede senza domini, Bloodline Mutation (angelico, aberrante e linea di sangue con più famiglie), Mortal Herald, domande duplicate e testi dei telai. Ulteriori rossi sull'aumento di abilità al livello del posto, sui salvataggi del piano privi del campo di classe e sui predicati delle rivelazioni. Le asserzioni aggiunte per cancellare la santificazione e cambiare divinità erano già verdi.
- `catalogo.cert.test.ts` › casella richiesta e casella vuota. `offertaVersi.cert.test.ts` › ogni talento sulla propria scheda, due assenti al primo giro. Per il 19 non ho cercato di riprodurre il vecchio difetto sul codice già corretto.

## Comandi eseguiti

- Vitest con `vitest.cert.config.ts`, un processo, senza sovrapporre i comandi. Primo giro di `catalogo` 10/12, primo giro di `offertaVersi` 8/9.
- `catalogo.cert.test.ts` finale 11/12 in 131 s. Un solo rosso con tre voci, esattamente i punti 15 e 16. Verdi nomi, doppioni, presenza delle caselle e descrizioni.
- `offertaVersi.cert.test.ts` 9/9 in 445 s. Dopo l'aggiunta del velstrac ho ripetuto e superato la prova delle liste interne. Verdi anche le 117 prove mirate sui sei file dopo l'ultima modifica.
- `offerta.cert.test.ts` 14/14 in 163 s con `CERT_PARTI=57 CERT_PARTE=0`, primo personaggio `rogue-01`. Al primo tentativo il divisore 999 aveva lasciato vuoto il campione delle sottocaselle dei dati, con il PG già verde. Nessun cambio al banco per questo motivo.
- test:guardie: verde in 404 s, variante `--skip-audit` dello script nello scratchpad, dati generati già disponibili. 105 file principali e tre isolati, 6.321 prove verdi e 33 saltate nelle fixture. Presenti tutte le 20 scansioni `*Scan.test.ts`, due processi al massimo anche per gli isolati. Nessuna PR prevista.

### Controlli di regressione

- Vitest principale, `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Ricerca dei nomi e degli slug nei test e aggiunta dei test dei moduli toccati. Primo giro di 143 file, 8.084 verdi, 33 saltati nelle fixture, quattro rossi in tre file. Le caselle di grado di Skill Mastery e Mortal Possibility erano state nascoste quando il grado manca. Ora rimangono nel piano con la lista filtrata. La prova italiana ha rilevato nomi non tradotti e opzioni da leggere nel contesto corretto. Dopo le correzioni, 117/117 nei sei file mirati.
- `choiceMenusItalian.test.ts` usa le stesse sette opzioni di Elemental Evolution e le relative etichette della finestra del Barbaro. Per Mortal Herald costruisce il devoto di una divinità compatibile per ciascuna risposta. Per Bloodline Mutation il primo tentativo con tutto il gruppo Foundry offriva anche stirpi di altri giochi e voci senza traduzione. Restano le famiglie pertinenti alle linee di sangue. Ghoul, Wight, Wraith, Zombie e Velstrac si scrivono uguali nelle due lingue secondo il glossario, lotti N2 e N3. Prova aggiuntiva rossa sull'assenza del velstrac esplicitamente citato da Shadow, «a velstrac's manipulations». Augur, Eremite ed Evangelist nel Monster Core 2 possiedono fiend e velstrac.
- Verifica aggiuntiva di Alkenstar Agent. A Inganno addestrato la risposta era già corretta. Ho precisato l'asserzione perché l'avviso riporta soltanto la clausola «at least one firearm».
- `npm run check:delegato -- --base HEAD --allow …` senza audit. Il primo comando standard ha restituito `ESITO: ROSSO (3 controlli falliti), NON lanciate: 1 del banco`. Il sandbox blocca la cache di TypeScript sotto `node_modules/.tmp` con EPERM. Anche i due comandi Vitest con cache sono usciti con errore. L'autorizzazione per riprovare fuori dal sandbox non è riuscita. Ripetizione dagli stessi script copiati nello scratchpad, con percorsi del repo espliciti, tsconfig che estende quello del worktree cambiando solo `tsBuildInfoFile`, Vitest senza cache, silenzioso e con al massimo due processi. Nessun controllo rimosso. I contratti del banco vengono eseguiti a parte.


- `featPlanChoices.dedicationLabelsIt.test.ts` ha rilevato 23 nomi propri di divinità come presunte frasi non tradotte, per esempio Sun Wukong. Il controllo ora confronta ciascun nome nelle due lingue con la voce della divinità, compresi quelli per cui esiste una traduzione. 3/3 dopo la modifica.
- Ultima esecuzione di `check:delegato` nello scratchpad, senza `--audit`, su 26 file rispetto a HEAD. `tsc -b` senza errori, lint su 23 file senza errori né nuovi avvisi, fixture QA e tutti i 40 file vicini verdi. Riga finale `ESITO: VERDE, NON lanciate: 1 del banco`. Il file elencato è `catalogo.cert.test.ts`, eseguito separatamente come descritto sopra. Controllo della concorrenza tramite `Get-Process` perché la lettura CIM è negata dal sandbox.
- `git diff --check` pulito. Rimosse le sonde di confronto, le copie temporanee degli script e la cache TypeScript creata nello scratchpad. Restano intatte le cache preesistenti.


## Checklist

1. Sì, rossi elencati sopra con le eccezioni dichiarate.
2. Sì, riuso di chiavi italiane e inglesi e descrizioni localizzate. Nessun nuovo testo fisso nei componenti.
3. Sì, verificati i nomi nel banco e nelle prove italiane. I nomi di creatura che restano uguali seguono il glossario.
4. Sì, ID del catalogo risolti prima del confronto, prove con ID e slug per rilevatori e nomi con apostrofi.
5. Sì, prove al confine per Fey Influence e discesa e risalita per Perfection's Path.
6. Sì, il predicato della rivelazione segue la scelta effettiva. Nessuna nuova voce situazionale.
7. N.a., inventario invariato.
8. Parziale, logica condivisa. Prova visiva da fare alle due larghezze.
9. Sì, nessuna seconda casella nei tre casi del 18. Le scelte di classe valgono una volta.
10. Sì, risultati distinti fra casi del banco, singoli prerequisiti e verifiche manuali.
11. Parziale, riferimenti e limiti delle fonti indicati sopra. Nessun tiro o durata modificato.
12. Sì, il secondo controllo ha trovato i due seguiti della linea pianta, il tratto unico, le vecchie risposte del piano e il caso del grado preso allo stesso livello.
13. Sì, elenchi per requisito. Eldritch Calm verificato anche su AoN.
14. Sì, prove per area e scansioni riportate con i comandi.
15. Sì, lettori elencati sopra, inclusi i pannelli di classe e le risposte storiche.
16. Sì, controllo dei doppioni, nomi tradotti, esclusione del primo tratto e precedenza del valore di classe anche se svuotato.

## Da ricontrollare nel browser

A 1440 e 375 px, in italiano e inglese.

- Aprire il selettore di stirpe di un leshy e di uno yaksha con Respite of Loam and Leaf. Controllare Wilderness Born e l'assenza di Flowering Path senza ardande.
- Nel piano aprire i talenti della tabella, cambiare un grado, un tiro salvezza e la santificazione. Verificare che le risposte salvate siano leggibili dopo la riapertura.
- Scegliere l'incantesimo nel piano, cambiarlo nella finestra di Oracolo o Psichico e cancellarlo. Verificare la stessa scelta nelle due viste e negli incantesimi.
- Aprire le finestre di Barbaro, Taumaturgo e archetipo Psichico. Una sola scelta per ciascuno dei casi 18.
- Aprire le schede di dettaglio dei due telai nelle Augmentation e i quattro menu del 19. Testo del telaio e una sola Luce Rivelatrice.

## Non verificato

Nessuna prova nel browser, suite completa, build o audit completo. Restano 15 e 16. Per le linee di sangue variabili il giocatore deve ancora verificare la combinazione con la creatura scelta. L'elenco riguarda le famiglie di creature delle linee di sangue disponibili. Non copre ogni tratto del bestiario né eventuali linee personalizzate.

## Decisioni richieste

Nessuna. Per 15 e 16 occorre un intervento dedicato oltre i sistemi esistenti.

## Candidato strumento

Candidato strumento: confrontare automaticamente il campo di classe e la risposta della stessa scelta nel piano dopo selezione, modifica, cancellazione e ricarica di un vecchio salvataggio.

## Ritocco 1

CI di `d6aead932`, 14 prove rosse. Confronto delle righe DOM con i moduli precedenti al commit, caricati in memoria da `d6aead932^`. I sette posti riproducono tutte le impronte precedenti. Con il codice corretto cambiano soltanto le sette righe sotto. Punteggi ricavati da `getPrerequisiteCharacter` al livello del posto. Per le fonti delle alternative vedi la tabella delle dedizioni al punto 1.

| Posto | Talento | Differenza e riscontro |
|---|---|---|
| Classe, Truffatore Mistico 4 | Hedge Mage Dedication | Da «manca» a disponibile. Int 14 basta per «Intelligence or Wisdom +2», anche con Sag 10. |
| Classe, Bardo 6 | Edgewatch Detective Dedication | Da «manca» a disponibile. Sag 14 soddisfa la seconda alternativa, Int o Sag +2. |
| Classe, Bardo 6 | Exemplar Dedication | Da «manca» a disponibile. Des 16 soddisfa la seconda alternativa, For o Des +2. |
| Classe, Bardo 6 | Psychic Dedication | Da «manca» a disponibile. Car 19 soddisfa la seconda alternativa, Int o Car +2. |
| Stirpe, Bardo 5 | Fey Influence | Compare al 5° senza blocco. Acquisisce il tratto della stirpe del PG, per tutte le stirpi (Impossible Lands pp. 126–128, punto 2). |
| Archetipo, Ladro senza dedizione 4 | Hedge Mage Dedication | Da «manca» a disponibile. Int 14 soddisfa Int o Sag +2 con Sag 10. |
| Classe, Ladro dedizione mancante 8 | Edgewatch Detective Dedication | Da «manca» a disponibile. Sag 14 soddisfa Int o Sag +2 con Int 12. |

Aggiornate soltanto le cinque impronte interessate. Nessuna voce rimossa o spostata sopra il livello. Invariati i campioni di selezione e provenienza.

### Cause e correzioni

- Magical Knowledge. L'elenco esplicito delle quattro abilità usciva da `getChoiceOptionsBase` prima del filtro di grado. Ora il filtro agisce anche sulle liste esplicite, conserva ordine e maiuscole e lascia al piano la gestione delle caselle vuote. Conferma in Dark Archive Remastered, pp. 49–50. Verdi i tre casi di `skillChoiceFeatsT1` e quello di `skillIncreaseOrder`, invariati.
- B1066. `heritageFeatTraits` comprende anche il nome per riconoscere i talenti propri. Per la serie delle piante ora contano i tratti dichiarati della stirpe o dell'eredità e quelli acquisiti in scheda. «Pianta» senza tratti non basta. Verdi tutti i 44 casi DOM originali.
- Mortal Herald. Riprodotto «selezione senza risposta» prima di chiamare `open(single)`. La prima risposta imposta `deityId` sul PG e il controllo cercava invece una risposta nella copia del talento. Aggiunta una prova che sceglie Sarenrae e confronta le caselle prima e dopo il salvataggio, con una o due copie in entrambi gli ordini. La prova di catalogo parte con Sarenrae così seleziona la santificazione facoltativa e sottopone la risposta sul talento agli stessi controlli di tutte le altre copie.
- Skill Mastery e Mortal Possibility. Prima di modificare la matrice, verdi 20/20 in `featPlanChoices.offerta`, comprese le nuove asserzioni di ricalcolo. Arcana da esperto a maestro, Natura da addestrato a esperto e Medicina da maestro a leggendario. Verificati anche discesa e ritorno al livello. Il Mago della matrice mancava dei gradi iniziali. Ora li ottiene con gli aumenti ordinari sia per classe sia per Archetipo Gratuito. `RULE_SKILL_CHOICE` confronta il grado con l'abilità del flag indicato dal percorso Foundry, così un aumento non può coprire il mancato aumento dell'altra abilità.
- Bloodline Mutation. `ECCEZIONI` di `tipiDanno.known.ts` ammette soltanto le 19 voci segnalate per `mutationOptions`. Si scelgono tratti, il danno della resistenza ha un menu separato.
- Mistero Vario. Il riconoscimento del talento anche per slug rende raggiungibile il testo italiano rimasto misto. In `OracleModal` la condizione con valore 1 usa «Vincolato dalla Maledizione», come in `GLOSSARIO-IT.md` r. 150.

Altri lettori controllati con ricerca per campo, inclusi `skillMaster`, `skillExpert`, `expertSkill`, `mortalPossibility`, `baselineRank`, `raisesRank`, `primaryDeity`, `mortalHeraldDedication` e `sanctification`. Confrontati supplementi, parsing e lettura delle scelte, menu, piano, `magicalKnowledge`, `recalcAbilitiesSkills`, `activeRules`, gestione delle copie e domande obbligatorie. Verificati anche Officer's Education, gli usi distinti di `expertSkill` dei compagni e i chiamanti di `heritageFeatTraits`.

### Verifiche del ritocco

- I 14 rossi della CI passano localmente. Vitest principale, senza cache e al massimo due processi, 36 file. Nel giro da 605 prove sono passate 604, compreso tutto il catalogo con copia vuota. La nuova prova mirata contava anche Bloccare con lo Scudo del Guerriero. Verificate le sei combinazioni di salvataggio e copie, ora si confrontano id della casella, facoltatività e valori per ogni copia di Mortal Herald. Ripetuto `copieCatalogo`, 2/2 verdi, 386 talenti con scelte. `FeatBrowser.offerte.dom` 23/23, `skillChoiceFeatsT1` 16/16, `skillIncreaseOrder` 32/32.
- Il brief parla di quattro file di audit ma ne nomina tre, gli stessi tre del log CI. Eseguiti con un processo, configurazione audit e report nello scratchpad. `tipiDanno` 14/14 e `testoIt` 10 verdi, 3 saltate in modalità campione. Il primo giro della matrice ha rilevato il percorso annidato `eldritch.value` di Eldritch Researcher. Corretto il riconoscimento del flag anche per i valori a oggetto, ripetuto `archetype-testmatrix` 14/14, nessun rilievo. Nessuna modifica ai bug noti.
- Contratti del banco con `vitest.cert.config.ts`, un processo alla volta. `catalogo.cert` 11/12 in 195 s. Restano solo le tre caselle dei punti 15 e 16, `ascended-dragonet-heritage`, `awakened-power` e `greater-awakened-power`. `offertaVersi.cert` 9/9 in 613 s. Invariati i contratti.
- `check:delegato --base HEAD --allow …` senza audit, sui nove file. Stessi adattamenti di percorso e cache nello scratchpad descritti sopra per il sandbox. TypeScript senza errori, ESLint senza errori o nuovi avvisi (due già presenti), fixture QA e tutti i 10 file vicini verdi. `ESITO: VERDE`. Nessun commit.
- Rettifica ai primi 83 casi del punto 4. Fra i 19 JSON con categoria `skill` senza il tratto, solo [Seasoned Command](https://2e.aonprd.com/Feats.aspx?ID=8983) richiede una delle tre abilità sociali. Archives of Nethys conferma Skill (Hell’s Destiny p. 232, assente dai TXT). Per Versatile Performance vale anche la categoria (Player Core TXT rr. 8113–16).
- Bardo Polimata al 7° in `featOffers.origins`, rosso prima e verde dopo con Intrattenere maestro, ancora bloccato a esperto. `featOffers.*`, `prereqValidator*` e `FeatBrowser.offerte.dom` verdi 161/161, impronte invariate. `check:delegato` senza audit verde sugli 11 file.

## Ritocco 2, casi noti del banco

I punti 15 e 16 restano aperti. `VUOTE_NOTE` in `src/certificazione/contratti/catalogo.ts` li dichiara col numero del registro, una voce per casella: `awakened-power awakenedPower` e `greater-awakened-power greaterAwakenedPower` (B1736), `ascended-dragonet-heritage heritage` (B1737). `giudicaVuote` rifiuta ogni altra casella vuota, anche dello stesso talento, e chiede di togliere una voce la cui casella non è più vuota. Con il giro diviso la segnala la parte che ha guardato il talento.

- `catalogo.cert` completo, un processo, 12/12 in 188 s.
- Voci cambiate per prova, poi ripristinate, con `CERT_PARTI=700`. Tolta `awakened-power awakenedPower`, la prova è rossa e la nomina. Con la casella sbagliata per il retaggio, è rossa due volte: la casella vuota vera e la voce superata. Una voce inutile su `splinter-faith` è segnalata.
- I casi sintetici stanno nella prova «una domanda senza risposte, o che non compare». Nessun nome di prova cambiato, quindi `prove.json` è invariato.
- `catalogo` (2 parti più i difetti) e `offertaVersi` (4 più i difetti) sono nella matrice del giro. `costi.json` non li contiene ancora e la matrice usa il ripiego di 200 s. Anche se ogni pacchetto durasse il doppio dell'intero file sul PC (195 e 613 s), la macchina più lunga starebbe a circa 38 minuti su un limite di 100. È una stima: nessun giro in CI li ha ancora eseguiti.
- test:guardie non ripetuto per questo ritocco, che tocca solo il banco.
- B1762. Corretti 11 «exemplar» in otto descrizioni di talenti, tre come «esemplare draconico». Controllate le 29 classi nei testi italiani. Nessun dubbio residuo. Invariati Magus, Ranger, ikon, i nomi propri Mosquito Witch e Knurly Witch e gli identificativi Foundry.
- Guardia `descrizioniInglesiConNomeIt` estesa a talenti, azioni, privilegi, incantesimi e oggetti, rossa prima sulle otto voci. Banco `bard-19` (55/57, un processo), zero errori su 40 viste della scheda, 80 dei comandi e 80 dei pannelli. Verdi 1.126 prove mirate (incluso il secondo giro con `CF_REQUIRE_COMPLETE=1`) e `check:delegato` senza audit.
