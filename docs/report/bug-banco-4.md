# Banco 4
## Esito
Branch `claude/bug-banco-4`, base del correttivo `1c6764d60`. Il primo intervento ha trattato 21 cause, 13 nella prima parte e 8 nella seconda. Il registro scende da 53 a 10 voci. `src/certificazione/eccezioni.test.ts` fissa il nuovo totale. Le dieci `l7-piano-*` del Vendicatore e di Wellspring Mage restano fuori ambito, così come R6, R12 e i residui destinati a L11.

**Correttivo completato. I dieci test rossi ora passano, così come le dieci prove nuove e tutte le guardie.** Nessuna modifica alla logica dell’app. Prima del correttivo erano passate 7.991 prove su 8.001. Ho riprodotto i dieci rossi su `1c6764d60` filtrando le nove istanze della Dedizione al 4° e QFA-06 › numeri chiave.

## Correttivo 1

- `src/utils/classArchetypeDedication.test.ts` passa 89/89. Per ciascuno dei nove archetipi selezionabili il test riscritto segue la concessione bloccata dal 2° al 4°, conserva la scelta manuale del 4° e verifica il blocco del punto 9e soltanto al 4°. Rimuovendo la scelta con `removeFeat` sparisce il doppione e resta efficace la concessione. Nove prove nuove distinguono la scelta manuale corretta al 2°, unica e senza avviso, dalla sostituzione di un talento diverso nello stesso posto. Il test di sostituzione ora ricalcola proprio il personaggio con il talento sostituito.
- Decima prova nuova, salvataggio del Vendicatore con il solo `_id` Foundry al 4°. Dopo `migrateCharacter` e `recalculateCharacter` vale solo la concessione del 2°. Nel piano rimane una sola riga segnalata per doppione, al 4°, da completare. In italiano si legge «Dedizione del Vendicatore» con «Talento già acquisito. Scegli un altro talento.». In inglese si legge «Avenger Dedication» con «Feat already taken. Choose another feat.». Verificati i valori prodotti da `buildLevelSections` e il blocco con `isChoicePending`.

- QFA-06. Aggiornati la nota e i controlli in `src/utils/__fixtures__/qaFixturesF.ts` e la scheda `scripts/qa/fixtures/QFA-06-ladro-eldritch-trickster-L10.json`. Il Truffatore Mistico ha già la Dedizione del Mago al 1°. Il nuovo talento al 4° è Lancio di Incantesimi Base del Mago, che richiede solo quella Dedizione. La `description` rinvia ai «Basic Spellcasting Feat benefits» (*Player Core* pp. 215 e 223). Verificati talento inattivo e nessuno slot a variante spenta, talento efficace e uno slot per ciascun rango 1, 2 e 3 a variante accesa. In entrambi i casi vale solo la Dedizione concessa. Con la variante accesa il piano segnala come doppione da sostituire la sola copia manuale al 10°.
- Non c’è una ricetta specifica in `docs/QA-PLAYBOOK.md` né testo di ricetta nel JSON. Fuori dal perimetro del correttivo, il resoconto storico `docs/report/sf2-qa-fixture-2.md:32` descrive ancora la vecchia aspettativa sulla copia manuale.
- Verifiche mirate del correttivo con Vitest, un comando alla volta e da uno a due fork. In tutto 4.351 prove verdi e 32 saltate. `classArchetypeDedication.test.ts` 89, `qaFixtures.test.ts` 3.479 verdi e 32 saltate, `src/types/character.test.ts` 580, `featPlanChoices.banco.test.ts` 16, `printSheet.banco.test.ts` 17, `archetypeDedication.singleRemoval.test.ts` 5 e `src/certificazione/eccezioni.test.ts` 165. Le dieci nuove istanze verificano il comportamento già presente nel commit di partenza e sono passate alla prima esecuzione.

- `npm run test:guardie` verde in 634 s, senza esclusione degli audit. Principale 6.048 verdi e 32 saltate in 375 s, audit 195 verdi e 3 saltate in 191 s, isolati 14 verdi in 68 s. Totale 6.257 verdi, 35 saltate. Le guardie comprendono le fixture QA e il loro totale si sovrappone alle verifiche mirate. Dati di gioco e indice delle creature invariati. Prima del lancio, `Get-CimInstance` negato dalla sandbox e richiesta di elevazione fallita. `Get-Process` mostrava un solo Node del 13 dicembre con CPU cumulativa di 0,25 s.
- ESLint sui due TypeScript modificati e `git diff --check` puliti. Nessun nuovo rilievo applicativo.

## Test visti rossi prima del fix

### Calcoli, scheda e stampa

`src/utils/sheetStats.banco.test.ts` ha dato otto rossi, poi otto verdi.

1. Vendicatore senza Attacco a Sorpresa. War of Immortals, Avenger, «You do not gain the … Surprise Attack … class feature». Il filtro di fighterWarriorOfLegend alimenta anche activeRules, piano e stampa. Hunt Prey resta un'azione. l7-vendicatore, l8-privilegio-avenger.
2. Psichico qualificato con Carisma. Dark Archive Remastered, «the attribute you used to qualify for the archetype». dedicationSpellcasting ricostruisce gli aumenti al livello della scelta con abilityScoresBeforeGear, estratto da recalcAbilitiesSkills. La chiave mentale esplicita ha priorità. l7-chiave-psichico.
3. Deep Lore, Player Core p. 107, «Add one spell to your repertoire of each spell rank you can cast». spellListData aumenta i limiti positivi, inclusi 9 e 10, solo con talento efficace. l7-deep-lore.
4. Ultimate Polymath, Player Core p. 107, «All of the spells in your repertoire are signature spells for you». spellHeightening include la magia della musa senza modificare le firme salvate. l7-ultimate-polymath, l9-ultimate-polymath-musa e -pannelli.
5. Pietrificato, Player Core p. 445, «AC 9, Hardness 8». conditionModifiers e sheetStats sostituiscono la CA fino alla rimozione, anche con valore zero, bonus e paura.

In `src/utils/printSheet.banco.test.ts` 17 prove rosse prima della correzione, poi verdi. I suffissi fra parentesi indicano voci distinte tolte a entrambe le classi.

6. Portascudo Vichingo, Lost Omens Character Guide, «trained in your choice of the battle axe or longsword». `featProficiencies.ts` risolve il flag con la scelta della copia e usa la categoria specifica già letta per l'arma. `en.ts` e `it.ts` danno il nome. Stampa della spada e dell'ascia, `l9-viking-shieldbearer-{it,en,bard}`.
7. Tratti delle otto azioni. `src/i18n/{en,it}.ts` traduce auditory, emotion, fear, linguistic e mental. Prova di ogni chiave e verifica dei tratti visibili. `l9-tratti-azioni-{rogue,bard}`.
8. Strega, Player Core, «you gain a familiar». `grantedFlagLabel.ts` risolve il privilegio per nome o ID e ne legge il nome italiano. `FeatBrowser.tsx` inoltra solo la lingua. Verificato Famiglio (Strega). `l9-privilegio-concesso-strega`.

9a. Gamemastery Guide, Steel Your Resolve «Regain Stamina Points equal to half your maximum», Encouraging Words «You give an ally within 30 feet a quick pep talk». `characterActions.ts` confronta il nome originale e mantiene l'azione di catalogo, rispettivamente D2PNfIw7U6Ks0VY4 ed e2ePMDa7ixbLRryj. Etichetta italiana della macro in `src/data/i18n/feats.it.json`. Verificate unicità e traduzione. Rimosse `l9-azioni-stamina-{rogue,bard}`, `l9-macro-stamina-stampa-{rogue,bard}` e `l9-macro-stamina-dettagli-{rogue,bard}`.

9b. Oracolo, Player Core 2, «You gain the curse associated with your mystery». Comandante, Battlecry!, «You gain the tactics class feature». Stesso lettore del punto 8. Verificate Maledizione Oracolare e Tattiche. `l9-privilegi-concessi-{rogue,bard}`.

9c. Alchimista, Player Core 2, «You become trained in alchemical bombs». Stesso lettore e traduttori del punto 6. Verificata Bomba Alchemica nelle due lingue e assenza sotto il livello della dedizione. `l9-bombe-{rogue,bard}`.

9d. Legendary Tattoo Artist, Treasure Vault Remastered, «You become legendary in Crafting». `recalcAbilitiesSkills.ts` e `featSkillEffects.ts` escludono il grado soltanto dall'anteprima dell'aumento allo stesso livello. Verificati il menu e il grado finale. `l9-tatuaggi-{rogue,bard}`.

9e. Blocco con lo Scudo («You snap your shield in place») e Sapienza Bardica («You are trained in Bardic Lore»), Player Core. `redundantFeatCopies.ts` scarta la copia indebita dagli effetti. `levelSections.ts` mantiene l'entrata, marca la riga obbligatoria e non la considera completata. `LevelSidebar.tsx` aggiunge il tipo del flag. Prove con ID misti, prima e dopo il livello della copia. Nessuna voce autonoma nel registro per questo seguito.

### Scelte e ripresa

Le dodici prove iniziali in `src/utils/featPlanChoices.banco.test.ts` sono fallite prima delle rispettive correzioni. Aggiunte poi verifiche sulla rimozione manuale, sugli innati e sulle concessioni di devozione. Quest'ultima ha riprodotto anche il rosso di bard-10.

