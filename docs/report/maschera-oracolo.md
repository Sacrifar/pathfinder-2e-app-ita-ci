# Maschera dell'oracolo: le Dedizioni che toglievano il giudizio a interi PG

Ramo `claude/maschera-oracolo`, base `lavoro/migliorie-6` (`a6e461b9c`), 2026-12-24. Codice dell'app non toccato.

## Esito

- **Nessun talento dei 15 PG provati maschera più tutto** (`*`). Prima lo facevano otto talenti: Cleric, Sorcerer, Witch, Summoner, Druid, Commander e Gunslinger Dedication, più Multitalented che ne concede una. Magus Dedication mascherava tutti i Colpi.
- **Nessun difetto dell'app trovato:** sulle misure di base tornate giudicate app e oracolo coincidono sempre. `eccezioni.json` non cambia.
- **Le correzioni sono regole generali**, senza elenchi di talenti o di PG.

Misure di base (scheda senza oggetti, 20 livelli), sui PG ricostruiti in locale. «Prima» conta le misure che la maschera vecchia lasciava giudicare; la controprova altera di 1 il valore dell'app su ogni misura guadagnata.

| PG | Talento corretto | giudicate prima | giudicate dopo | controprova rossa | differenze |
|---|---|---|---|---|---|
| rogue-11 | Cleric, Weapon Proficiency | 0 | 545 di 1426 | 545 su 545 | 0 |
| rogue-12 | Cleric | 0 | 570 di 1408 | 570 su 570 | 0 |
| rogue-15 | Magus | 401 | 561 di 1396 | 160 su 160 | 0 |
| rogue-16 | Magus | 401 | 561 di 1384 | 160 su 160 | 0 |
| rogue-19 | Multitalented → Cleric | 225 | 559 di 1424 | 334 su 334 | 0 |
| rogue-24 | Sorcerer | 0 | 561 di 1408 | 561 su 561 | 0 |
| rogue-25 | Sorcerer | 0 | 507 di 1408 | 507 su 507 | 0 |
| rogue-26 | Summoner, Multitalented → Druid | 0 | 554 di 1409 | 554 su 554 | 0 |
| rogue-27 | Summoner, Weapon Proficiency | 0 | 545 di 1423 | 545 su 545 | 0 |
| rogue-28 | Witch | 0 | 549 di 1408 | 549 su 549 | 0 |
| rogue-29 | Witch | 0 | 551 di 1384 | 551 su 551 | 0 |
| rogue-33 | Multitalented → Druid | 493 | 792 di 1406 | 299 su 299 | 0 |
| rogue-10 | Weapon Proficiency | 530 | 536 di 1414 | 6 su 6 | 0 |
| bard-04 | Multitalented → Commander | 580 | 807 di 1722 | 227 su 227 | 0 |
| bard-19 | Multitalented → Gunslinger | 484 | 695 di 1718 | 211 su 211 | 0 |

Quelle che restano mascherate sono abilità, magia e CD di classe: le Dedizioni le toccano davvero (addestramento sostitutivo a scelta, trucchetti, attacco e CD degli incantesimi).

La tabella del contratto K7 sui 57 PG viene dal giro del banco, che gira sulla punta consegnata: sta nel file di consegna, non qui.

## File e comportamento

- `src/certificazione/oracolo/maschera.ts`
  - **Scelta di una concessione** (`daScelta`, `daConcessione`): gli oggetti possibili si leggono dal filtro del `ChoiceSet` (etichette, `or`, `not`). Con la scelta salvata si prende quell'oggetto, senza si somma tutto l'elenco, e una scelta fuori elenco resta non risolta (`*`).
  - **Divinità:** non ha regole. Copre abilità, magia, armi e Colpi; armi e Colpi no se il testo esclude le altre capacità della divinità.
  - **Voce propria:** un talento concesso che il PG ha già come voce sua ha la sua maschera con le sue scelte (Multitalented).
  - **Grado già posseduto** (`StatoPG`, `nonAlza`, `nonAncora`, `armiDaTesto`): un addestramento che non alza niente, o che vale da un livello più alto, non copre.
  - **Soggetto:** «Your eidolon is trained in…» non parla del PG. **Oggetto stesso:** `itemId: {item|id}` cambia il talento, non un'arma, salvo che il talento crei un Colpo. **Nome:** `proficiencies.aliases.*` non è un grado.
