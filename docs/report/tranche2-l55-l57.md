# Tranche 2, lotti l55-l57: testi delle creature

Branch `claude/tranche2-l55-l57`, creato da `origin/lavoro/migliorie-6` (672cba07d). PR in bozza: https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/511. Piano: [piano-tranche-2.md](piano-tranche-2.md).

## Esito

- **Testi tradotti:** 397 testi di capacità (134 + 112 + 151) in tre file nuovi:
  - `src/data/i18n/creatures-tranche-texts/l55.it.json`: AP #212-214;
  - `l56.it.json`: AP #214-215;
  - `l57.it.json`: AP #215-218.
- **Brief e scheletri:** tre subagenti hanno tradotto con il brief comune, che contiene tutte le regole delle revisioni #504 e #507:
  - incantesimi legacy con il nome Remaster;
  - Conoscenze fra parentesi;
  - Arcano;
  - titoli tradotti, salvo i soprannomi inglesi già nell'app;
  - esclusione dei testi già presenti in altri file.

  `scheletro.mjs` non ha escluso nessuna voce.
- **Regola dei titoli** (arrivata ai traduttori mentre lavoravano):
  - l55: the Python = **il Pitone** (#33-38); Keeper of Ancorato = **il Custode di Ancorato** (#68-71, Ancorato resta);
  - l56 e l57: nessun nome fatto solo di titoli. Conductor è un tipo di velstrac e diventa «il direttore velstrac».
- **Incantesimi legacy:** l56 #13 magic weapon = **Arma Runica**.
- **Correzione mia:** l57 #21 (Mythic Hippogriff, Unimpeded): «il colpitore mitico» → «l'assaltatore mitico» (resa di l10, dopo la revisione). `glossarioVietati` (regola `runa-colpo-potente`) vieta «colpitore mitico» per non confonderlo con la runa; i ruoli simili nei testi sono «bruto mitico», «imboscatore mitico».
- **Chiavi:** `en`, `name` e `creatures` sono identici allo scheletro.
- **Testi ancora da tradurre:** 4.267 sulla base 672cba07d con i tre lotti; 3.055 dopo il merge della base a641d342a.
- **`src/data/effectNamesIt.ts`:** nessuna voce nuova. La guardia `creatureTextEffettiIt` non impone pezzi di nome. Gli effetti che il parser non conosce usano il nameIt:
  - Vamollaroth Stench = «Effetto: Fetore», come Xulgath Stench;
  - Engaging Duel (Unengaged Target), Instinctual Tinker (Critical Success), Yobnobby Overdrive, Dero Medicine (Deg), Aberrant Blood Magic.

## Nomi nuovi (proposta consigliata, da approvare)

Le voci sono indicate come lotto #indice, a partire da 0. I nomi comuni delle creature nei testi vanno in minuscolo con l'articolo.

### Creature e PNG

| Inglese | Proposta | Voci |
|---|---|---|
| Rift Pulper | polpificatore della fenditura | l55 #7-11 |
| Riftweasel | donnola della fenditura | l55 #12-17 |
| Second Spawn | seconda progenie | l55 #18-19 |
| Shroud Moss | muschio sudario | l55 #20-25 |
| Spawn of Jeharlu / Sporespawn of Treerazer | progenie di Jeharlu / progenie di spore di Treerazer | l55 #26-32 |
| The Python | il Pitone | l55 #33-38 |
| Keeper of Ancorato | il Custode di Ancorato | l55 #68-71 |
| Camazotz Cultist | cultista di Camazotz | l55 #59 |
| Werebat Warrior | guerriero pipistrello mannaro | l55 #89-90 |
| Creeping Clot | grumo strisciante | l55 #94-98 |
| Dero Punk | teppista dero | l55 #100-102 |
| Fogfisher | pescatore di nebbia | l55 #104-109 |
| Morlock Thrall / Favored Thrall | schiavo morlock / schiavo prediletto | l56 #0-4, #18, #81-83 |
| Vampire Nettle | ortica vampira | l56 #6, #10-12 |
| Viper Bat | pipistrello vipera | l56 #28-32 |
| Animated Treasure Swarm | sciame di tesori animati | l56 #42-45 |
| Blood Ooze / Bulbous Blood Ooze | melma di sangue / melma di sangue bulbosa | l56 #57-60 |
| Clockwork Corpse / Sentry | cadavere / sentinella a orologeria | l56 #61-65 |
| Conductor (velstrac) | direttore velstrac | l56 #66-70 |
| Dero Sentry | sentinella dero | l56 #78-80 |
| Tokainen's Chosen | prescelto di Tokainen | l56 #108-109 |
| Bureaucrat Mob | folla di burocrati | l57 #8-10 |
| Coralclaw | artiglio di corallo | l57 #11-15 |
| Iblydan Hind | cerva di Iblydos | l57 #16-19 |
| mythic striker | assaltatore mitico | l57 #21 |
| Phoenix Flame | fiamma della fenice | l57 #23-27 |
| Pyrefowl | pennuto di fuoco (come in spells.it) | l57 #29-31 |
| Torcheater | mangiatorce | l57 #40-42 |
| Xenia Spirit | spirito della xenia | l57 #43-47 |
| Bee Borer | perforatore delle api | l57 #59-60 |
| Eumenid | eumenide | l57 #61-65 |
| Firehoof Minotaur | minotauro dagli zoccoli di fuoco | l57 #66-70 |
| Forgotten Dead | morto dimenticato | l57 #71 |
| Gigantic Bee Drone / Guard / Royal Guardian | fuco / guardia / guardia reale dell'ape gigantesca | l57 #72-78 |
| Lava Spitter | sputalava | l57 #82-84 |
| Cyclops Seeker | cercatore ciclope (ruolo prima, dopo la revisione) | l57 #103-104 |
| Deathless Pirate | pirata immortale | l57 #106 |
| Gale Frenzy | frenesia di burrasca | l57 #125-128 |
| Leviathan Louse | pidocchio del leviatano | l57 #139-141 |
| Mammoth Squid | calamaro mammut | l57 #142-145 |
| Merfolk Wavecaller | richiamaonde marinide (come il nameIt, dopo la revisione) | l57 #146-147 |
| Mutated Centaur | centauro mutato | l57 #148 |
| Painted Griffon | grifone dipinto | l57 #149-151 |

Restano in originale:
- creature e stirpi: batkin, desmohund, tormonshild, tormonwird, fulthrethu, kalakaigh, vansidieth, vrolikai, mobogo, boggard, imp, dero, vrykolakas, poltergeist, morlock, speiroikos, keribos, pyrkaion;
- luoghi: Iblydos, Amneros, Bothros, Ancorato;
- divinità e PNG: Pharasma, Ataiosiphon, Camazotz.

### Luoghi, Colpi e altri termini

| Inglese | Proposta | Voci |
|---|---|---|
| Witchbole (luogo) | Tronco Stregato | l55 #31 |
| Amaranthine Oubliette (luogo) | Segreta Amarantina | l55 #33 |
| brain worm / mold tick | verme cerebrale / zecca della muffa | l55 #42, #118 |
| Poppet (Anvaca) | bambola | l56 #54 |
| shadow beacon | faro d'ombra | l56 #94 |
| energy expulsor innovation | innovazione espulsore di energia | l56 #74-77 |
| concentrated cytillesh gas | gas cytillesh concentrato | l56 #71 |
| plagued grave dirt | terra di tomba appestata | l56 #15 |
| wooden stake pick | piccone a paletto di legno | l56 #35, #37 |
| Aim / Fire (arma d'assedio) | Mirare / Sparare | l56 #53 |
| Whirling Flurry | Raffica Vorticante (forse un refuso della fonte) | l57 #1 |
| living architecture / lightning cry / void bolt (Colpi) | architettura vivente / grido del fulmine / dardo del vuoto | l57 #53, #103, #110 |
| blood borer | perforatore del sangue (refuso della fonte) | l57 #60 |
| Unengaged Target | Bersaglio Non Sfidato | l57 #111 |

## Pre-Remaster (resi alla lettera)

- l56 #13: «divinità non malvagia».
- Nient'altro: i testi non parlano di allineamento né di danni del bene o del male.

## Dubbi (da decidere solo se si vuole)

1. **Nomi di capacità in conflitto** (fuori da questo lavoro):
   - Feral Corruption: «Corruzione Feroce» nel nameIt (4 usi), ma lotto-1 ha una volta «Corruzione Ferina»;
   - il nameIt «Scelta del Paletto di Legno» (pick = piccone);
   - il nameIt «Brio Vampirico» contro panache = panache del glossario;
   - Battle-Grapple Innovation, dove grapple vuol dire rampino, ma il nameIt dice «Lotta».
2. **Refusi e frasi rotte dell'inglese**, tradotti secondo il senso:
   - l55: #52, #87, #119; Ziberae, tormonwird e «Enorme» corretti nell'italiano;
   - l56: #9, #13, #21, #61, #77, #90 («occupied space» reso «spazio non occupato»), #95, #99;
   - l57: #1, #60, #91.
3. **Rese da confermare:**
   - «kit di attrezzi di cytillesh», il nome dell'oggetto, mentre altri testi dicono «kit di strumenti» (l56);
   - Rukh al maschile (l56);
   - shades = ombre (l57 #52, #58);
   - +5 piedi = +1,5 m (l57 #15, #41).
4. Le monete cp e sp sono «mr» e «ma», come nell'interfaccia (l57 #44).

Falsi positivi di `controlla.mjs` rimasti: l56 #6 «Successo critico: Nalushae» (nome proprio).

## Comandi

- `controlla.mjs`: l55 134/134 OK, l56 112/112 con il solo falso positivo, l57 151/151 OK.
- Una scansione mia sui soli testi italiani non trova nessuno di questi termini vietati:
  - Inabilitante, incapacitante, gelo, kobold, prova piatta, ft, feet, «di status»;
  - Parata con lo Scudo, Esibizione, Intimidazione;
  - Darklands, Inner Sea, Mwangi Expanse, Shackles;
  - Prerequisito/Requisito, «Conoscenza della…», nomi legacy di incantesimi rinominati.

  Arcana compare solo dentro il nome dello stance «Cascata Arcana», che l'app usa già 42 volte. I danni persistenti seguono la regola del brief.
- Guardie mirate, `maxForks=2`, 18 file:
  - creatureTextGuards, creatureTextsFl, creatureChunks, creatureTextEffettiIt, creatureTextKey;
  - nomiDuplicati, glossarioVietati, glossarioControbilanciare;
  - summonTexts, summonTexts.caricamento, summonLocalization;
  - luoghiGolarion, creatureD1, descrizioniInglesiConNomeIt, scansioneIt;
  - effectNamesIt, effectNamesIt.residui, effectLibraryChecklist.

  Al primo giro `glossarioVietati` era rossa per «colpitore mitico». Dopo la correzione è verde (34 test); gli altri 17 file erano verdi.
- Isolati: `bestiaryTexts.orphans` e `summonTexts.orphans` verdi.
- `npm run test:guardie`: vedi la sezione sotto (fermato, non eseguito).

### test:guardie

**Non eseguito.** L'avevo lanciato e l'ho fermato dopo circa 30 s, su richiesta del coordinatore, che sta facendo il controllo completo sul PC (circa 1,5 ore). Da rifare quando il PC è libero, oppure lo copre il controllo completo del coordinatore prima del merge.

Dopo il merge della base a641d342a (PR fino alla #509, con la guardia `creatureSkillNamesItScan` della #500) ho lanciato solo guardie mirate su pochi file, tutte verdi:
- creatureSkillNamesItScan, glossarioVietati, creatureTextGuards, creatureTextKey, nomiDuplicati: 71 test;
- creatureTextEffettiIt, descrizioniInglesiConNomeIt, luoghiGolarion, scansioneIt, glossarioControbilanciare: 40 test.

La raccolta sulla base a641d342a con i tre lotti dà 3.055 testi ancora da tradurre.

## Da ricontrollare nel browser

Il percorso è GM → Archivio creature, con l'app in italiano. Si cerca il nome inglese della creatura e si apre la scheda. Se una creatura non è nell'archivio, la stessa voce si vede nel bestiario del GM. Tra parentesi c'è il nome inglese della capacità; l'app mostra il nameIt già presente. Quello che conta è il testo.

1. **The Python** (Consume Soul). Atteso: «(Morte, Divino) Frequenza una volta all'ora Effetto Il Pitone consuma un'anima intrappolata in una delle sue scaglie…».
2. **Keeper of Ancorato** (Bond with Mortal). Atteso: «(Mentale, Primordiale) Frequenza una volta al giorno Effetto Il Custode stringe un legame con una creatura mortale…».
3. **Vamollaroth** (Song of the Swamp). Atteso: «(Uditivo, Emozione, Mentale, Primordiale) Frequenza una volta ogni 10 minuti Effetto Il mobogo emette un gracidio fragoroso…».
4. **Vikandian** (Nosferatu Vulnerabilities). Atteso: «Oltre alle tipiche vulnerabilità dei vampiri, Vikandian è geloso di non poter creare progenie…». Più avanti nel testo c'è «Arma Runica».
5. **Nizca Iricol** (Calculated Escape). Atteso: «(Divino, Teletrasporto) Innesco Nizca è il bersaglio di un Colpo…».
6. **Mythic Hippogriff** (Unimpeded). Atteso: «Costo 1 Punto Mitico Effetto L'assaltatore mitico pone fine automaticamente…».
7. **Xenia Spirit** (Libation Weakness). Atteso: «Versare una bevanda pregiata su uno spirito della xenia può ferirlo…».
8. **Gigantic Bee Drone** (Lift and Drop). Atteso: «Requisiti Una creatura Media o più piccola è Afferrata o Trattenuta nelle mandibole del fuco dell'ape gigantesca…».
9. **Larghezza 375**: le stesse schede senza sforamenti orizzontali.

## Decisioni richieste

- **Approvazione dei nomi** delle tabelle, con la proposta consigliata.
