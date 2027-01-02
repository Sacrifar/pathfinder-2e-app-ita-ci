# Difetti anteriori del banco a 156 PG

## Esito

Correzioni B2060–B2069, verifica di A5 già coperto da B2012 e diagnosi di B2070. Resta aperto l'ingresso di Runelord al 1°. Aggiornati `docs/BUG-REGISTRO.md` e `docs/MAPPA-APP.md`. Nessun intervento su `src/certificazione` o sui dati originali di Foundry.

Ramo `claude/codex-difetti-anteriori`, base iniziale `092fbaf3f`. Prima consegna registrata in `c203fcadf`. Primo ritocco locale su quel commit, senza staging né commit.

## File e comportamento

### B2060 · S10

In `featPredicates.evaluateEffectValue` i riferimenti di grado leggono anche gli attacchi, nella scala Foundry 0–4. `featProficiencies` mantiene il grado più alto. A parità di Forza +0 la glaive dello Stregone al 13° passa da +15 a +17 e da +0 a +2 danni. Nessun bonus aggiunto a mano. Mago e Stregone hanno già le semplici e gli attacchi senz'armi a esperto all'11°.

Altri lettori controllati: `recalcDefenses` → `featProficiencies` → `weaponFamiliarity` → attacco e specializzazione (`pf2e-math`, `getStrikeLine`). Le regole MartialProficiency hanno un lettore separato. Perimetro delle prove in `featProficiencies.expertise.test.ts` per entrambi i lanciatori, slug e ID, 13 → 12 → 14, spadone escluso. L'oggetto della correzione sono i percorsi espliciti delle regole, senza estendere le liste per tratto.

| Talento e fonte | Estratto della description | Prova sul grado |
|---|---|---|
| conrasu-weapon-expertise · The Mwangi Expanse p. 109 | “you also gain that proficiency for” | Tutte e sei le armi, incluse le due lance semplici |
| azarketi-weapon-expertise · Absalom p. 395 | “you also gain that proficiency in … Tridents” | Trident |
| genie-weapon-expertise · Ancestry Guide p. 99 | “you also gain that proficiency in … Falchions” | Falchion |
| ghoran-weapon-expertise · Impossible Lands p. 39 | “you also gain that proficiency in the glaive, greatclub, hatchet” | Hatchet |
| vanara-weapon-expertise · Impossible Lands p. 57 | “you also gain that proficiency in the bo staff, chakram” | Chakram |
| vishkanya-weapon-expertise · Impossible Lands p. 63 | “you also gain that proficiency in the blowgun, fighting fan, kris, kukri” | Kukri |
| executioner-weapon-training · Night of the Gray Death, solo JSON disponibile | “you also gain that proficiency for these weapons” | Greataxe con Vigilante Dedication, già esperto al 12° |

### B2061 · S06

Player Core 2 p. 154, “Until the start of your next turn, you gain resistance to one type of energy … equal to 4 + the rank of the spell.” `energyWard.ts` usa le due scelte di `featDailyPicks` (otto tipi, gradi 1–10). Serve il tipo **e** il grado, la scelta vuota spegne la protezione. Il giocatore conferma l'ultima azione e la frequenza come per le altre opzioni manuali. `recalcDefenses` prende il massimo per tipo. `turnEffects.endUntilTurnStartEffects` termina la protezione a inizio turno, fine incontro e riposo. Senza iniziativa si deseleziona a mano. Nessuna scadenza al cambio di livello.

Altri lettori controllati: `SituationalEffectsPanel` e `dailyPickOptions`, `highestPerType`, `endEncounterStatesOnRest`. Letto l'effetto di talento ipaniua1HJ4qGzcr, escluso l'omonimo del mostro.

### B2062 · B16

