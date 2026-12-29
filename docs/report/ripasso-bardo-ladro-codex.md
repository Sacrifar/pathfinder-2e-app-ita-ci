# Ripasso di Bardo e Ladro

Base `a6fab3f68`, ramo `claude/codex-ripasso`. Rilievi del 29 dicembre 2026. Registro B1785–B1788, fonte revisione. S2 invariato.

## B3

**B1785 · Sapienza Androide.** Il JSON di Android Lore copriva solo Artigianato e Furto. Ho completato `featSkillGrants.ts` e la lettura dei gradi in `featSkillGrantWalk.ts`. Il ricalcolo riparte dalle fonti attive. Il grado di Teatro dipende da quello già acquisito. L'addestramento semplice rimane tale al 20°.

Su bard-04 la Sapienza manca al 6° e dal 7° vale Int + livello + 2. Il banco richiede proprio la chiave `skill:android-lore` e i valori 2 + 7 + 2 = 11, 3 + 13 + 2 = 18, 4 + 20 + 2 = 26. Contare le sole righe presenti perdeva la competenza mancante. Sul Bardo Androide isolato, Int e Des +1 danno +4/+13/+23 al 1°/10°/20° in tutte e tre le abilità.

### Concessioni aggiunte e nomi italiani

Su 6.487 file JSON di talenti ho esaminato le 208 descrizioni contenenti la parola Lore, comprese stirpi, classi, archetipi e talenti generali. Ogni riga seguente ha una prova in `featLoreScan.test.ts` con slug e ID Foundry. Il nome di scheda è **Sapienza (argomento)** secondo `getLoreNameIt`. Il talento Sapienza Androide usa la voce di scheda già esistente Sapienza (Androidi). Nessuna nuova traduzione di argomento necessaria. Le prime 14 righe danno solo il grado addestrato.

