# Scelte: seguiti di #760

## Esito

Corretti Sprite's Spark per i retaggi non elencati e le differenze tra le caselle e il ricalcolo negli atomi `class:` / `feature:`, comprese le tre lasciate aperte nel primo giro (voci delle modifiche dell'Inventore, Advanced Design, tipo di drago della stirpe) e l'esclusione di Manifold dalla guardia dei menu.

## Secondo giro (richieste del coordinatore)

- **Atomi `weapon-innovation:`.** Il ricalcolo non li legge: nessun modulo li risolveva (le modifiche scelte si applicano per nome all'arma, `inventorWeapon.ts`). Ora li legge `getInventorSlotOptions`, sull'arma innovativa scelta, per la finestra e per la casella. Le voci di ogni slot (1°, 7°, 15°, Modifiche Multiple) sono quelle della sua ChoiceSet, in più dei filtri di prima (già presa, prerequisito, tuta). Senza arma o tuta scelta, l'atomo non esclude nulla. La voce già salvata resta mostrata.
- **Advanced Design.** Resta fra le iniziali: la ChoiceSet dell'innovazione (`weapon-innovation.json`, `initialModification`) la elenca, ed è su AoN fra le modifiche iniziali (https://2e.aonprd.com/Innovations.aspx?ID=3, letta tramite riassunto). Le ChoiceSet di Modifiche Multiple, 7° e 15° non la elencano: lì non si offre più. Il privilegio spiega anche perché: con statistiche di un'arma avanzata non c'è modifica iniziale (`GrantItem` con `not weapon-innovation:category:advanced`).
- **Dragon Disciple.** Il drago è la scelta salvata sul talento (`choiceMap.dragonType`), chiesta una volta. Stregone di stirpe draconica (prima o seconda classe): solo i draghi della tradizione dell'esemplare (`bloodline-draconic.json`); Benedetto dal Wyrm: solo i suoi 20. Un drago salvato che la stirpe non ammette resta salvato, con la nota, e non dà resistenza. L'esemplare del retaggio Dragonblood non si riusa: è del retaggio, non della stirpe. Della stirpe la scheda salva solo la tradizione (`sorcererExemplar`), non esiste altrove un colore da riusare.
- **Guardia dei menu.** Tolta l'esclusione di Manifold: le voci hanno come valore quello del dato. La guardia salva la scelta nello slot 8 e una voce salvata resta sempre mostrata, quindi controlla valore e italiano, non il filtro (quello è in `inventorSlotOptions.test.ts`).

## Atomi `class:` e `feature:`, talento per talento

| Talento | Trovato | Ora |
|---|---|---|
| Swashbuckler Dedication | il dato elenca 4 stili: a Battledancer e Rascal restava solo Acrobazia; cambiato stile, l'abilità del vecchio restava addestrata | Intrattenere e Furto aggiunti; l'abilità di un altro stile resta salvata ma non vale, con la nota |
| Second Blessing | la casella riofferiva la prima benedizione e la scelta fatta lì non aveva effetto | esclude la prima, la scelta vale ed è la stessa della finestra del Campione |
| Manifold Modifications | casella vuota: la modifica si sceglieva solo nella finestra dell'Inventore | la casella offre le stesse voci della finestra e scrive nello stesso posto |
| Dragon Disciple Dedication | le 50 voci danno la resistenza scritta nel dato; il limite della stirpe draconica non era applicato | lo stregone draconico vede solo i draghi della sua stirpe |

I file di `class-features` con gli stessi atomi (Breakthrough, Revolutionary, Enhanced Resistance) non passano da questo lettore: `getChoiceOptions` è chiamata solo per le caselle dei talenti.

## Dopo la revisione di #763

- **Tangle Line al 15°.** La ChoiceSet rivoluzionaria chiede `feature:tangle-line` (di averla già): al 15° non compariva mai. Vale la voce del 7°, come per Hyper Boosters. Un test controlla che nessuna voce letta chieda sé stessa.
- **Linguetta Talenti.** Modifiche Multiple mostra la modifica scelta (`featChoiceDisplay.ts`, `FeatsPanel.tsx`), presa da `inventorModifications`.
- Test visti rossi prima della correzione; 19 file collegati verdi, `tsc -b` 0, eslint 0 errori (l'avviso di `FeatsPanel.tsx` c'era già).
- Ricetta: Inventore 15, innovazione arma, «Giavellotto» (Javelin), senza Cavo Intricante al 7°: in «Innovazione rivoluzionaria» c'è «Cavo Intricante» (Tangle Line). Inventore 8 con «Modifiche Multiple» e una modifica scelta: nella linguetta Talenti il nome della modifica è accanto al talento, in italiano e in inglese.

## Seconda revisione (Gemini)

Tutti e sei i rilievi confermati con un test visto rosso, poi corretti.

- Campione: la finestra svuota solo la voce di Seconda Benedizione che il calcolo legge; una pianificata o inattiva tiene la sua scelta.
- Seconda Benedizione diventata uguale alla prima: casella vuota con «Salvato: …, già scelta come prima».
- Manifold dopo il cambio di innovazione: «Salvato: …, non valido con l'innovazione attuale», niente riferimento grezzo. La stessa nota, nella casella e nella finestra dell'Inventore, per una modifica che l'arma attuale non ammette o già presa in uno slot più basso (`getUnfitModification`). Una modifica con la nota è spenta (richiesta del coordinatore, come Precious Alloys): resta salvata, il calcolo la ignora (`getActiveInventorModifications`, letto da arma, armatura, costrutto, mortaio e scelte di classe) e torna attiva se arma, tuta o innovazione tornano adatte. La si giudica con la lista del suo rango, non dello slot in cui è salvata. Spente anche quelle il cui prerequisito è spento. Il codice che modifica l'arma è passato in `inventorWeaponAlterations.ts` e l'elenco del mortaio in `data/inventorLightMortarMods.ts` (per non creare cicli di import). Due test vecchi mettevano «Semplicità Complessa» su una spada lunga, che è marziale: ora usano la mazza.

Ricetta: Inventore 8, innovazione arma, «Spada Lunga», modifica iniziale «Rebbi Affilati» (Razor Prongs): il Colpo ha «Lacerante», «Sgambetto», «Versatile T» (Tearing, Trip, Versatile S). Cambia l'arma dell'innovazione in «Balestra» (Crossbow): nella finestra, sotto lo slot, «Salvato: Rebbi Affilati, non valido con l'innovazione attuale» («Saved: Razor Prongs, not valid with your current innovation») e il Colpo non ha quei tratti; torna alla spada: tratti di nuovo presenti, nessuna nota.

Comandi di questo giro: test visto rosso (modifica spenta) prima della correzione; 243 file collegati verdi (Inventore, piano, scelte di classe), poi `inventorSlotOptions` con il caso «ogni modifica delle liste può essere attiva» (20 test verdi); `importCycles`, `chunkCycles`, `gameDataModuleScan` verdi; `tsc -b` 0; eslint pulito. Adeguata la scheda di prova dell'audit K16 (`k16OccorrenzeSources.ts`: innovazione, tuta e prerequisiti), controllata con un test temporaneo poi cancellato; l'audit non è stato lanciato.

Visto di passaggio: `getChosenClassFeatures` e `applyWeaponInnovation` ora rileggono liste e ChoiceSet a ogni chiamata (nessun test rallentato).
- Una stessa modifica salvata in due slot vale una volta (`getActiveWeaponModifications`, `getChosenClassFeatures`, mortaio).
- La guardia dei menu salva ora anche lo stile per le opzioni dello Spadaccino (preparazione della scheda di prova, non un'esclusione).
- Spadaccino con lo stile svuotato: l'abilità dello stile non vale, con la nota.
- `trait:two-handed` vale per `two-hand-*`, e i tratti sono quelli dell'arma modificata dagli slot più bassi (Dynamic Weighting).
- Slot delle modifiche: non contano quelli sopra il livello (dello slot o del personaggio) né lo slot 8 senza il talento; prerequisiti e atomi `feature:` guardano solo gli slot più bassi. Conseguenza: una modifica rimasta in uno slot inattivo si può riprendere più in basso, e tornando di livello comparirebbe due volte (nessuna scelta si cancella).

Comandi: test nuovi visti rossi prima di ogni correzione; 255 file collegati, poi 54 (Inventore) e 123 (caselle e finestra) verdi, con `importCycles`, `chunkCycles`; `gameDataModuleScan` verde; `tsc -b` 0; eslint sui file cambiati pulito.

Ricette:
- Guerriero 4, «Dedizione dello Spadaccino» (Swashbuckler Dedication) al 2°. Stile Braggart e abilità «Intimidire» (Intimidation); poi nella casella dello stile scegli la voce vuota: casella abilità con «Salvato: Intimidire, non valido per questo stile» («Saved: Intimidation, not valid for this style»), Intimidire non addestrata.
- Campione 8 con «Seconda Benedizione» (Second Blessing), casella su «Scudo Benedetto». Scendi al 7°, nella finestra del Campione scegli lo Scudo come benedizione, risali all'8°: casella con «Salvato: Scudo Benedetto, già scelta come prima» («already chosen as your first»). Con una Seconda Benedizione pianificata più in alto, un interruttore nella finestra non la svuota.
- Inventore 8, innovazione arma, «Modifiche Multiple» su «Rebbi Affilati» (Razor Prongs). Cambia innovazione in Armatura: casella vuota con «Salvato: Rebbi Affilati, non valido con l'innovazione attuale» («not valid with your current innovation»). Con innovazione arma e «Balestra»: la nota c'è in casella e finestra.
- Inventore 7, arma «Spada Bastarda» (Bastard Sword): in «Innovazione radicale» non c'è «Guanto Integrato» (Integrated Gauntlet); con «Spada Lunga» c'è.
- Inventore armatura al 15° con «Acceleratori di Velocità» nello slot del 15°, scendi al 7°: in «Innovazione radicale» non c'è «Iperacceleratori», e nel 1° «Acceleratori di Velocità» si può scegliere; torna al 15°: lo slot del 15° ha la nota e l'effetto vale una volta.

## Audit rossi in CI (run 49120358494)

- **Tensile Absorption (regressione, corretta)**: nei dati non ha il tag delle modifiche dell'armatura, ma è nelle liste di Innovazione Radicale e Rivoluzionaria. Il filtro di validità di questa PR scartava quindi quella salvata (e l'app non l'aveva mai offerta). `getInventorModificationOptions` la conta fra quelle dell'armatura: ora si offre nello slot del 7° e la resistenza torna. Test: `src/utils/inventorTensileAbsorption.test.ts` (visto rosso).
- **Enhanced Resistance (scheda dell'audit, non l'app)**: la scheda metteva sempre Harmonic Oscillator come prerequisito, quindi le regole per le altre tre resistenze non potevano scattare. Ora ogni regola ha la scheda con la sua modifica (`k16OccorrenzeSources.ts`). La baseline non è cambiata.
- **rangeRules**: la gestione di Omnirange Stabilizers e Advanced Rangefinder sta in `inventorWeaponAlterations.ts`; aggiornate le due dichiarazioni.
- Ricontrollati: `k16OccorrenzeParte2` e `rangeRules.audit` verdi (15 test), 23 file di test di Inventore e privilegi verdi (1230 test), `tsc -b` 0.

## Sprite's Spark

Un folletto (per stirpe o con Adopted Ancestry) con un retaggio che la description non elenca (versatile) o senza retaggio: scintilla luminosa (Fuoco) predefinita, e nel menu un tipo di danno per voce (7). La scelta è salvata; con un retaggio elencato vale il suo, tornando torna la scelta. Chi ha il talento senza essere folletto né averlo adottato resta come prima (casella vuota, nessun Colpo).

I due test della decisione aperta in `featChoicePending.test.ts` sono riscritti, col motivo.

Abilità di Battledancer (Intrattenere) e Rascal (Furto): Player Core 2, le due voci dello stile.

## File cambiati

- `featChoiceParsing.ts`: `isHeritageKeyed`, `unlistedHeritageOptions`, `luminousSpark`, `pickOutOfStyle`.
- `featChoiceOptions.ts`, `featPlanChoices.ts`, `grantedUnarmedStrikes.ts` (tolto `boxOffersNothing`), `activeRules.ts`.
- `championBlessingChoice.ts` (`blessingOfPick`, mai più benedizioni dei posti), `championBlessingSystem.ts` (`withToggledBlessing`), `ChampionModal.tsx`.
- `inventorModificationSlots.ts` (nuovo, estratto da `InventorModal.tsx`).
- `errataSystem.ts`, `en.ts`, `it.ts` (`featChoice.staleStyle`, `featChoice.staleBloodline`), `planChoiceTypes.ts`, `levelSections.ts`, `MAPPA-APP.md`.
- `dragonDisciple.ts`, `featurePlanChoices.ts` (tipo di drago della stirpe).
- Test: `featChoiceClassAtoms.test.ts` (nuovo), `inventorSlotOptions.test.ts` (nuovo), `featChoiceHeritage.test.ts`, `choiceMenusItalian.test.ts`.

## Comandi eseguiti

- Test nuovi visti rossi prima delle correzioni (Spadaccino, Benedizione, Modifiche Multiple); quelli di Sprite's Spark rivisti rossi spegnendo il ripiego. Il caso del Discepolo del Drago era già verde (documenta).
- Primo giro: 472 file di test collegati più quello nuovo, verdi.
- Secondo giro: test visti rossi prima delle correzioni (voci delle modifiche, drago della stirpe); guardia senza esclusione e Hyper Boosters rivisti rossi annullando le correzioni. 201 file collegati verdi (tre blocchi), più `importCycles`, `chunkCycles` e `gameDataModuleScan`. `tsc -b` 0; eslint sui file cambiati pulito.

## Non verificato

Browser, suite completa, audit, build.
## Da ricontrollare nel browser (1440 e 375, IT ed EN)

1. Folletto senza retaggio o con retaggio versatile (Nephilim), talento «Sprite's Spark» al 1°. Casella nel piano: «Fuoco» già scelto, 7 voci senza doppioni; Colpo da fuoco. Scegli «Veleno»: Colpo da veleno. Metti il retaggio Dijiang: casella e Colpo «Spirituale», nota «Salvato: Veleno, non valido per questo retaggio». Togli il retaggio: torna Veleno.
2. Guerriero 4, «Dedizione dello Spadaccino» al 2°. Stile Rascal: abilità Acrobazia o Furto; Battledancer: Acrobazia o Intrattenere. Scegli lo stile Braggart e Intimidire, poi cambia stile in Fencer: casella abilità vuota con «Salvato: Intimidire, non valido per questo stile», Intimidire non addestrata. Torna a Braggart: Intimidire torna.
3. Campione 8, benedizione «Armamento Benedetto» (Blessed Armament) nella finestra del Campione, talento «Seconda Benedizione» (Second Blessing). La casella offre solo «Scudo Benedetto» e «Rapidità Benedetta»; scegli lo Scudo: nella finestra risultano accese Armamento e Scudo (2/2). Spegni lo Scudo dalla finestra: la casella torna vuota.
4. Inventore 8 con innovazione armatura, talento «Modifiche Multiple». La casella elenca le stesse voci dello slot «Modifica iniziale aggiuntiva» della finestra; scelta una, la finestra la mostra, e viceversa. Ripeti con arma, costrutto e mortaio leggero.
5. Inventore 8 con innovazione arma, arma «Balestra» (Crossbow) scelta nella finestra dell'Inventore. Nelle modifiche iniziali della finestra e nella casella di «Modifiche Multiple»: c'è «Colpo Smussato» (Blunt Shot), non ci sono «Rebbi Affilati» (Razor Prongs), «Punte Ostacolanti» (Hampering Spikes), «Pesatura Dinamica» (Dynamic Weighting). «Progetto Avanzato» (Advanced Design) c'è fra le iniziali della finestra e non in Modifiche Multiple. Cambia l'arma in «Spada Lunga» (Longsword): compaiono Rebbi Affilati, Punte Ostacolanti e Pesatura Dinamica, sparisce Colpo Smussato.
6. Inventore 15 con innovazione armatura e «Acceleratori di Velocità» (Speed Boosters) come modifica iniziale: in «Innovazione rivoluzionaria» (15°) c'è «Iperacceleratori» (Hyper Boosters).
7. Stregone 4 di stirpe draconica, esemplare «Arcano» (Arcane), «Dedizione del Discepolo del Drago» al 2°. In «Tipo di drago» ci sono «Rosso» (Red) e non quelli primordiali: scegli Rosso, resistenza al fuoco. Cambia l'esemplare in «Primordiale» (Primal): casella vuota con «Salvato: Rosso, non è il tipo della tua stirpe» («Saved: Red, not the type of your bloodline»), resistenza sparita. Torna ad Arcano: tornano scelta e resistenza.

## Decisioni

- Arma «da lancio» (Tangle Line, Rope Shot, Blunt Shot): vale il tratto thrown o thrown-N, come da regole, anche su un'arma da mischia (pugnale). Foundry conta solo le armi con gittata.
- **Drago dello stregone.** La scheda non salva un drago sul lato Stregone: l'unica scelta è quella del talento, limitata dalla tradizione. Uno stregone arcano sceglie quindi fra tutti i draghi arcani (scelta consigliata: chiedere una volta sola, senza un secondo campo).
- Inventore: una modifica salvata che non vale più resta salvata, con la nota, e non ha effetto (coordinatore).
- Inventore: si giudica la modifica con la lista del suo rango. Eccezione decisa dal coordinatore: lo slot di Modifiche Multiple dà una modifica INIZIALE in più, quindi una di rango più alto salvata lì è non valida (nota e nessun effetto).
  - `inventorArmor.test.ts`, gruppo «slot 8»: i casi provavano il cancello del talento (voce sopra il livello, archetipo inattivo, `_id`) usando Heavy Construction; ora usano Acceleratori di Velocità (Speed Boosters), modifica iniziale, con gli stessi casi (+5 alla Velocità). I due casi sulla pipeline generica sono fusi in quelli. Caso nuovo: Heavy Construction nello slot 8 è ignorata, segnata e conservata.
  - Fixture Q17d (riga 17-07): trasformata nel caso «non valida» (a L10 Heavy Construction non è attiva ed è segnata). Il JSON della fixture non cambia; aggiornati nota e README. La riga QA 17-07 ha quindi un atteso diverso: niente Heavy Construction nemmeno a L10, e a L10 nella finestra «Salvato: Costruzione Pesante, non valido con l'innovazione attuale».
- Ricontrollo (B1, B2, C1): il controllo del rango vale ora per tutti gli slot (una modifica di rango 7 nello slot 1 è segnata e spenta; allo slot 15 vale). La nota dice «Salvato: …, non valido in questo slot con le scelte attuali» («Saved: …, not valid in this slot with your current choices») e quella della benedizione «già scelto come prima benedizione» («already chosen as your first blessing»): valgono questi testi anche nelle ricette sopra e sotto. Test del costrutto, delle stampe, dei tiri dei compagni, dei tratti e le schede di prova dell'audit che scrivevano a mano modifiche in slot più bassi del rango ora usano lo slot del rango. Verifiche: test sullo slot 1 visto rosso, 243 file collegati verdi, `tsc -b` 0, eslint pulito.
- Armi «1+ mani» (archi): non sono `usage:hands:1`.
- La ChoiceSet del 15° scrive due volte Speed Boosters, la seconda al posto di Hyper Boosters (ha l'esclusione `not hyper-boosters`): l'app aggiunge la voce del 7°, secondo «You can also choose an initial or breakthrough modification». La correzione sta in `getInventorSlotChoices`.
- Retaggio non elencato: un tipo di danno per voce, non le 13 scintille (3 mentali, 4 sonore e 2 di fuoco avrebbero avuto lo stesso nome). Il nome del Colpo è quello del primo folletto con quel tipo, per il fuoco la scintilla luminosa.
- Swashbuckler: un'abilità di uno stile cambiato non viene addestrata (come i casi retaggio e livello di #760).
- Riscritto anche il caso di `sf2Qa1eTestiIt.test.ts` (scelta Draxie salvata su folletto senza retaggio): ora è la scelta del giocatore e si legge.
- Nessun nome italiano nuovo.