War of Immortals p. 61, “If the creature has more than one of the listed traits, choose one and gain the appropriate spell.” Il manuale locale riporta 6°/8°. Le [errata Paizo](https://paizo.com/pathfinder/faq/) e [Archives of Nethys](https://2e.aonprd.com/Archetypes.aspx?ID=283) confermano il JSON, 3° di base, 4° con Surging e 7° con Exultant Blood Magic.

`spelldrinker.ts` e `featDailyPicks` offrono una scelta unica di tratto e grado dopo Raccogliere il Sangue. Per il drago si sceglie anche il tipo di danno del soffio (“Instead of fire damage, this spell deals the same damage as the dragon breath”). `longRest` chiude il prestito, come una nuova scelta o la rimozione manuale. Come per i bastoni, 24 ore di gioco e un uso all'ora si gestiscono al tavolo, senza usare l'orologio reale. Il requisito dell'ultima azione è manuale. Il comando non consuma slot né aumenta la capienza del repertorio.

Altri lettori controllati: `bloodragerSpellFeatures` include la magia per il lancio e Risucchiato. `mainSpellRepertoire` e `spellListData.getArchetypeEntryView` forniscono la copia alla tradizione del Furiasangue per scheda e stampa. `SpellRow` e `ArchetypeSpellEntry` impediscono di modificarla come se fosse permanente. `LoadedSpell.spelldrinker` identifica solo la copia e `spellTextRolls` applica il tipo ai due tiri del Dardo. Nessun campo nuovo del salvataggio.

**Primo ritocco, revisione 1 e 2.** Per “Animal, beast” → “Summon Animal” (tabella del talento, Player Core p. 360 per i livelli delle creature) il grado di lancio è quello scelto, verificato al 3°, 4° e 7°. `summonSources.getSpelldrinkerSummon` rende disponibile Evoca nella riga e Aggiungi evocazione in Compagni. `sheetTabs.hasSummonSpell` rende visibile anche la linguetta quando è la sola fonte. Il gruppo per origine e grado evita di contare due volte una magia appresa. A fine prestito resta la copia permanente.

Il Dardo Ardente con soffio diverso dal fuoco ha una riga aggiuntiva con chiave React distinta e lucchetto in `SpellsPanel` e `ArchetypeSpellEntry`. Una copia identica al medesimo grado resta su una riga. Non cambia la deduplicazione generale. La prova DA2 apre i dati della finestra dei dadi da entrambe le righe (3d6/6d6 fuoco e 3d6/6d6 freddo), poi lancia il Dardo ordinario. Un solo posto di repertorio occupato e un solo slot consumato dal lancio effettivo.

### B2063 · S07

**Primo ritocco, seguito 3.** `PetsPanel` confronta le scelte salvate con `activeFamiliarAbilityIds` e riusa l'etichetta bilingue `featChoice.inactivePick`. Con Luminoso seguito da Radioso, si legge «Radioso, non attiva». Rimuovendo Luminoso, Radioso torna attivo e Pip recupera la resistenza al vuoto 6 al 13°. Entrambe le scelte restano modificabili.

Knights of Lastwall pp. 83–84, “You can select one additional familiar ability each day” e “You can't select more than one divine emissary familiar ability at a time.” Medico richiede “cast 3rd-rank spells from spell slots”. `runesmithFamiliar` aggiunge un posto. `familiarAbilitySlots` lo riserva a Erudito, Luminoso, Medico o Radioso. `leshyFamiliar` impedisce di spenderlo per altro e di scegliere due delle quattro capacità. A livello ridotto si può rimuovere una voce già salvata. `familiarEffects` considera attiva solo la prima scelta consentita. Radioso conserva la regola “resistance to evil and void damage equal to half your level”. In `familiarCatalog.test.ts` il padrone della prova di Radioso ora possiede il talento che lo concede, con le identiche due resistenze attese.

Altri lettori controllati: `FamiliarReservedHint`, `PetAddModal`, `PetsPanel`, `FamiliarSheetLines`, `petStats`, catalogo e selezione delle capacità. Emissary Familiar mantiene la propria riserva.

### B2064 · W08

Player Core p. 201. La scuola concede “an additional 1st-level wizard class feat”, Familiar dice “You gain a familiar” e concede Pet con GrantItem. `wizardUnifiedTheory.setUmtFeat` passa l'uscita della voce precedente a `planGrantedFeatRemoval`, compresi i discendenti. Una riconferma dello stesso talento lascia il piano intatto. Nessuna rimozione dei compagni creati dal giocatore.

Altri lettori controllati: `featurePlanChoices`, `clearUmtExtras`, `grantOwnership`, riapertura con `prepareStoredCharacter`. Prova Counterspell (Prepared) → Familiar → Counterspell anche dopo riapertura, ritorno a Familiar, cambio scuola e copia indipendente di Pet.

### A5 · W11 e W12

B2012 è sufficiente. Estesa solo la prova in `customSlotRemoval.test.ts`. Dopo Conceal Spell nel posto Custom al 20° e Cunning Trickster Mask nella sola riga libera, rimozione della copia dalla riga al 1°, riapertura, eliminazione del posto extra e ritorno al 20°. La Maschera resta ordinaria. La concessione resta unica. Altri lettori controllati: `getFeatSlotRows`, `findFeatInExtraSlot`, `pickFeat`, `removeFeat`, `prepareStoredCharacter`.

### B2065–B2069 · Testi

`src/data/i18n/feats.it.json` e `backgrounds.it.json` per i testi italiani. `errataSystem.FEAT_DESCRIPTION_FIXES` corregge “greater independence.During an encounter” sul talento del Ranger (Player Core, 6°). Il testo italiano ora separa “indipendenza. Durante”. Verificati i testi resi da `parseDescriptionBlocks` e dal loader. Per gli altri riscontri sono bastate le prove della base B2015, B2016 e B2018, comprese scheda e stampa della resistenza, Furia Elementale sul tiro, Ululato Terrificante, Strix Uccello Canoro, Cecità alla Luce, Recuperatori Cremisi, le Pozzanghere e Leggi della Mortalità. L'azione di Ululato Terrificante viene dal talento. I titoli delle avventure restano in inglese.

| Nome o riferimento | Resa adottata | Fonte |
|---|---|---|
| Bloodrager in Rising ed Exultant Blood Magic | Furiasangue | Dedizione del Furiasangue, catalogo dei talenti |
| Erudite, Luminous, Medic, Radiant | Erudito, Luminoso, Medico, Radioso | `familiarAbilitiesIt.ts`, etichette dei collegamenti |
| Whispering Tyrant | Tiranno Sussurrante | titolo già tradotto nei talenti, Lastwall Survivor e Lost and Alone |
| Runelords | Signori delle Rune | glossario e Ricercatore dei Signori delle Rune, applicato a Thassilonian Delver |
| Energy Ward, Spelldrinker, Harvest Blood | Protezione dall'Energia, Bevitore di Incantesimi, Raccogliere il Sangue | cataloghi di talenti e azioni |
| Divine Emissary | Emissario Divino | catalogo dei talenti |

Nessun nuovo nome coniato. Nei file wiki locali non ho trovato alternative per i titoli. Le etichette delle nove righe di Spelldrinker seguono la tabella del talento e il catalogo degli incantesimi.

### B2070 · Runelord, wizard-09 e wizard-10, diagnosi

Manca la scelta dell'archetipo di classe al 1°. Rival Academies pp. 114–116, “You must select the School of Thassilonian Rune Magic as your arcane school, and you must choose one sin to specialize in.” Il privilegio HYTaibaCGE85rhbZ sostituisce la tesi con una runa personale e impone la Dedizione al 2°. `classArchetypeDedication` restituisce Runelord non selezionabile, come documenta `classArchetypeDedication.test.ts`. Il modale `WizardModal` mostra il catalogo completo in schede di sola lettura. Il piano in `featurePlanChoices` legge `wizardSchoolOptions`. Senza Dedizione effettiva non offre aYWPtW5T4Lx07Occ, salvo preservare una scuola già salvata. Con `runelord-dedication` o mz2x4HFrWT8usbEL in gioco la scuola compare nella stessa casella `wizard-school` (`wizardCurriculumBook.test.ts`). Avenging Runelord è distinto.

Il banco in `classi.json`, `banco/inventario.ts` e `banco/azioni.ts` traduce l'archetipo direttamente nel comando della scuola. Non c'è un comando alternativo al 1° da cercare. Il percorso manca nell'app. Conservato il vincolo B1853. Per il seguito serve un lotto di classe per ingresso al 1°, scelta del peccato, curriculum e focalizzati, sostituzione della tesi, arma e runa, competenze, lingua e concessioni obbligate. Il brief chiede la diagnosi. Nessuna modifica al banco.

## Test visti rossi prima del fix

**Primo ritocco su c203fcadf.** In `spelldrinker.test.ts` erano rossi «Animale è fonte di evocazione», «Animale apre la linguetta Compagni» e «il soffio diverso resta accanto al Dardo». In `DifettiAnteriori.dom.test.tsx` mancavano i comandi su DA2, la seconda riga del Dardo e l'indicazione di capacità inattiva su DA1. Per la prova aggiuntiva con archetipo separato ho simulato una prima voce da Stregone perché il Barbaro senza blocco di lancio principale nascondeva l'intera area. Vista allora la riga Evoca Animale priva del pulsante, prima di aggiungerlo. Verdi dopo il ritocco anche le estensioni su grado nel selettore, normale versione potenziata e spesa dello slot.

**Prima consegna**

- B2060, `featProficiencies.expertise.test.ts` › S10, la glaive dello Stregone recupera attacco e specializzazione. +15 anziché +17. Le prove «scende e risale senza perdere le scelte» coprono la tabella di §B2060. Ho corretto anche la preparazione delle prove per usare la caratteristica di classe, tenere conto delle semplici già a esperto e dare all'Esecutore la Dedizione richiesta.
- B2061, `energyWard.test.ts` › due scelte del momento, entrambe necessarie, otto energie e gradi 1–10. Mancavano opzioni e resistenza 7 al fuoco nella prova di durata.
- B2062, `spelldrinker.test.ts` › dopo Harvest Blood una delle nove righe, anche fuori tradizione, con Risucchiato al lancio. Nessuna opzione e nessuna magia temporanea. Le altre prove iniziali seguono il cambio grado, la copia permanente e il drago.
- B2063, `divineEmissary.test.ts` › divine-emissary riserva un solo posto, non spendibile come posto libero. Limite 2 anziché 3 e capacità accessibili anche senza talento.
- B2064, `wizardUnifiedTheory.test.ts` › W08, cambiando talento o scuola esce anche Pet, salvo altre fonti. Restava la voce figlia.
- B2065–69, `testi156b.test.ts` › descrizione resa in italiano per i sei ID nuovi (due Furiasangue, Radioso, due Tiranno Sussurrante, Signori delle Rune), «S07 · tutte le capacità del famiglio in italiano» e «R08 e R12 · spazio tra le frasi del Compagno Animale Adulto (Ranger) in entrambe le lingue».
- Verde sulla base per A5, `customSlotRemoval.test.ts` › B2012 preserves the ordinary mask and its grant when the custom copy goes away. Aggiunta la coda del caso W11/12. Nessuna correzione per questo percorso.
- Verdi al primo giro dopo i fix le due prove supplementari in `DifettiAnteriori.dom.test.tsx` e il controllo sistematico delle nove magie e del soffio al 7° in `spelldrinker.test.ts`. Verificano i gesti sui pannelli e completano i rossi precedenti.

## Checklist

1. **Rosso prima del fix** — Sì per ciascun difetto corretto. Prove aggiuntive e A5 distinti sopra.
2. **Stringhe in entrambe le lingue** — Sì. Etichette delle scelte EN/IT, traduzioni dei nomi dal catalogo, lucchetto in `src/i18n/{en,it}.ts`, prova DOM in italiano.
3. **Nomi inglesi nell'interfaccia italiana** — Sì per le voci indicate. Controllate anche le nove righe di Bevitore di Incantesimi.
4. **Slug e ID** — Sì per le nuove letture di talento, sia attraverso il catalogo sia nei vincoli del famiglio. Nessuno degli identificatori nuovi ha apostrofi.
5. **Livello** — Sì. 12/13/14 per le armi, 5/6 per Protezione, 7/8/12/18 per il prestito, 9/10 per Radioso, 1/20 per il posto extra.
6. **Righe inerti** — No. Le due scelte di Protezione insieme determinano la resistenza. Il prestito dà una magia lanciabile e la scelta del soffio cambia i tiri.
7. **Dati calcolati nell'inventario** — Non applicabile. Nel piano si salvano solo le risposte. Nessuna arma modificata.
8. **Desktop e mobile** — Sì per i componenti condivisi in `DesktopCharacterLayout`, su telefono anche in Difesa. Prove DOM dei pannelli, dimensioni reali da ricontrollare.
9. **Doppia applicazione** — Sì. Verificati competenza di classe e familiarità, massimo tra resistenze, prestito e copia appresa allo stesso grado, unicità di Radioso e Pet.
10. **Corrispondenza col codice** — Sì. Perimetro e lettori in ogni sezione, casi aperti sotto.
11. **Manuale** — Sì dove disponibile. Riferimenti, estratti, eccezione dell'Esecutore ed errata sopra.
12. **Giro di critica** — Sì. Le prime prove di grado hanno evidenziato la differenza tra bonus di competenza e grado Foundry, controllata anche con Sentinella. La prova preesistente di Radioso usava un padrone senza il talento. Aggiunto il requisito alla preparazione conservando le attese numeriche.
13. **Estensioni** — Sì. Una riga per ciascuna regola della stessa famiglia in B2060.
14. **Prove di area** — Sì per i percorsi assegnati. Ricerca per slug e nomi, prove vicine e controlli trasversali previsti nel brief.
15. **Lettori** — Sì per le strade descritte. Controllati anche danni potenziati, righe del repertorio, copia base e lettori condivisi con la stampa.
16. **Collisioni** — Sì. Chiavi delle scelte per talento e campo, prestito per ID e grado, discendenti della fonte, riserve distinte e riapertura di A5.

## Comandi eseguiti (con risultato)

### Primo ritocco

Vitest con un comando per volta, minimo un processo, massimo due e `--no-cache`. Verdi 245 prove in 14 file su Bevitore di Incantesimi, repertorio e stampa, fonti e selettore di evocazione, linguette, SpellRow e famiglio. `importCycles.test.ts` verde, 9 su 9. Nessuna nuova esecuzione di guardie, suite, build, controllo completo dei tipi, audit o banco.

`npm run check:delegato -- --base c203fcadf --no-tsc --allow "<13 percorsi espliciti>"` senza audit, con gli stessi limiti Vitest del primo invio. Verdi fixture QA e 36 file di test vicini. Lint sui 10 file TypeScript senza errori né avvisi nuovi. Ultima riga integrale `ESITO: VERDE`. Eliminato il file temporaneo dei parametri nello scratchpad. `git diff --check` pulito.

### Prima consegna

Prove mirate con `node node_modules/vitest/vitest.mjs run --silent --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache` e i file pertinenti. Conteggi per gruppo, con ripetizioni tra gruppi.

- Armi, 15 in `featProficiencies.expertise`, 15 in `builderFixes` e 4 in `weaponFamiliarityArchetype`.
- Protezione, 93 con `recalcDefenses`, `turnEffects`, `longRest` e `featOptionPicks`. Furiasangue, 33 con `bloodragerSpellFeatures` e `dedicationSpellcasting.exultant` prima dell'estensione a tutte le righe.
- Famiglio, 55 con `familiarCatalog`, `familiarAbilityLimit`, `leshyFamiliar` e `PetsPanelFamiliarAbilities`.
- Mago e Custom, 17 tra `wizardUnifiedTheory`, `featurePlanChoices.featSlug` e `customSlotRemoval`. Altre 70 con `copieConcessioni` e `customSlotRemoval`.
- Testi, 151 tra `testi156b`, `TestiClasse156b`, `luoghiGolarion`, `evocatori.activeFeats` e `errataSystem`. Scuole, archetipi e stampa, 157 tra `wizardCurriculumBook`, `classArchetypeDedication`, `runelordMythic`, `printSpellsPanelParity` e `printSpells`.
- Ripetizione finale dei quattro nuovi file di logica e di `DifettiAnteriori.dom.test.tsx`, 29 su 29. `importCycles.test.ts` 9 su 9. `bugRegistryAreas.test.ts` 2 su 2.
- I comandi `check:delegato` e `test:guardie` non inoltrano tutti i parametri. Per le invocazioni interne di Vitest, un file temporaneo nello scratchpad passato con `NODE_OPTIONS` imposta solo il limite a due processi, il minimo a uno e `--no-cache`. Nessuna modifica agli script del repository.

- `npm run check:delegato -- --base 092fbaf3f11cba4031fe2988419df51abb352497 --no-tsc --allow "<38 percorsi espliciti>"` senza audit. Verdi area, residui, sezioni, stili, dati, parità, fixture e 22 file di test vicini. Lint su 31 file con zero errori e quattro avvisi già presenti. Unica nota del comando `tsc: SALTATO (--no-tsc)`. Ultima riga integrale `ESITO: VERDE`.
- **test:guardie: esito verde** con `npm run test:guardie -- --skip-audit`, una volta, 554 s. Principale 106 file verdi, 6.454 prove superate e 33 saltate in `qaFixtures`. Isolati 3 file verdi e 15 prove superate. Dati generati invariati. Il conteggio via CIM è stato negato dalla sandbox e la richiesta di autorizzazione è stata respinta. Prima dell'avvio ho atteso che `Get-Process` contasse zero processi Node oltre al runtime di Codex.
- Eliminato il file temporaneo dei parametri Vitest. `git diff --check` pulito, indice vuoto.

## Da ricontrollare nel browser

In italiano, una volta a 1440 px e una a 375 px. Personaggi in `scripts/qa/fixtures`. I primi due sono salvataggi minimi aperti con `prepareStoredCharacter` anche nelle prove DOM. Gli effetti situazionali sono sopra le linguette su desktop e in Difesa sul telefono.

| Personaggio | Passi dalla scheda aperta | Atteso |
|---|---|---|
| `DA1-conrasu-emissario-L13.json` | Armi (Attacco a 375 px), leggere la prima arma a due mani. Scendi di livello una volta e Sali di livello una volta. | Al 13° attacco +17 e +2 al danno. Al 12° attacco +14. Tornando al 13° ancora +17. |
| DA1 | Effetti situazionali → Opzioni dei talenti → Protezione dall'Energia. Selezionare fuoco e grado 3. Leggere le resistenze in Difesa, poi Inizio turno. | Resistenza 7 al fuoco, poi sparisce e le due scelte sono vuote. |
| DA1 | Compagni → Pip → Modifica. Con le due capacità già scelte selezionare Radioso e premere Applica. Riaprire Modifica e provare ad aggiungere Luminoso. | Radioso è il terzo posto, compare «vuoto 6». Luminoso non si aggiunge finché Radioso è selezionato. |
| `DA2-furiasangue-L8.json` | Incantesimi → Raccogliere il Sangue. Effetti situazionali → Scelte giornaliere → Bevitore di Incantesimi → Umanoide · Crisi Mistica (3°). In Incantesimi lanciare la nuova magia, poi riportare la scelta a «— nessuna —». | Un'unica riga con lucchetto, uno slot di 3° usato e Risucchiato 1. Svuotando la scelta esce la magia e lo slot rimane speso. |
| DA2, riaprire la fixture iniziale | Incantesimi → Raccogliere il Sangue. Effetti situazionali → Scelte giornaliere → Bevitore di Incantesimi → Animale o bestia · Evoca Animale (3°). In Incantesimi premere Evoca…, chiudere la finestra, poi Compagni → Aggiungi evocazione. Chiudere e svuotare la scelta. | Entrambe le finestre aprono Evoca Animale al 3°. Senza altre fonti e senza compagni, togliendo il prestito spariscono il pulsante e la linguetta. |
| `BP1-mago-bacchette-lista-L5.json` | Talenti → Scuola arcana → Scuola della Teoria Magica Unificata. Nel talento di mago extra di 1° livello selezionare Controincantesimo (Preparato), Famiglio, poi di nuovo Controincantesimo (Preparato). Riaprire il personaggio. | Una concessione di Animale Domestico con Famiglio, nessuna col ritorno a Controincantesimo e dopo la riapertura. |

## Non verificato

Nessuna prova nel browser reale o misura di ingombro. Nessun CSS toccato. Nessun giro del banco, suite completa, build, controllo completo dei tipi o audit, come da brief. Per le azioni manuali restano al tavolo l'ultima azione, la frequenza e il limite delle 24 ore di gioco. Le prove dei valori al tiro coprono la riga dell'arma e le formule del soffio, senza lancio casuale dei dadi. Le descrizioni di base degli incantesimi restano quelle del catalogo. Non ho costruito il percorso Runelord.

## Decisioni richieste

Nessuna per integrare queste correzioni. B2070 resta da pianificare come lavoro di classe.