- `src/certificazione/oracolo/datiGrezzi.ts`: `grezziConEtichetta`, indice per `otherTags`.
- `src/certificazione/oracolo/calcola.ts`: passa livello, gradi e talenti alla maschera; nuovo `Calcolo.concesse`.
- `src/certificazione/contratti/oggetti.ts`: il massimo di un grado e il danno in più guardano che cosa tocca davvero l'oggetto concesso (`concesse`). Senza, il Pistolero sarebbe peggiorato: la Via ora si risolve, e il contratto la trattava come capace di dare qualunque grado.
- `docs/certificazione/oracolo.md` §5.

### Che cosa tocca ogni Dedizione

Manuale (.txt) e JSON coincidono, salvo la regola sulle armi semplici del Magus che sta solo nel JSON (Ladro e Bardo le hanno già).

| Dedizione | Fonte letta | Che cosa dà, in breve | Resta mascherato |
|---|---|---|---|
| Cleric | Player Core, righe 16859-16880 | Religione e l'abilità della divinità (altrimenti una a scelta), trucchetti, attacco e CD; nient'altro dalla divinità | abilità, magia, CD |
| Witch | Player Core, righe 17245-17252 | abilità del patrono, famiglio, trucchetti, attacco e CD | abilità, magia, CD |
| Sorcerer | Player Core 2, righe 11135-11137 | le abilità della linea di sangue, trucchetti, attacco e CD | abilità, magia, CD |
| Magus | Impossible Magic, righe 5980-5992 | Arcano e un'altra abilità, trucchetti, attacco e CD | abilità, magia, CD |
| Summoner | Impossible Magic, righe 6213-6243 | abilità dell'eidolon, trucchetti, attacco e CD; i gradi nei Colpi senz'armi e nella difesa sono dell'eidolon | abilità, magia, CD |
| Weapon Proficiency | Player Core p. 265, righe 20487-20498 | armi da guerra; chi le ha già, un'arma avanzata a scelta; esperto dall'11° | arma avanzata e i suoi Colpi |
| Commander | Battlecry!, righe 3249-3262; `tactics.json` e le 15 tattiche | due tattiche, CD di classe, Warfare Lore (altrimenti un'altra Conoscenza) | Conoscenze, CD |
| Gunslinger | Guns & Gears, righe 8779-8798; le Vie dai JSON | armi da fuoco e balestre da guerra come semplici, CD di classe, l'abilità della Via | abilità, CD, armi e Colpi |

### Controllo «troppo stretta» su tutti i talenti dei dati

Maschera di prima e maschera nuova a confronto su **6487 talenti**, con e senza lo stato del PG: **48 ristretti, nessuno allargato**. Li ho riletti uno per uno (testo e regole). Uno era davvero troppo stretto, Bestial Manifestation, ed è corretto. Gli altri 48:

- **Dedizioni e talenti con una scelta da elenco chiuso (18):** Cleric, Druid, Sorcerer, Summoner, Witch, Oracle, Psychic, Swashbuckler, Barbarian, Champion, Commander, Gunslinger, Mortal Herald (divinità senza la frase che esclude: restano coperti armi e Colpi), Basic, Greater e Major Lesson, Order Explorer, Crossblooded Evolution.
- **Grado già posseduto (7):** Magus, Fighter, Monk (i Colpi restano coperti da Powerful Fist), Provocator, Weapon Proficiency, Echo of the Fallen, Out of Hand.
- **Alterazione dell'oggetto stesso (17):** Seneschal Witch (concede Witch's Charge), Dragonet Breath, Call the First Tools, Breath of the Dragon, Storming Gaze, Draconic Fury, Draconic Resilience, Crimson Shroud, Fading, Dragon's Rage Wings, Dragon's Rage Breath, Elemental Explosion, Blood Rising, Familiar's Eyes, Siphon Power, Familiar's Language, Witch's Charge.
- **Regola che vale da un livello più alto (3):** Reinforced Chassis (sotto il 5°), Pummeling Whirlpool (sotto il 17°), Assassin (sotto il 6°).
- **Soggetto diverso dal PG (3):** Expert Combat Eidolon, Chorus Companion, Bounce Boost (la Velocità è dell'alleato).

### Rilievi della revisione

La revisione sulla punta `246ca4c22` ha trovato tre casi in cui una regola generale era più stretta del dovuto. Verificati tutti e tre, corretti, con prova vista rossa prima.

1. **La voce propria si riconosceva dal solo nome.** Confermato: Canny Acumen sulla Tempra, preso dal PG, nascondeva quello sulla Percezione che dà Shiny Button Eyes. Ora la concessione si legge lo stesso se il talento si prende più volte, o se è modellato e ha una scelta. «Ripetibile» da solo non bastava: nei dati Canny Acumen non lo è. Un talento modellato senza scelta (Toughness) resta uno solo, comunque arrivi. Le copie non si contano: nel dubbio copre.
2. **Una frase con due soggetti si scartava intera.** Confermato con frasi sintetiche. Ora, se il soggetto passa dalla creatura a una cosa del PG, conta la parte da lì in poi.
3. **Di due elenchi con lo stesso flag si leggeva solo il primo.** Confermato con regole sintetiche. Ora si sommano, e la scelta salvata si cerca in tutti; se uno non è un elenco chiuso la concessione resta non risolta.

Effetto, con la sonda sui 6487 talenti:
- **Contro la maschera di base:** gli stessi 48 ristretti, con le stesse misure una per una, e 0 allargati.
- **Contro la punta `246ca4c22`:** nessuna differenza senza stato del PG, né per Ladro e Bardo a 1, 10 e 20. Con un PG che ha già **ogni** talento, 13 coprono di più e nessuno di meno, tutti per il rilievo 1: Shiny Button Eyes (Canny Acumen); Gnome Obsession, Remnants of the Past, Settlement Scholastics, Final Union e le Dedizioni Chelaxian Scion, Hellbreaker, Heroic Scion, Pirate, Sister of the Golden Erinys (Conoscenze a scelta); Angelkin e Linguist Dedication (lingue); Enigma's Knowledge (Automatic Knowledge).
- **Nei 57 PG:** solo bard-07 ha uno dei 13, Enigma's Knowledge. Automatic Knowledge, che ha come voce propria, copre già le stesse 292 misure.
- **I 15 PG ricostruiti:** i numeri della tabella non cambiano.

### Talenti che coprono ancora in parte, con un'altra causa

Non corretti: nessuno ha la causa di questo lavoro, e nessuno è `*`.

- **Quick Climb, Quick Swim:** `BaseSpeed` di scalare o nuotare, letta come Velocità a terra.
- **Legendary Guide, Express Rider:** la Velocità di viaggio sta solo nel testo, che nomina «Speed» e «bonus» o «increase».
- **Hardy Traveler:** la Velocità di viaggio nel testo; l'Ingombro è giusto che resti coperto.
- **Underwater Marauder:** un `AdjustModifier` sul combattimento in acqua senza predicato copre tutti i Colpi.
- **Gunslinger Dedication:** `MartialProficiency` copre armi e Colpi senza guardarne la definizione (solo armi da fuoco e balestre).

## Comandi eseguiti

- `npm test -- --run src/certificazione/oracolo src/certificazione/confronto`: 176 superati sulla prima punta, 180 dopo i rilievi della revisione.
- Dopo i rilievi, `oracolo.cert.test.ts` severo su bard-07 e rogue-26: 9502 misure giudicate, tutte uguali. I comandi che seguono sono della prima punta e non sono stati ripetuti, salvo lint, tipi e `check:delegato`.
- `oggetti.cert.test.ts` con `CERT_PARTI=57 CERT_PARTE=0` (rogue-01 e tutti i difetti sintetici, 4 minuti): 28 superati e 2 rossi. Corretti e rilanciati da soli insieme a «la regola di un talento»: 3 superati. Poi bard-19 con `-t "certifica armature"`: 1 superato, nessun rilievo, 1104 misure giudicate (prima 980), 126 s.
- `oracolo.cert.test.ts` severo (misure di base e 43 condizioni al 20°), due PG per volta: rogue-01 con rogue-24, rogue-27 con bard-04, rogue-12 con rogue-28, rogue-16 con bard-19. 35.385 misure giudicate, tutte uguali: 0 differenze, 0 assenze, 0 discordanze, nessun talento che maschera tutto. Circa un minuto a coppia.
- Tipi (`tsc --noEmit`): 5 errori, tutti per `fast-check` che manca nell'installazione locale, in file non toccati. Lint sui file toccati: pulito.
- test:guardie: esito verde, 115 file (98 + 14 + 3), 6280 test superati e 35 saltati, 783 s.
- Sonde nello scratchpad, non nel repo: confronto sui 6487 talenti, 15 PG ricostruiti e ricalcolati.

## Test cambiati perché la misura è passata da mascherata a giudicata

- `oggetti.cert.test.ts` › «un PG con l'oracolo tutto mascherato»: Summoner Dedication non maschera più tutto. Il caso è ora **sintetico**, Multitalented senza la scelta salvata, e il test controlla anche che l'Evocatore sia giudicato. I gradi lì si ricalcolano contro il valore esatto («grado (oracolo)»), non più fra minimo e massimo; «grado sopra il massimo» resta provato dal test sul Pistolero.
- `calcola.test.ts` › «un talento non modellato maschera le misure delle sue regole grezze»: pretendeva il pugno coperto da Weapon Proficiency. Ora copre la competenza nelle armi avanzate, e il pugno è giudicato.
- `maschera.test.ts` › R22 (Commander): una tattica non scelta copriva tutto; ora vale la somma delle 15 tattiche, nessuna delle quali cambia PF, CA o TS a riposo.

## Checklist

1. Test rosso prima del fix: sì (sotto).
2. Stringhe in entrambe le lingue: n.a., nessun testo dell'app.
3. Nomi inglesi nell'interfaccia: n.a.
4. Slug e `_id`: sì, la scelta si trova per `_id`, nome, nome breve e riferimento di compendio; provate quattro forme.
5. Livello: sì, provati 1, 5, 13 e 20; Weapon Proficiency a 1, 10, 11 e 20.
6. Righe inerti nel pannello: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: n.a.
9. Doppia applicazione: n.a.; una concessione che è già voce propria non si legge due volte.
10. Il report dice quello che fa il codice: sì, i numeri vengono dalle sonde sul codice consegnato.
11. Regola dal manuale: sì, righe citate sopra; le tattiche e le Vie lette solo nei JSON.
12. Giro di critica: sì. Ha trovato Bestial Manifestation, la scelta fuori elenco cercata altrove per nome e il contratto più debole sul Pistolero.
13. Estensione ad altri oggetti: sì, i 48 talenti ristretti sono elencati sopra; non c'è un test per ognuno.
14. Test di tutta l'area: sì, cartelle `oracolo` e `confronto`, contratto degli oggetti.
15. Tutte le strade dello stesso dato: sì, riga sotto.
16. Collisioni e doppioni: n.a.

Altri lettori controllati: `mascheraTalento` è letta solo da `calcola.ts`; `Calcolo.maschere` e `perche` da `calcola.ts`, `contratti/oggetti.ts` e `confronto/oracolo.cert.test.ts`.

## Test visti rossi prima del fix

`src/certificazione/oracolo/maschera.test.ts`:
- «le Dedizioni da incantatore lasciano giudicate le misure che non toccano» (cinque casi: Cleric, Sorcerer, Summoner, Witch, Magus);
- «scelta di una concessione» › scelta con il nome breve, senza la scelta, divinità, «il filtro si legge con le sue alternative e le sue esclusioni»;
- «un talento concesso che il PG ha già come voce propria» › maschera con le sue scelte;
- «soggetto diverso dal PG»; «un addestramento che non alza il grado della classe» › due casi.
- rilievi della revisione: «due elenchi con lo stesso flag contano tutti e due», «una seconda copia con un'altra scelta non sparisce dietro la prima», «in una frase con due soggetti conta la parte sul PG».

Mai rossi, perché descrivono ciò che doveva restare coperto: «senza i gradi del PG la maschera copre», «Multitalented senza scelta», «una scelta che non è fra quelle possibili», «se la voce propria manca». «Un'alterazione dell'oggetto che porta la regola» è nato con la correzione: la perdita su Bestial Manifestation l'ha mostrata il confronto sui 6487 talenti.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Niente: l'app non cambia.

## Non verificato

- In locale ho ricalcolato 15 PG per le misure di base, e solo sette di questi anche con le condizioni. Nessuna CI esegue `oracolo.cert.test.ts`. Il contratto K7 in locale è girato solo su rogue-01 e bard-19: gli altri li prova il giro.
- rogue-35, bard-15 e bard-16 (Weapon Proficiency) non li ho ricostruiti in locale.
- La scelta dell'eidolon è salvata come `eidolonType` e la regola la chiama `eidolon`: la maschera non la riconosce e usa la somma dei 15 eidolon. È più larga del necessario sulle abilità, non più stretta.
- Un oggetto d'equipaggiamento concesso si cerca per nome fra i talenti: Reinforced Chassis non copre la CA. C'era già prima, e nessuno dei 57 PG prende uno dei 12 talenti che concedono un oggetto.

## Decisioni richieste

Nessuna.

## Lezione nuova / Candidato hook / Candidato strumento

- **Lezione:** quando si stringe una maschera, il confronto fra vecchia e nuova su tutti i talenti dei dati (12 secondi) trova le perdite che i PG del piano non mostrano. Qui ne ha trovata una su 49.
- **Candidato strumento:** quella sonda come script del banco, da lanciare a ogni modifica di `maschera.ts`.