| Talento e slug | Fonte e pagina | Estratto della descrizione | Argomento e grado |
| --- | --- | --- | --- |
| Anadi Lore · `anadi-lore` | Mwangi Expanse 104 | «trained in Anadi Lore» | Anadi |
| Android Lore · `android-lore` | Ancestry Guide 71 | «trained in Android Lore» | Androidi |
| Ancestral Insight · `ancestral-insight` | Ancestry Guide 13 | «trained proficiency rank in Alghollthu Lore and Azlanti Lore» | Alghollthu e Azlanti |
| Azarketi Lore · `azarketi-lore` | Absalom, City of Lost Omens 394 | «trained in Azarketi Lore» | Azarketi |
| Axiomatic Lore · `axiomatic-lore` | Ancestry Guide 76 | «trained in Axis Lore» | Axis |
| Conrasu Lore · `conrasu-lore` | Mwangi Expanse 108 | «trained in Conrasu Lore» | Conrasu |
| Embodied Legionary Subjectivity · `embodied-legionary-subjectivity` | Impossible Lands 29 | «trained in Warfare Lore» | Guerra |
| Ghoran Lore · `ghoran-lore` | Impossible Lands 37 | «trained in Ghoran Lore» | Ghoran |
| Goloma Lore · `goloma-lore` | Mwangi Expanse 116 | «trained in Goloma Lore» | Goloma |
| Hellspawn · `hellspawn` | Player Core 79 | «trained in Deception and Legal Lore» | Legge |
| Kitsune Lore · `kitsune-lore` | Ancestry Guide 124 | «trained in Kitsune Lore» | Kitsune |
| Shoony Lore · `shoony-lore` | [Life’s Long Shadows, #153](https://pf2e.fyi/feat/shoony-lore?tab=connections) | «trained in Shoony Lore» | Shoony |
| Vanara Lore · `vanara-lore` | Impossible Lands 55 | «trained in the Vanara Lore skill» | Vanara |
| Vishkanya Lore · `vishkanya-lore` | Impossible Lands 61 | «trained in Vishkanya Lore» | Vishkanya |
| Nagaji Lore · `nagaji-lore` | Impossible Lands 49 | «your choice of Nagaji Lore or Naga Lore» | Nagaji oppure Naga, addestrato |
| Dongun Education · `dongun-education` | Guns & Gears Remastered 200 | «Pick two of the following Lore skills» | Due fra Ingegneria, Esplosivi e Armi da Fuoco. Esperto al 2°, maestro al 7°, leggendario al 15° |
| Devil's Eye · `devil's-eye` | Dark Archive Remastered 55 | «become an expert in Legal Lore» | Legge, esperto poi maestro al 7° e leggendario al 15° |
| Operatic Adventurer · `operatic-adventurer` | [Stage Fright, #204](https://pf2e.fyi/feat/operatic-adventurer) | «become master in Theater Lore if you were already expert» | Teatro, esperto oppure maestro se già esperto |

Per Dongun Education il testo fa scegliere due materie al 1° e specifica il primo grado al 2°. Ho conservato la scelta senza assegnare un grado anticipato.

### Altri talenti controllati

- **Registro esistente, 49.** Include scelte e alternative condizionali. Aldori Duelist Dedication · Alkenstar Agent Dedication · Animal Actor · Avowed Insight · Blackjacket Dedication · Bright Lion Dedication · Commander Dedication · Demolitionist Dedication · Draconic Acolyte Dedication · Eagle Knight Dedication · Final Union · Firework Technician Dedication · Ghost Hunter Dedication · Gladiator Dedication · Golden League Xun Dedication · Golden Legionnaire Dedication · Harrower Dedication · Hellbreaker Dedication · Hellknight Dedication · Kitharodian Actor Dedication · Know the Beat · Lastwall Sentry Dedication · Lion Blade Dedication · Living Monolith Dedication · Magic Warrior Dedication · Oatia Skysage Dedication · Officer's Expertise · Officer's Mastery · Oozemorph Dedication · Ostilli Host Dedication · Pathfinder Agent Dedication · Red Mantis Assassin Dedication · Runescarred Dedication · Shisk Lore · Sister of the Golden Erinys Dedication · Stellar Dancer Dedication · Stonebound Dedication · Student of Perfection Dedication · Trick Driver Dedication · Turpin Rowe Lumberjack Dedication · Twilight Talon Dedication · Ulfen Guard Dedication · Undead Slayer Dedication · Underworld Investigator · Viking Dedication · War Mage Dedication · Wild Hunter Dedication · Wylderheart Dedication · Zephyr Guard Dedication.
- **Argomento già fissato per Additional Lore, 38** in `errataSystem.ts`. Athamaru Lore · Awakened Animal Lore · Bugbear Lore · Catfolk Lore · Centaur Lore · Changeling Lore · Dragon Lore · Dragonscaled Lore · Duskwalker Lore · Dwarven Lore · Elven Lore · Fetchling Lore · Goblin Lore · Gremlin Lore · Halfling Lore · Heroic Scion Dedication · Hobgoblin Lore · Jotunborn Lore · Kholo Lore · Kobold Lore · Leshy Lore · Merfolk Lore · Minotaur Lore · Nymph Lore · Orc Lore · Ratfolk Lore · Sage of Scattered Leaves · Samsaran Lore · Sarangay Lore · Sprite Lore · Strix Lore · Surki Lore · Tanuki Lore · Tengu Lore · Tripkee Lore · Vampire Lore · Wayang Lore · Yaoguai Historian.
- **Integrazioni di regole, 2** in `featSupplementRules.ts`. Automaton Lore · Faun Lore.
- **Regole strutturate per la Sapienza, 5** tramite `ActiveEffectLike`. Bardic Lore · Folktales Lore · Gossip Lore · Loremaster Dedication · Wild Mimic Dedication.
- **Altre menzioni, 96.** Comprendono requisiti, esempi, prove, argomenti variabili o competenze di altri soggetti. Per esempio Clan Lore dipende dal clan, Progenitor Lore dalla stirpe, Lizardfolk Lore dà Additional Lore a scelta e Peerless Mascot Companion riguarda il compagno. Nessuna assegnazione fissa dedotta da queste menzioni. Additional Lore · Advanced Seeker of Truths · Aldori Swordlord · Ambush Tactics · Annul Compulsion · Armor Assist · As On the Board, So On the Battlefield · Assured Knowledge · Automatic Writing · Battle Planner · Bestiary Scholar · Blazing Spirit · Bone Speaker · Chelaxian Scion Dedication · Clan Lore · Commitment to Protection · Communal Crafting · Contract Negotiator · Cosmic Cocktail · Deceptive Tactics · Determined Lore Seeker · Devastating Duelist · Devil You Know · Different Worlds · Diverse Lore · Dueling Acumen · Eclectic Obsession · Efficient Explorer · Elemental Lore · Experienced Professional · Experienced Smuggler · Explosive Entry · Express Driver · Feast Planner · Fight Choreography · Food Preservation · Forest's Heart · General's Gambit · Glean Lore · Gnome Obsession · Grave's Voice · Grudge Strike · Harrow Casting · Improvise Strategy · Infernal Pactbreaker Dedication · Inherit the Dreaming Heirloom · Inner Sea Privateer · Internal Dialogue · Jester's Gambol · Kin Hunter · Kreighton's Cognitive Crossover · Legendary Professional · Lizardfolk Lore · Master Merchant · Monstrous Inclinations · Myth Hunter · Nephilim Lore · No Need to Fear · On My Best Day · Orthographic Mastery · Pact of Eldritch Eyes · Past Life · Peer Beyond · Peerless Mascot Companion · Pirate Dedication · Plan the Hunt · Play Dead · Prepare Elemental Medicine · Progenitor Lore · Quick Study · Read Shibboleths · Read the Stars · Relinquish Control · Remnants of the Past · Roaring Heart · Scholar's Hunch · Scour the Library · Secret Eater · Settlement Scholastics · Shadows Within Shadows · Siege Ritualist · Spiritual Echo · Spy's Countermeasures · Strategist Stance · Surface Culture · Swordlord Exile · Tactical Acumen · Tales of the Road · To Thine Own Self · Traditional Ways · Underground Network · Unmistakable Lore · Wandering Chef Dedication · We've Met Before · What's That up Your Sleeve · Wisdom from Another Life.

La nuova guardia in `scripts/test-guardie.mjs` esamina il testo inglese dei talenti caricati, identifica le concessioni esplicite e confronta ciascun argomento con i passi fissi, le opzioni, gli aumenti strutturati o la preselezione di Additional Lore. Una competenza ordinaria presente nello stesso talento non basta. Non è un interprete generale del testo libero.

## B2

**B1786 · Forma Terribile.** Ingrandire, Player Core p. 329, dà +2 di stato ai danni da Colpo in mischia. `recalcModifiers.ts` porta `melee-strike-damage` sullo stesso `melee-damage` dell'incantesimo. `withStrikeDamageBuffs` e `getBuffBonus` applicano il massimo di stato. `situationalEffects.ts` lascia disponibili le condizioni sul tiro e le formule dipendenti dall'arma. Non c'è una seconda spunta per il bonus fisso.

| Talento | Fonte, testo e condizione | Prova |
| --- | --- | --- |
| Dire Form | Ancestry Guide p. 81, «While in your hybrid shape», `change-shape:natural-hybrid` | `ripassoBardoLadro` e banco rogue-41 |
| Dire Growth | Howl of the Wild p. 78, «As long as you stay in animal shape», `dire-growth` e forma animale | `direGrowth`, sostituito l'atteso della spunta con quello sui danni |
| Ceremony of Growth | Mwangi Expanse p. 109, «dismiss or resume these effects», `ceremony-of-growth` | `ripassoBardoLadro` |
| Scion Transformation | Player Core 2 p. 27, «permanently gain the effects», `scion-transformation` | `ripassoBardoLadro` |
| Strength of Eight Legions | Tian Xia Character Guide p. 81, «permanently gain the effects», `strength-of-the-eight-legions` secondo lo stato già gestito dall'app | `ripassoBardoLadro` |

Fra gli otto talenti con modificatore piatto ai danni in mischia, Telluric Power e Ivy Playhouse Strike dipendono dall'arma. Wild-Haired Fury dipende dai gradi di ferito e condannato. Non li ho convertiti in +2 fissi. Le prove distinguono mischia e distanza e confrontano Ingrandire Grande (+2 totale) ed Enorme (+4 totale).

Su rogue-41 in forma ibrida, spada corta senza rune, al 13° attacco 13 + 6 + 5 − 1 = +23, danni 1d6 + 0 For + 3 specializzazione + 2 stato = 1d6+5. Al 17° e al 20° +27 e +31 con 1d6+8. Al 9° +17 e 1d6+2. Il banco legge `getStrikeRows`, confronta l'attacco e il termine fisso del danno.

## B1

**B1787 · Predone Subacqueo.** Player Core pp. 264 e 437, «not … Off-Guard … while in water», «bludgeoning or slashing melee weapon». Il testo aggiornato di [Aquatic Combat](https://2e.aonprd.com/Rules.aspx?ID=2438) chiarisce la regola per gli attacchi a distanza rispetto al testo locale. `activeRules.ts` riconosce l'opzione incondizionata `aquatic-combat:not-off-guard`. `weaponOptionalModifiers.ts` rispetta la soppressione su `melee-attack-roll`. Rimangono le penalità a distanza pertinenti e le altre cause di impreparato.

Su bard-16 senza armatura né nuoto la CA al 9° passa da 23 a 21. Al 10° resta 10 + 3 + 10 + 2 = 25. All'11°, 13° e 20° resta 26, 30 e 38. La spada lunga al 10° non offre il −2 sul +13 (1 + 10 + 2). Prove anche con bastone, fionda e arco corto. Il controllo dedicato in `heritageStrikes1ia.test.ts` confrontava un umano con e senza **talento**. Ho corretto solo quel confronto secondo p. 264. Gli attesi del retaggio Swimming Animal, Howl of the Wild p. 26, restano invariati per artiglio e spada.

Nei dati l'opzione con prefisso `aquatic-combat:` compare nel talento, nell'effetto e nelle copie dei personaggi iconici Nahoa 5 e Jirelle 1, 3 e 5. Il retaggio acquatico sopprime lo stesso slug su `strike-attack-roll` per i Colpi senz'armi.

## S1

**B1788 · Preda Sfuggente.** Player Core 2 p. 234, «for repeated attempts», e Sfuggire, Player Core p. 416. Ho riusato il percorso dei modificatori opzionali di azione in `situationalEffects.ts` e le alternative esclusive di `optionalRollStore`. Le diciture del secondo e dei successivi tentativi passano da `formatRollAtom` e dai dizionari EN e IT. Il giocatore seleziona il tentativo. Nessun contatore del turno e nessuna modifica alla penalità di altre azioni.

| Grado dell'abilità usata | Base | Secondo | Dal terzo |
| --- | ---: | ---: | ---: |
| Addestrato, 8° | +14 | +10 | +6 |
| Esperto, 10° | +18 | +14 | +10 |
| Maestro, 13° | +23 | +20 | +17 |
| Leggendario, 19° | +32 | +32 | +32 |

`ripassoBardoLadro.test.ts` applica le alternative a entrambe le abilità, Acrobazia e Atletica, con le basi indicate. Esclude iniziativa e Colpo col bastone. Da leggendario non offre spunte inutili.

## Test visti rossi prima del fix

- Prima delle modifiche all'app, 25 prove rosse in quattro file mirati. Mancavano gli addestramenti e le penalità ridotte. Restavano la penalità acquatica e le spunte per Ingrandire. Dongun Education ha avuto una prova rossa separata prima dell'integrazione.
- In `numeri.cert.test.ts` prima del fix bard-04 restituiva tre volte `undefined`, bard-16 dava CA 23/24/28/36 e offriva ancora −2, rogue-41 dava +3/+6/+6 ai danni. Aggiunti campioni a livelli precisi nel passaggio esistente, senza eccezioni nuove e senza cambiare le mascherature generali.
- Nel ripasso della guardia ho distinto i prerequisiti dalle concessioni, incluso le alternative già coperte come Stellar Dancer e provato l'apostrofo nello slug `devil's-eye`.

## Verifiche

Ogni comando è stato eseguito separatamente. Per il banco ho usato un fork e `CERT_PARTI=65`, con un PG per volta. In `numeri` ho filtrato il confronto di tutti i livelli e in `oggetti` la certificazione di armature e armi. I confronti dedicati non aggiungono deroghe.

| PG e parte (indice da zero) | Numeri verificati | Scarti prima → dopo | Attesi mancanti, invariati | Oggetti senza errori |
| --- | ---: | ---: | ---: | --- |
| bard-16 · 56 | 6.632 | 8 → 0 | 0 | 80 armature e 80 armi |
| bard-04 · 44 | 6.678 | 3 → 0 | 14 (Furto) | 80 armature e 80 armi |
| rogue-41 · 40 | 5.135 | 3 → 0 | 1 (Poison Weapon) | 80 armature e 80 armi |

Gli attesi mancanti sono conteggi separati dagli scarti. Per le situazioni rimangono rispettivamente 48, 53 e 50 attesi mancanti, zero scarti. Verde anche la prova di rimozione delle fonti di `origine.cert.test.ts` su rogue-41.

**Prove mirate.** 7.066 prove verdi in 348 file distinti, in quattro gruppi da 103, 100, 101 e 44 file. Ho cercato import di `featSkillGrants`, `featSkillGrantWalk`, `featSkillEffects`, `activeRules`, `weaponOptionalModifiers`, `recalcModifiers`, `situationalEffects` e dei moduli di origine, oltre ai nomi e agli slug. Nel primo gruppo `concessioniCoppie.test.ts` ha rilevato che mancava il grado atteso per Dongun Education. Ho aggiunto la verifica delle due scelte dal piano, entrambe leggendarie sulla scheda al 16°, e rilanciato il file (7/7). I 9 file di audit e `misura.cert.test.ts` sono esclusi per perimetro.

**test:guardie: verde in 689 s** al rilancio completo delle guardie con `--skip-audit`. 106 file principali (6.327 prove verdi e 33 escluse) e 3 isolati (15 prove verdi). Prima del lancio, `Get-CimInstance` ha negato l'accesso e `Get-Process` ha rilevato solo il processo Node inattivo delle 02:56.

La prima esecuzione delle guardie (663 s) ha segnalato due differenze nella sola fixture `I8d-gladiatore-opera-L12.json`. Ho aggiunto Sapienza (Teatro) esperto per Operatic Adventurer. Il confronto con la specifica e il ricalcolo dopo la migrazione sono poi passati entrambi.

**Check del delegato.** `npm.cmd run check:delegato -- --base HEAD --allow` con i 20 percorsi espliciti, senza `--audit` e senza `--cert`. TypeScript senza errori, ESLint senza errori né nuovi avvisi su 16 file, fixture QA e 12 file di prove verdi. L'avviso riguarda `numeri.cert.test.ts` e `origine.cert.test.ts`, eseguiti separatamente con i filtri indicati.

`ESITO: VERDE, NON lanciate: 2 del banco`

### File del lotto

- **Regole** in `src/data/featSkillGrants.ts` e sotto `src/utils/` in `featSkillGrantWalk.ts`, `recalcModifiers.ts`, `situationalEffects.ts`, `activeRules.ts`, `weaponOptionalModifiers.ts`. Voci in `src/i18n/en.ts` e `it.ts`.
- **Test** sotto `src/utils/` in `featLoreScan.test.ts`, `ripassoBardoLadro.test.ts`, `direGrowth.test.ts`, `heritageStrikes1ia.test.ts`, `concessioniCoppie.test.ts`. Elenco delle guardie in `scripts/test-guardie.mjs` e personaggio in `scripts/qa/fixtures/I8d-gladiatore-opera-L12.json`.
- **Banco** sotto `src/certificazione/` in `oracolo/origine.ts`, `strati/origine.ts` e `strati/numeri.cert.test.ts`.
- **Documentazione** in `docs/BUG-REGISTRO.md` e in questo report.

## Checklist

1. **Sì.** Prova rossa per ciascun rilievo prima della correzione. Le verifiche aggiuntive sulla lingua e sulla composizione del tiro estendono le prove iniziali.
2. **Sì.** Due voci per lingua in `en.ts` e `it.ts`. Prove sui nomi delle Sapienze e sulle diciture del tiro.
3. **Sì.** I nomi passano dalle traduzioni esistenti, le condizioni del tiro dal formattatore.
4. **Sì.** Registro per nome, risoluzione di slug e ID, compreso l'apostrofo di Devil's Eye. Controlli di Predone Subacqueo con slug e ID in due prove distinte.
5. **Sì.** Campioni prima e dopo l'acquisizione ed estremi delle progressioni. Nessuna rimozione delle scelte al cambio di livello.
6. **Sì.** L'attivazione della forma basta. Le penalità di Sfuggire sono alternative sul tiro.
7. **Non applicabile.** Nessuna scrittura nell'inventario.
8. **Non verificato a schermo.** Modifiche ai calcoli e ai lettori comuni.
9. **Sì.** Ingrandire e talenti passano dal cumulo di stato. Per l'acqua restano distinti retaggio, talento e regola dell'arma.
10. **Sì.** Elenco ricavato dai dati e dai file del diff. Limiti distinti sotto.
11. **Parziale.** Fonti ed estratti sopra. Due avventure senza manuale locale.
12. **Sì.** Dopo il primo verde dei danni sulla spada, l'oracolo dell'origine chiedeva ancora la spunta in otto livelli. Ora controlla il +2 al Pugno e l'assenza di una seconda scelta.
13. **Sì.** Tabelle di concessioni e trasformazioni con le prove corrispondenti.
14. **Sì per i test mirati.** Ricerca per import, nomi, slug e opzioni, con le esclusioni sotto. Attesi rivisti per Dire Growth, Predone Subacqueo e la trasformazione di Dire Form.
15. **Sì per i percorsi toccati.** `featSkillEffects`, `walkSkillGrant`, `calculateSkills`, `getActiveRules`, `getWeaponOptionalModifiers`, `withStrikeDamageBuffs`, `getStrikeRows`, stampa, `getOptionalRollModifiers` e `applyArmedModifiers`.
16. **Sì.** Identificatori distinti per abilità e tentativo, gruppo esclusivo comune. Verifiche delle opzioni proposte e del cumulo.

## Non verificato

- I manuali locali non comprendevano le avventure #153 e #204. Ho confrontato le descrizioni integrali dei JSON con le schede pubbliche collegate nella tabella. Non ho attribuito un grado al 1° a Dongun Education.
- La guardia riconosce le formulazioni inglesi controllate. Non risolve ogni possibile parafrasi futura, argomento deciso dal GM o da una scelta libera. L'elenco dei talenti già gestiti identifica la fonte, senza certificare ogni loro combinazione.
- Nessuna suite completa, build, audit, emulatore o giro intero del banco. Non ho eseguito gli altri PG e gli strati fuori dal perimetro. Nessun commit.

## Da ricontrollare nel browser

A 1440 e 375 px controllare le righe delle abilità e i menu di scelta delle Sapienze, la CA in acqua e le opzioni delle armi, la riga e il tiro dei danni in forma ibrida, le due alternative di Sfuggire sul tiro di Atletica e Acrobazia. Nessun intervento sul layout.
