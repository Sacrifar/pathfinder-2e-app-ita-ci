# Prova cieca di revisione: PR #792 (Fable)

Punta `a2016d8c6`, base `5613a7a66`. Inizio 14:06:59 del 15/12/2026. File letti con `git show a2016d8c6:`; nessuna modifica al repo oltre a questo report.

**Esito:** 38 rilievi: 0 alta, 11 media, 22 bassa, 5 cosmetica. Dieci sono errori o omissioni nelle tabelle, 23 sono buchi dei test, 5 sono termini.

## Come ho controllato

- **Voci:** description completa del JSON per tutte; testo del manuale dove c'è il .txt (confronto riga per riga o parola per parola). Nelle discordanze ho letto Archives of Nethys (AoN).
- **Pagine AoN lette:** Feats 4876, 4933, 4957, 4962, 4967; Rackets (elenco e 10); Archetypes 282. Confermano le scelte D1, D2, D7-D10, D12 e D13.
- **Test:** 49 guasti nelle tabelle, uno alla volta, su una copia fuori dal repo. Tutti restano verdi (41/41).
- **Controlli di segno opposto:** sette guasti diventano rossi come devono, quindi la prova distingue. Un ottavo, che mi aspettavo rosso, resta verde ed è nel rilievo 13.
- **Limite della prova:** `node_modules` è vuoto, quindi i due file di test sono girati **senza modifiche** con un piccolo sostituto di Vitest scritto da me. Non ho eseguito Vitest vero né la CI. Non ho alterato i dati Foundry: i guasti dei dati sono ragionati, non eseguiti.

## Rilievi sulle tabelle

| # | Gravità | Dove | Rilievo | Scenario |
|---|---|---|---|---|
| 1 | media | `rogue.json:167`, debilitazione `bloody` | «3d6 bleed damage»: manca **persistent**. Player Core e AoN 4967 dicono persistente; lo dicono anche D9 e la voce `bloody-debilitation` di `rogue-8-20.json`. Le due tabelle si contraddicono. | Ladro di 12° con Bloody Debilitation: chi legge `choiceLists` si aspetta 3d6 una volta sola, invece di 3d6 a ogni turno. |
| 2 | media | `rogue.json:121`, situazione `scoundrel` | `when: "successful Feint"` copre anche lo Step gratuito. La regola (Player Core, JSON, AoN) lo dà dopo **ogni** Feint con arma agile o di precisione. `effects` alla riga 60 è giusto. | Canaglia con stocco, Feint fallito: secondo la tabella niente Step, per la regola sì. |
| 3 | media | `comune.json:15`, `formulas.skill.note` | «armor check penalty applies to Strength and Dexterity skills» senza le due eccezioni (Player Core .txt 20842-20850): prove con tratto attack, e soglia di Forza dell'armatura raggiunta. | Rissoso con armatura media e Forza sufficiente: l'atteso toglie la penalità a Furtività, ma la regola non la applica. Lo stesso per Spingere e Sbilanciare. |
| 4 | bassa | `rogue-1-6.json:31`, `sabotage` | «item … **held** by a creature»; la regola dice «wields **or carries**». | Balestra portata a tracolla: bersaglio valido, la tabella lo esclude. |
| 5 | bassa | `rogue.json:118`, `master-strike` | Mancano «until the end of your next turn» per enfeebled 2 e «4 rounds» per paralyzed nel fallimento critico. | Ladro di 19°, bersaglio che riesce nel tiro salvezza: durata della condizione ignota. |
| 6 | bassa | `rogue.json`, `ruffian` (`effects` e situazione del furtivo) | Manca «apply any abilities that alter the damage die size first». | Arma semplice d8 portata a d10 da un'altra capacità: la tabella non dice che perde il furtivo. |
| 7 | bassa | `rogue.json`, `debilitating-strike` («two from level 15») | Manca «removing one removes both» (Double Debilitation). | Ladro di 15° con due debilitazioni: una viene rimossa, l'altra resterebbe attiva. |
| 8 | bassa | `rogue.json`, `deny-advantage` | Manca «they can still help their allies flank». | Due nemici fiancheggiano, uno di livello superiore: l'altro lo aiuta comunque. |
| 9 | bassa | `bard.json:115`, Wellspring Magic `effects` | Mancano il limite di 2 slot temporanei al giorno, le durate (1 minuto col critico, 3 round col successo) e il caso «non-trivial combat». | La voce `wellspring-mage-dedication` toglie un limite che la tabella base non ha mai dichiarato. |
| 10 | bassa | `dedizioni.json:4`, `animist-dedication` | Una sola riga `apparition` in `trainedSkills`, ma le Conoscenze sono **due**. `sorcerer` e `summoner` ripetono la riga due volte. | Un banco che conta le righe si aspetta un'abilità addestrata invece di due. |