10. Dedizione del Necromante, «four common occult cantrips of your choice» e «attribute for necromancer archetype spells is Intelligence». `rogueEldritchTrickster.ts`, `src/data/featSupplementRules.ts`, lettore del tag in `banco/inventario.ts`, censimento in `scelteTesto.ts`, quattro scelte in `sessione.ts`. Offerta con Int +2, assente con +1. `l7-piano-necromancer-dedication`, `l8-necromancer`.
11. Armor Proficiency, Player Core, «If you already were trained in light armor, you gain training in medium armor». `featPlanChoices.ts` interroga la scheda prima della copia. Controllate le caselle media e pesante in sequenza. `l8-armatura`.
12. Colpo Agile, Player Core p. 175 e [Archives of Nethys](https://2e.aonprd.com/Feats.aspx?ID=4962) indicano Nimble Roll. Il JSON omette il requisito. `featSupplementRules.ts` lo integra, `prereqValidator.ts` dà l'avviso non bloccante richiesto dal brief. Verificati entrambi gli esiti con e senza Rotolata Agile. `l8-nimble-strike`.
13. Furfanteria di Fane, Lost Omens Pathfinder Society Guide, «When you enter this stance, choose whether to treat playing cards in your possession as daggers or darts». `featChoiceParsing.ts`, `featPlanChoices.ts` e i due dizionari. Scelta facoltativa modificabile all'ingresso in posizione, verificato il passaggio da pugnale a dardo. `l8-fourberie`.
14. Muse Multiple, Player Core, «You gain a 1st-level feat that requires that muse». `featPlanChoices.ts` filtra sul requisito della singola copia, azzera la risposta dipendente al cambio e non scrive campi vuoti alla prima scelta. Provate Enigma e Guerriero. `l8-filtro-musa`.
15. Il Vichingo «You gain the Shield Block reaction» e Clever Improviser «You gain the Untrained Improvisation general feat». `grantOwnership.ts` e `classArchetypeDedication.ts` non fanno coprire una concessione da una scelta posteriore. Per le schede precedenti `prepareStoredCharacter.ts` abilita in `featSelection.ts` il recupero delle concessioni saltate. La prova di riapertura ha riprodotto il rosso prima di questa aggiunta e verifica anche la seconda apertura. Verificata anche la dedizione obbligatoria del Vendicatore al 2° prima e dopo la rimozione della copia. `l8-concessione-futura`, `l8-dedizione-futura`.
16. Mago e Magus, Player Core e Secrets of Magic, «if you were already trained in Arcana, you instead become trained in a skill of your choice». `skillActions.ts` riserva la sostituzione. `recalcAbilitiesSkills.ts` non rigenera il racket nella proiezione senza la sua dedizione. `recalcSpells.ts` conserva la fotografia nel blocco inattivo di quella fonte. Alchemical Crafting, Player Core, «formulas for four common 1st-level alchemical items». `featActions.ts`, `featSelection.ts`, `alchemicalCraftingFormulas.ts` ricordano alla rimozione le sole risposte confermate e le riassociano se lecite e ancora note. Due campi opzionali in `src/types/character.ts`. Provate Acrobazia, assenza della casella indebita del Magus, base e quattro formule senza doppioni. `l8-rogue-29-wizard-dedication`, `l8-rogue-15-magus`, `l8-base-archetipo`, `l8-ripresa-formule`.
17. `featSlotUsage.ts` confronta livello, casella e slug. Ordinamento locale nei lettori `featProficiencies.ts`, `activeRules.ts`, `featSkillEffects.ts`, `recalcSpells.ts`, `archetypeSpellFeats.ts`, `src/data/devotionSpellSources.ts`. Nessun riordino di `character.feats`, nessun intervento su `recalculateCharacter`. Prove invertendo le fonti e i focus del Bardo, incluso «You learn the … Lingering Composition … focus spell», e due trucchetti innati di tradizioni diverse. Tolte `l8-ordine-fonti`, `l8-ordine-innati`, `l8-ordine-bonus`, `l8-bard-08-song-of-marching` e `l8-bard-08-symphony-of-the-unfettered-heart`.

Altri lettori controllati: `getEffectiveFeats`, `getFeatsInPlay`, `getRedundantFeats`, `buildLevelSections`, `isChoicePending`, `removeFeat`, printLevels, prereqValidator, featGrantedActions, featurePlanChoices, deepLore, SpellsPanel, printSpells, printSheet, printActions, spellListData, weaponFamiliarity, CraftingPanel e recalcModifiers.

## Verifiche e rilievi

- Registro e banca dati. La rimozione delle 43 voci ha lasciato dieci eccezioni di piano. N25, la copertura di `piano.test.ts` e le prove del registro sono verdi. Il tag del Necromante aggiunge due copioni. Il seme 1 produce ora 37 Ladri e 20 Bardi. In `banco/piano.test.ts` è censita Intelligenza, in `banco/sessione.cert.test.ts` sono aggiornati la numerosità e l'ID del personaggio con Secret Speech. `strati/scelte.cert.test.ts` prova la partizione vuota a partire dalla nuova lunghezza.
- Dieci test del banco dipendevano dalla presenza degli errori. In `strati/scheda.cert.test.ts` e `strati/scelte.cert.test.ts` le prove del registro usano esempi locali. Sono rimasti i controlli negativi per classe, lingua, livello, causa superata, controllo e aggregazione. In `strati/scelte.ts` l'eccezione al blocco vale solo per il requisito Nimble Roll di Nimble Strike e l'avviso deve esserci. In `strati/comandi.ts` e `strati/comandi.cert.test.ts` si chiedono il nome tradotto, la disponibilità di Artigianato e i tratti leggibili. La prova negativa delle 33 coppie grezze usa una simulazione locale. Nessuna deroga aggiunta a eccezioni.json.
- **Decisione del coordinatore**. Su `lavoro/migliorie-6` la copia manuale al 4° lasciava Avenger, Battle Creed e Bloodrager senza Dedizione efficace al 2° e al 3°. Prevale la concessione dal 2°, con una sola copia efficace.
- Il caso QFA-25 è diverso. War of Immortals, «You gain … Diehard … as a bonus feat». Il Guerriero della Leggenda ricrea Diehard solo se nessuna copia è attiva. In `grantTags.ts`, `featSlotUsage.ts` e `fighterWarriorOfLegend.ts` la regola può ancora vedere entrambe le voci transitorie al momento di ritirare la concessione. Il risultato contiene una sola voce efficace. Provato con variante spenta e accesa e al cambio di livello, inclusi QLV-12, QFA-25, fighterWarriorOfLegend.recalc e gunslingerFighter.activeFeats.
- Rifiuto nuovo, risolto. Su bard-10 al 2° la prima selezione della musa creava `choices[1] = ''` prima di avere una risposta. La pulizia ora avviene soltanto se esisteva una scelta dipendente. Alla ripresa della seconda musa cambiava anche l'ordine dei focus di devozione. Dopo l'ordinamento locale, bard-10 supera entrambe le prove senza scarti.
- Test mirati in serie, massimo due fork. 58 file con 1.780 prove nella prima passata larga mirata, di cui 1.770 verdi, i nove rossi indicati e il rosso di devozione poi corretto. Dopo il verde su sette file (291/291), ripetizione finale su undici file, 3.598 verdi e il solo QFA-06 rosso, con 32 prove saltate. I 41 test nuovi sono verdi. Le tre suite DOM di CharacterSheetPage hanno dato 60/60. ESLint sui TypeScript e TSX del diff, inclusi i nuovi file, e `git diff --check` puliti.
- `vitest.cert.config.ts` a parti. L7, prima dell'ampliamento, rogue-05, rogue-19, rogue-33 e bard-12. Dopo l'ampliamento, rogue-04, rogue-06, rogue-21, bard-01, bard-04, bard-06 e bard-18 senza scarti numerici o situazionali. L8, scelte e ripresa controllate su rogue-15, rogue-30, bard-08 e poi rogue-17, bard-10. Anche rogue-02, rogue-32 e rogue-31 hanno dato zero scarti individuali nelle parti diagnostiche. Le prove di riapertura di Secret Speech, Pet, Quah Bond e delle formule sono verdi. L9, 240 viste di scheda e stampa per rogue-01, rogue-04, rogue-21, bard-01, bard-06 e bard-18, tutte verdi. Per bard-06 anche 80 viste dei pannelli, 97.504 testi e 5.328 comandi controllati nel DOM, zero rossi. I filtri hanno escluso gli altri copioni.
- Q23a, Guerriero con Formichiere. In *Lost Omens Impossible Lands* pp. 126–127 e nelle `description` complete, Fey Influence concede «an innate primal spell» (Grim Tendrils) e Fey Ascension specifica per Anteater che Slow si lancia «as an innate primal spell once per day». Reclaimant Plea (*Lost Omens Knights of Lastwall* p. 77) specifica «a 4th-rank divine innate spell». Air Walk e Planar Tether restano divini. Il valore generale `spellcasting.tradition` è correttamente `primal` per la prima fonte, Fey Influence al 5°. È una convenzione di `processInnateSpells` per il blocco della scheda, ciascun innato mantiene la propria tradizione.
- Confronto di `1c6764d60` con il genitore sui cinque JSON cambiati. Tutti gli array `character.feats` sono identici anche nell’ordine. Cambiano `buffs` in Q08, Q19b e QFA-02 e `spellcasting` in I3b e Q23a. Tutti e sette gli usi di `sort(compareFeatSlots)` ordinano array nuovi prodotti da `getActiveFeats` o `getEffectiveFeats`. In Q23a le due copie di Reclaimant Plea precedono ancora i due talenti fatati nel salvataggio, mentre gli innati sono ordinati per livello della fonte.
- Prima del correttivo, `test:guardie` aveva ancora un rosso per QFA-06. Nel secondo giro completo, 630 s, principale 6.047 verdi, 1 rosso e 32 saltati, audit 195 verdi e 3 saltati, isolati 14 verdi. Tutti i 43 percorsi del campione sono stati raggiunti senza modificare il campione o la lista dei difetti noti.

### Conteggi storici prima del correttivo

| Gruppo | Verdi | Eseguite |
| --- | ---: | ---: |
| 63 file mirati esterni alle guardie, incluse le tre suite DOM | 1.704 | 1.713 |
| Guardie principali, compresi piano, importCycles, qaFixtures e i due censimenti dei lettori di talenti | 6.047 | 6.048 |
| Guardie audit e isolate | 209 | 209 |
| Certificazione mirata, parti 5/35, 14/15, 0/57, 16/30, 42/57 e 3/17, rispettivamente 1, 7, 9, 7, 5 e 2 prove | 31 | 31 |
| Totale | 7.991 | 8.001 |

## Non verificato

Nessuna causa applicativa del brief lasciata aperta. Resta da validare l'intero piano di 57 personaggi, compresi i nuovi abbinamenti tra ID e scelte. Non ho eseguito il giro completo, suite generale, build, audit autonomi, test isolati completi o `tsc -b`, riservati alla CI o al coordinatore. Ho omesso `check:delegato` perché imposta tre fork per i test vicini anche con `--no-tsc`. Eseguiti i controlli richiesti nel brief separatamente con il limite di due. Nessun browser, commit, push o PR nel correttivo.

## Da ricontrollare nel browser

A 1440 e 375 px in italiano e inglese, aprire la scheda del Ladro QFA-06 al 10°. In Talenti controllare la Dedizione del Mago concessa al 1° e le voci inattive al 4° e al 10°. In Menu → Regole varianti attivare Archetipo Gratuito. In Incantesimi verificare uno slot per ciascuno dei ranghi 1, 2 e 3. Nel piano controllare che il talento di archetipo al 4° sia attivo e che la Dedizione del Mago al 10° sia l’unico doppione da sostituire. Spegnere la variante e verificare che gli slot spariscano e la concessione del 1° resti attiva.

Per il primo intervento restano i controlli sulla riapertura dell'aumento di Artigianato e del menu della competenza nelle armature. Inserire una copia futura, scendere di livello e risalire. La riga in eccesso deve tornare in sospeso. Nel Bardo Q12 cambiare musa, verificare la scelta del talento e le firme nel repertorio. Nei dettagli delle dedizioni e in stampa controllare nomi, macro di Stamina, bombe e armi del Vichingo.

## Advisor

Nessuna consultazione. Strumento non disponibile.

## Checklist

1. **Test rosso prima del fix**. Sì per ciascuna causa. Le verifiche aggiuntive sugli innati e sui modificatori sono state aggiunte dopo il rosso comune dell'ordine.
2. **Stringhe in entrambe le lingue**. Sì, dizionari paralleli e prove IT ed EN.
3. **Nomi inglesi nell'interfaccia italiana**. Sì nei percorsi verificati, con controlli sulle chiavi e sui privilegi.
4. **Slug e ID**. Parziale. Provati insieme per talenti, dedizioni e condizioni, senza incrociare ciascuna variante di ogni copia.
5. **Livello**. Sì, soglie, ripresa, ritorno al livello basso e conservazione delle copie.
6. **Righe inerti nel pannello situazionale**. Non applicabile. Fourberie usa la scelta del piano.
7. **Dati calcolati non salvati nell'inventario**. Sì. Le formule già possedute non vengono aggiunte alla ripresa.
8. **Desktop e mobile**. Parziale. Prove DOM alle due larghezze sui pannelli del Bardo, nessun controllo visivo manuale.
9. **Doppia applicazione**. Sì, singola azione di Stamina, una sola copia efficace e un solo posto in più per rango.
10. **Corrispondenza fra report e codice**. Sì, elenco per causa, conteggi e limiti dichiarati.
11. **Regola dal manuale**. Parziale. Letti i JSON e verificati i dubbi nei manuali. Per Colpo Agile il requisito mancante nel JSON è confermato da AoN. Non tutte le pagine delle fonti editoriali sono disponibili.
12. **Advisor**. Non applicabile, strumento assente.
13. **Estensione ad altri oggetti**. Nessuna nuova regola specifica oltre ai casi del brief. I lettori comuni coprono le fonti della stessa categoria.
14. **Test di tutta l'area**. Parziale. Ricerca per slug e nomi, 58 file mirati e prove di banco selezionate. Il giro intero resta al coordinatore.
15. **Percorsi del dato**. Sì nei moduli elencati sopra, inclusi piano, pannello, ricalcolo e stampa.
16. **Collisioni e doppioni**. Provate azioni, traduzioni e selezioni ripetute. Verificate l’unicità della Dedizione efficace e la segnalazione della copia manuale in eccesso per gli archetipi di classe e il Truffatore Mistico.

## Correttivo 2

Su `claude/bug-banco-4`, punta iniziale b29e8f39d. Le righe abbinate descrivono una sola correzione per due rilievi.

### Test visti rossi prima del fix

- **C1 / R1** Corretto. `classArchetypeDedication.test.ts` › preserves the occupied class slot, tre casi. Avenger, Bloodrager e Warrior of Legend spostano la scelta con le risposte nel posto della Dedizione manuale. Provati ricalcolo diretto, migrazione, apertura, seconda apertura e 4→2→4. Se manca un posto compatibile restano le due scelte e la concessione, con la copia manuale da sostituire. Senza copia successiva resta la sostituzione esplicita.
- **C2** Corretto. Stesso file › Bloodrager inherits the earliest later training. «You become trained in Arcana if you chose arcane cantrips». Al 2° si leggono le risposte del 4° prima di quelle del 6°.
- **R8** Corretto. Stesso file › grants Witch’s Charge before a later manual copy. «You gain the Witch's Charge feat». Il test precedente imponeva solo la copia manuale al 6°. R8 richiede invece l'effetto già dal 2° al 5° e la segnalazione al 6°. Una sola fonte efficace anche dopo la riapertura. 93 test verdi.
- **C3 / R11** Corretto. `featPlanChoices.banco.test.ts` › Fourberie trasforma il mazzo. «When you enter this stance, choose whether to treat playing cards in your possession as daggers or darts». Verificati entrambi i Colpi, le rune e l'uscita dalla posizione. In Armi si sceglie a ogni ingresso. Fra più mazzi disponibili si preferisce il primo con rune, altrimenti il primo.
- **C4** Corretto. `battleFormView.test.ts` e `printSheet.banco.test.ts` › Pietrificato. «AC 9, Hardness 8». Anche in forma la CA vale 9. In stampa base 10, condizione −1 e gli altri contributi azzerati.
- **C5 / R10** Corretto. `sheetStats.banco.test.ts` › Psichico ignora la chiave del vecchio racket. «The attribute you used to qualify for the archetype». Provati entrambi i versi Int/Car. La ricostruzione al livello della scelta usa la chiave ammessa dal racket.
- **C6** Corretto. `printSheet.banco.test.ts` › Physical Training. «Increase your proficiency rank in Acrobatics and Athletics from expert to master». Il grado fisso allo stesso livello non anticipa l'aumento, come per Legendary Tattoo Artist. Confrontati 8° e 9°.
- **C7 / R2** Corretto. `printSheet.banco.test.ts` › Shake it Off. Costo, descrizione e fonte del Barbaro in entrambe le lingue, distinti dalla reazione del Worm Caller. Solo Steel Your Resolve ed Encouraging Words sono sostituiti dall'azione di catalogo con ID esplicito. Confronto delle fixture sotto.
- **C8 / R3** Corretto. `printSheet.banco.test.ts` › bombe. «You become trained in alchemical bombs». Provato `getWeaponAttackBonus` sul Fuoco dell'Alchimista e sulla Fiala d'Acido inferiori, Mago al 2° con e senza Dedizione, differenza +4.
- **R4** Corretto. `featPlanChoices.banco.test.ts` › risposta pesante. «If you were trained in both, you become trained in heavy armor». Rimossa la prima copia, la risposta resta ma non dà il grado. Verificata anche la variazione di 9 alla CA in armatura completa al 7° e il ripristino.
- **R5** Corretto. `sheetStats.banco.test.ts` › Deep Lore riserva la scelta dedicata. «Add one spell to your repertoire of each spell rank you can cast». Provati entrambi gli ordini di inserimento, il limite nel selettore generale e la rimozione del talento.
- **R6** Corretto. `featPlanChoices.banco.test.ts` › una concessione di musa incompatibile. «You gain a 1st-level feat that requires that muse». Dopo la riapertura la scelta si può correggere ma Hymn of Healing non è tra i talenti efficaci né tra gli incantesimi focalizzati.
- **R7** Corretto. Stesso file › Bardic Lore al 4°. La copia futura non impedisce la concessione al 2°. Provati discesa e ritorno al 4°, con avviso di doppione sulla copia manuale.
- **R9** Corretto. Stesso file › recupera le formule. «Formulas for four common 1st-level alchemical items». Sostituzione diretta e rimozione/riacquisto tramite Dedizione recuperano le scelte. Il cambio di livello da solo non inserisce formule.
- **R12** Corretto. `featPlanChoices.banco.test.ts` › il dirge del Truffatore. «Four common occult cantrips of your choice» e «You can prepare two cantrips each day from your dirge». Provati quattro noti, quinto rifiutato, due preparati, terzo rifiutato, cambio, riapertura e stampa distinta.
- **R13** Corretto. `LevelSidebar.pending.dom.test.tsx` mostra insieme nome e avviso in IT ed EN, con la riga ancora da completare.
- **R14** Corretto. `classArchetypeDedication.test.ts` › QFA-06. Verificate tutte le pendenze delle due Dedizioni, restano solo la scuola del Mago al 1° e la copia da sostituire al 10°.
- **R15** Corretto. `featPlanChoices.banco.test.ts` › riserva la sostituzione di Arcano. «If you were already trained in Arcana, you instead become trained in a skill of your choice». Provata con `prepareStoredCharacter` la vecchia risposta Acrobazia solo posizionale.
- **R16** Corretto. Stesso file › cambiare musa elimina anche la risposta dipendente. Chiavi semplici, prefissate e indicizzate, con seconda apertura.
- **R17** Corretto. `printSheet.banco.test.ts` › azarketi-weapon-familiarity. «You are trained with … tridents». La stampa risolve il nome dal catalogo in entrambe le lingue, Tridente e Trident.
- **R18** Corretto. `comandi.cert.test.ts` › verifica nel DOM i tratti di Esibizione Versatile. L9 confronta i tratti letti nelle schede aperte per le otto azioni e le varianti. La prova negativa toglie Paura da Demoralizzare. Tolto temporaneamente anche l'intero blocco dei tratti da `SkillActionsModal.tsx`, due errori reali su Create a Diversion (Mental) e Creare un Diversivo (Mentale). Ripristinato il blocco, 27 prove verdi, comprese entrambe le lingue.

### Commenti e confronto delle azioni

- **C9** Corretto il commento di `FEAT_SUPPLEMENT_PREREQUISITES` per Nimble Strike. Verifica diretta sulla tabella, nessuna modifica eseguibile.
- **C10** Corretta la descrizione di `invalidDuplicate` per la copia in eccesso. Riscontro sul comportamento delle prove di duplicazione. Come per C9, nessun test rosso per il solo testo di un commento.

Confrontati conteggio e ID ordinati di `getCharacterActions` in inglese su 359 fixture QA, con gli stessi personaggi preparati dal motore corrente. La funzione precedente alla PR (`ef7f7e60a`) dava 22.013 righe. Alla punta iniziale (`b29e8f39d`) 22.012, mancava solo `feat-reactive-strike` in `Q60-guerriero-spadaccino-estro-L12.json`. Con la correzione 22.013, stessi ID per 359/359. Le prove mirate coprono inoltre Stamina e l'omonimia con Worm Caller. I due moduli temporanei per il confronto sono stati rimossi.

### File e comportamento

- `classArchetypeDedication`, `featSelection`, `featActions` e `alchemicalCraftingFormulas` gestiscono concessioni, spostamento delle scelte e recupero delle formule. `featPlanChoices`, `featSlotUsage`, `pf2e-loader` e `characterRecalculator` collegano le scelte agli effetti. `levelSections` e `LevelSidebar` distinguono risposta salvata e completamento.
- `featProficiencies`, `featSkillEffects`, `skillActions`, `weaponFamiliarity`, `battleFormView` e `printSheet` leggono competenze e CA. `characterActions` risolve le due azioni di Stamina per ID. `WeaponsPanel`, `grantedUnarmedStrikes` e `strikeData` collegano posizione e Colpo.
- `dedicationSpellcasting` e `classKeyAbility` usano la stessa chiave. Spostate le tabelle statiche in `dedicationSpellcastingConfig` e `rogueRacketData`, mantenendo le esportazioni da `dedicationSpellcasting`, `rogueRacket` e `rogueEldritchTrickster` per evitare un ciclo di importazione.
- `deepLore`, `spellOffers`, `spellsPanelState`, `spellListData`, `SpellsPanel`, `printSpells`, `printSpellPage` e i dizionari EN/IT coprono i percorsi degli incantesimi. `comandi` e `scheda` raccolgono i tratti per L9. Aggiornata `docs/MAPPA-APP.md`.
- Anche `repeatableGrantedFeats.test.ts` aveva un'attesa incompatibile con la precedenza temporale. «You gain the … Alchemical Crafting … feat». L'originale verificava una sola voce salvata con Alchemical Scholar al 1° e la scelta manuale al 2°. Ora si verifica separatamente il caso di copia già acquisita (2° prima del 5°) e quello di copia futura (1° prima del 2°), con due voci salvate e una sola efficace nel secondo caso.

### Fonti

Le citazioni brevi sopra provengono dalle description Foundry. Riscontri nei manuali per Avenger, Bloodrager, Seneschal e Warrior of Legend in *War of Immortals*, pp. 58, 60, 62 e 66. Per Fourberie e Physical Training in *Pathfinder Society Guide*, pp. 118 e 52. Per Pietrificato, Muse Multiple, Deep Lore, Dedizione del Mago, Competenza nelle Armature e Artigianato Alchemico in *Player Core*, pp. 445, 101, 107, 223 e 252. Per Shake it Off e Dedizione dell'Alchimista in *Player Core 2*, pp. 78 e 175. Per la Dedizione dello Psichico in *Dark Archive Remastered*, p. 48. Per la Dedizione del Necromante in *Impossible Magic*, p. 89.

### Checklist del correttivo 2

1. **Test rosso prima del fix**. Sì per i difetti funzionali. C9 e C10 sono commenti. I controlli integrativi su pannello, selettore e destinazione incompatibile sono stati aggiunti dopo le regressioni iniziali.
2. **EN e IT**. Sì, chiavi parallele per la preparazione e prove nelle due lingue per i doppioni, i tratti e la stampa delle armi.
3. **Nomi italiani**. Sì per le righe verificate. Nome dell'arma risolto dal catalogo.
4. **Slug e ID**. Sì per i percorsi a identificatori misti delle Dedizioni e di Fourberie, compreso l'apostrofo. Nessuna matrice esaustiva delle due forme per tutte le voci.
5. **Livello**. Sì, discesa, risalita e seconda apertura nelle prove delle concessioni.
6. **Situazionali**. Non applicabile. La posizione di Fourberie si comanda da Armi.
7. **Inventario**. Sì, controllo delle rune nel profilo derivato e del mazzo originale.
8. **Desktop e mobile**. Parziale, verificati i pannelli condivisi nel codice e il DOM in ambiente di test. Da verificare le dimensioni in browser.
9. **Doppia applicazione**. Sì, controllati `getEffectiveFeats`, concessioni delle Dedizioni, righe del repertorio, azioni Stamina e incantesimi focalizzati.
10. **Riscontro del report**. Sì, riscontri per ID dei rilievi, percorsi e risultati delle esecuzioni.
11. **Regole**. Sì, fonti ed estratti sopra. Per l'ordine di precedenza vale la decisione esplicita del brief.
12. **Advisor**. Non applicabile, non disponibile in questa sessione.
13. **Estensioni**. Physical Training e Legendary Tattoo Artist per la stessa regola di grado fisso. Per le bombe, competenza della Dedizione sul gruppo alchemico provata con Fuoco dell'Alchimista e Fiala d'Acido.
14. **Test dell'area**. Ricerca degli identificatori e dei lettori nei test. Esplicitate le due aspettative superate su Witch's Charge e Alchemical Scholar.
15. **Lettori**. Seguiti piano, apertura, ricalcolo, pannello, Colpo, elenco azioni, conteggio del repertorio, stampa e guardia DOM. Dettagli per file sopra.
16. **Collisioni**. Sì, omonimia delle azioni, doppioni della Dedizione, chiavi delle sottoscelte e ordine delle concessioni.

### Da ricontrollare nel browser e non verificato

A 1440 e 375 px controllare posizione e mazzo in Armi, libro e preparazione del Necromante, avviso e nome del doppione nel piano, tratti delle azioni e anteprima di stampa. Nessun CSS toccato. Nessuna prova manuale nel browser, nessun banco completo L9. Le due prove globali L9 sono escluse dal filtro mirato. Suite completa, build e `tsc -b` restano alla CI. `check:delegato` non eseguito perché impone tre fork anche senza audit, contro i due massimi prescritti. Nessun commit, push o cambio di branch.

### Comandi eseguiti

Esecuzioni in serie con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` per Vitest. I conteggi delle corse si sovrappongono.

- `node node_modules/vitest/vitest.mjs run` sui test del correttivo e adiacenti, 26 file con 4.326 verdi e 32 saltati nelle fixture, inclusi i 165 di `src/certificazione/eccezioni.test.ts`. Individuati e risolti i cicli di importazione introdotti durante lo sviluppo.
- Altri 47 file collegati, 1.337 verdi e una vecchia attesa su Alchemical Scholar. Dopo la separazione dei due ordini, tutte e 14 le prove di `repeatableGrantedFeats.test.ts` sono verdi. Il controllo collegato `ruleFields.audit.test.ts` rientra in `test:guardie`.
- Dopo le ultime modifiche, 374 verdi in 12 file. Inclusi 95 test delle Dedizioni di classe, 30 del pannello Incantesimi, 10 della barra desktop, le regressioni del banco e i 9 controlli di `featLevelReaders.audit.test.ts`. Nel caso senza un posto di classe libero restano entrambe le scelte, con la copia manuale segnalata al 4° quando Archetipo Gratuito è attivo. Nel DOM, selezionati due trucchetti e sostituito il primo, rimangono quattro nel libro e due righe di lancio.
- ESLint sui 47 file TypeScript e TSX, zero errori e tre avvisi `no-explicit-any` preesistenti in `pf2e-loader.ts` alle righe 504, 681 e 777. Diagnostica sintattica e semantica mirata tramite API TypeScript sui 47 file, con dichiarazioni del progetto e tipi di `Array.at`, senza errori. `git diff --check` verde.
- `npm run test:guardie`, prima esecuzione con un solo errore nel registro dei lettori di livello. Sostituite le due letture con `getFeatsInPlay` al livello pertinente, senza cambiare la guardia. Per il controllo preliminare dei processi, la sandbox ha negato `Get-CimInstance` e la richiesta di elevazione non è andata a buon fine. Prima di entrambe le corse `Get-Process` mostrava solo un Node del 13 dicembre con CPU cumulativa di 0,25 s.
- `npm run test:guardie`, esecuzione finale verde in 632 s. Principale 96 file con 6.048 verdi e 32 saltati, audit 14 file con 195 verdi e 3 saltati, isolati 3 file con 14 verdi. Totale 6.257 verdi e 35 saltati. Rigenerazione dei dati e indice creature invariati.
- `vitest run --config vitest.cert.config.ts src/certificazione/strati/comandi.cert.test.ts` con filtro `L9 regressioni|verifica nel DOM|usa i dadi finti|apre il Comandante|ripristina i valori effettivi`, ripetuto a fine lavoro. 27 verdi su 27 selezionati, due scenari globali esclusi.

### Esito del correttivo 2

Fatto su `claude/bug-banco-4`, HEAD invariato a `b29e8f39d`. Nessuna decisione richiesta. Dieci rilievi Claude e diciotto Codex, cinque coppie coincidenti, ventitré interventi distinti. Nessun rilievo rinviato.

ESITO: rilievi chiusi 28 su 28, limiti dichiarati 0, guardie verdi sì

## Correttivo 3

- **R19**. La ricerca del conflitto esclude le scelte personalizzate. Il trasferimento usa il contrassegno della destinazione. In `classArchetypeDedication.test.ts` i due casi R19 erano rossi, ora la rimozione di ogni slot elimina solo la sua scelta.
- **R1**. «You must select … Avenger Dedication … as your 2nd-level class feat» (*War of Immortals*, p. 58). Il ricalcolo sospende la scelta senza posto e le sue concessioni tramite `grantsLeavingWith`, con motivo in Talenti e ripristino al cambio di racket. Rosso poi verde il caso R1 nello stesso file, riapertura 4→2→4. Con `customSlotRemoval.test.ts` sono passati 107 test.
- **R9**. «You immediately add the formulas for four common 1st-level alchemical items» (*Player Core*, p. 252). Svuota e rimozione dello slot personalizzato usano la riconciliazione di Rimuovi. Il modale passa anche le risposte precedenti alla scheda. Entrambi i riacquisti in `alchemicalCraftingFormulas.test.ts` sono passati da quattro risposte vuote alle quattro originali, senza doppioni.
- **R5**. «Add one spell to your repertoire of each spell rank you can cast» (*Player Core*, p. 107). Menu di Soothe, aggiunta manuale e selettore condividono il conteggio dei posti di Deep Lore. Rossi poi verdi il DOM in `SpellsPanel.offerte.dom.test.tsx` e i due ordini in `sheetStats.banco.test.ts`, con controllo del totale in stampa.
- **R22**. Per la stessa regola contano solo i potenziamenti appresi ancora visibili. Rimuovere esplicitamente la base elimina le versioni dipendenti. Anche con un vecchio salvataggio orfano il selettore riempie la riga libera. In `sheetStats.banco.test.ts` il totale stampato dopo la sostituzione è passato da 3 a 4.
- **R20**. In `printSheet.banco.test.ts` le quattro Dedizioni erano tutte non addestrate in anteprima. Ora il Ladro al 2° vede Medicina esperta e Arcano, Atletica o Occultismo addestrati. Resta selezionabile il grado precedente per Physical Training e Legendary Tattoo Artist.
- **R21**. «You can wield a playing card in all ways as the chosen weapon until the stance ends» (*Pathfinder Society Guide*, p. 118) e «hold nothing else in your hands» (*Player Core*, p. 141). Stessa impugnatura temporanea per Colpi, mani libere, fonti di Parata e arma preferita. In `parryEffect.test.ts` con stocco e pugnale o dardo, CA 22→22→22 prima, 22→20→22 dopo. Mazzo invariato.
- **R12**. «You can prepare two cantrips each day from your dirge» (*Impossible Magic*, p. 89). Multitalented concede «a 2nd-level multiclass dedication feat» (*Player Core*, p. 65). Libro e preparazione seguono la fonte in `recalcSpells`. In `SpellsPanel.offerte.dom.test.tsx` i selettori sparivano, ora restano due. Verificati cambio della prima scelta nella voce secondaria, stampa dei due preparati e del libro di quattro, rimozione del Mago e ritorno alla voce principale.

### Criterio di R20

Per l'ordine consentito da *Player Core*, p. 29, la scheda applica di norma prima il talento. «You become an expert in Medicine» (*Player Core 2*, p. 208) dà già il massimo acquistabile al 2°, quindi il menu esclude un aumento inutile. «You become trained in Arcana» (*Player Core*, p. 223), «You become trained in Athletics» (*Player Core 2*, p. 176) e «You become trained in Occultism» (*Impossible Magic*, p. 89) permettono di passare a esperto.

L'anteprima rinvia soltanto un grado fisso di talento pari a maestro o leggendario con il grado immediatamente precedente richiesto nella stessa abilità. Così l'aumento può soddisfare il prerequisito al livello del talento. Physical Training richiede esperto nelle due abilità e le porta «from expert to master» (*Pathfinder Society Guide*, p. 52). Legendary Tattoo Artist richiede maestro in Artigianato e dice «You become legendary in Crafting» (*Treasure Vault Remastered*, p. 118). Restano invariati le progressioni e il ricalcolo finale.

Altri lettori controllati: piano e stampa dei livelli, Talenti, ricalcolo, `getEffectiveFeats`, rimozione degli slot, i due chiamanti di `CustomSlotsModal`, browser degli incantesimi, righe e stampa del repertorio, menu degli aumenti, predicati delle mani, fonti di Parata, elenco dei Colpi e arma preferita.

### Test visti rossi prima del fix

I nomi dei nuovi test iniziano con l'ID del rilievo. In `classArchetypeDedication.test.ts` sono falliti entrambi gli spostamenti di R19 e la sospensione di R1. Per verificare la propagazione ai figli, R1 usa una concessione sintetica di Robustezza collegata a Mobilità. Una prova aggiuntiva con slot personalizzato al 2° ha mostrato che il piano poteva assegnarlo alla voce sospesa. Ora `occupiesFeatSlot` la lascia in una riga inattiva, con avviso in italiano e rimozione separata del talento personalizzato.

In `alchemicalCraftingFormulas.test.ts` sono fallite le due rimozioni R9. In `sheetStats.banco.test.ts` sono falliti R5 in entrambi gli ordini e R22 con la base rimossa. In `SpellsPanel.offerte.dom.test.tsx` sono falliti il selettore R5 e le preparazioni R12. Per R5 e R22 ho prima corretto la scheda di prova che mancava degli slot di lancio, poi verificato il rosso sul difetto effettivo. In `printSheet.banco.test.ts` sono fallite le quattro Dedizioni R20. In `parryEffect.test.ts` sono fallite le due CA R21. Nessuna aspettativa preesistente cambiata.

### Checklist del correttivo 3

1. **Rosso iniziale**. Sì per ciascuno degli otto rilievi, dettagli sopra.
2. **EN e IT**. Sì, motivo dell'inattività nei due dizionari e controllo della riga italiana nel piano.
3. **Nomi italiani**. Sì, i selettori condivisi usano le traduzioni esistenti.
4. **Slug e ID**. Sì, entrambe le forme per le quattro Dedizioni dell'anteprima e per Fourberie, compreso l'apostrofo nello slug.
5. **Livello**. Sì, riapertura 4→2→4, uscita dal racket e ripristino della scelta.
6. **Situazionali**. Nessuna nuova spunta. La posizione in Armi determina l'impugnatura.
7. **Inventario**. Sì, il profilo temporaneo di `wieldedWeapons.ts` lascia intatto il mazzo.
8. **Desktop e mobile**. Parziale. Pannello condiviso provato nel DOM, nessuna misura in browser.
9. **Doppia applicazione**. Sì, una sola Dedizione efficace, contabilità comune di Deep Lore, una mano per la carta.
10. **Riscontro del report**. Sì, verifica delle modifiche, dei test e dei relativi conteggi.
11. **Regole**. Sì, fonti e criteri sopra. Il conflitto di slot segue la decisione D2 della scheda.
12. **Advisor**. Nessuna consultazione, strumento non disponibile.
13. **Estensioni**. Nessuna oltre i casi dei rilievi. Per R20 vedi i sei talenti motivati sopra.
14. **Test dell'area**. Sì, prove sui percorsi interessati e sui lettori condivisi. Nessuna suite completa locale.
15. **Lettori**. Elenco sopra. Aggiornati i percorsi in `docs/MAPPA-APP.md`.
16. **Collisioni**. Sì, provati slot ordinario e personalizzato, preparazioni delle due fonti di magia e posti condivisi da incantesimi e potenziamenti.

### Verifiche e limiti del correttivo 3

- Esecuzioni in serie con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Primo giro integrato, 38 file con 4.573 verdi e 32 saltati. Dopo l'adeguamento di `occupiesFeatSlot`, 13 file con 3.993 verdi e 32 saltati nelle fixture QA, compresi tutti i test modificati, i 98 delle Dedizioni di classe e i 165 di `eccezioni.test.ts`. I conteggi si sovrappongono.
- ESLint e diagnostica sintattica e semantica mirata tramite API TypeScript sui 29 file TS e TSX, zero errori dopo aver corretto l'accesso a `wielded` nel test di Parata. Nessun CSS modificato.
- La sandbox ha negato `Get-CimInstance` e la richiesta di autorizzazione è fallita. Prima delle guardie `Get-Process` mostrava solo il processo Node del 13 dicembre con CPU cumulativa di 0,25 s.
- Nessun browser, suite completa, build o `tsc -b` locale. Omesso `check:delegato` perché lo script imposta tre fork, oltre il limite di due del brief. Nessun commit, push, stash, reset o cambio di branch.
- Candidato strumento: confrontare automaticamente il numero di righe libere nel pannello, i ranghi offerti dai due selettori e il conteggio in stampa dopo ogni aggiunta e rimozione.
- `npm run test:guardie` verde in 638 s. Fase principale con 96 file, 6.048 verdi e 32 saltati. Audit con 14 file, 195 verdi e 3 saltati. Isolati con 3 file e 14 verdi. Totale di 6.257 verdi e 35 saltati. `git diff --check` pulito.

### Esito del correttivo 3

Otto rilievi corretti nel worktree `claude/bug-banco-4`, punta invariata a `32eb71594`. Il nuovo modulo `src/utils/wieldedWeapons.ts` è nel worktree e va incluso nel commit del coordinatore.

ESITO: rilievi chiusi 8 su 8, guardie verdi sì

## Correttivo 4

- **R12** chiuso. In `spellcastingInitializer.ts` la presenza di voci di archetipo conserva il blocco anche col Mago vuoto. «You can prepare two cantrips each day from your dirge» (*Impossible Magic*, p. 89) e «You gain a 2nd-level multiclass dedication feat» (*Player Core*, p. 65). Verificati quattro trucchetti e due preparazioni dopo due riaperture con `prepareStoredCharacter` (migrazione e ricalcolo), cambio di preparazione, stampa e ritorno alla voce principale.
- **R23 con R20** chiuso. L’anteprima di `featSkillEffects.ts` lascia selezionabile il grado che serve per qualificarsi. I sette casi nella stessa tabella di `printSheet.banco.test.ts` controllano grado iniziale, offerta del menu e risultato sulla scheda con slug e ID Foundry.
- **R24** chiuso. «Add two additional cantrips from your spell list to your repertoire» (*Player Core*, p. 101) amplia il repertorio del Bardo da cinque a sette. «You can prepare two additional cantrips each day» riguarda le preparazioni della fonte preparata. In `spellListData.ts` il limite del libro è indipendente dalle preparazioni. Il Necromante secondario resta a quattro noti e due preparati in pannello, selettore e stampa.
- **R26** chiuso. «Gaining a dirge with four common occult cantrips of your choice» (*Impossible Magic*, p. 89). In `spellsPanelState.ts` la rimozione risolve sempre gli identificatori. Il pulsante di Detect Magic libera un posto con ID o `detect-magic`, prima e dopo la prima preparazione, mantenendo l’altra scelta.
- **R25** chiuso. «Add one spell to your repertoire of each spell rank you can cast» (*Player Core*, p. 107). La sostituzione esplicita nel piano elimina i potenziamenti della vecchia base in `featurePlanChoices.ts`. Per i vecchi salvataggi `repertoireView` limita le versioni attive ai posti disponibili, senza scrivere sul personaggio. Dopo Soothe → Fear → riempimento del rango 2 → Soothe, pannello e stampa mostrano quattro su quattro.

### Criterio di R23 con R20

*Player Core*, p. 29 consente di ordinare i passaggi del livello per soddisfare i prerequisiti. Nel menu il talento viene prima dell’aumento, salvo quando occorre lasciare disponibile il grado precedente richiesto nella stessa abilità. La verifica avviene al livello della scelta, prima di spendere l’aumento. Il ricalcolo finale resta invariato.

| Talento e fonte | Frase della description | Anteprima del Ladro |
| --- | --- | --- |
| Medic Dedication, *Player Core 2*, p. 208 | «You become an expert in Medicine» | Esperto. Battle Medicine richiede a sua volta «trained in Medicine» (*Player Core*, p. 253). Il menu considera quell’addestramento già richiesto anche nella prova R20 con la sola Dedizione. |
| Wizard Dedication, *Player Core*, p. 223 | «You become trained in Arcana» | Addestrato, può passare a esperto. |
| Barbarian Dedication, *Player Core 2*, p. 176 | «You become trained in Athletics» | Addestrato, può passare a esperto. |
| Wrestler Dedication, *Player Core 2*, p. 222 | «You become an expert in Athletics» | Con il solo prerequisito «trained in Athletics», il Ladro senza addestramento vede Atletica disponibile. Se era già addestrato vede esperto. La scheda arriva a esperto in entrambi i casi. |
| Physical Training, *Pathfinder Society Guide*, p. 52 | «from expert to master» | Resta selezionabile l’aumento da addestrato a esperto all’8°. |
| Legendary Tattoo Artist, *Treasure Vault Remastered*, p. 118 | «You become legendary in Crafting» | Rimane visibile il grado maestro al 15°, come nella verifica precedente. |

### Test visti rossi prima del fix

- `SpellsPanel.offerte.dom.test.tsx` › R12, alla prima riapertura il libro era vuoto e mancava l’array di preparazioni.
- `printSheet.banco.test.ts` › R23/R20, con Wrestler e Atletica inizialmente non addestrata il menu mostrava esperto. Gli altri sei casi erano già verdi.
- `SpellsPanel.offerte.dom.test.tsx` › R24, il libro arrivava a sei e le preparazioni a quattro.
- `SpellsPanel.offerte.dom.test.tsx` › R25, cinque righe su quattro in DOM e stampa, sia col cambio del piano sia con un vecchio salvataggio. La versione di rango 2 restava nella scelta sostituita.
- `SpellsPanel.offerte.dom.test.tsx` › R26, lo slug restava nel libro senza preparazioni. Le altre tre combinazioni erano già verdi.

Altri lettori controllati: `prepareStoredCharacter`, `migrateCharacter`, `recalcSpells`, `getSkillProficienciesBeforeIncrease`, `getIncreasableSkills`, `DirgeControls`, `getArchetypeEntryView`, `spellOffers`, `fullDeepLoreRanks`, `applyDeepLoreEffects`, `SpellsPanel`, `SpellRow`, `getSpontaneousHeightenedSpells` e `printSpells`. Per i vecchi dati, hanno precedenza le basi già note al rango di destinazione e poi i potenziamenti in ordine di repertorio. La vista filtrata serve a righe, badge e conteggi. Le scelte salvate restano disponibili al ritorno del posto.

### Checklist del correttivo 4

1. **Rosso iniziale**. Sì per ciascuno dei cinque rilievi. Le prove preesistenti mantengono le stesse aspettative.
2. **EN e IT**. Nessun testo nuovo.
3. **Nomi italiani**. Nessun cambio a etichette o traduzioni. Il DOM dei test usa la lingua inglese.
4. **Slug e ID**. Sì per Dedizioni e altri talenti nella tabella R23, Cantrip Expansion e rimozione di Detect Magic.
5. **Livello**. Sì, 18 → 17 → 18 conserva il potenziamento e le scelte di Deep Lore.
6. **Situazionali**. Non applicabile.
7. **Inventario**. Non applicabile.
8. **Desktop e mobile**. Pannello comune provato nel DOM. Nessun intervento di layout, nessuna misura in browser.
9. **Doppia applicazione**. Sì, Cantrip Expansion vale una volta. R25 verifica separatamente il posto aggiunto da Deep Lore e quello usato da Soothe.
10. **Riscontro del report**. Sì, controllati il diff e gli esiti di Vitest.
11. **Regole**. Fonti e frasi sopra. Nessun effetto dipendente da durata, tiri o gradi di successo.
12. **Advisor**. Nessuna consultazione, strumento non disponibile.
13. **Estensioni**. Nessun altro talento aggiunto. I casi a confronto sono nella tabella.
14. **Test dell’area**. Sì, compresi i lettori di `spellListData.ts`, che non ha un file di test omonimo.
15. **Lettori**. Elencati sopra. Provati piano, selettore, pannello e stampa.
16. **Collisioni**. Sì, due fonti con repertori separati e uno stesso rango condiviso tra basi, scelta dedicata e potenziamenti.

### Verifiche e limiti del correttivo 4

- Branch `claude/bug-banco-4`, punta `fdfdc134a`. Nessun commit, push, stash, reset o cambio di branch.
- Vitest in serie con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Giro integrato di 56 file in 88,41 s, 5.105 verdi e 32 saltati nelle fixture QA. Inclusi i 165 di `eccezioni.test.ts`, i 98 di `classArchetypeDedication.test.ts` e i 39 del pannello.
- ESLint sui nove file TS/TSX senza segnalazioni. Diagnostica sintattica e semantica mirata tramite API TypeScript senza errori dopo la correzione del tipo di `skillIncreases` nella tabella di prova.
- La sandbox ha negato `Get-CimInstance` e la richiesta di autorizzazione non è andata a buon fine. Prima delle guardie `Get-Process` mostrava il solo Node del 13 dicembre, con 0,25 s di CPU cumulativa.
- Nessun browser, suite completa, build o `tsc -b` in locale. Non eseguito `check:delegato` perché imposta tre fork, oltre il limite di due del brief.
- Nessuna decisione richiesta. Candidato strumento: estendere il confronto tra pannello e stampa con cicli di salvataggio, sostituzione di una base e ripristino a rango pieno.
- Limite di R25 per chi legge i dati grezzi. `src/certificazione/strati/scheda.ts` usa direttamente `getSpontaneousHeightenedSpells` con il personaggio salvato. La vista che limita i potenziamenti dei vecchi salvataggi si applica al pannello, ai selettori e alla stampa. Non ho modificato il banco né provato questo caso sugli strati completi.
- `npm run test:guardie` verde in 627 s con due fork. Principale in 373 s con 96 file, 6.048 verdi e 32 saltati. Audit in 184 s con 14 file, 195 verdi e 3 saltati. Isolati in 70 s con 3 file e 14 verdi. Totale di 6.257 verdi e 35 saltati. `git diff --check` pulito.

ESITO: rilievi chiusi 5 su 5, guardie verdi sì

## Correttivo 5

### R23 · Ordine degli aumenti

*Player Core*, p. 29 consente di ordinare i passaggi dello stesso livello per soddisfare i prerequisiti. Se un’abilità arriva all’aumento senza addestramento, l’aumento può soddisfare «trained in X» per tutti i talenti presi a quel livello, compresi quelli richiesti da altri talenti. Se era già addestrata, l’aumento non serve per quel requisito e il menu considera prima il grado concesso. Un talento richiesto che non risulta preso in quel livello non può usare quell’aumento. Resta così invariata anche la prova con la sola Dedizione.

In `src/utils/featSkillEffects.ts` l’anteprima usa i gradi raggiunti nella progressione e il livello di acquisizione delle voci attive. Il Ladro può quindi addestrarsi in Medicina al 2°, prendere Battle Medicine («trained in Medicine», prerequisito, *Player Core*, p. 253) e poi Medic Dedication («You become an expert in Medicine», *Player Core 2*, p. 208). Se era già addestrato, il menu mostra esperto e non offre l’aumento. In entrambi i casi la scheda arriva a esperto.

### Test visti rossi prima del fix

- R23, `src/utils/printSheet.banco.test.ts` › R23/R20, Medic Dedication e Battle Medicine al 2° senza addestramento iniziale. Ricevuto `expert` al posto di `untrained`. Gli altri otto casi erano verdi, incluso il nuovo controllo con addestramento iniziale. Dopo la correzione sono verdi i 91 test di `printSheet.banco`, `featSkillEffects` e `skillIncreaseOrder`.
- R27, `src/components/desktop/SpellsPanel.offerte.dom.test.tsx` › ritorno di Soothe. Il pannello sostituiva Noise Blast con Soothe e anche la stampa riportava l’ID sbagliato, pur contando quattro incantesimi su quattro. Il caso inverso era già verde. Ho poi riprodotto lo stesso errore in entrambi i versi passando dal selettore ordinario dopo il salvataggio della nuova versione. La prima correzione considerava solo il ripristino dal piano.

### R27 · Precedenza dei potenziamenti

Deep Lore concede un posto per rango lanciabile («Add one spell to your repertoire of each spell rank you can cast», *Player Core*, p. 107). Soothe e Noise Blast ammettono entrambi «Heightened (+1)». La precedenza fra versioni salvate è una scelta di gestione dei vecchi salvataggi richiesta dal brief.

In `src/utils/deepLore.ts` il ricalcolo conserva l’ordine relativo dei potenziamenti in tre gruppi. Vengono prima le versioni con base già presente, poi quelle con base in arrivo dal piano e infine quelle ancora senza base. La priorità resta nell’ordine di `heightenedSpells`, senza cancellazioni o nuovi campi. Vale anche quando si impara una versione mentre un’altra è orfana. In `src/utils/spellListData.ts` la vista assegna i posti residui in quest’ordine, indipendentemente dal rango delle basi. Le basi concesse e quelle temporanee partecipano allo stesso controllo tramite `getRepertoireBaseIds`.

La prova confronta i quattro nomi nel pannello e i quattro ID in stampa al rango 3. Scambia i ruoli di Soothe e Noise Blast, verifica il ripristino dal piano e dal selettore, la riapertura con passaggio 18 → 17 → 18 e la riattivazione della versione in attesa quando si libera un posto.

Altri lettori controllati: `recalculateSkills`, `getSkillProficienciesBeforeIncrease`, `getIncreasableSkills`, `SkillIncreaseModal`, `featurePlanChoices`, `prepareCharacterUpdate`, `prepareStoredCharacter`, `fullDeepLoreRanks`, `getEmptySpellCount`, `getSpontaneousHeightenedSpells`, `SpellsPanel`, `SpellRow` e `printSpells`.

### Checklist del correttivo 5

1. **Rosso iniziale**. Sì per ciascun rilievo. I casi di controllo già verdi sono indicati sopra.
2. **EN e IT**. Non applicabile, nessuna nuova stringa.
3. **Nomi italiani**. Nessuna modifica delle etichette. Nomi nel DOM in inglese e ID in stampa.
4. **Slug e ID**. Sì, tutte le nove righe della tabella con entrambi i formati. Per Deep Lore resta la prova di `sheetStats.banco` con entrambi.
5. **Livello**. Sì, grado iniziale distinto dal risultato al 2° e passaggio 18 → 17 → 18 per Deep Lore.
6. **Situazionali**. Non applicabile.
7. **Inventario**. Non applicabile.
8. **Desktop e mobile**. Provata la logica del menu e il DOM del pannello condiviso. Nessun CSS o layout toccato.
9. **Doppia applicazione**. Sì, il grado finale resta esperto e ciascuna versione occupa un solo posto nella prova di pannello e stampa.
10. **Riscontro del report**. Sì, controllati il diff e i risultati di Vitest.
11. **Regole**. Fonti e frasi sopra. Nessun effetto su tiri, durata o gradi di successo.
12. **Advisor**. Nessuna consultazione, strumento non disponibile.
13. **Estensioni**. Nessun nuovo talento o incantesimo implementato.
14. **Test dell’area**. Sì, inclusi i lettori di `spellListData` e `deepLore`, privi di test omonimi.
15. **Lettori**. Elencati sopra. Il selettore ordinario è provato con il ricalcolo usato dalla scheda.
16. **Collisioni**. Sì, due versioni per un solo posto al rango 3 e ripristino quando si libera il secondo.

### Verifiche e limiti del correttivo 5

- Branch `claude/bug-banco-4`, punta `a569643f0`. Nessun commit, push, stash, reset o cambio di branch.
- Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta. Giro integrato di 109 file in 171,87 s, 7.340 test superati e 32 saltati nelle fixture QA. Verdi i 165 di `src/certificazione/eccezioni.test.ts`, i 41 del pannello e i 15 di `sheetStats.banco`, inclusi R5, R22 e R25.
- ESLint e diagnostica sintattica e semantica tramite API TypeScript puliti sui cinque file TS/TSX. Corretto il tipo della riga della tabella R23 con l’ottava colonna facoltativa.
- Prima delle guardie la sandbox ha negato `Get-CimInstance` e la richiesta di autorizzazione è fallita. `Get-Process` mostrava un solo Node del 13 dicembre con 0,25 s di CPU cumulativa.
- Nessun browser, suite completa, build o `tsc -b` in locale. `check:delegato` imposta tre fork in `scripts/check-delegato.mjs`, oltre il limite di due del brief, quindi non l’ho eseguito. Resta il limite dei lettori grezzi del banco indicato nel correttivo 4.
- Nessuna decisione richiesta. Candidato strumento: nei confronti pannello/stampa a rango pieno verificare sempre le identità dopo ogni modifica, anche quando il conteggio resta invariato.
- Se un vecchio file contiene già entrambe le basi e più versioni dei posti disponibili, senza alcuna traccia di quale base sia tornata, a parità di priorità vale l’ordine delle versioni salvate.
- `npm run test:guardie` verde in 624 s con due fork. Principale in 368 s (96 file, 6.048 superati e 32 saltati), audit in 186 s (14 file, 195 superati e 3 saltati), isolati in 70 s (3 file, 14 superati). Totale di 6.257 superati e 35 saltati. `git diff --check` pulito.

ESITO: rilievi chiusi 2 su 2, guardie verdi sì

## Correttivo 6

### R27 · Precedenza salvata dei potenziamenti

*Player Core*, p. 107 e description Foundry di Deep Lore, «Add one spell to your repertoire of each spell rank you can cast». Il Bardo ottiene un posto per rango lanciabile. Il criterio per risolvere la contesa nei vecchi salvataggi è una scelta dell’app. Sostituisce i tre gruppi di priorità del correttivo 5.

- Dopo le basi e la riserva per il piano, `repertoireView` assegna i posti ai potenziamenti con base disponibile nell’ordine salvato in `heightenedSpells`. Se il file contiene già entrambe le basi, vince la prima versione idonea. Nessun campo nuovo.
- Quando il giocatore riacquista una base mancante, `versionsAfterLearningBase` in `deepLore.ts` mette in coda le sue vecchie versioni senza cambiare l’ordine delle altre. La usano sia `featurePlanChoices.ts` sia `addBrowserSpellTo` in `spellsPanelState.ts`. Così la versione già attiva mantiene il posto e l’altra torna visibile quando se ne libera uno.
- `applyDeepLoreEffects` ricostruisce solo le basi attive in `knownSpells`. Al 17° la scelta resta in `spellbook.deepLore.extraSpells` e l’ordine dei potenziamenti rimane intatto. Al 18° la base torna senza simulare una nuova scelta. In `spellListData.ts` cambia solo il commento sulla provenienza dell’ordine.

Altri lettori controllati: `prepareCharacterUpdate`, `prepareStoredCharacter`, `migrateCharacter`, `initializeSpellcastingForClass`, `getRepertoireBaseIds`, `fullDeepLoreRanks`, `getEmptySpellCount`, `getSpontaneousHeightenedSpells`, `SpellsPanel`, `SpellRow`, `DeepLoreModal` e `getSpellPrintData`.

### Test visti rossi prima del fix

`src/components/desktop/SpellsPanel.offerte.dom.test.tsx` › «Deep Lore via piano» e «Deep Lore via selettore». Su `ca178e2be` entrambe le righe della matrice fallivano per R27. Con la ricostruzione parziale delle basi cambiava il vincitore. Dopo il selettore anche il ciclo 18 → 17 → 18 scambiava Soothe e Noise Blast in entrambi i versi, con quattro righe su quattro.

La matrice confronta coppie nome e ID nel DOM e in stampa dopo due ricalcoli, il ciclo di livello, l’apertura JSON con ricalcolo e il ciclo dopo l’apertura. L’ID nel pannello viene dalla modifica proposta dal pulsante di rimozione di ogni riga. I controlli di regressione riguardano il posto dedicato in entrambi gli ordini (R5), la rimozione dal pannello e il riempimento (R22), il cambio nel piano e il vecchio salvataggio con versione orfana (R25). Questi casi già chiusi non mostravano scambi sulla base. Ho uniformato nel confronto la lista assente e quella vuota, che `migrateCharacter` inizializza all’apertura.

### Checklist del correttivo 6

1. **Rosso iniziale**. Sì, entrambi i percorsi rossi per R27. R5, R22 e R25 sono controlli di regressione.
2. **EN e IT**. Non applicabile, nessuna stringa nuova.
3. **Nomi italiani**. Nessuna modifica alle traduzioni. La matrice usa i nomi inglesi e gli ID.
4. **Slug e ID**. Sì, rilevatore invariato e test di `sheetStats.banco` con entrambi i formati.
5. **Livello**. Sì, 18 → 17 → 18 anche dopo la riapertura.
6. **Situazionali**. Non applicabile.
7. **Inventario**. Non applicabile.
8. **Desktop e mobile**. Sì, provato il DOM di `SpellsPanel` condiviso. Nessun CSS o layout modificato.
9. **Doppia applicazione**. Sì, il quarto posto viene assegnato una volta e il selettore rifiuta la quinta base.
10. **Riscontro del report**. Sì, confrontati diff ed esiti.
11. **Regola**. Sì, fonte e motivazione sopra. Non cambiano tiri, durate o gradi di successo.
12. **Advisor**. Non applicabile, strumento non disponibile. Nessuna consultazione.
13. **Estensioni**. Nessuna.
14. **Test dell’area**. Sì, inclusi i lettori di `deepLore` e `spellListData`, che non hanno file di test omonimi.
15. **Lettori**. Sì, elencati sopra.
16. **Collisioni**. Sì, verificati i due contendenti a ruoli invertiti e il ritorno di entrambi liberando un posto.

### Verifiche e limiti del correttivo 6

- Branch `claude/bug-banco-4`, punta `ca178e2be`. Nessun commit, push, stash, reset o cambio di branch.
- Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta. Dopo la normalizzazione della lista vuota, 95 file verdi in 119,03 s, 6.411 test superati e 32 saltati nelle fixture QA. Inclusi 39 test di `SpellsPanel.offerte.dom`, 17 di `spellsPanelState`, 15 di `sheetStats.banco` e 165 di `src/certificazione/eccezioni.test.ts`.
- ESLint e diagnostica sintattica e semantica tramite API TypeScript sui cinque file TS/TSX senza errori.
- La sandbox ha negato `Get-CimInstance` e la richiesta di autorizzazione è fallita. Prima delle guardie, due letture di `Get-Process` hanno mostrato solo il processo Node del 13 dicembre, fermo a 0,25 s di CPU.
- Nessun browser, suite completa, build o `tsc -b` in locale. `check:delegato` imposta tre fork in `scripts/check-delegato.mjs`, oltre il limite di due del brief. Resta il limite dei lettori grezzi del banco indicato nel correttivo 4.
- Nessun altro rilievo o decisione richiesta.
- `npm.cmd run test:guardie` verde in 632 s con due fork. Principale in 375 s (96 file, 6.048 superati e 32 saltati), audit in 189 s (14 file, 195 superati e 3 saltati), isolati in 69 s (3 file, 14 superati). Totale di 6.257 test superati e 35 saltati. `git diff --check` pulito.

ESITO: R27 chiuso sì, guardie verdi sì

## Correttivo 7

- **rogue-18**. L’app offriva correttamente dieci posti. *Player Core* p. 165, Ladro con 7 + Int e Furtività. *Impossible Magic* p. 89, Necromancer Dedication, «if you were already trained in Occultism, you instead become trained in a skill of your choice». Il banco riservava cinque abilità su sedici oltre a Furtività e Arcano sostitutivo. Il copione anticipa Società e libera l’aumento del 2° mantenendo esperto al 3°.
- **rogue-17**. La stampa era corretta. *Impossible Magic* p. 89, «gaining a dirge with four common occult cantrips of your choice» e «You can prepare two cantrips each day from your dirge». Il banco confronta entrambe le intestazioni del libro e dei preparati, 4/4 e 0/2.
- **bard-01**. L’app e il conteggio atteso erano corretti. *Player Core* p. 107, «Add one spell to your repertoire of each spell rank you can cast». Il banco lasciava vuoti i posti dedicati. Sessione e ripresa scelgono dalle caselle del piano e verificano il rango salvato. Al 18° si vedono 5/5 al primo rango e 4/4 dal secondo al nono. Per il limite segnalato nel correttivo 4, il confronto di pannello e stampa ora legge i potenziamenti visibili da `repertoireView`.
- **rogue-19**. L’app conservava Approximate nella voce dell’Oracolo. *Player Core 2* p. 180, «You gain a spell repertoire with two cantrips», e Multitalented, *Player Core* p. 65, «You gain a 2nd-level multiclass dedication feat». Dopo la seconda Dedizione il banco segue i due trucchetti per fonte e posizione. La rimozione simulata nella voce secondaria resta rilevabile.

### Scarti emersi dopo lo sblocco di rogue-18

Il primo giro di comandi ha premuto il pulsante di rimozione del libro del Necromante e atteso invano una finestra. Il conteggio era sceso a 3/4. `pulsanti` riconosce il comando immediato dal titolo localizzato `actions.removeSpell` e continua ad aprire il selettore di aggiunta. La rimozione stessa è coperta da R26 nel DOM del pannello.

Su rogue-19 il banco aveva ragione per i **96 comandi di tiro mancanti**. Dal 9° al 20° le due righe secondarie mostravano solo il nome e la rimozione. Oracle Dedication, *Player Core 2* p. 180, «You cast spells like an oracle and gain the Cast a Spell activity» e «Your key spellcasting attribute for oracle archetype spells is Charisma». Cleric Dedication, *Player Core* p. 217, «Your key spellcasting attribute for cleric archetype spells is Wisdom». `ArchetypeSpellEntry` ora apre la finestra dei dadi usando le statistiche della singola voce e il rango della riga. Approssimare e Megafono aprono la finestra senza tirare automaticamente o spendere risorse. L9 legge anche il rango nell’ID della voce secondaria.

### Test visti rossi prima del fix

- `sessione.cert.test.ts` › rogue-18, posti liberi al 1°. La prova prosegue fino a Società esperto al 3°.
- `numeri.cert.test.ts` › rogue-17, 0/2 confrontato con Known Spells 4/4.
- `sessione.cert.test.ts` › bard-01, 4 e otto volte 3 al 18°. Estesa la prova al ciclo 18 → 17 → 18, il primo confronto trattava le basi temporaneamente inattive come perse.
- `scheda.cert.test.ts` › Deep Lore, quattro righe lette invece di tre con un potenziamento sospeso.
- `sessione.cert.test.ts` › rogue-19, perdita apparente di `EqdSKqr8Qj5TUhMR`. Corretta anche la lettura del nome nel nuovo test da `PrintSpellRef.spell`.
- `comandi.cert.test.ts` › Necromante, un clic indesiderato sulla rimozione in entrambe le lingue.
- `scelte.cert.test.ts` › Deep Lore distingue due scelte al 9° rango. L8 cercava entrambe nel selettore ordinario e segnalava otto menu vuoti ai ranghi già pieni. Ora controlla anche l’offerta, il rango, la tradizione e la presenza nel repertorio delle scelte del piano.
- `SpellsPanel.offerte.dom.test.tsx` › apre i dadi dei trucchetti dell’Oracolo. Le due righe erano presenti ma il pulsante era assente. Prova con Carisma 18 e Saggezza 14, verifica ID, attacco e CD inviati alla finestra.
- `comandi.cert.test.ts` › il tiro di archetipo controlla il rango della voce secondaria. Per Paura al 3° il lettore ricavava `NaN` da `spell-rank-rows-a:oracle:3`.
- `RogueModal.scelte.dom.test.tsx` › QFA-06 e QLV-18. Le due liste attese omettevano il Necromante aggiunto nel lotto iniziale. Il Truffatore richiede «a multiclass archetype that has a basic, expert, and master spellcasting feat» e il Necromante ha i tre talenti e richiede Int +2 (*Impossible Magic*, p. 89). Entrambe le fixture soddisfano i requisiti. Il test ora seleziona e salva anche questa opzione, poi prosegue con le altre e la rimozione.

Altri lettori controllati: `getSkillTrainingOffer`, `featSkillEffects`, `skillIncreaseOrder`, `getFeaturePlanChoices`, `applyDeepLoreEffects`, `recalcSpells`, `spellListData`, `spellsPanelState`, `SpellsPanel`, `getSpellPrintData` e pagina 4. In `comandi.ts` la lettura dei potenziamenti in `compagniAttesi` riguarda le evocazioni della scheda e segue `sheetTabs`. La mappa dei lettori del repertorio è aggiornata in `docs/MAPPA-APP.md`.

### Checklist del correttivo 7

1. **Rosso iniziale**. Sì, riprodotte tutte e quattro le cause e gli scarti aggiuntivi sopra.
2. **EN e IT**. Comandi e scheda nelle due lingue. Nessuna stringa UI nuova.
3. **Nomi italiani**. Invariati. Il comando usa la chiave localizzata del pulsante.
4. **Slug e ID**. La sessione risolve il talento con `slug` e gli incantesimi con `getSpellByStoredId`.
5. **Livello**. Deep Lore conserva le scelte nel ciclo 18 → 17 → 18 e riattiva le basi. Società passa a esperto al 3°.
6. **Situazionali**. Nessun nuovo effetto.
7. **Inventario**. Non coinvolto.
8. **Desktop e mobile**. Comandi sul DOM a 375 e 1440 px. La voce secondaria usa l’icona delle azioni già presente nelle righe di classe.
9. **Doppia applicazione**. Controllate zero o una copia di ogni base di Deep Lore secondo il livello.
10. **Riscontro del report**. Confrontati il giro di partenza e le prove mirate.
11. **Regola**. Verificate le descrizioni complete e le fonti sopra. Invariati i conteggi attesi.
12. **Advisor**. Strumento non disponibile, nessuna consultazione.
13. **Estensioni**. Il pulsante nella voce secondaria serve sia trucchetti sia incantesimi con rango. Registro eccezioni invariato.
14. **Test dell’area**. Verifiche sotto.
15. **Lettori**. Elencati sopra.
16. **Collisioni**. Verificati addestramento sostitutivo, passaggio di una Dedizione a fonte secondaria e concorrenza fra basi e potenziamenti.

### Comandi eseguiti e limiti del correttivo 7

- Branch `claude/bug-banco-4`, punta `a95b11276`. Lavoro locale senza commit, push, stash, reset o cambio di branch.
- Vitest con `vitest.cert.config.ts`, da uno a due fork, un comando alla volta. Parti del seme 1 con `CERT_PARTI=21`, livelli 1–20. I numeri sotto contano i confronti eseguiti. Le voci senza atteso restano distinte dagli scarti.
- Parte 16, rogue-17 e bard-01. In 807 s 139 prove verdi e un rosso L8. Dopo la separazione fra piano e selettore, 115 e 164 caselle senza errori o voci mancanti. Ripetuti scelte, proprietà e sessione in 125 s, 114 verdi con esclusione del solo test che costruisce tutto il seme. Numeri con 5.082 e 6.651 confronti, zero scarti e 13 e 19 voci senza atteso. Comandi con 7.280 e 7.748 azioni.
- Parte 17, rogue-18 e bard-02. In 350 s 137 prove verdi e il blocco sulla rimozione. Dopo la correzione, le tre prove mirate dei comandi sono verdi in 518 s, con 7.268 e 7.508 azioni. Numeri con 5.047 e 6.654 confronti, zero scarti e 2 e 1 voci senza atteso.
- Parte 18, rogue-19 e bard-03. In 761 s 140 prove verdi e i 96 scarti dei pannelli. Dopo il fix nel pannello, 31 prove verdi in 193 s, escluse solo le aperture dei comandi già superate con 7.344 e 7.552 azioni. Pannelli con 1.672 e 1.648 azioni e zero scarti. Numeri con 5.254 e 6.582 confronti, zero scarti e 6 e 14 voci senza atteso.
- Complessivamente sei PG, quattro successivi a rogue-18. Per ciascuno 40 viste di scheda, 80 di comandi e 80 di pannelli. Nessun nuovo caso nel registro.
- Vitest ordinario mirato su 93 file. Dopo l’aggiornamento delle due attese della finestra del Ladro, 7.035 verdi e 32 saltati nelle fixture QA in 136,80 s. Inclusi i 165 test di `eccezioni.test.ts`, i 40 di `SpellsPanel.offerte.dom.test.tsx` e i 6 di `RogueModal.scelte.dom.test.tsx`.
- ESLint pulito sui 17 file TS e TSX. La diagnostica sintattica e semantica mirata tramite API TypeScript con le librerie ES2020 del progetto dà le stesse 13 segnalazioni sulla punta e sul diff, a parità di messaggio, file e colonna. Riguardano `.at`, `Object.hasOwn` e un indice in `numeri.ts`. Zero segnalazioni aggiungendo le definizioni ES2022 solo al controllo nello scratchpad. `tsconfig.json` invariato.
- La sandbox ha negato `Get-CimInstance` e la richiesta di elevazione è fallita. Prima delle guardie, due letture di `Get-Process` hanno mostrato solo il processo Node del 13 dicembre, fermo a 0,25 s di CPU.
- `npm.cmd run test:guardie` verde in 638 s. Principale con 6.048 superati e 32 saltati, audit con 195 superati e 3 saltati, isolati con 14 superati. Totale di 6.257 test superati e 35 saltati. `git diff --check` pulito.

### Da ricontrollare nel browser

- A 1440 e 375 px in italiano aprire `scripts/qa/fixtures/Q10-mago-maestria-evocazioni-L20.json` (Mago QA L20 con Dedizione del Chierico al 2°). In Incantesimi, sezione «Incantesimi di archetipo: Chierico», premere «+ Aggiungi incantesimo», cercare «Approssimare», selezionare la riga e premere «+ Impara incantesimo». Accanto ad Approssimare verificare che l’icona delle azioni sia visibile e separata dalla rimozione. Premere «Apri il lancio dadi» e verificare il titolo «Approssimare». Chiudere e controllare che il trucchetto sia ancora presente. Nessun CSS toccato. In `ArchetypeSpellEntry.tsx` sono riusate le classi di `SpellRow` già definite in `desktop.css` e `mobile-character-sheet.css`.

### Non verificato

Nessun browser o dev server, giro intero sui 57 PG, suite completa, build o `tsc -b` in locale. `check:delegato` imposta tre fork in `scripts/check-delegato.mjs`, oltre il limite di due. Il coordinatore ripete il giro intero.

### Decisioni richieste

Nessuna.

ESITO: cause chiuse 4 su 4, PG del banco provati 6, guardie verdi sì

## Correttivo 8

Base CI `a95b11276`, branch `claude/bug-banco-4`. Il correttivo 7 è passato dal diff iniziale al commit `9d4a1b65f` durante la lettura del brief. Nessuna operazione Git di scrittura da questa sessione.

### Test visti rossi prima del fix

- Type check e build, TS2345 alle righe 93 e 94 riprodotti con `tsc -p tsconfig.json --noEmit`. Esclusa `fixedAC` da `PenaltyKey` in `conditionModifiers.ts`. La CA fissa è facoltativa e non è una penalità da cumulare. Calcoli invariati.
- `prerequisites.audit.test.ts` › ratchet delle stringhe non riconosciute, «nimble roll». In `featPlanChoices.banco.test.ts` una voce futura al 12° spegneva già l’avviso al 10°.
- `archetypeDedication.removal.test.ts` › dopo la rimozione sul Guerriero restava una voce dormiente per Chierico, Druido, Bardo e Animista.
- `animistSimpleFeats.id.test.ts` › 9 anziché 10. La seconda occorrenza di `mixed[0]` faceva scartare anche la prima. Apparition Sense, «You have apparition sight», dà un solo senso.
- I tre errori di conteggio di Arcane Breadth e delle Lezioni sono descritti nel [Correttivo 9](#correttivo-9).
- `RogueModal.scelte.dom.test.tsx` › QFA-06 già verde al primo giro. Il correttivo 7 include il Necromante con Intelligenza +2.
- `RogueModal.scelte.dom.test.tsx` › QLV-18 già verde al primo giro. Stessa modifica preesistente. Eldritch Trickster richiede «a multiclass archetype that has a basic, expert, and master spellcasting feat».
- `archetype-testmatrix.audit.test.ts` › riprodotto anche il secondo errore di audit del log, `REMOVE_RESIDUE x23` in `spellcasting`.

Le sette righe di `skillChoiceFeatsLotC.test.ts` fallivano sulla **sostituzione**. Il primo grado era già corretto. La preparazione creava il grado con un altro esemplare dello stesso talento non ripetibile. Ho usato un addestramento indipendente nei primi sei casi e due aumenti precedenti nell’ultimo. Il menu e il ricalcolo continuano a usare la stessa regola. Nessuna modifica a `deferSkillUpgrade`.

| Test del Lotto C | Frase della description e verifica |
|---|---|
| Bouncy Goblin | *Character Guide* p. 37, «trained proficiency rank in Acrobatics (or another skill of your choice, if you were already trained in Acrobatics)». Acrobazia o Sopravvivenza addestrata. |
| Adroit Manipulation | *Character Guide* p. 44, «trained proficiency rank in Thievery (or another skill of your choice, if you're already trained in Thievery)». Furto o Sopravvivenza addestrata. |
| Innocuous | *Character Guide* p. 44, «trained proficiency rank in Deception (or another skill of your choice, if you're already trained in Deception)». Inganno o Sopravvivenza addestrata. |
| Harmless Doll | *Grand Bazaar* p. 63, «trained proficiency rank in Deception (or another skill if you're already trained in Deception)». Inganno o Sopravvivenza addestrata. |
| Round Ears | *Character Guide* p. 15, «trained proficiency rank in Deception (or another skill of your choice, if you were already trained in Deception)». Un solo talento al 1°, Inganno o Sopravvivenza addestrata. |
| Childlike Plant | *Tian Xia Character Guide* p. 42, «You become trained in Deception (or another skill if you're already trained in Deception)». Inganno o Sopravvivenza addestrata. |
| Hellknight Preferment | *Hellfire Dispatches* p. 25, «expert proficiency rank in Intimidation (or in another skill in which you're trained of your choice, if you were already an expert in Intimidation)». Senza addestramento Intimidazione passa da non addestrato a esperto. Con aumenti al 3° e al 5° resta esperto al 7° e Sopravvivenza passa da esperto ad addestrato e torna esperto al ritorno all’8°. |

### File e comportamento

- `featSlotUsage.ts` e `characterRecalculator.ts` separano i riferimenti condivisi prima di segnare le copie in eccesso. La regressione aggiunta in `featPlanChoices.banco.test.ts` mostrava Acrobazia non addestrata con due riferimenti allo stesso Bouncy Goblin. Dopo il fix ho limitato il conteggio alle voci del talento perché il Guerriero ha anche un talento automatico. Il salvataggio conserva entrambi i posti. Per Apparition Sense vedi *War of Immortals* p. 22.
- `prereqValidator.ts` verifica Nimble Roll tra i talenti efficaci. *Player Core* p. 175 e [Archives of Nethys](https://2e.aonprd.com/Feats.aspx?ID=4962) confermano il requisito omesso nel JSON di Nimble Strike, che descrive «If you use the […] Nimble Roll […] feat, you can make this Strike at any point during your roll». Rimane l’avviso non bloccante richiesto dal banco. `prerequisites.audit.test.ts` distingue gli avvisi verificati da quelli sconosciuti e controlla che una frase sconosciuta insieme a Nimble Roll resti rilevata. Baseline invariata.
- `recalcSpells.ts` elimina la voce con la sola base quando la fonte scompare. Mantiene incantesimi, usi spesi e la base se il talento è ancora pianificato o il racket conserva la scelta. Verifiche in `archetypeDedication.removal.test.ts`, `dormantSlots.test.ts` e `featPlanChoices.banco.test.ts`.
- `printSheet.banco.test.ts` copre le undici righe di verifica 4 per slug e ID, compresa Battle Medicine al 1° con Medic al 2°. *Player Core* p. 29 consente di ordinare i passaggi dello stesso livello. Riferimenti dei singoli talenti nei correttivi 4 e 5.

### Tabella R20/R23 del correttivo 5

Ladro, risultati identici per slug e ID Foundry. Il menu è letto prima di spendere l’aumento del livello. Controllata anche l’offerta dell’abilità.

| Caso | Menu | Scheda senza aumento | Scheda con aumento |
|---|---|---|---|
| Wizard Dedication 2°, Arcana | trained | trained | expert |
| Barbarian Dedication 2°, Athletics | trained | trained | expert |
| Medic 2°, Medicina senza addestramento | expert | expert | expert |
| Medic 2°, Medicina addestrata | expert | expert | expert |
| Battle Medicine e Medic 2°, senza addestramento | untrained | expert | expert |
| Battle Medicine e Medic 2°, addestrata | expert | expert | expert |
| Battle Medicine 1° e Medic 2°, addestrata | expert | expert | expert |
| Wrestler 2°, Atletica senza addestramento | untrained | expert | expert |
| Wrestler 2°, Atletica addestrata | expert | expert | expert |
| Physical Training 8°, Atletica | trained | master | master |
| Legendary Tattoo Artist 15°, Artigianato | master | legendary | legendary |

Altri lettori controllati: `levelSections`, `getFeatsInPlay`, `getRedundantFeats`, `getEffectiveFeats`, `getAnimistFeatCount`, `getArcaneBreadthCount`, `getTotalLessonsLearned`, `getFeatPlanChoices`, `walkSkillGrant`, `applyFeatSkillGrants`, `getSkillProficienciesBeforeIncrease`, `checkPrerequisites`, `verificaAvviso`, `getDedicationSpellcastingList`, `spellcastingInitializer`, `dormantSlots`, `getEldritchArchetypeOptions` e la stampa della CA. Aggiornata la mappa degli avvisi e delle voci dormienti.

### Checklist del correttivo 8

1. **Rossi iniziali**. Riprodotti gli 11 test ancora rossi nel worktree, i due audit e TS2345. QFA-06 e QLV-18 già corretti dal 7. Le prove aggiuntive per Major Lesson, cambio di livello della Dedizione e tabella R20/R23 controllano comportamenti da preservare.
2. **EN e IT**. N.a., nessun nuovo testo UI.
3. **Nomi italiani**. Invariati.
4. **Slug e ID**. Sì per Nimble Roll, Nimble Strike, Major Lesson, la Dedizione del Chierico e la tabella degli aumenti.
5. **Livello**. Sì, provati il 10° e il 12° per Nimble Roll e i ritorni di livello per Dedizione, Lezioni e Hellknight Preferment.
6. **Situazionali**. N.a.
7. **Inventario**. N.a.
8. **Desktop e mobile**. Ricalcolo comune, nessun intervento di interfaccia o CSS.
9. **Doppia applicazione**. Controllati i riferimenti condivisi e le copie realmente ripetibili. La seconda copia di un talento non ripetibile non dà un’altra abilità.
10. **Riscontro del report**. Errori confrontati con il log della CI e i test mirati locali.
11. **Manuali e description**. Fonti e casi sopra. Nessun cambiamento a durata, cumulo o gradi di successo.
12. **Advisor**. Nessuna consultazione, strumento non disponibile.
13. **Estensioni**. Correzioni comuni per identità delle voci e conservazione della base. Verificata la matrice delle Dedizioni senza classificare nuovi casi noti.
14. **Test dell’area**. Test mirati e limiti sotto.
15. **Lettori**. Elencati sopra.
16. **Collisioni**. Provati slug e ID misti, stesso riferimento in due posizioni e avviso sconosciuto accanto a uno verificato.

### Decisioni richieste

Il coordinatore ha risolto il dubbio sui tre conteggi del gruppo 1/2 il 17 dicembre 2026. Vedi [Correttivo 9](#correttivo-9).

### Comandi eseguiti e limiti del correttivo 8

- Vitest con minimo un fork e massimo due, un comando alla volta. I soli due file di audit interessati con `vitest.audit.config.ts` sono passati da due rossi a 7/7 per i prerequisiti e 12/12 per la matrice. Zero residui sui 23 casi, nessun diff nel report generato della matrice.
- Giro mirato complementare di 25 file con 818 prove verdi e un errore nella nuova prova sul conteggio di Bouncy Goblin. Corretto il filtro del test e ripetuto il file con 30/30 verdi. La prova di rimozione e riattivazione passa 32/32.
- Ultimo giro, un file alla volta con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Nei sei file del brief 218/221 verdi. Animista 115/115, classe con variante 10/11, Strega 40/41, Mago 35/36, Lotto C 12/12 e Ladro 6/6. `printSheet.banco.test.ts` 38/38.
- `npx.cmd tsc -p tsconfig.json --noEmit` verde. La configurazione include solo `src` con le esclusioni del progetto, fra cui `src/audit`. `npx.cmd eslint` verde sui dieci file TypeScript del diff, incluso il test di audit. `git diff --check` pulito.
- `npm.cmd run test:guardie` verde in 626 s. Principale 6.048 superati e 32 saltati, audit 195 superati e 3 saltati, isolati 14 superati. Totale 6.257 superati e 35 saltati. Il controllo CIM è stato negato dalla sandbox e la richiesta di elevazione non è andata a buon fine. Due letture di `Get-Process` prima delle guardie mostravano solo il processo Node del 13 dicembre con CPU invariata a 0,25 s.

### Non verificato

Nessuna build, suite completa, audit completo, `tsc -b`, rilancio CI o browser. `check:delegato` non eseguito perché impone tre fork anche con `--no-tsc`. Eseguiti separatamente i controlli del brief. Nessun commit, push, stash, reset o cambio di branch.

### Esito

Il log contiene 13 test ordinari rossi e 2 prove di audit rosse. Passano 10 dei 13 test, compresi i 2 già corretti dal correttivo 7, e tutti e due gli audit mirati. Il controllo tipi è verde. La build riportava le stesse due diagnostiche di TypeScript.

ESITO: rossi CI chiusi 12 su 15 (+ tsc + audit), guardie verdi sì

## Correttivo 9

Branch `claude/bug-banco-4`, correttivo 8 già presente in `b0fb00cbf` all’avvio. Il coordinatore ha confermato che la regola 9e esclude le copie in eccesso dai conteggi. Modificati solo i tre test e questo report.

### Test visti rossi prima del fix

Prima delle modifiche, Vitest ha restituito 1 invece dei 2 attesi in tutti e tre i casi. Le altre 85 prove sono passate.

| Test originale | Cosa verifica ora |
|---|---|
| `wizardSimpleFeats.featId.test.ts` › Arcane Breadth, conteggio delle selezioni | Lo slug e l’ID Foundry da soli valgono 1 ciascuno, insieme valgono 1. Senza talento il risultato è 0. |
| `classSimpleFeats.activeFeats.e.test.ts` › Arcane Breadth count ignores inactive copies | Il solo posto di Archetipo Gratuito all’8° vale 0 a variante spenta e 1 a variante accesa. Con lo stesso talento nel posto di classe del 10° il totale resta 1 in entrambi i casi. |
| `witchSimpleFeats.featId.test.ts` › Lezioni, contatori con slug e ID | Il ciclo si fermava su Basic Lesson. Ora Basic e Greater sono provati separatamente con slug, ID, doppione e assenza. Insieme danno due lezioni. Major conta 0 al 9°, 1 al 10° e 13°, 2 al 14° e 17°, 3 al 18°. |

### Fonti e lettori

- Arcane Breadth, *Player Core* p. 223. La description «Increase the spell slots you gain from wizard archetype feats by 1 for each spell rank other than your two highest wizard spell slots» specifica l’aumento. Mancano sia una clausola di ripetizione sia `maxTakable`.
- Basic Lesson e Greater Lesson, pp. 186 e 188. Le description «Choose a basic lesson» e «Choose a greater or basic lesson» consentono una scelta per talento. Lo Special accanto a Basic Lesson appartiene a Counterspell.
- Major Lesson, p. 189. La description «a second time if you're 14th level or higher, and a third time if you're 18th level or higher. Choose a different lesson each time» consente le tre scelte. Il test usa `lesson-of-death`, `lesson-of-snow` e `lesson-of-life`.

Altri lettori controllati: `getFeatsInPlay`, `getEffectiveFeats`, `getArcaneBreadthCount`, `getBasicLessonCount`, `getGreaterLessonCount`, `getMajorLessonCount`, `getTotalLessonsLearned` e `hasAnyLessons`.

**Rilievo fuori perimetro.** Il commento di `src/utils/wizardSimpleFeats.ts:41` dice ancora che Arcane Breadth è ripetibile. La funzione usa già `getEffectiveFeats` e restituisce 1 per il doppione. File lasciato invariato.

### Comandi eseguiti

- Vitest con minimo un fork e massimo due sui sei file del brief, 224/224 verdi in 44,65 s. Mago 36, classe con variante 11, Strega 44, Lotto C 12, Ladro 6, Animista 115.
- Vitest sugli altri 11 file individuati cercando i nomi, gli slug e gli ID dei quattro talenti, 306/306 verdi in 23,50 s.
- `npx.cmd tsc -p tsconfig.json --noEmit` e `npx.cmd eslint` sui tre file di test modificati, entrambi verdi.
- Il controllo CIM è stato negato dalla sandbox e la richiesta di elevazione non è andata a buon fine. Prima delle guardie, due letture di `Get-Process` hanno mostrato solo il processo Node del 13 dicembre con CPU invariata a 0,25 s.
- `npm.cmd run test:guardie` verde in 659 s con massimo due fork. Gruppo principale 6.048 superati e 32 saltati, audit 195 superati e 3 saltati, isolati 14 superati. Totale 6.257 superati e 35 saltati. `git diff --check` pulito.

### Checklist del correttivo 9

1. **Rossi iniziali**. Sì, riprodotti i tre errori prima di cambiare le attese. Le prove aggiuntive sono passate al primo giro sulla logica esistente.
2. **EN e IT**. N.a., nessun testo UI.
3. **Nomi italiani**. N.a., nessuna modifica a schermo.
4. **Slug e ID**. Sì, ID reali dal loader e slug degli stessi talenti.
5. **Livello**. Sì, soglie di Major Lesson. Il ritorno al 18° è coperto anche da `featPlanChoices.banco.test.ts`.
6. **Situazionali**. N.a., nessuna spunta modificata.
7. **Inventario**. N.a., nessun dato salvato.
8. **Desktop e mobile**. N.a., nessuna schermata modificata.
9. **Doppia applicazione**. Sì, i doppioni contano una volta e le tre scelte legali di Major Lesson contano tre volte.
10. **Riscontro del report**. Sì, verificati diff e risultati dei test.
11. **Manuali e description**. Sì, confrontati i quattro JSON con il Player Core.
12. **Advisor**. N.a., strumento non disponibile. Nessuna consultazione.
13. **Estensioni**. N.a., solo i talenti del brief.
14. **Test dell’area**. Sì, 17 file mirati in due comandi consecutivi.
15. **Lettori**. Sì, contatori e filtri elencati sopra.
16. **Collisioni**. Sì, stessa voce per slug e ID e stesso talento in posti diversi con variante spenta e accesa.

### Non verificato

Nessuna build, suite completa, audit completo, `tsc -b`, CI o prova nel browser. `check:delegato` impone tre fork in `scripts/check-delegato.mjs`, oltre il limite di due del brief. Eseguiti i controlli separatamente. Nessuna decisione in sospeso e nessuna operazione Git di scrittura.

ESITO: test rossi da 3 a 0, tsc verde sì, guardie verdi sì

## Correttivo 10

Branch `claude/bug-banco-4`, partenza `12c7b48a2`. R23 escluso dal brief.

### Test visti rossi prima del fix

- R4 · `featPlanChoices.banco.test.ts` › le armature al 3°. Piano e CA seguono la stessa progressione anche con le pesanti salvate prima delle medie. «Each time, you become trained in the next type of armor» (*Player Core*, p. 252).
- R8 · `featPlanChoices.banco.test.ts` › anticipare Battle Harbinger. Scambio dei posti con entrambe le discendenze e la chiave della scelta. «You gain the @UUID[Compendium.pf2e.feats-srd.Item.Toughness] general feat» e «Increase your maximum Hit Points by your level». PF provati al 2°, 3°, 4° e di nuovo al 2°.
- R11 · `featPlanChoices.banco.test.ts` › la Gru della finestra e le carte della barra. I due comandi si escludono. «The only Strikes you can make are crane wing attacks» e «you can wield a playing card in all ways as the chosen weapon until the stance ends» (*Pathfinder Society Guide*, p. 118).
- R33 · `MobileCharacterSheet.nav.dom.test.tsx` › il contatore porta al doppione. Con una sola scelta pendente già compilata il pulsante riceve il focus.
- R28 · `SpellsPanel.offerte.dom.test.tsx` › Thunderstrike. La copia di `getHeightenedDisplay` al 3° tira 3d12 elettrici e 3d4 sonori. Prima tirava 1d12 e 1d4. «The damage increases by 1d12 electricity and 1d4 sonic» (*Player Core*, p. 363).
- R29 · Stesso file › Force Barrage. Chiave distinta per `archetypeSlug`. Senza nuovo selettore la voce usa le azioni predefinite, qui una, 1d4+1. Il Bardo conserva tre azioni e 3d4+3. «For each additional action you use when Casting the Spell, increase the number of shards you shoot by one» (*Player Core*, p. 332).
- R30 · Stesso file › Electric Arc. Dal pulsante ai modificatori e al plasmaggio l’origine è archetipo. Al 4° la voce del Mago tira 3d4 senza il +4 della Psiche. «When you cast a damaging spell using your psychic spellcasting» (*Dark Archive Remastered*, p. 12). Invariati innati e oggetti.
- R31 · Stesso file › Deep Lore via piano e selettore. «Add one spell to your repertoire of each spell rank you can cast» (*Player Core*, p. 107). La base attiva non offre la rimozione diretta. Si possono cambiare la scelta dal piano e la firma, e togliere la singola versione appresa. La prova identifica la base protetta dal nome nella riga e dalla scelta del piano. Le altre righe restano identificate dal comando Rimuovi.
- R32 · Stesso file › il libro class e archetype. «A dirge with four common occult cantrips of your choice» (*Impossible Magic*, p. 89). Detect Magic come slug e ID vale un posto in lettura e alla riselezione. Il quarto incantesimo distinto entra in entrambe le voci.

- R34 · `numeri.cert.test.ts` › rogue-17. La Dedizione attiva richiede la prova. I nomi vengono dai quattro ID distinti del libro salvato. Due intestazioni, 4/4 e 0/2, secondo il copione e «You can prepare two cantrips each day from your dirge» (*Impossible Magic*, p. 89).
- R35 · `comandi.cert.test.ts` › respinge il menu senza la riga Artigianato. «You become legendary in Crafting» (*Treasure Vault Remastered*, p. 118). Prima dell’aumento il banco esige maestro e l’offerta di Artigianato.

Per R8, *Divine Mysteries* p. 274 e *Player Core* p. 263. Per la Gru di R11, *Player Core 2* p. 118.

### Prove di guasto

Prima delle correzioni le tre alterazioni del modello comune a stampa e confronto passavano senza scarti e la riga assente non generava errore. Dopo le correzioni ho temporaneamente applicato le attese del caso sano anche ai quattro casi guasti. Quattro rossi e un controllo integro verde. Senza libro il banco ha trovato una sola intestazione, 0/2 al posto di 4/4 e nessuno dei quattro nomi (Approximate, Artistic Recollection, Bullhorn, Daze). Con il limite alterato ha trovato 4/5. Anche la sostituzione del primo nome è risultata rossa. Togliendo Crafting l’asserzione ha trovato `undefined` anziché `master`. Ripristinate le prove negative che richiedono lo scarto specifico.

### Lettori e verifiche

Altri lettori controllati: `characterWithoutEntry`, `getFeatPlanChoices`, `grantsLeavingWith`, `getEquippedStrikeItems`, `WeaponsPanel`, `MonkModal`, `focusFirstPendingChoice`, `getArchetypeEntryView`, `getRowSpellVariant`, `getSpellTextRollFormulas`, `getActiveSpellshape`, `applyDeepLoreEffects`, `RepertoireSection` (soli preparati da libro), `getSpellPrintData`, `buildPrintPage4` e `getIncreasableSkills`.

Vitest con uno o due fork, sempre un comando per volta. Primo gruppo 197/197 in 59,57 s. Dopo il controllo aggiuntivo della riga del Bardo ho inizializzato la scheda del test con `prepareStoredCharacter`. Nove file mirati, 326/326 in 82,45 s inclusi i 45 test di `SpellsPanel.offerte.dom`. I gruppi hanno file in comune.

Banco con `vitest.cert.config.ts` e `CERT_PROGRESSO` distinto per giro. Parte 16/21, 146 prove verdi in 1.143,95 s. Parte 18/57, 6 prove di percorso verdi in 481,27 s, le altre 140 già eseguite nel primo giro escluse dal filtro. Livelli da 1 a 20 per i soli tre PG richiesti. Zero scarti in numeri, situazioni, scelte, proprietà, scheda, comandi e pannelli. Le voci senza atteso restano fuori dai confronti.

| PG | Numeri | Senza atteso | Situazioni | Senza atteso | Comandi | Azioni nei pannelli |
|---|---:|---:|---:|---:|---:|---:|
| rogue-17 | 5.142 | 13 | 865 | 46 | 7.280 | 1.840 |
| bard-01 | 6.651 | 19 | 1.220 | 49 | 7.748 | 4.176 |
| rogue-19 | 5.254 | 6 | 734 | 46 | 7.344 | 1.672 |

`npx.cmd tsc -p tsconfig.json --noEmit` verde dopo la correzione di un nome locale duplicato in `numeri.ts`. `npx.cmd eslint` verde sui 22 file TS/TSX. `git diff --check` pulito. La sandbox ha negato la lettura CIM e la richiesta di elevazione non è andata a buon fine. Prima delle guardie due letture di `Get-Process` hanno mostrato solo Node 22712 del 13 dicembre, CPU invariata a 0,25 s.

**test:guardie: verde** in 821 s con `npm.cmd run test:guardie`, massimo due fork. Gruppo principale 6.048 superati e 32 saltati, audit 195 superati e 3 saltati, isolati 14 superati. Totale 6.257 superati e 35 saltati.

### Checklist del correttivo 10

1. Rossi iniziali verificati per gli undici rilievi, comprese le prove di guasto.
2. EN e IT senza nuove stringhe. Banco nelle due lingue.
3. Nessun nome o valore di gioco nuovo a schermo.
4. Slug e ID verificati per armature, carte e libro. La migrazione di Battle Harbinger è provata con lo slug.
5. Livello verificato su Robustezza, potenziamenti, Deep Lore e i tre copioni.
6. Nessun comando situazionale nuovo.
7. Inventario invariato, comprese le rune delle carte.
8. Desktop e mobile verificati nel DOM a 1440 e 375. Nessun CSS modificato.
9. Esclusione reciproca di Gru e carte e nessun +4 dello Psichico sul tiro del Mago.
10. Conteggi verificati nei risultati dei comandi e nei file di avanzamento.
11. Manuali e description riportati con i relativi casi.
12. Advisor non disponibile, nessuna consultazione.
13. Nessuna estensione oltre gli undici punti.
14. File toccati e test pertinenti eseguiti. Banco circoscritto come da brief.
15. Lettori elencati sopra. Aggiornata `MAPPA-APP.md` per posizioni e incantesimi.
16. Collisioni provate fra slug e ID, copie allo stesso livello e due fonti dello stesso incantesimo.

### Non verificato

Nessun browser reale, build, suite completa, audit completo, CI o banco integrale. `check:delegato` imposta tre fork in `scripts/check-delegato.mjs`, oltre il limite del brief. Eseguiti i controlli richiesti separatamente. Nessuna decisione in sospeso. Nessuna operazione Git di scrittura.

ESITO: rilievi chiusi 11 su 11, tsc verde sì, guardie verdi sì

## Correttivo 11

Branch `claude/bug-banco-4`, base `2f572c0ab`. Nessuna operazione Git di scrittura.

### File e comportamento

- R8. In `classArchetypeDedication.ts` le concessioni della copia manuale rimasta nel piano seguono il livello, lo slot e la chiave della Dedizione automatica. Se cambia la dottrina tornano alla copia manuale ancora presente. *Divine Mysteries* p. 274, «You gain the @UUID[Compendium.pf2e.feats-srd.Item.Toughness] general feat.» *Player Core* p. 263, «Increase your maximum Hit Points by your level. You reduce the DC of recovery checks by 1.» A morente 2 la CD passa da 12 a 11 dal 2° livello, una sola volta.

### Test visti rossi prima del fix

- `featPlanChoices.banco.test.ts` › R8 Archetipo Gratuito, posto occupato, libero o già migrato. Mancavano i PF e lo sconto di 1 alla CD al 2° e 3° livello. Dopo la correzione 134/134 con `classArchetypeDedication.test.ts` (32,74 s), inclusi discesa al 1°, risalita, rimozione manuale e cambio di dottrina.
- `SpellsPanel.offerte.dom.test.tsx` › R29 Force Barrage. Selettore assente. Ora `SpellsPanel` passa lo stato ad `ArchetypeSpellEntry`, che usa `SpellVariantSelect` con la chiave della Dedizione. Il test seleziona 1 azione per il Bardo, 2 per il Mago e poi 3 per il Bardo. I dadi ricevono rispettivamente 2d4+2 dal Mago e 3d4+3 dal Bardo. *Player Core* p. 332, «For each additional action you use when Casting the Spell, increase the number of shards you shoot by one».
- Stesso file › R36 Potenza Stregonesca. Entrambi i tiri di Thunderstrike davano zero spunte al posto di +1 e +3. In `buildSpellRollData` l’uso di uno slot ammette il bonus anche da Mago. La provenienza resta separata per Scatenare la Psiche. *Player Core 2* p. 147, «When you Cast a Spell from your spell slots that either deals damage or restores Hit Points, you gain a status bonus to that spell's damage or healing equal to the spell's rank.» Bonus di stato sul primo effetto per creatura, legato al lancio. Nessun bonus su Electric Arc. La prova supplementare delle altre fonti è stata aggiunta dopo la correzione.
- Stesso file › N3 Deep Lore, EN e IT. Il titolo mostrava solo il comando di dettaglio. `SpellRow` riusa `grantedItem.grantedBy` e `deepLore.title` nel titolo e nel nome accessibile, senza bloccare la firma o la rimozione della versione appresa. *Player Core* p. 107, «Add one spell to your repertoire of each spell rank you can cast.»
- `numeri.cert.test.ts` › N1 rogue-17, perdita, sostituzione ed espansione. Prima risultava soltanto 4 → 3 per la perdita e nessuno scarto per la sostituzione. L’espansione valida dava due errori, 0/2 → 0/4 e 2 → 4. Ora `banco/sessione.ts` conserva i nomi scelti prima della scrittura. `strati/numeri.ts` confronta quei nomi con pagina 4 e ricava i limiti dalle tabelle. Le prove negative esigono lo scarto `L1/pagina4/libro/nomi` anche con quattro voci. *Impossible Magic* p. 89, «a dirge with four common occult cantrips of your choice» e «You can prepare two cantrips each day from your dirge.» *Player Core* p. 114, «You can prepare two additional cantrips each day.» L’espansione incide sulla preparazione della fonte principale. Il copione non prepara trucchetti.

Altri lettori controllati: `grantsLeavingWith`, `withGrantParent`, `setFeatPlanChoice`, `removeSingleDedicationEntry`, `getRecoveryCheckDC`, `spellVariantKey`, `getRowSpellVariant`, `getSpellPotencyModifiers`, `resolveSpellDamage`, `getDeepLoreSpellsForRepertoire`, `dirgeCantrips`, `getSpellPrintData` e `buildPrintPage4`. Aggiornati i percorsi in `docs/MAPPA-APP.md`.

### Da ricontrollare nel browser

Nessun CSS modificato. Letta la lista in `CSS-MAPPA.md`. Il selettore esistente entra nella riga condivisa dal desktop e dal mobile. Verifiche visive a 1440 e 375 px in italiano, senza modificare i salvataggi a mano.

- `Q19b-investigatore-L9.json`. Aprire Incantesimi, sezione di archetipo dell’Arciere Arcano con tradizione arcana e slot di rango 1. Premere «+ Aggiungi incantesimo», cercare «Sbarramento di Forza», selezionarlo e premere «+ Impara incantesimo». Aprire il rango 1, scegliere 2 in «Azioni spese», premere «Apri il lancio dadi» accanto al nome. Atteso 2d4+2 da forza. Chiudere, scegliere 3 e riaprire, atteso 3d4+3. I comandi per azioni, rango e rimozione devono restare distinti.
- `QFA-27-bardo-deep-lore-spento-L18.json`. Attivare Archetipo gratuito nelle regole varianti. Dal piano del 18° livello scegliere «Lenire» nella casella di rango 1 di Tradizione profonda. In Incantesimi aprire il rango 1. Sul nome della base verificare il titolo al passaggio del mouse o il nome accessibile su mobile, «Concesso da Tradizione profonda». Il comando di rimozione è assente. In inglese la stessa dicitura è «Granted by Deep Lore».

### Comandi eseguiti

Un comando alla volta, Vitest con minimo un fork e massimo due. Oltre ai due file di R8, primo giro del pannello con `spellRollModifiers` e `spellRollExisting` 109/109 in 74,81 s. Giro esteso su 36 file 742/742 in 95,73 s, compresi i 50 del pannello. I conteggi si sovrappongono. `numeri.cert.test.ts` 43/43 in 73,44 s prima del controllo separato sulla preparazione vuota, escluso il percorso di venti livelli. `npx.cmd tsc -p tsconfig.json --noEmit` verde.

La sandbox ha negato la lettura CIM dei processi e la richiesta di elevazione non è andata a buon fine. Prima delle guardie due letture di `Get-Process` hanno mostrato solo il processo Node 22712 del 13 dicembre con CPU invariata a 0,25 s.

**test:guardie: verde** in 782 s. Principale 6.048 superati e 32 saltati, audit inclusi 195 superati e 3 saltati, isolati 14 superati. Totale 6.257 superati e 35 saltati. `npx.cmd eslint` verde sui dieci file TS e TSX modificati.

Banco con `vitest.cert.config.ts`, cartelle `CERT_PROGRESSO` distinte, 57 parti e indici a base zero. Parte 16 per il solo rogue-17, 13 prove superate in 497,65 s. Sei percorsi e sette prove N1 e R34, con filtro sui nomi dei test. Parte 18 per il solo rogue-19, sei percorsi superati in 475,09 s. Per entrambi, livelli da 1 a 20 e zero scarti in tutti e sette i file di avanzamento. Le voci senza atteso restano fuori dai confronti. `git diff --check` pulito.

| PG | Numeri | Senza atteso | Situazioni | Senza atteso | Viste scheda | Comandi | Azioni nei pannelli |
|---|---:|---:|---:|---:|---:|---:|---:|
| rogue-17 | 5.162 | 13 | 865 | 46 | 40 | 7.280 | 1.840 |
| rogue-19 | 5.254 | 6 | 734 | 46 | 40 | 7.344 | 1.672 |

### Checklist del correttivo 11

1. Sì, rosso iniziale per i cinque punti. La prova supplementare delle esclusioni di R36 è successiva.
2. Sì, titolo e nome accessibile provati in italiano e inglese con le chiavi esistenti.
3. Sì, nessuno slug o atomo nuovo visibile.
4. Sì, Dedizione provata con slug e ID Foundry, riconoscimento tramite alias.
5. Sì, livelli 4 → 2 → 1 → 3 → 4, aperture ripetute e rimozione. Potenza verificata ai ranghi 1 e 3.
6. Non applicabile al pannello situazionale. Il modificatore è opzionale sul tiro.
7. Non applicabile, nessuna modifica all’inventario.
8. Parziale, verificato il DOM del pannello condiviso. Prove visive a 1440 e 375 px elencate sopra.
9. Sì, Robustezza una sola volta e una sola spunta di Potenza. R30 resta verde, nessun bonus della Psiche sul trucchetto del Mago.
10. Sì, conteggi dai comandi e dai file di avanzamento.
11. Sì, manuali e description riportati sopra. Verificati soglie, cumulo dei bonus di stato e tipi di lancio.
12. Advisor non disponibile, nessuna consultazione.
13. Non applicabile, nessuna estensione oltre il brief. N2 escluso.
14. Sì per i test mirati e i percorsi assegnati. Escluse le semplici citazioni dei nomi in aree estranee.
15. Sì, lettori elencati sopra, inclusi ricalcolo, tiro, piano e stampa.
16. Sì, chiavi distinte per i genitori e per le varianti. Provata la sostituzione di un trucchetto senza cambiare il conteggio.

### Non verificato

Nessun browser reale, build, suite completa, audit completo, CI o banco integrale. `check:delegato` imposta tre fork in `scripts/check-delegato.mjs`, oltre il limite di due. Controlli del brief eseguiti separatamente. Nessuna decisione richiesta.

Candidato strumento: nei confronti della stampa, una prova di sostituzione a conteggio invariato individua gli attesi riletti dal salvataggio.

ESITO: rilievi chiusi 5 su 5, tsc verde sì, guardie verdi sì

## Correttivo 12

- In `numeri.cert.test.ts` ho sostituito le due tabelle con sette `it` espliciti, mantenendo titoli e asserzioni. Altri lettori controllati: `eccezioni.test.ts` è passato da 2 errori a 165/165 test verdi. Superati i 7 casi `rogue-17` (3 N1 e 4 R34) e `tsc -p tsconfig.json --noEmit`. ESLint senza errori sul TypeScript, Markdown escluso dalla configurazione. In `LEZIONI-AGENTI.md` ho documentato il divieto di `it.each` che sfugge a `test:guardie`.

## Correttivo 13

Branch `claude/bug-banco-4`, punta iniziale `715f1d311`. Nessuna modifica al registro delle eccezioni.

### Esito per causa

- **rogue-07, rogue-08 e rogue-33 — aveva ragione il banco.** Riprendere la Dedizione al 20° salvava il grado esperto degli innati nella base originaria addestrata. In `recalcSpells.ts` una nuova base da soli innati usa il grado al livello della Dedizione. Rimangono prioritari la base esistente e il recupero da una voce dormiente. Nessun libro del Necromante coinvolto.
- **rogue-29 — aveva ragione il banco.** Con Società già scelta, la Strega del Truffatore Mistico dava Acrobazia. La finestra iniziale la offriva di nuovo, consumando un posto manuale. `skillActions.ts` considera le abilità concesse sia senza le scelte manuali sia con la sovrapposizione che attiva la sostituzione. Resta possibile togliere la scelta manuale. Il problema nasceva al 1°, prima dell’aumento del 20°.
- **rogue-36 — aveva ragione l’app.** La scheda completa ha Assicurazione su Occultismo al 2° e su Società tramite Legame Quah al 17°. Il banco prova la concessione appena nasce, prima della scelta di Società, e aggiunge una copia manuale vuota al 20°. Ecco le tre voci. La regola 9e scarta doppioni di talenti non ripetibili. In `proprieta.ts` per i ripetibili si contano le copie efficaci preesistenti più la concessione e la copia di prova, nei due ordini.
- **bard-10 e bard-11 — aveva ragione l’app.** R7 permette la concessione di Muse Multiple prima della copia futura. Il banco pretendeva il blocco del menu. Ora prova l’offerta sul genitore giusto e verifica che solo la figlia resti efficace al suo livello, al 20° e tolta la manuale, in entrambi gli ordini. Vale per Zoophonic Communication, Lingering Composition, Versatile Performance, Bardic Lore, Bamboozling Performance e Martial Performance.

### Regole e lettori

- *Player Core* p. 299, gli innati portano il grado a esperto al 12°. Arcane Tattoos, «as an innate arcane spell at will». Minor Magic, «gain two cantrips from the common cantrips that are available in that tradition». Eldritch Trickster, «You gain that archetype's dedication feat as a bonus feat». Multitalented, «You gain a 2nd-level multiclass dedication feat» (*Player Core* p. 65). Animist Dedication (*War of Immortals* p. 56) e Druid Dedication (*Player Core* p. 218), «You're trained in the spell attack modifier and spell DC statistics». Il grado effettivo degli innati resta esperto al 20°.
- Witch Dedication, *Player Core* p. 222, «if you were already trained in it, you instead become trained in a skill of your choice». Provati sovrapposizione, rimozione e ripristino con Choir Politic.
- Quah Bond, *Lost Omens Character Guide* p. 12, «You gain the @UUID[Compendium.pf2e.feats-srd.Item.Assurance] skill feat in that skill». Assurance, *Player Core* p. 252, «You can select this feat multiple times. Each time, choose a different skill and gain the benefits for that skill.» La prova unitaria distingue Occultismo e Medicina.
- Multifarious Muse, *Player Core* p. 101, «You gain a 1st-level feat that requires that muse». La copia futura rimane nel piano e 9e le impedisce di duplicare l’effetto.

Altri lettori controllati: `processInnateSpells`, `getInnateSpellProficiency`, `getSpellBaseProficiency`, `getFeatPlanChoices`, `recalculateSkills`, `walkSkillGrant`, `SkillTrainingModal`, `sessione.addestramento`, `rispondi`, `getEffectiveFeats`, `redundantFeatCopies` e confronto dei derivati di scheda e stampa.

### Test visti rossi prima del fix

- `featPlanChoices.banco.test.ts` › «riprendere una Dedizione dopo il 12° non incorpora il grado degli innati nella base» e «la Strega del racket riserva Acrobazia finché resta la sovrapposizione con Società». Ricevuti `expert` al posto di `trained` e `false` al posto di `true`.
- `proprieta.cert.test.ts` › «Quah Bond aggiunge Assicurazione a quella già scelta prima della copia di prova» e «Muse Multiple concede Sapienza Bardica al 2° anche con la copia manuale al 20°». Riprodotti «attive 3» in entrambi gli ordini e «scelta doppia o assente».

### Comandi eseguiti

Vitest 2.1.9, un solo fork e un comando alla volta. Con `vitest.cert.config.ts`, 12/12 verdi in `proprieta.cert.test.ts`. Dopo il giro sui sette PG, 286/286 in sette file della configurazione principale, inclusi i 165 di `src/certificazione/eccezioni.test.ts` e i 38 di `featPlanChoices.banco.test.ts`. Verdi `npx.cmd tsc -p tsconfig.json --noEmit` e `npx.cmd eslint` sui cinque file TypeScript modificati.

Altri 216/216 in `bardMuse`, `featPlanChoices`, `generalActiveFeats` e `prereqValidator`. In certificazione 15 prove di `sessione.cert.test.ts` e le due nuove di `proprieta.cert.test.ts` ripetute con filtro, 17/17 verdi. `npm.cmd run check:delegato` verde con `--base 715f1d311 --no-tsc`, elenco degli otto file in `--allow` e `VITEST_MIN_FORKS=1 VITEST_MAX_FORKS=1`. Controllati anche le fixture QA e i tre file di test vicini. Tipi verificati separatamente. `git diff --check` pulito.

Comando del giro mirato, da PowerShell nel worktree con `CERT_PROGRESSO` nella cartella nuova `c13-rimozione` dello scratchpad.

```powershell
$esito=0
foreach ($parte in 28,6,7,32,35) {
    $env:CERT_PARTI=if ($parte -in 6,7) { '40' } else { '57' }
    $env:CERT_PARTE="$parte"
    Write-Output "Parte $parte di $env:CERT_PARTI"
    node node_modules/vitest/vitest.mjs run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1 --config vitest.cert.config.ts src/certificazione/strati/scelte.cert.test.ts -t 'verifica la rimozione di ogni voce'
    if ($LASTEXITCODE -ne 0) { $esito=1 }
}
exit $esito
```

Le parti 6 e 7 su 40 abbinano ciascuna un Ladro e un Bardo. Le altre tre su 57 contengono un PG ciascuna. Cinque file di avanzamento al 100%, zero scarti e nessuna causa registrata.

| PG | Voci rimosse | Concessioni provate | Errori |
|---|---:|---:|---:|
| rogue-07 | 45 | 4 | 0 |
| rogue-08 | 45 | 4 | 0 |
| rogue-29 | 46 | 5 | 0 |
| rogue-33 | 45 | 4 | 0 |
| rogue-36 | 45 | 4 | 0 |
| bard-10 | 38 | 8 | 0 |
| bard-11 | 37 | 7 | 0 |
| **Totale** | **301** | **36** | **0** |

### Checklist del correttivo 13

1. Sì, quattro prove rosse prima dei fix, poi verdi.
2. N.a., nessuna stringa nuova.
3. N.a., nessun nuovo testo visibile.
4. Sì, Dedizioni e Assicurazione con ID Foundry e slug.
5. Sì, discesa, risalita e salti di livello sui sette PG.
6. N.a., pannello situazionale invariato.
7. N.a., nessun dato d’inventario.
8. Logica condivisa, nessuna modifica al layout. Nessuna prova visiva.
9. Sì, verifiche sulle copie in entrambi gli ordini e sulla riserva di Acrobazia.
10. Sì, conteggi ricavati dai log e dai file di avanzamento.
11. Sì, manuali e descrizioni sopra, inclusi casi di sovrapposizione e soglia.
12. Advisor non disponibile, nessuna consultazione.
13. N.a., nessuna nuova regola specifica per altri talenti.
14. Test mirati dell’area e dei sette PG. Esclusi gli altri cinquanta PG.
15. Sì, lettori indicati sopra e confronto finale dei derivati.
16. Sì, controllo della copia della musa tramite genitore e del numero di voci ripetibili già presenti.

### Non verificato

**test:guardie non eseguito.** Il limite di un fork è impostabile. Restava attivo l’altro Vitest dello strato comandi, che `docs/DELEGA.md` vieta di sovrapporre alle guardie. La lettura CIM è stata negata e la richiesta di elevazione non è andata a buon fine. Il log e il file di avanzamento confermano il passaggio da 8 a 9 PG su 29 durante le verifiche, con fine stimata alle 22:16 locali.

Nessun browser, suite completa, build, `tsc -b` o CI. Nella costruzione di rogue-29 rimane la voce già segnalata `witch-dedication/tradizione repertorio` fra i dati mancanti, fuori dal confronto di rimozione. Il correttivo previene la doppia scelta manuale in costruzione. Nessuna migrazione delle scelte già salvate.

Lezione nuova in `docs/lezioni/test-tipi-lint.md` sul limite di un fork con `VITEST_MAX_FORKS`. Candidato strumento per il banco, mostrare in caso di errore le copie preesistenti con livello e genitore accanto al totale.

ESITO: PG rossi da 7 a 0, tsc verde sì, guardie verdi no

## Correttivo 14

### Esito e comportamento

R37 riprodotto e corretto su `claude/bug-banco-4`, punta iniziale `81dd9ec79`. Nessun commit. Il registro delle eccezioni è invariato.

In `SkillTrainingModal.tsx` le caselle si inizializzano una volta dalle scelte salvate. A ogni modifica la finestra passa le caselle correnti a `getSkillTrainingOffer` in `skillActions.ts`. Il ricalcolo senza scelte manuali conserva le concessioni indipendenti. Quello con le caselle correnti riserva le sostituzioni attive. Con Società selezionata, Acrobazia è già concessa e il giocatore spende un solo posto. Tolta Società, Acrobazia è subito selezionabile. Dopo «Applica» la scelta manuale è Acrobazia e la Dedizione dà Società.

*Player Core*, p. 222, Witch Dedication. Se il personaggio è già addestrato nell’abilità del patrono, ne sceglie un’altra. La descrizione Foundry dice «if you were already trained in it, you instead become trained in a skill of your choice».

Altri lettori controllati: `sessione.addestramento` parte dalle scelte salvate e aggiunge solo abilità libere. Il comando non deseleziona Società. In `strati/proprieta.ts`, `rispondi` rilegge le opzioni del talento con `getFeatPlanChoices` sulla scheda corrente a ogni risposta. La replica di «Applica» passa a `buildSkillTraining` le scelte del passo registrato. Nessuna modifica al banco. Percorsi documentati in `docs/MAPPA-APP.md` §2.9.

### Test visti rossi prima del fix

`src/components/desktop/SkillTrainingModal.positions.dom.test.tsx` › «tolta Società, si può scegliere Acrobazia e applicare nella stessa finestra». Sul Ladro Truffatore Mistico di 1° con Coro Politico il pulsante Acrobazia aveva ancora `disabled = true` dopo la deselezione di Società. La prova in italiano controlla anche il numero di caselle selezionate all’apertura, la singola applicazione, la scelta salvata ed entrambi i gradi ricalcolati.

### Comandi eseguiti

Vitest con massimo due fork, 334/334 verdi in nove file. Inclusi tre file DOM della finestra, `CharacterSheetPage.statActions.dom`, `skillActions`, `skillTrainingSlots`, `planChoices`, `featPlanChoices.banco` e i 165 test di `src/certificazione/eccezioni.test.ts`. Il primo controllo dei tipi ha rilevato un parametro implicito `any` nella nuova prova. La prova ora passa gli argomenti tipizzati della chiamata a `applySkillTraining`.

Verdi `npx.cmd tsc -p tsconfig.json --noEmit` e `npx.cmd eslint` sui tre file TypeScript modificati. Dopo la correzione dei tipi, 363/363 verdi in sette file, ripetendo il DOM di R37 e le eccezioni insieme a `dedizioniGiaAddestrate`, `featSkillGrantWalk`, `rogueEldritchTrickster`, `featPlanChoices` e `skillIncreaseOrder`.

Con `vitest.cert.config.ts` e massimo due fork, 90/90 verdi in 642,33 s. Sono 78 prove di `sessione.cert.test.ts`, comprese le costruzioni dei 57 PG del seme 1, e 12 di `proprieta.cert.test.ts`, compresa la ripresa delle risposte dopo la sostituzione di Acrobazia.

Comando del correttivo 13 per la sola rimozione di rogue-29, con `CERT_PROGRESSO` nella nuova cartella `c14-rimozione` dello scratchpad.

```powershell
$env:CERT_PARTI='57'
$env:CERT_PARTE='28'
node node_modules/vitest/vitest.mjs run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1 --config vitest.cert.config.ts src/certificazione/strati/scelte.cert.test.ts -t 'verifica la rimozione di ogni voce'
```

Verde in 72,85 s. `CERT_L8_PROPRIETA` riporta il solo `rogue-29` e nessuna causa. Rimosse 46 voci, provate 5 concessioni, zero copie in eccesso ed elenco degli errori vuoto. Avanzamento 1/1 e zero scarti. Nella costruzione delle 131 caselle resta la voce nota `witch-dedication/tradizione repertorio` fra i dati mancanti, fuori dal confronto di rimozione.

**test:guardie: verde** in 633 s con `npm.cmd run test:guardie`. Principale 96 file, 6.048 prove superate e 32 saltate. Audit 14 file, 195 superate e 3 saltate. Isolati 3 file e 14 superate. Dati rigenerati senza variazioni. La sandbox ha negato la lettura CIM e la richiesta di elevazione non è andata a buon fine. Prima dell’avvio, `Get-Process` mostrava un solo processo Node residuo, avviato quattro giorni prima e fermo a 0,25 s di CPU per tutta la verifica.

Verdi `git diff --check` e `npm.cmd run check:delegato -- --base 81dd9ec79 --no-tsc` con i cinque file in `--allow` e `VITEST_MIN_FORKS=1 VITEST_MAX_FORKS=2`. Verificate le fixture QA e i due file di test vicini. Tipi controllati separatamente.

### Checklist del correttivo 14

1. Sì, prova DOM rossa prima della modifica e verde dopo.
2. N.a., nessuna stringa nuova.
3. Sì, clic sui pulsanti italiani Società e Acrobazia.
4. N.a., nessun nuovo rilevatore di talenti.
5. N.a., il difetto riguarda le scelte nella finestra al 1° livello e non cambia le soglie.
6. N.a., nessuna modifica al pannello situazionale.
7. N.a., nessun dato di inventario.
8. Finestra condivisa tra desktop e mobile, verificata nel DOM. Nessun CSS o layout modificato.
9. Sì, Acrobazia concessa resta disabilitata e la sola scelta iniziale è Società.
10. Sì, risultati e file controllati sul diff e sugli esiti dei comandi.
11. Sì, testo e manuale riportati sopra. Provata la fine della sovrapposizione prima di applicare.
12. Advisor non disponibile, nessuna consultazione.
13. N.a., nessuna regola specifica estesa ad altri talenti.
14. Sì, test della finestra, dei posti, delle Dedizioni e del piano indicati sopra.
15. Sì, controllati i percorsi della finestra e del banco.
16. Sì, dopo «Applica» resta un solo posto manuale occupato ed entrambe le abilità risultano addestrate.

### Non verificato

Nessun browser, suite completa, build, `tsc -b` o CI. Nessuna migrazione delle scelte salvate. La prova di rimozione è limitata a rogue-29 come richiesto. Nessuna decisione richiesta.

ESITO: R37 chiuso sì, tsc verde sì, guardie verdi sì

## Correttivo 15

**R35, bard-09 al 19° livello.** Il difetto era nel banco. L'app e il piano rispettano la regola. Sul branch `claude/bug-banco-4`, base `b52257c12`, ho modificato `src/certificazione/strati/comandi.cert.test.ts`, questo report e le lezioni sui test. Nessuna modifica al registro delle eccezioni.

Nel log della parte 1/2, dopo 22 PG completati nei **comandi**, l'ultimo è bard-07. Seguono le righe di bard-09 fino al 18°. Bard-19 chiude invece i **pannelli**. Ho verificato il successore di bard-07 con `parte(pianoIntero(), '1', '2')`. L'indice globale di bard-09 è 45 su 57 PG, contando da zero. Con la divisione 45/57 `campionePer('comandi')` ha restituito solo bard-09.

### Regola e prova

*Treasure Vault Remastered*, p. 118, e JSON Foundry `VRCBTEyrcBf7auGz` concordano. Legendary Tattoo Artist è un talento di livello 15, richiede Tattoo Artist e maestro in Artigianato. «You become legendary in Crafting.» La regola `ActiveEffectLike` porta il grado a 4. La soglia di tre livelli riguarda i bonus dei tatuaggi magici. *Player Core*, p. 29, permette di ordinare i passi del passaggio di livello e di soddisfare un prerequisito prima di scegliere il talento nello stesso livello.

Ho rieseguito il copione con `Sessione.esegui` e verificato `checkSlotFeatPrerequisites` prima e dopo l'aumento. Artigianato è fra gli addestramenti iniziali, Tattoo Artist arriva al 10° e l'aumento del 17° dà esperto.

| Passo al 19° | Artigianato | Riscontro |
|---|---|---|
| Ingresso nel livello | esperto | Manca `master in Crafting` |
| Aumento di abilità | maestro | `met: true`, nessun motivo di esclusione |
| Legendary Tattoo Artist e salvataggio | leggendario | Il talento applica il grado fisso |
| Riapertura dell'aumento | esperto | L'anteprima esclude l'aumento corrente e rinvia il grado del talento |

R35 imponeva maestro già all'ingresso del livello. Ora ricava il grado precedente dal comando di abilità di quel livello. Se il piano richiede di raggiungere maestro, il menu deve partire da esperto. Se il prerequisito era già coperto, il banco continua a esigere maestro. Controlla inoltre che la riga sia offerta e il grado finale sia leggendario.

Altri lettori controllati: `azioni.copione`, `sessione.talento` e il comando di abilità, `getSkillProficienciesBeforeIncrease`, `deferSkillUpgrade`, `SkillIncreaseModal`, `getIncreasableSkills` e la verifica della selezione in `comandi.ts`. Il diff dei correttivi 13 e 14 riguarda l'offerta degli addestramenti e le scelte correnti in `SkillTrainingModal`. Il PG ha già Artigianato fra le scelte manuali e la sequenza dei due aumenti coincide con il piano. I due correttivi non causano il rosso.

### Test visti rossi prima del fix

`comandi.cert.test.ts` › L9 sulla scheda vera › apre e richiude i comandi in due ordini e verifica la vista contro il piano nel log del giro. Riprodotto lo stesso errore con il campione isolato e con la nuova regressione «R35 ammette maestro ottenuto con l’aumento prima del talento nello stesso livello» (esperto ricevuto, maestro atteso). Rimossa la diagnostica temporanea.

### Verifiche del correttivo 15

Comando della prova isolata in PowerShell

```powershell
$env:CERT_PARTI='57'
$env:CERT_PARTE='45'
node node_modules/vitest/vitest.mjs run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1 --config vitest.cert.config.ts src/certificazione/strati/comandi.cert.test.ts -t 'apre e richiude i comandi in due ordini e verifica la vista contro il piano'
```

Verde in 404,13 s. Un solo test eseguito, solo bard-09, livelli 1–20, 80 viste, 7.512 comandi, 1.483.064 testi e zero scarti. Il primo filtro con il separatore ` > ` del log aveva saltato tutti i test. Il comando sopra usa il solo titolo della prova.

- `node node_modules/vitest/vitest.mjs run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1 --config vitest.cert.config.ts src/certificazione/strati/comandi.cert.test.ts -t 'L9 regressioni dei comandi'` verde, 27 prove superate.
- `node node_modules/vitest/vitest.mjs run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1 src/utils/printSheet.banco.test.ts src/utils/skillActions.test.ts src/utils/skillIncreaseOrder.test.ts src/certificazione/eccezioni.test.ts` verde, 249 prove superate di cui 165 sulle eccezioni.
- `npx.cmd tsc -p tsconfig.json --noEmit` e `npx.cmd eslint src/certificazione/strati/comandi.cert.test.ts` verdi.
- **test:guardie: non eseguito** come da brief. Il log della parte 0 si ferma a rogue-21, livello 15, senza conferma della fine del processo.
- `npm.cmd run check:delegato -- --base b52257c12 --no-tsc --allow "src/certificazione/strati/comandi.cert.test.ts,docs/report/bug-banco-4.md,docs/lezioni/test-tipi-lint.md"` con `VITEST_MIN_FORKS=1` e `VITEST_MAX_FORKS=1` è rosso solo per «No test files found». La configurazione principale esclude `*.cert.test.ts`. Verdi area, residui, parità i18n, dati, lint e fixture QA. Tipi e prove di certificazione eseguiti separatamente come sopra. `git diff --check` pulito.

### Checklist del correttivo 15

1. Sì, errore riprodotto sul campione e nella regressione prima del fix.
2. N.a., nessun testo dell'interfaccia modificato.
3. N.a., nessun nuovo nome visibile.
4. Sì, talento con ID Foundry nel Bardo e slug nel Ladro.
5. Sì, controllato il passaggio dal 18° al 19° e poi al 20° sul Bardo, oltre al caso del Ladro al 15°.
6. N.a., nessuna voce situazionale.
7. N.a., inventario invariato.
8. Sì, viste a 1440 e 375 in italiano e inglese nel DOM.
9. Sì, verificati separatamente aumento a maestro e talento a leggendario.
10. Sì, valori ricavati dal log e dalla riproduzione.
11. Sì, manuali e description riportati sopra.
12. Advisor non disponibile, nessuna consultazione.
13. N.a., nessuna estensione ad altri talenti.
14. Sì, test pertinenti elencati sopra. Il giro L9 è limitato al PG richiesto.
15. Sì, verificati copione, prerequisiti, ricalcolo, anteprima e menu.
16. Sì, con due aumenti di Artigianato il controllo sceglie quello del livello corrente.

### Non verificato

Nessun browser reale, giro integrale, suite completa, build, `tsc -b` o CI. Nessun cambiamento visivo da ricontrollare nel browser e nessuna decisione richiesta.

Lezione nuova: `docs/lezioni/test-tipi-lint.md` — il separatore fra gruppo e test nel log può far saltare tutte le prove con uscita 0. Controllare il conteggio e l'id del PG.

Lezione nuova e candidato strumento: `docs/lezioni/test-tipi-lint.md` — distinguere in `check:delegato` i test di certificazione da quelli della configurazione principale e segnalare la necessità del filtro mirato.

ESITO: rosso chiuso sì, app cambiata no, tsc verde sì
