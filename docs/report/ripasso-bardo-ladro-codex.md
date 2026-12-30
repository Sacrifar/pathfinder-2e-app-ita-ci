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

## Ritocco 1

Base `b269e0aaa`, 30 dicembre 2026. B1785 e B1787 aggiornati, B1789–B1791 nuovi. S2 e S3 invariati.

### B1 · Addestramenti ripetuti

Player Core p. 225, [Skill Training](https://2e.aonprd.com/Rules.aspx?ID=2134). Per ciascuna sovrapposizione spetta un altro addestramento. Una Sapienza va sostituita con una Sapienza. Rilette le descrizioni dei 18 talenti e di Additional Lore. In `featSkillGrants.ts` i 14 talenti con Sapienza fissa usano `already` e `FREE_LORE`, inclusi entrambi gli argomenti di Ancestral Insight. Le fonti individuali sono nella tabella B3. Le abilità ordinarie usano `FREE_SKILL` con esclusione di quelle che il talento stesso concede.

| Talento | Abilità ordinarie sostituibili, chiavi dei dati |
| --- | --- |
| Anadi Lore | crafting, survival |
| Android Lore | crafting, thievery |
| Azarketi Lore | athletics, nature |
| Conrasu Lore | crafting, occultism |
| Embodied Legionary Subjectivity | arcana, athletics |
| Ghoran Lore | arcana, nature |
| Goloma Lore | survival, stealth |
| Kitsune Lore | diplomacy, deception |
| Nagaji Lore | occultism, crafting |
| Shoony Lore | diplomacy, survival |
| Vanara Lore | survival, thievery |
| Axiomatic Lore | diplomacy, society |
| Hellspawn | deception |
| Vishkanya Lore | performance, stealth |

- Barrister + Hellspawn (Player Core pp. 79, 85) dà Legge una sola volta e, nella prova, Pesca. Artisan + Android Lore dà una sostitutiva per Artigianato. Se il PG conosce anche Furto, sceglie due abilità distinte. Artisan + Nagaji Lore conserva la scelta Naga nella prima casella e aggiunge l'abilità sostitutiva in coda.
- Se le due materie di Nagaji Lore sono già apprese, si usa la scelta libera prevista per le liste esaurite. Dongun Education, Devil's Eye e Operatic Adventurer assegnano direttamente gradi da esperto in su. Nessuna sostituzione per tali gradi.
- A parità di livello il piano vede Additional Lore tra le fonti della Sapienza fissa. Se Additional Lore viene preso più tardi, il controllo comune `replacesEarlierLore` verifica la concessione fissa dei livelli precedenti. Il piano aggiunge la sostitutiva alla copia autonoma successiva, e `featSkillEffects.ts` la applica da quel livello. La prima materia continua a salire. La prova passa per 7° → 1° → 2° → 15°, riapre il PG e verifica una sola riga di Androidi. Cambiando materia la sostitutiva resta salvata ma smette di valere, e torna al ripristino.
- Su bard-04 il primo giro di `scelte` ha rilevato la nuova casella di Android Lore in sospeso. `completaExtra` la compila sulla copia di prova con un'abilità non addestrata e verifica sia il nuovo grado sia la risposta conservata. Nessuna eccezione aggiunta.

### Altri talenti con lo stesso problema, senza modifiche

**108 di stirpe e 0 generali individuati**, di cui 103 con almeno un'abilità ordinaria fissa e 5 con abilità determinate da una scelta. Ho cercato nelle descrizioni e nelle regole delle categorie ancestry, general e skill. Per ogni candidato ho confrontato il talento da solo, gli addestramenti manuali da soli e la combinazione su una scheda di prova. Ho controllato i gradi, le opzioni del piano e il numero di posti liberi. La sonda temporanea è stata rimossa. Non è una verifica dei prerequisiti per selezionare ogni talento nel browser.

**103 con abilità fisse**, in ordine alfabetico.

- Angelkin · Arcane Dragonblood · Artisanal Crafter · Athamaru Lore · Automaton Lore · Awakened Animal Lore · Battleblooded · Beast Trainer
- Beastbrood · Bugbear Lore · Caretaker's Intuition · Catch the Details · Catfolk Lore · Centaur Lore · Changeling Lore · Creative Prodigy
- Divine Dragonblood · Dragon Lore · Dragonscaled Lore · Duskwalker Lore · Dustsoul · Dwarven Lore · Earned Glory · Elemental Embellish
- Elemental Lore · Elemental Trade · Elven Lore · Expressive Face · Extra Squishy · Eye for Treasure · Fascinated by Society · Faun Lore
- Fetchling Lore · Flexible Form · Folk Healer · Gemsoul · Goblin Lore · Gremlin Lore · Halfling Lore · Hobgoblin Lore
- Idyllkin · Intuitive Crafting · Jotunborn Grappler · Jotunborn Lore · Kholo Lore · Kobold Lore · Leshy Lore · Lizardfolk Lore
- Merfolk Lore · Minotaur Lore · Miresoul · Natural Performer · Nephilim Lore · Nosoi's Mask · Nymph Lore · Occult Dragonblood
- Orc Lore · Overlooked Mastermind · Pelagic Aptitude · Pitborn · Prairie Rider · Primal Dragonblood · Progenitor Lore · Quicksoul
- Ratfolk Lore · Riftmarked · Ru-shi · Sage of Scattered Leaves · Samsaran Lore · Sarangay Lore · Scholar's Inheritance · Seasong
- Shoki's Argument · Shrouded Mien · Silent Stone · Sinister Appearance · Skull Creeper · Snare Setter · Sociable · Sprite Lore
- Startling Appearance (Fleshwarp) · Stonemason's Eye · Story Crooner · Strix Lore · Suli-jann · Surface Culture · Surki Lore · Svetocher
- Tangle of Limbs · Tanuki Lore · Tengu Lore · Tinkering Fingers · Transposable Compliance · Traveler's Counsel · Tripkee Lore · Vampire Lore
- Vandal · Warren Navigator · Wayang Lore · Well-Met Traveler · Woodworker · Yaoguai Historian · You're So Cute!

**5 con scelta**. Clan Lore con clan Aringeld (Diplomazia e Società), Hold Mark con Burning Sun (Diplomazia), Learn by Watching con Artigianato, Medicina ed Esibizione già apprese, Molten Wit con Inganno e Diplomazia, Gildedsoul con Diplomazia e Società. Nei tre menu di abilità ho provato la lista esaurita.

**Limiti del conteggio.** Ho escluso gli addestramenti temporanei, le Sapienze, le competenze in armi e incantesimi e i talenti che al posto di un doppione aumentano il grado, come Fey Ascension. Bouncy Goblin, Adroit Manipulation, Innocuous, Childlike Plant, Harmless Doll e Round Ears hanno già una sostituzione nel registro. Non ho contato Free Heart e Orc Warmask, che rimandano rispettivamente a un altro background e alla maschera, senza una concessione ordinaria isolata verificata dalla sonda.

### B2 · Predone Subacqueo

Player Core [p. 264](https://2e.aonprd.com/Feats.aspx?ID=5230), [p. 275](https://2e.aonprd.com/Rules.aspx?ID=2191) e [p. 437 aggiornata](https://2e.aonprd.com/Rules.aspx?ID=2438). Il talento parla di «bludgeoning or slashing melee weapon». `weaponOptionalModifiers.ts` esclude la categoria senz'armi dal ramo del talento. Il Monaco umano al 3° conserva CA 17 e vede il −2 sul Pugno, da +6 a +4. In `heritageStrikes1ia.test.ts` la variante aquatic di Swimming Animal esenta l'Artiglio, water-dwelling lo penalizza anche col talento. La spada lunga resta esente. Corretto il commento.

### S1 · Taglia di partenza

[Ingrandire](https://2e.aonprd.com/Spells.aspx?ID=1514), Player Core p. 329, non ha effetto da Grande in su. Nel punto comune di `activeRules.ts` le cinque fonti elencate in B2 conservano interruttori e PF indipendenti. Per una taglia di stirpe già Grande o superiore, anche scelta, escludo le regole di taglia, danni e Maldestro di Ingrandire. Sul Minotauro Bestiale in forma ibrida il martello leggero resta a 1d6+5 al 13° e 1d6+8 al 17°, con CA 27 e 33. Nessun Maldestro. Il controllo riguarda la taglia di stirpe prima della forma. Non ho introdotto un ordine di applicazione per più trasformazioni o effetti temporanei concomitanti.

### S4 · Menu di Sapienza

Nei piani di talenti e privilegi gli elenchi chiusi usano «Scegli una Sapienza» e «Choose a Lore». Il testo libero mantiene l'esempio. Prove EN e IT su Dongun Education, Nagaji Lore e sul background Hammered by Fate.

### Test visti rossi prima del fix

11 casi rossi nei due file `ritoccoRipasso.test.ts` e `heritageStrikes1ia.test.ts`. Mancavano le risposte sostitutive, il Pugno restava a +6, l'Artiglio non acquatico perdeva la penalità, il martello saliva a 1d6+7 e 1d6+10 con CA 26 e 32 e i menu mostravano Warfare o Guerra. Tutti verdi dopo il ritocco.

| PG | Numeri | Situazioni | Scelte |
| --- | --- | --- | --- |
| bard-04, parte 44 di 65 (base 0) | 6.678, zero scarti, 14 attesi mancanti | 80.923, zero scarti, 53 mancanti | 136 caselle, zero errori al rilancio |
| rogue-40, parte 39 di 65 (Artisan) | 5.163, zero scarti, 1 atteso mancante | 9.425, zero scarti, 48 mancanti | 115 caselle, zero errori |

Un PG per volta, un fork, filtri sul confronto di tutti i livelli e sulle righe e offerte. Nessuna suite completa, build, audit, giro integrale o verifica nel browser. Da ricontrollare a 1440 e 375 px i menu, il Colpo in acqua e la scheda del Minotauro in forma ibrida.

### Controlli del ritocco

- Ho individuato i test con gli import di `featSkillGrants`, `featSkillGrantWalk`, `featSkillEffects`, `featPlanChoices`, `featurePlanChoices`, `activeRules`, `weaponOptionalModifiers` e `scelte`, oltre a nomi e opzioni. Quattro gruppi mirati, 328 file distinti, 11.310 prove verdi dopo il rilancio e 33 escluse. Verde anche `bugRegistryAreas.test.ts` (2 prove). Esclusi gli audit e le altre prove pesanti del banco.
- Il primo passaggio di `concessioniCoppie.test.ts` ha mostrato sei differenze nella coppia Magaambyan Attendant Dedication e Ghoran Lore. La Dedizione aumenta ad esperto solo se Arcano è già addestrato quando la si prende (Lost Omens Character Guide, righe 7433–7437). Se assegnava il primo addestramento e Ghoran Lore prende il suo posto quando si svuota la casella, Arcano resta addestrato. In questo caso il test richiede che sparisca esattamente una scelta sostitutiva dell'altro talento con il suo grado e verifica il grado originario prima della Dedizione. Confermati i sette test del file, senza cambiare l'ordine del ricalcolo.
- `npm.cmd run check:delegato -- --base HEAD --allow` con i 15 percorsi del diff, senza `--audit`. Zero errori TypeScript, zero errori e nuovi avvisi ESLint, fixture QA e 32 file verdi. L'avviso riguarda `scelte.cert.test.ts`, eseguito separatamente su entrambi i PG con esito verde. `ESITO: VERDE, NON lanciate: 1 del banco`.
- **test:guardie: verde in 635 s**, una sola esecuzione finale di `npm.cmd run test:guardie -- --skip-audit`. 106 file principali (6.327 prove verdi e 33 escluse) e 3 isolati (15 prove verdi).

### Coda del ritocco 1 · B1786 e selettore dei danni in mischia

Il +2 di stato passa al danno automatico in mischia solo per i cinque talenti che danno Ingrandire. Il ricalcolo e le spunte usano lo stesso elenco del controllo di taglia. La riga di Energy Mutagen (Lesser) in `loader.fidelity` è tornata attiva senza cambiare l'audit o la baseline.

Ho riletto l'oggetto, l'effetto e Treasure Vault Remastered (righe 3969–3988). Il danno aggiuntivo ha il tipo dell'energia scelta e richiede un colpo a segno con un'arma da mischia. La prova in `enlargeEffect.test.ts` ora richiede il nome completo della carta e arriva alla formula di `armedStrikeDamage`. Prima cercava il nome senza grado e poteva uscire senza verificare niente.

| Guerriero 10, fuoco | Carta rimossa | Accesa senza spunta | Accesa con le spunte offerte dalla carta |
| --- | --- | --- | --- |
| Pugnale | 1d4 + 3 | 1d4 + 3 | 1d4 + 3 + 1, una volta |
| Arco lungo | 1d8 + 2 | 1d8 + 2 | nessuna spunta |
| Pugno | 1d4 + 3 | 1d4 + 3 | nessuna spunta |

Stessi risultati su `a6fab3f68` (genitore di `b269e0aaa`, moduli letti con `git show` da una configurazione Vitest temporanea), sul worktree prima della restrizione e dopo. Il predicato sull'arma mantiene il +1 fuori dai bonus fissi. Il tiro include il punto nella formula dell'arma, senza voce di fuoco separata. Il trattamento delle resistenze per tipo resta da verificare.

#### Portatori controllati

Nei dati ci sono 62 record autonomi e 82 file con regole incorporate in creature o pregenerati. Ho confrontato vista del Colpo, spunte e formula su mischia, pugno e arco. Dopo il ritocco le sole differenze dal genitore riguardano i cinque talenti. Per le regole escluse dalla libreria indico separatamente le prove con caricamento temporaneo e i limiti.

- **Una volta, +2 automatico** per Dire Form, Dire Growth, Ceremony of Growth, Strength of Eight Legions e Scion Transformation. Prima i primi quattro richiedevano la spunta e all'ultimo mancava il bonus. Nessun aumento sull'arco.
- **Una volta** per Energy Mutagen Lesser, Moderate, Greater e Major (+1, +1d4, +1d6 e +2d6 solo sul pugnale). The Beating ai fianchi +2 al 16°, Mantle of the Tikbalang +4d6, Exude Demonic Corruption +1d6 al 10°. Cascata Arcana del Magus al 1° dà 1, con le condizioni di Laughing Shadow 3, Aloof Firmament 4, Twofold Tine 2. Nessun raddoppio dalle conversioni di `errataSystem` e `classFeatureChoices`.
- **Una volta** per Thief (Des al posto di For), Ivy Playhouse Strike −1 e Telluric Power +1 con un dado, Brutal Finish, Piercing Doom, Electrogenesis sul pugno, Spirit of the Blade, Demon Hunter, Dismounting Strike e Shadowpiercing Charge. One-Inch Punch offre due varianti distinte per due o tre azioni. Cutthroat Grapple e Fiendish Brand hanno il sanguinamento separato dal danno diretto. One-Millimeter Punch e Student of the Staff usano una nota e un'alterazione. Per Halyard Strike con Pirate Dedication ho visto il gruppo ma nessun dado in più sul tiro, da approfondire.
- **Doppio già sul genitore** con interruttore e spunta del tiro insieme per Vicious Swing (+3d4 due volte al 20°) e Death from Above con successo critico (+1d6 due volte nella prova). Sono regole di dadi. Ho conservato il comportamento precedente come richiesto. Non ho provato la sequenza nel browser.
- **Fuori catalogo**, 29 effetti caricati uno alla volta nella prova temporanea con le regole JSON. Con la mappatura generale Unleash Yaoguai Might in forma yaoguai dava 1d4 + 5 e offriva ancora +2. Il cumulo di stato limitava il totale a una volta. Prova rossa sul danno senza spunta, verde prima del commit e dopo la restrizione (1d4 + 3, con spunta 1d4 + 3 + 2). Dieci altri effetti passavano da zero a un bonus fisso con la carta caricata e sono tornati a zero come sul genitore. Sono Crimson Fulcrum Lens, Rage and Fury, Swig, Swig (Clumsy), Super Qi Blast, Poison Frenzy, Divine Vessel nelle due versioni, Stance: Arcane Cascade e Great Tengu Form.
- **Invariati fuori catalogo** Mantle of the Magma Heart, Offer Story e Duelist's Challenge (una spunta sul tiro provato). Nessun incremento diretto osservato per Spirit Power (Passion), Toxic Effluvium, Medical Malpractice, Lunar Blaze, Primal Summons, Drink Emotions, Don Mask, Demon-Touched Weapon, Conduct the Experiment, Blade Barrage, Elemental Gift, Channel Divine Spark, Divine Infusion, Resounding Cascade e Metallic Skin. Non ho simulato tutte le scelte, i bersagli o i distintivi di questi effetti.
- **Verifica statica** per Furious Strike (una spunta dedicata dell'eidolon in `petStrikeOptions`), Overflowing Blade (dadi), Skeleton of Roses, Grave Eruption, Power Attack del bestiario e le 82 schede con regole incorporate. Non sono carte del PG nel percorso modificato. Nessun tiro di creature o pregenerati eseguito.

#### Prove della coda

Ho riprodotto la voce morta alla riga 325. Il primo lancio ha anche incontrato un errore di scrittura sul JSON preesistente. Con `AUDIT_OUT` nello scratchpad, `vitest.audit.config.ts` e il solo `loader.fidelity.audit.test.ts`, 15 prove verdi. Poi 59 prove verdi nei sei file permanenti e una nella misura temporanea, con un fork. Rimossi la misura e il config temporaneo. `ripassoConteggioTemp.test.ts` era già assente.

- `npm.cmd run check:delegato -- --base HEAD --allow` sui 18 file, senza `--audit`. Zero errori TypeScript e lint, nessun avviso nuovo, fixture QA e 36 file verdi. `ESITO: VERDE, NON lanciate: 1 del banco`. Il comando esclude `scelte.cert.test.ts`, già provato nel ritocco su bard-04 e rogue-40.
- `npm.cmd run test:guardie -- --skip-audit` una volta, verde in 572 s. 106 file principali con 6.327 prove verdi e 33 escluse, 3 isolati con 15 prove verdi.

## Ritocco 2

### B1792 · Risposte legate al passo

In `32e11530d` chiudere una domanda spostava le risposte delle successive. Ora `picksByStep` riserva i posti nel registro della concessione, compresi quelli momentaneamente chiusi. Per Android Lore i posti 0, 1 e 2 corrispondono alla Sapienza, ad Artigianato e a Furto. Il piano legge e scrive lo stesso indice usato per il grado. Si possono compilare le caselle in qualsiasi ordine. Se un passo si chiude, la risposta rimane salvata e non dà un grado finché il passo non riapre.

La modalità è attiva per le 14 righe di `ancestryTraining`, Nagaji Lore e Dongun Education. Le future concessioni dello stesso tipo richiedono solo una riga di registro. Non ho aggiunto i 108 talenti censiti nel ritocco precedente né migrato gli indici delle versioni non pubblicate.

**Compatibilità online.** Il registro e il percorso di assegnazione in `b1d347944` e `a6fab3f68` coincidono. Ho estratto i 66 talenti con passi `pick`, `already` o `extra` che potevano produrre una risposta `grantPick_N`. Conservano la numerazione compatta e la lettura delle vecchie chiavi. Le prove riaprono Old Soul con due risposte e Campfire Chronicler Dedication con la sola seconda sostitutiva in `grantPick_0`.

<details>
<summary>66 talenti del registro online</summary>

Aldori Duelist Dedication, Hellbreaker Dedication, Hellknight Dedication, Lion Blade Dedication, Alkenstar Agent Dedication, Harrower Dedication, Stellar Dancer Dedication, Blackjacket Dedication, Campfire Chronicler Dedication, Druid Dedication, Oracle Dedication, Sorcerer Dedication, Champion Dedication, Cleric Dedication, Commander Dedication, Officer's Expertise, Officer's Mastery, Draconic Acolyte Dedication, Eagle Knight Dedication, Edgewatch Detective Dedication, Ghost Hunter Dedication, Gladiator Dedication, Golden League Xun Dedication, Golden Legionnaire Dedication, Investigator Dedication, Know the Beat, Witch Dedication, Gunslinger Dedication, Summoner Dedication, Hedge Mage Dedication, Jalmeri Heavenseeker Dedication, Magaambyan Attendant Dedication, Nantambu Chime-Ringer Dedication, Oatia Skysage Dedication, Pathfinder Agent Dedication, Pure Legion Enforcer Dedication, Rose Warden Dedication, Sixth Pillar Dedication, Stonebound Dedication, Tattooed Historian Dedication, Thaumaturge Dedication, Monk Dedication, Fighter Dedication, Battle Harbinger Dedication, Captain Dedication, Twilight Talon Dedication, Ulfen Guard Dedication, Undead Slayer Dedication, Animal Actor, War Mage Dedication, Wylderheart Dedication, Quah Bond, Old Soul, Avowed Insight, Bouncy Goblin, Adroit Manipulation, Innocuous, Harmless Doll, Round Ears, Childlike Plant, Hellknight Preferment, Shisk Lore, Arcane Evolution, Occult Evolution, Final Union, Dual Studies.

</details>

### B1793 · Sapienza scelta e secondo addestramento

Player Core p. 225 e descrizioni integrali di Additional Lore, Android Lore, Nagaji Lore, Dongun Education e Hellspawn. Una concessione anteriore può avere una materia fissa, scelta o sostitutiva. Per le materie scelte il controllo comune in `featSkillGrantWalk` rilegge i passi con le risposte salvate e i gradi precedenti alla concessione, al suo livello. Contano solo le materie effettivamente assegnate. Il piano e il ricalcolo usano lo stesso controllo. A parità di livello rimane l'ordine precedente.

- Nagaji con Artisan conserva Medicina sia con Naga Lore sia con Nagaji Lore. Al 2° Additional Lore offre un'altra Sapienza. Quella di partenza raggiunge esperto al 3°, maestro al 7° e leggendario al 15° su una sola riga. Miniere rimane addestrata.
- Dongun Education riconosce anche la seconda delle due materie. Il primo grado esplicito resta esperto al 2°.
- Barrister e Hellspawn danno Legge e la sostitutiva Pesca. Se Additional Lore al 2° sceglie Pesca, spetta una seconda sostitutiva. Togliendo Barrister o cambiando Pesca in Navigazione la risposta si sospende e al ritorno riprende effetto.
- Seguito 1 coperto nel controllo delle risposte non disponibili. Scrivere nuovamente Legal Lore o Android Lore lascia la casella da completare anche alla riapertura. Seguito 2 invariato.

### Prove del ritocco 2

Prima della correzione, sette prove rosse in `ritoccoRipasso.test.ts`. Medicina diventava Medicine Lore o prendeva il posto di Religione, mancavano quattro sostitutive e il testo libero accettava il doppione. Dopo la correzione, 21 prove verdi nel file, con compilazione fuori ordine, modifiche e ripristino, serializzazione JSON e riapertura tramite `prepareStoredCharacter` ai livelli 1 → 2 → 3 → 7 → 1 → 15.

Ho cercato gli import di `featSkillGrants`, `featSkillGrantWalk`, `featSkillEffects` e `featPlanChoices` e incluso anche `ripassoBardoLadro.test.ts`. I due gruppi mirati di 51 e 73 file hanno superato 1.296 e 2.293 prove, in totale 3.589. Esclusi gli audit e le altre prove del banco.

| PG e parte su 65, base 0 | Numeri | Situazioni | Scelte |
| --- | --- | --- | --- |
| bard-04, 44 | 6.678, zero scarti, 14 attesi mancanti | 80.923, zero scarti, 53 mancanti | verde |
| rogue-40, 39 | 5.163, zero scarti, 1 atteso mancante | 9.425, zero scarti, 48 mancanti | verde |

Un PG e un fork per volta, con i filtri sui livelli, sulle righe e sulle offerte. Nessuna verifica nel browser, suite completa, build, audit o giro intero.

- Al primo `check:delegato` TypeScript ha segnalato due `backgroundId` impostati a `undefined` nella prova. Ho usato la stringa vuota prevista dalla scheda e rilanciato il file, 21 prove verdi.
- `npm.cmd run check:delegato -- --base HEAD --allow` sui sette file interessati, senza `--audit`. Zero errori TypeScript e lint, nessun avviso nuovo, fixture QA e 24 file verdi. `ESITO: VERDE`.
- `npm.cmd run test:guardie -- --skip-audit` una sola volta, verde in 634 s. 106 file principali con 6.327 prove verdi e 33 escluse, 3 isolati con 15 prove verdi.