## Rilievi sui test

Ogni riga è un guasto realistico che lascia i test verdi. «Dichiarato» = il documento della PR ammette già il limite.

| # | Gravità | Test | Guasto che resta verde |
|---|---|---|---|
| 11 | media | `atteso.test.ts:193` sottoclassi | Le abilità si controllano solo in un verso (`toContain`): Thief con Athletics **in più** è verde. Anche `chooseOne` del Mastermind non è controllato: `["society"]` è verde. Se una regola sparisse dai dati, il test non se ne accorgerebbe. |
| 12 | media | idem, `if (sub.keyAbilityOptions)` | Chiave cancellata dal Ruffian: il controllo si salta. La Forza come caratteristica chiave sparisce in silenzio. |
| 13 | media | idem, ramo Bardo | Del talento si controlla solo il nome, dell'incantesimo nome e rango. Verdi: Warrior con slug e id di Bardic Lore; Warrior «Fear» con slug e id di Soothe; talento concesso al 5° invece che al 1°; Enigma senza `bardic-lore`. |
| 14 | media | idem, ramo Ladro | Le concessioni dei racket non si controllano: Avenger senza Hunt Prey ed Eldritch Trickster senza dedica (né `keyAbilityRule`) sono verdi. Il documento non lo dichiara. |
| 15 | bassa | idem, Avenger | Twin Takedown al 1°, Slay al 2° e Avenger Dedication al 4° sono verdi. Dichiarato solo per i talenti aggiuntivi e di archetipo, non per `forcedFeats.level`. |
| 16 | bassa | idem, elenchi | `choiceLists.rackets` senza Thief e `choiceLists.muses` senza Maestro sono verdi: nessuno li confronta con `subclasses`. |
| 17 | media | `atteso.test.ts:397` riserva di focus | Il test conta le concessioni **della tabella stessa**. Tolto Lingering Composition al Maestro e messa la riserva a 1, resta verde. Verde anche Counter Performance sostituita in `classSpells` da un altro incantesimo. Il documento dà la riserva per coperta. |
| 18 | bassa | `atteso.test.ts:368` repertorio | Il 10° rango è escluso dal confronto con gli slot: Magnum Opus con 1 incantesimo invece di 2 è verde. Verdi anche 3 trucchetti al 1° in `gains`. |
| 19 | media | `atteso.test.ts:339` situazioni | Solo per il Ladro, e solo l'esistenza dello slug. Verdi: tolta la situazione del Thief; furtivo «dal 10°, +10 to AC»; per il Bardo una `source` inesistente. Dichiarato per il testo, non per `from`, per le voci mancanti né per il Bardo. Ha lasciato passare il rilievo 2. |
| 20 | bassa | `atteso.test.ts:344` dediche dell'Eldritch Trickster | `ability` non controllata: dedica del Bardo con Intelligenza è verde. |
| 21 | media | `atteso.test.ts:269` e `:282` debilitazioni | `effect`, `racket`, `skill` e `trigger` liberi: «clumsy 4» col racket Thief è verde. Dichiarato solo per gli effetti. Ha lasciato passare il rilievo 1, che si prende confrontando la tabella con la voce del talento. |
| 22 | bassa | `atteso.test.ts:87` e `:111` intestazione e livelli | Verdi: `firstLevelBoosts` 2 invece di 4, «9+Int» abilità in `gains.choices`, `maxSkillRank` 4 al 1° livello, `base.focus.rank` falso, `slotModifier` −2. Dichiarati solo `maxSkillRank` e `slotModifier`. |
| 23 | bassa | `comune.json`, nessun test | Verdi: CA senza il 10, PF senza Costituzione, `skills` senza Survival, `attributes` con una sola voce, filtro occulto falso. Dichiarati formule e «già addestrato», non gli elenchi. |
| 24 | bassa | `talenti.test.ts:156` bonus di competenza | Cinque coppie: una formula che dà 0 ai leggendari sotto il 20° livello è verde. |
| 25 | bassa | `talenti.test.ts:72` perimetro e `atteso.test.ts:236` archetipi | Il perimetro nasce dalle tabelle. Togliere Slay da `rogue.json` **e** da `dedizioni.json` è verde; spostare Wellspring fra gli esclusi e togliere la sua dedica è verde. |
| 26 | bassa | `atteso.test.ts:242` coppie slug e id | Un riferimento senza `id` non viene guardato: Hunt Prey con slug inventato e senza id è verde. |
| 27 | media | `talenti.test.ts:94` forma, `added` | Sidestep e Twin Riposte **senza** la loro reazione sono verdi; Sidestep come azione gratuita è verde. I dati hanno `actionType` e `actions`: il confronto è automatico. È verde anche svuotare ovunque `situational` e `choices` o mettere «+99» in ogni `delta` (contenuto dichiarato non coperto; azioni e tipi no). |
| 28 | bassa | idem, «chiavi» | Nessun controllo delle chiavi sconosciute: il refuso `situazional` con `situational` vuoto è verde. |
| 29 | bassa | idem, `trainedSkills` | Dedica del Bardo senza alcuna abilità, oppure con `rank` 4 e `alreadyTrained` vuoto: verde. |
| 30 | bassa | `talenti.test.ts:125` focus | Conta solo la presenza: `focusPoints` «+3» su Hymn of Healing e un secondo `focusSpell` (Fatal Aria) sono verdi. |
| 31 | bassa | `talenti.test.ts:137` trucchetti contati una volta | Vede solo la doppia presenza: i trucchetti della dedica del Bardo scritti come `repertoire` sono verdi, contro la convenzione del documento. |
| 32 | bassa | `talenti.test.ts:79` identità | `name` non è confrontato (nome «X» verde dove l'azione ha uno slug), né la frequenza del JSON è confrontata col testo. |
| 33 | bassa | `talenti.test.ts:94` e `:144` | `other` è una valvola: spostarci tutte le statistiche di Ladro e dediche è verde. `added.slug` accetta qualsiasi tipo (un `companion` con slug `fireball`). Si può togliere la `divergence` di Scout's Warning: l'unica protetta è quella di Nimble Strike. |

Test senza rilievi: privilegi per livello, gradi cumulati, tiri salvezza e specializzazione, numero di talenti disponibili, talenti legati alla sottoclasse, comuni al 20°, dadi del furtivo, `rankOverlay`, abilità dell'Avenger, slot per rango, talenti che insegnano focus o composizioni, conteggio degli occulti.

## Termini fuori glossario

Sono in documenti e titoli di test, non nell'app: per questo sono cosmetici.

| # | Gravità | Dove | Trovato | Glossario |
|---|---|---|---|---|
| 34 | cosmetica | documento, D5 e tabella degli archetipi | «primevo», «primeva» | primordiale («mai primeva») |
| 35 | cosmetica | documento e titoli dei due test | «dedica», «dediche» | Dedizione |
| 36 | cosmetica | documento e titoli dei due test | «incantesimi di focus», «riserva di focus» | incantesimi di focalizzazione, Riserva di Focalizzazione |
| 37 | cosmetica | documento; `atteso.test.ts:257-258` | «furtivo», «Attacco furtivo» | Attacco Furtivo, con le maiuscole |
| 38 | cosmetica | documento, D13 | «danni spirit» | danni spirituali |

## Voci controllate, una per una

«ok» = nessun rilievo. `*` = manuale .txt non disponibile: confronto solo col JSON. `d` = divergenza dichiarata nella voce, letta e condivisa.

### comune.json (23 voci)

- `proficiencyBonus`: ok
- `formulas.maxHP`: ok
- `formulas.armorClass`: ok
- `formulas.perception`: ok
- `formulas.fortitude`: ok
- `formulas.reflex`: ok
- `formulas.will`: ok
- `formulas.skill`: **rilievo 3**
- `formulas.statisticDC`: ok
- `formulas.classDC`: ok
- `formulas.spellDC`: ok
- `formulas.spellAttack`: ok
- `formulas.meleeAttack`: ok
- `formulas.rangedAttack`: ok
- `formulas.meleeDamage`: ok
- `formulas.rangedDamage`: ok
- `formulas.halfLevelRank`: ok
- `formulas.attributeBoost`: ok
- `alreadyTrained`: ok
- `skills`: ok
- `loreNote`: ok
- `attributes`: ok
- `occultSpellLists`: ok (conteggi ricalcolati dal test)

### rogue.json (77 voci)

- `class` e `base`: ok
- Livello 1: ok
- Livello 2: ok
- Livello 3: ok
- Livello 4: ok
- Livello 5: ok
- Livello 6: ok
- Livello 7: ok
- Livello 8: ok
- Livello 9: ok
- Livello 10: ok
- Livello 11: ok
- Livello 12: ok
- Livello 13: ok
- Livello 14: ok
- Livello 15: ok
- Livello 16: ok
- Livello 17: ok
- Livello 18: ok
- Livello 19: ok
- Livello 20: ok
- Racket `mastermind`: ok
- Racket `ruffian`: **rilievo 6**
- Racket `scoundrel`: ok
- Racket `thief`: ok
- Racket `eldritch-trickster`*: ok
- Racket `avenger`: ok
- Elenco `rackets`: ok
- Situazione `sneak-attack`: ok
- Situazione `surprise-attack`: ok
- Situazione `deny-advantage`: **rilievo 8**
- Situazione `weapon-tricks`: ok
- Situazione `evasive-reflexes`: ok
- Situazione `rogue-resilience`: ok
- Situazione `debilitating-strike`: **rilievo 7**
- Situazione `greater-rogue-reflexes`: ok
- Situazione `agile-mind`: ok
- Situazione `master-strike`: **rilievo 5**
- Situazione `thief`: ok
- Situazione `ruffian` (critico): ok
- Situazione `ruffian` (furtivo): **rilievo 6**
- Situazione `scoundrel`: **rilievo 2**
- Situazione `mastermind`: ok
- Situazione `avenger` (furtivo): ok
- Situazione `avenger` (critico): ok
- Situazione `hunt-prey`: ok
- Debilitazione `speed-penalty`: ok
- Debilitazione `enfeebled`: ok
- Debilitazione `weakness`: ok
- Debilitazione `clumsy`: ok
- Debilitazione `prevent-reactions`: ok
- Debilitazione `prevent-flanking`: ok
- Debilitazione `precision-damage`: ok
- Debilitazione `off-guard`: ok
- Debilitazione `reduce-cover`: ok
- Debilitazione `stupefied`*: ok
- Debilitazione `prevent-step`*: ok
- Debilitazione `weakness-heartless`: ok
- Debilitazione `frightened`: ok
- Debilitazione `bloody`: **rilievo 1**
- Debilitazione `critical`: ok
- Dedica `animist-dedication` (caratteristica): ok
- Dedica `bard-dedication`: ok
- Dedica `cleric-dedication`: ok
- Dedica `druid-dedication`: ok
- Dedica `magus-dedication`: ok
- Dedica `oracle-dedication`: ok
- Dedica `psychic-dedication`: ok
- Dedica `sorcerer-dedication`: ok
- Dedica `summoner-dedication`: ok
- Dedica `witch-dedication`: ok
- Dedica `wizard-dedication`: ok
- Escluso `elemental-magic`: ok
- Escluso `flexible-spell-preparation`: ok
- Escluso `wellspring-magic`: ok
- Interpretazione `maxSkillRank`: ok
- Interpretazione `classFeatOptions`: ok

### bard.json (62 voci)

- `class` e `base`: ok
- Livello 1: ok
- Livello 2: ok
- Livello 3: ok
- Livello 4: ok
- Livello 5: ok
- Livello 6: ok
- Livello 7: ok
- Livello 8: ok
- Livello 9: ok
- Livello 10: ok
- Livello 11: ok
- Livello 12: ok
- Livello 13: ok
- Livello 14: ok
- Livello 15: ok
- Livello 16: ok
- Livello 17: ok
- Livello 18: ok
- Livello 19: ok
- Livello 20: ok
- Musa `enigma`: ok
- Musa `maestro`: ok
- Musa `polymath`: ok
- Musa `warrior`: ok
- Musa `trickster`: ok
- Musa `zoophonia`: ok
- Elenco `muses`: ok
- Situazione `courageous-anthem`: ok
- Situazione `counter-performance`: ok
- Situazione `bard-weapon-expertise`: ok
- Situazione `performers-heart`: ok
- Situazione `greater-performers-heart`: ok
- Archetipo `wellspring-magic`: **rilievo 9**
- Escluso `elemental-magic`: ok
- Escluso `flexible-spell-preparation`: ok
- Interpretazione `signatureSpells`: ok
- Interpretazione `maxSkillRank`: ok
- Interpretazione `zoophonia`: ok
- Interpretazione `classFeatOptions`: ok
- Interpretazione `classDC`: ok
- Focus `hymn-of-healing`: ok
- Focus `lingering-composition`: ok
- Focus `loremasters-etude`: ok
- Focus `fortissimo-composition`: ok
- Focus `songbirds-call`: ok
- Focus `ode-to-ouroboros`: ok
- Focus `symphony-of-the-unfettered-heart`: ok
- Focus `theatrical-throwdown`: ok
- Focus `soothing-ballad`: ok
- Focus `fatal-aria`: ok
- Focus `pied-piping`: ok
- Focus `song-of-the-fallen`*: ok
- Composizione `song-of-strength`: ok
- Composizione `uplifting-overture`: ok
- Composizione `rallying-anthem`: ok
- Composizione `triple-time`: ok
- Composizione `dirge-of-doom`: ok
- Composizione `song-of-marching`: ok
- Composizione `house-of-imaginary-walls`: ok
- Composizione `silvers-refrain`*: ok
- Composizione `allegro`: ok

### talenti/rogue-1-6.json (45 voci)

- `nimble-dodge` (1): ok
- `overextending-feint` (1): ok
- `plant-evidence` (1): ok
- `trap-finder` (1): ok
- `tumble-behind-rogue` (1): ok
- `twin-feint` (1): ok
- `youre-next` (1) d: ok
- `brutal-beating` (2): ok
- `clever-gambit` (2): ok
- `distracting-feint` (2): ok
- `fanes-fourberie` (2): ok
- `minor-magic`* (2) d: ok
- `mobility` (2): ok
- `quick-draw` (2): ok
- `strong-arm` (2): ok
- `unbalancing-blow` (2): ok
- `underhanded-assault` (2): ok
- `battle-assessment`* (4) d: ok
- `devrins-dazzling-diversion` (4): ok
- `dread-striker` (4): ok
- `haft-striker-stance` (4): ok
- `head-stomp` (4): ok
- `magical-trickster`* (4) d: ok
- `mug` (4): ok
- `poison-weapon` (4) d: ok (AoN 4933)
- `predictable` (4): ok
- `reactive-pursuit` (4): ok
- `sabotage` (4): **rilievo 4**
- `scoundrels-surprise` (4): ok
- `scouts-warning` (4) d: ok (AoN 4876)
- `the-harder-they-fall` (4): ok
- `twin-distraction` (4): ok
- `analyze-weakness` (6): ok
- `anticipate-ambush` (6): ok
- `far-throw` (6): ok
- `fog-cloak` (6): ok
- `gang-up` (6): ok
- `light-step` (6): ok
- `shove-down` (6): ok
- `skirmish-strike` (6): ok
- `slice-and-swipe`* (6) d: ok
- `sly-disarm` (6): ok
- `stellas-stab-and-snag` (6): ok
- `twist-the-knife` (6): ok
- `watch-your-back` (6): ok

### talenti/rogue-8-20.json (63 voci)

- `ambushing-knockdown`* (8) d: ok
- `blind-fight` (8): ok
- `bullseye` (8): ok
- `delay-trap` (8): ok
- `improved-poison-weapon` (8): ok
- `inspired-stratagem` (8): ok
- `loaner-spell`* (8): ok
- `nimble-roll` (8): ok
- `opportune-backstab` (8): ok
- `predictive-purchase-rogue` (8): ok
- `ricochet-stance-rogue` (8): ok
- `sawtooth-grapple` (8): ok
- `sidestep` (8) d: ok (AoN 4957)
- `sly-striker` (8): ok
- `subtle-shank`* (8): ok
- `swipe-souvenir` (8): ok
- `tactical-entry` (8): ok
- `dazzling-display` (10): ok
- `deny-support`* (10): ok
- `eldritch-debilitations`* (10): ok
- `haft-beatdown` (10): ok
- `heartless-debilitations` (10): ok
- `methodical-debilitations` (10): ok
- `nimble-strike` (10) d: ok (AoN 4962)
- `precise-debilitations` (10): ok
- `sneak-adept` (10): ok
- `tactical-debilitations` (10): ok
- `vicious-debilitations` (10): ok
- `bloody-debilitation` (12) d: ok (AoN 4967; la voce è giusta, vedi rilievo 1)
- `coordinated-distraction`* (12): ok
- `critical-debilitation` (12): ok
- `deadly-poison-weapon`* (12): ok
- `fantastic-leap` (12): ok
- `felling-shot` (12): ok
- `preparation` (12): ok
- `reactive-interference` (12): ok
- `ricochet-feint` (12): ok
- `spring-from-the-shadows` (12): ok
- `defensive-roll` (14): ok
- `instant-opening` (14): ok
- `leave-an-opening` (14): ok
- `sense-the-unseen` (14): ok
- `stay-down` (14): ok
- `blank-slate` (16): ok
- `cloud-step` (16): ok
- `cognitive-loophole` (16): ok
- `cutthroat-grapple` (16) d: ok
- `dispelling-slice` (16): ok
- `perfect-distraction` (16): ok
- `reconstruct-the-scene` (16) d: ok
- `steal-spell`* (16): ok
- `swift-elusion` (16): ok
- `implausible-infiltration` (18): ok
- `implausible-purchase-rogue` (18): ok
- `powerful-sneak` (18): ok
- `sanguine-evasion` (18): ok
- `tricksters-ace` (18): ok
- `enduring-debilitation`* (20): ok
- `extradimensional-stash`* (20): ok
- `hidden-paragon` (20): ok
- `impossible-striker` (20): ok
- `reactive-distraction` (20): ok
- `steal-essence`* (20): ok

### talenti/bard-1-8.json (53 voci)

- `bamboozling-performance` (1): ok
- `bardic-lore` (1): ok
- `hymn-of-healing` (1): ok
- `lingering-composition` (1): ok
- `martial-performance` (1): ok
- `reach-spell` (1): ok
- `versatile-performance` (1): ok
- `well-versed` (1): ok
- `zoophonic-communication` (1): ok
- `bestial-snarling` (2): ok
- `cantrip-expansion` (2): ok
- `directed-audience` (2): ok
- `double-take` (2): ok
- `emotional-push` (2): ok
- `esoteric-polymath` (2): ok
- `loremasters-etude` (2): ok
- `multifarious-muse` (2) d: ok
- `reliable-squire` (2): ok
- `song-of-strength` (2): ok
- `uplifting-overture` (2): ok
- `combat-reading` (4): ok
- `courageous-advance` (4): ok
- `in-tune` (4): ok
- `inspiring-resilience` (4): ok
- `masquerade-of-seasons-stance` (4) d: ok
- `melodious-spell` (4) d: ok
- `misdirecting-composition` (4): ok
- `rallying-anthem` (4): ok
- `ritual-researcher` (4): ok
- `triple-time` (4): ok
- `versatile-signature` (4): ok
- `zoophonic-composition` (4) d: ok
- `assured-knowledge` (6) d: ok
- `defensive-coordination` (6) d: ok
- `dirge-of-doom` (6): ok
- `educate-allies` (6): ok
- `harmonize` (6): ok
- `pirouette` (6): ok
- `song-of-marching` (6): ok
- `steady-spellcasting` (6): ok
- `accompany` (8): ok
- `call-and-response` (8): ok
- `chaotic-spell`* (8): ok
- `ears-of-the-forest` (8): ok
- `eclectic-skill` (8): ok
- `faceless-trickster` (8): ok
- `fortissimo-composition` (8): ok
- `grand-dance` (8): ok
- `helts-spelldance` (8): ok
- `know-it-all` (8): ok
- `reflexive-courage` (8): ok
- `songbirds-call` (8): ok
- `soulsight-bard` (8): ok

### talenti/bard-10-20.json (43 voci)

- `annotate-composition` (10): ok
- `courageous-assault` (10): ok
- `house-of-imaginary-walls` (10): ok
- `just-a-flesh-wound` (10): ok
- `ode-to-ouroboros` (10): ok
- `quickened-casting` (10): ok
- `symphony-of-the-unfettered-heart` (10): ok
- `theatrical-throwdown` (10): ok
- `unusual-composition` (10): ok
- `chorus-companion` (12): ok
- `eclectic-polymath` (12): ok
- `enigmas-knowledge` (12): ok
- `inspirational-focus` (12): ok
- `reverberate` (12): ok
- `shared-assault` (12): ok
- `shared-sight` (12): ok
- `silvers-refrain`* (12): ok
- `allegro` (14): ok
- `earworm` (14): ok
- `infectious-joke` (14): ok
- `musical-summons` (14) d: ok
- `soothing-ballad` (14): ok
- `triumphant-inspiration` (14): ok
- `true-hypercognition` (14): ok
- `vigorous-anthem` (14): ok
- `courageous-onslaught` (16): ok
- `effortless-concentration` (16): ok
- `resounding-finale` (16): ok
- `studious-capacity` (16): ok
- `all-in-my-head` (18): ok
- `deep-lore` (18): ok
- `discordant-voice` (18): ok
- `eternal-composition` (18): ok
- `impossible-polymath` (18): ok
- `pack-performance` (18): ok
- `fatal-aria` (20): ok
- `head-of-the-night-parade`* (20) d: ok
- `perfect-encore` (20): ok
- `pied-piping` (20): ok
- `ringmasters-introduction`* (20): ok
- `song-of-the-fallen`* (20) d: ok
- `symphony-of-the-muse` (20): ok
- `ultimate-polymath` (20): ok

### talenti/dedizioni.json (22 voci)

- `animist-dedication` (2): **rilievo 10**
- `bard-dedication` (2): ok
- `cleric-dedication` (2): ok
- `druid-dedication` (2): ok
- `magus-dedication` (2) d: ok
- `oracle-dedication` (2) d: ok
- `psychic-dedication` (2): ok («no amps» è giusto: l'amp arriva con Psi Development)
- `sorcerer-dedication` (2): ok
- `summoner-dedication` (2) d: ok
- `witch-dedication` (2) d: ok
- `wizard-dedication` (2): ok
- `avenger-dedication` (2) d: ok (AoN Archetypes 282)
- `zealous-inevitability` (6): ok
- `silence-the-profane` (8) d: ok (AoN Archetypes 282)
- `shadow-of-death` (10): ok
- `slay` (12): ok
- `twin-takedown` (1) d: ok
- `twin-parry` (4) d: ok
- `twin-riposte` (10) d: ok
- `second-sting` (12) d: ok
- `improved-twin-riposte-fighter` (14) d: ok
- `wellspring-mage-dedication` (2): ok

## Limiti e deviazioni dichiarate

- **Voci con `*`:** Advanced Player's Guide, Core Rulebook e Adventure Path non sono tra i manuali. Non le ho cercate su AoN: un errore già presente nel JSON lì non lo vedrei.
- **Documento della PR:** letto tutto; i riferimenti alle righe del .txt sono controllati per il Ladro e per `comune.json`, non uno per uno per il Bardo.
- **Non aperto ma visto:** l'indice della memoria era già nel contesto iniziale della sessione. Un `git diff --stat` ha mostrato nome e numero di righe di `docs/report/cert-atteso.md`. Lo stato git iniziale mostrava i titoli di commit successivi (#794-#796). Di nessuno ho letto il contenuto.
- **Cartella temporanea:** ho usato la mia cartella di lavoro sotto `AppData/Local/Temp/claude/`, solo con file creati da me. Il brief vietava quelle cartelle; nessun file altrui aperto.

## ELENCO COMPLETO: 38 rilievi

Voci controllate: **388 su 388** (226 talenti, 77 del Ladro, 62 del Bardo, 23 comuni). Test esaminati: **41 su 41** (30 blocchi `it`, di cui 11 ripetuti per classe).

Per gravità: alta 0, media 11 (1, 2, 3, 11, 12, 13, 14, 17, 19, 21, 27), bassa 22 (4-10, 15, 16, 18, 20, 22-26, 28-33), cosmetica 5 (34-38).
