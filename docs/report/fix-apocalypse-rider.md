# Apocalypse Rider e piccole pulizie

## Esito

Fatto. Branch `claude/fix-apocalypse-rider` da `origin/lavoro/migliorie-6` (71febcc7f), PR in bozza verso `lavoro/migliorie-6`.

- La cavalcatura dell'Apocalypse Rider ora avanza: agile o selvaggia con la Dedizione, una specializzazione per ogni «Ecco, un Cavallo Pallido», volo con «Terrore Notturno».
- Le tre pulizie della #712 sono fatte.
- **Aggiunto dopo (commit separati dopo `5997aecf4`):** il «Special» della Dedizione. Sulla carta della cavalcatura un menu sceglie l'attacco senz'armi che sale di un dado; la scelta si salva e il danno scritto la mostra. I compagni non hanno un tiro dei danni (solo il tiro per colpire), quindi il dado più grande sta nella formula scritta.
- **Dopo la revisione (terzo pezzo):** unita `origin/lavoro/migliorie-6` (2f4321006, con #714 e #713; nove file in conflitto); il volo di Terrore Notturno si riallinea al terreno dopo il bonus dell'anima consumata; Soul Vessel Mount vale solo sulla cavalcatura apocalittica; sulla carta della cavalcatura due interruttori di Terrore Notturno che applicano il bonus.
- **Controlli finali (via del coordinatore, su `eda76dfd1` con la base 14e7623f7 unita):** `check:delegato` e `test:guardie` verdi.

## File e comportamento

- `utils/companionStage.ts`: la Dedizione è un talento da compagno incredibile, «Behold, a Pale Horse» uno da specializzazione. Valgono solo per i tipi con la capacità speciale Cavalcatura (cavallo, drago da sella, unicorno, elefante, rinoceronte, triceratopo e i tipi Custom Pack). Nuova `getApocalypseMountPerks`.
- `data/pets.ts`: Terrore Notturno dà il volo pari alla Velocità sul terreno a chi non vola; due voci nuove sulla carta, «Cavalcatura Apocalittica» (1 azione per turno anche senza comandarla) e «Terrore Notturno» (il resto del testo, bonus notturno compreso).
- `utils/companionStats.ts`: passa i due dati alla carta.
- `utils/animalCompanion.ts`: le finestre di classe guardano il tipo del compagno.
- `utils/featurePlanChoices.ts`: la scelta agile / selvaggio del compagno di classe compare nel piano anche con la sola Dedizione.
- `utils/classCompanionMigration.ts`: la Dedizione è nella copia dei talenti «incredibile».
- `audit/compagniAnimaliLib.ts`: le due voci nuove nella tabella dei talenti di avanzamento.
- Pulizie: tolte `isValidArmorPropertyRune` e `getAvailableArmorPropertyRunes` (nessun lettore); tolto il blocco vuoto su `shouldResetDailyUses` in `SpellGrantingConfig.tsx` (l'azzeramento vero è in `recalcModifiers.resetItemDailyUses`); `armorPenalties.ts` dà `0` e non `-0`.
- QA: `__fixtures__/qaFixturesApocalisse.ts`, fixture `AR1` e `AR2`, README, istantanea `strikeDamage.json` (solo righe aggiunte), `MAPPA-APP.md` §2.14.

### «Special» della Dedizione (secondo pezzo)

- `types/character.ts`: nuovo campo facoltativo `apocalypseAttack` (nome inglese dell'attacco del tipo) su `AnimalCompanionData` e `ClassCompanionState`.
- `data/pets.ts`: `nextDamageDie` (d4 → d12, un d12 non sale) e l'opzione `boostedAttack`: cambia solo il dado dell'attacco scelto; il numero di dadi, i bonus e i dadi aggiuntivi di un altro tipo restano.
- `utils/companionStats.ts`: l'opzione passa solo se il compagno è la cavalcatura (talento al livello, tipo con Cavalcatura).
- `utils/animalCompanion.ts` e `utils/classCompanionMigration.ts`: la scelta si salva nel campo di classe e sopravvive all'unione dei doppioni.
- `utils/companionStage.ts`: `canBeMount` esclude gli «altri compagni» del Custom Pack (gradi fissi, non sono compagni animali). Prima ricevevano da Apocalypse Rider le due voci e il volo.
- `components/desktop/pets/CompanionApocalypseAttack.tsx` (nuovo), montato in `CompanionView`: menu «Energie daimoniche» con «Nessuno» e gli attacchi che possono salire; stile in `pet-attack-rolls.css`.
- Regola: «If you already have an animal companion with the mount special ability, it becomes your apocalypse mount […] In such a case, one of your companion's unarmed attacks increases one die size.» Player Core, aumento del dado: d4, d6, d8, d10, d12; mai oltre d12 e mai due volte.

### Dopo la revisione (terzo pezzo)

- `data/pets.ts`: il riallineamento del volo di Terrore Notturno viene dopo il bonus di stato dell'anima; opzioni `inDarkness` (+3 m al volo, per ultimo) e `maneuveringInFlight` (+2 ad Acrobazia, con la scritta «per Manovrare in Volo»); `nightTerrorManeuver` dice se la cavalcatura volava già.
- `utils/companionStage.ts`: `hasSoulVesselMount(pg, compagno)` chiede la cavalcatura apocalittica. Lettori aggiornati: `SoulVesselControl` (bottone) e `companionStats` (Velocità e competenza mitica).
- `components/desktop/pets/CompanionNightTerrorSwitches.tsx` (nuovo): gli interruttori, solo sulla carta.
- `types`, `animalCompanion`, `classCompanionMigration`: i due stati si salvano sul compagno, anche di classe.
- `PetsPanel` e `ClassCompanionPanel`: la riga di Acrobazia dice «per Manovrare in Volo» quando il +2 è acceso.
- `audit/testoItComponenti.ts`: montati il menu del dado e gli interruttori.
- Test della #714: ai PG di prova di `soulVesselMount.test.ts` e `SoulVesselControl.dom.test.tsx` ho aggiunto la Dedizione, prerequisito del talento. Nessuna attesa allentata.
- QA: fixture `AR3` e `AR4`, istantanea `strikeDamage.json` (90 righe aggiunte, nessuna tolta).

### Regola (War of Immortals, archetipo Apocalypse Rider; testo uguale alle description JSON)

- Dedizione (12°): «Your apocalypse mount can be any mature animal companion with the mount special ability […] Choose whether your apocalypse mount is a nimble or savage animal companion. During an encounter, even if you don't use the Command an Animal action, your apocalypse mount can still use 1 action on your turn to Stride or Strike.»
- Behold, a Pale Horse (14°): «Your apocalypse mount gains one specialization of your choice. […] You can select this feat up to three times. […] can't have more than three specializations.»
- Night Terror (16°): «Your apocalypse mount gains a fly Speed equal to its land Speed. If it already has a fly speed, it gains a +2 circumstance bonus to Acrobatics checks to Maneuver in Flight. At night […] +10-foot circumstance bonus to its fly Speed […]».

### Altri lettori controllati

`CompanionView`, `CompanionSpecializations`, `PetsPanel`, `ClassCompanionPanel`, `rangerAnimalCompanion` / `druidAnimalCompanion` / `rangerFeatEffects` (tutti da `resolveCompanion`), `featurePlanChoices`, `classCompanionMigration`, audit dei compagni. Per le penalità: `printSheet`, `sheetStats`, `defenseDCs`, `inventorArmor`.

## Decisioni

1. **Solo cavalcature.** I talenti dell'Apocalypse Rider non toccano i compagni senza la capacità Cavalcatura (il lupo di un Signore delle Bestie resta com'è). I talenti da cavaliere già modellati non hanno questo filtro: non li ho cambiati.
2. **Più cavalcature:** se un PG ne ha due, avanzano entrambe, come con gli altri talenti da compagno. Nessuna spunta «questa è la cavalcatura».
3. **Compagni megafauna e dell'Addestratore** restano fuori: avanzano solo coi loro talenti, come prima.
4. **Compagno di classe:** resta maturo finché non si sceglie agile o selvaggio, come con Imposing Destrier. Quello della scheda Compagni parte agile, come gli altri.
5. **Corridore + Terrore Notturno:** scelto sul terreno alza anche il volo (che è pari al terreno); scelto sul volo alza solo il volo.
6. **Nome italiano** della voce sulla carta: «Cavalcatura Apocalittica», quello della description italiana della Dedizione.
7. **Unione dei doppioni vecchi:** la migrazione non conosce i tipi, quindi con la Dedizione salva «agile» anche per un compagno che non è una cavalcatura. Non ha effetto finché quel compagno non diventa incredibile per un altro talento; allora parte da agile, che si può cambiare.
8. **Di partenza «Nessuno».** Il testo dà il dado solo a una cavalcatura che il PG aveva già; la scheda non può saperlo, quindi lo decide il giocatore (la riga sotto il menu lo dice).
9. **Menu solo sulla carta della linguetta Compagni** (compagni di classe compresi). Le finestre di Ranger e Druido mostrano il dado più grande ma non hanno il menu.
10. **Nessun tiro dei danni nuovo.** I Colpi dei compagni tirano solo per colpire; danni e critici si tirano al tavolo dalla formula scritta, che ora ha il dado giusto. Le carte del critico dipendono dal tipo di danno, non dal dado.
11. **Nome del menu:** «Energie daimoniche» / «Daemonic energies», le parole della description della Dedizione (inglese e `feats.it.json`). Su indicazione del coordinatore l'aggettivo italiano di «daemon» è «daimonico» in tutti i testi, con la regola `daemonico-aggettivo` in `glossario-vietati.json` (vieta le forme italiane «daemonico/a/i/he»; il nome inglese «Daemonic …» usato come chiave resta).
12. **Interruttori solo sulla carta del compagno**, non anche nel pannello situazionale del PG; di partenza spenti; il riposo non li spegne (come le spunte del pannello). Le finestre di Ranger e Druido mostrano i numeri ma non hanno gli interruttori.
13. **+2 solo a chi volava già** (volo del tipo o dell'Auspicio): il testo lo dà al posto del volo nuovo. Nei dati base nessuna cavalcatura vola da sola: succede con l'Auspicio o con un tipo del Custom Pack.
14. **Fallimento critico → fallimento:** non si calcola; sta scritto nell'etichetta dell'interruttore del buio.

## Comandi eseguiti

- `npm run generate:pf2e-data`: dati invariati.
- `vitest run` sui 123 file di test che toccano compagni, armature e i file puliti (maxForks=2): 123 verdi, 3054 test, 2 saltati.
- `vitest run` su `qaFixtures`, `recalcIdempotent`, `featPlanCache.recalc`, `strikeDamageCaratterizzazione`: verdi dopo aver aggiunto le due fixture all'istantanea.
- `vitest run --config vitest.audit.config.ts src/audit/compagni.audit.test.ts`: 9 verdi.
- `npx tsc -b` e `npx eslint` sui file toccati: puliti.
- «Special»: `vitest run` sui test di compagni, carte, piano, fixture QA, i18n, `pets` e CSS (maxForks=2): 74 file verdi, 3554 test, 32 saltati. Audit `src/audit/compagni*` (`vitest.audit.config.ts`): 2 file, 24 test verdi. `npx tsc -b` ed eslint sui file toccati: puliti.
- Dopo l'unione: `generate:pf2e-data`, `tsc -b` pulito, 14 file di test (3168 test) verdi.
- Dopo la revisione: `vitest run` sui test di compagni, carte, anima, riposo, fixture QA, istantanee, i18n, `pets` e CSS (maxForks=2): 88 file, 3708 test, 32 saltati; unico rosso l'istantanea dei danni per le due fixture nuove, aggiornata e rilanciata verde. Audit `testoIt` e `compagni` (`vitest.audit.config.ts`): 3 file, 34 test verdi, 3 saltati.
- Controlli finali: `generate:pf2e-data`, `tsc -b` pulito.
- `check:delegato --base origin/lavoro/migliorie-6`: VERDE (50 file cambiati, eslint 0 su 29 file, fixture QA e 14 file di test cambiati verdi; «area» saltata perché senza `--allow`).
- test:guardie (con gli audit): tutto verde in 638 s (principale 94 file / 5449 test, audit 14 / 195, isolati 3 / 14).
## Checklist

1. Test rosso prima del fix: sì, vedi sotto.
2. Stringhe in due lingue: sì, le due voci nuove hanno `name`/`nameIt` e `description`/`descriptionIt`; le due chiavi del menu (`pets.animal.apocalypseAttack` e `…Hint`) e le tre degli interruttori (`inDarkness`, `maneuveringInFlight`, `skillToManeuver`) sono in `en.ts` e `it.ts`.
3. Niente inglese in italiano: sì, distanze in metri.
4. Slug e `_id`: sì; lo slug del loader è `behold,-a-pale-horse`, con la virgola.
5. Livello: sì (11/12, 13/14, 15/16).
6. Pannello situazionale: niente di nuovo lì; i due effetti situazionali di Terrore Notturno hanno l'interruttore sulla carta della cavalcatura e applicano il bonus.
7. Dati calcolati non salvati: sì, tutto derivato a ogni lettura.
8. Desktop e mobile: stesso `PetsPanel`; il menu nuovo ha l'altezza minima di 44 px sotto i 768 px; da ricontrollare alle due larghezze.
9. Doppia applicazione: sì; tre specializzazioni al massimo anche con Specialized Mount; Terrore Notturno non somma a un volo che c'è già.
10. Report = codice: sì.
11. Regola dal manuale: sì (sopra).
12. Advisor: sì, anche sul «Special» (prima del codice e a lavoro finito).
13. Estensione ad altri oggetti: n.a.
14. Test dell'area: sì, 123 file al primo pezzo, 74 per il «Special», 88 dopo la revisione.
15. Strade dello stesso dato: sì, vedi «Altri lettori controllati». Abilità dei compagni: le mostrano solo `PetsPanel` e `ClassCompanionPanel` (con l'etichetta del +2); `PetPreyBenefits` legge solo Sopravvivenza e `rangerFeatEffects` solo i gradi; stampa e GM non le leggono. Nessuna voce su Terrore Notturno o Soul Vessel nelle liste degli audit.
16. Collisioni: sì, un solo posto `companion-<classe>-advancement` nel piano; id nuovi delle capacità unici.

## Test visti rossi prima del fix

- `src/utils/apocalypseMount.test.ts`: 14 test su 14 rossi (stadio, filtro cavalcatura, carta di classe, piano, migrazione, specializzazioni, promemoria, volo).
- Stesso file, dopo la revisione: tre test sul piano rossi (scelte per compagni di classe che non c'erano; nessuna scelta sotto il livello della Dedizione). Corretti in `featurePlanChoices.ts`.
- `src/utils/armorPenalties.test.ts` › «gives 0, never -0»: i due casi rossi (`expected -0 to be +0`).
- Le due rimozioni di codice morto non hanno test: non cambiano il comportamento.
- «Special»: 10 test nuovi rossi prima del codice (sette in `apocalypseMount.test.ts`, tre in `components/desktop/PetsPanel.apocalypseAttack.test.tsx`).
- Revisione e interruttori: 10 test rossi prima del codice (cinque in `apocalypseMount.test.ts`, uno in `SoulVesselControl.dom.test.tsx`, quattro in `components/desktop/PetsPanel.nightTerror.test.tsx`).

## Misure CSS

Letta `docs/CSS-MAPPA.md`: sì. Toccato `pet-attack-rolls.css` (classe nuova `.pet-apocalypse-attack`, nessuno stile inline).

| Selettore | 1440 | 375 |
| --- | --- | --- |
| `.pet-apocalypse-attack select` | non misurato: nessun browser | non misurato: nessun browser (regola: alto almeno 44 px) |
| `.pet-night-terror label` | non misurato: nessun browser (regola: alto almeno 28 px) | non misurato: nessun browser (regola: alto almeno 44 px) |

## Da ricontrollare nel browser

Tutte a 1440 e a 375, in italiano.

1. Fixture `AR1-guerriero-cavalcatura-apocalisse-L16`, linguetta Compagni, carta «Pallido» (cavallo). Atteso: Stadio con menu «Agile» (scelto) / «Selvaggio»; CA 33; PF 168 / 168; Zoccolo +23, danni 2d6+7; Velocità sul terreno 12 m e di volo 12 m; tra le capacità «Cavalcatura Apocalittica» e «Terrore Notturno».
2. Stessa carta: nel menu Stadio scegli «Selvaggio». Atteso: CA 32, PF 168, Zoccolo +24, danni 2d6+9. Poi rimetti «Agile».
3. Stessa carta: nelle specializzazioni (0/1) scegli «Corridore». Atteso: 1/1; CA 34; PF 184 / 184; Zoccolo +25, danni 3d6+9; Velocità sul terreno 15 m e di volo 15 m.
4. Stessa fixture, carta «Fenrir» (lupo). Atteso: Stadio «Giovane (dai talenti)», CA 31, il blocco «Specializzazioni» non c'è, nessuna delle due capacità nuove.
5. Fixture `AR2-campione-destriero-apocalisse-L12`, linguetta Compagni, carta del cavallo. Atteso: Stadio «Maturo» con menu che offre «Agile» e «Selvaggio»; CA 27; PF 116 / 116; capacità «Cavalcatura Apocalittica», niente «Terrore Notturno».
6. Stessa carta: scegli «Agile». Atteso: CA 29, PF 128 / 128.
7. Stessa fixture riaperta da capo, piano di livello, 12°: sotto la Dedizione c'è **una sola** scelta «Compagno Incredibile: scegli come avanza il tuo compagno.» con «Agile» e «Selvaggio»; scegliendo «Selvaggio» la carta del cavallo mostra CA 28 e PF 128 / 128.
8. Fixture `AR1`, piano di livello, 12°: nessuna scelta «Compagno Incredibile» (il Guerriero non ha compagni di classe).
9. Fixture `AR1` in inglese, carta «Pallido»: le due capacità si chiamano «Apocalypse Mount» e «Night Terror», con testo inglese.

«Special» (fixture riaperte da capo):

10. `AR1`, carta «Pallido»: sotto le specializzazioni c'è il menu «Energie daimoniche», scelto «Nessuno», con la sola altra voce «Zoccolo (d6 → d8)» e la riga «Solo per una cavalcatura che avevi già: uno dei suoi attacchi senz'armi sale di un dado.»; Zoccolo danni 2d6+7. Carta «Fenrir»: nessun menu.
11. Stessa carta: scegli «Zoccolo (d6 → d8)». Atteso: Zoccolo +23, danni 2d8+7. Ricarica la pagina: la scelta resta. Metti Stadio «Selvaggio»: danni 2d8+9. Rimetti «Agile», poi scegli la specializzazione «Corridore»: danni 3d8+9.
12. Stessa carta: togli «Corridore» e rimetti «Nessuno» nel menu (Stadio «Agile»). Atteso: danni 2d6+7.
13. `AR2`, carta del cavallo: scegli «Zoccolo (d6 → d8)». Atteso: danni da 2d6+4 a 2d8+4; resta una sola carta del cavallo e la scelta resta dopo la ricarica.
14. `AR1` in inglese: menu «Daemonic energies», voci «None» e «Hoof (d6 → d8)», riga «Only for a mount you already had: one of its unarmed attacks goes up one die size.»
15. Ricette 10 e 11 a 375: il menu sta nella carta senza scorrimento di lato ed è alto almeno 44 px.

Revisione e interruttori (fixture riaperte da capo; a 1440 e a 375):

16. `AR3`, linguetta Compagni, carta «Pallido»: un solo interruttore, spento, «Di notte o senza luce solare naturale: +3 m alla Velocità di volo; i fallimenti critici per Manovrare in Volo diventano fallimenti»; «Velocità: 12 m, volare 12 m». Accendilo: «volare 15 m». Ricarica: resta acceso. Spegnilo: «volare 12 m».
17. `AR3`, carta «Pallido», interruttore spento: premi «Consuma l'anima (+36 PF)». Atteso: «Velocità: 18 m, volare 18 m», Zoccolo +33. Accendi l'interruttore del buio: «volare 21 m». «Il minuto è finito»: «Velocità: 12 m, volare 15 m», Zoccolo +25.
18. `AR3`, carta «Fenrir»: nessun interruttore e nessun bottone «Consuma l'anima».
19. `AR4`, carta del destriero: due interruttori, il secondo «Manovrare in Volo: bonus di circostanza +2 ad Acrobazia». Spenti: «Acrobazia +28 (Esperto)», «Velocità: 12 m, volare 12 m». Accendi il secondo: «Acrobazia +30 (Esperto) per Manovrare in Volo». Accendi il primo: «volare 15 m». Ricarica: restano accesi e la carta del cavallo è una sola.
20. `AR3` in inglese: «At night or without natural sunlight: …»; `AR4` in inglese: anche «Maneuvering in Flight: +2 circumstance bonus to Acrobatics» e, acceso, «to Maneuver in Flight» dopo Acrobatics.
21. A 375, ricette 16 e 19: le etichette vanno a capo dentro la carta, ogni riga alta almeno 44 px, niente scorrimento di lato.

**Ricetta I4b della #714 (`fix-innati-4.md`, riga 6, aggiornata): i numeri sono cambiati** perché quella scheda ha la Dedizione e il cavallo ora è agile. Nuovi attesi: PF 10/188 (non 10/152) e Zoccolo +25 (non +23); dopo «Consuma l'anima» PF 46/188, 18 m, Zoccolo +33 (non +31); a minuto finito e dopo il riposo Zoccolo +25.

## Non verificato

- Nessuna prova nel browser (come da brief): i numeri e i testi delle ricette vengono dai test e dai dizionari.
- La scelta nel piano è provata nei dati del piano (`getFeaturePlanChoices`), non a schermo.
- Il numero di pagina di War of Immortals: il txt non lo riporta.
- L'aspetto del menu «Energie daimoniche» e degli interruttori a 1440 e a 375: mai visto a schermo.
- `revisione-715.md` non l'ho trovato: ho lavorato dal messaggio del coordinatore.

## Visto di passaggio (non fatto)

- I Colpi di compagni, eidolon e costrutto non hanno un tiro dei danni nella scheda (solo il tiro per colpire).
- Immortal Ruin (20°): i tratti daemon, immondo ed empio della cavalcatura non si vedono sulla carta.
- Steal Death: la guarigione rapida della cavalcatura resta al tavolo (i bonus di Soul Vessel Mount li ha aggiunti la #714).
- La Velocità di volo dei compagni in italiano si legge «volare 12 m» (etichetta preesistente `pets.speed.fly`): «volo» sarebbe più naturale.
- `feats.it.json`: le description usano sia «cavalcatura apocalittica» sia «cavalcatura dell'apocalisse».

## Advisor

Sei consultazioni.

1. Prima del codice: bastavano due voci nelle tabelle dei talenti, più la copia della migrazione e l'audit; il «Special» a parte. Il filtro sulle cavalcature l'ho aggiunto contro il suo consiglio: i lettori passano già il dato intero del compagno, quindi costa un campo.
2. A lavoro finito: nel piano di livello la sola Dedizione creava scelte per i quattro compagni di classe anche se non c'erano. Corretto, con tre test; precisate due ricette e le decisioni.
3. Prima del «Special»: nessun tiro dei danni da costruire, di partenza «Nessuno», menu solo sulla carta, d12 fermo, Custom Pack a gradi fissi fuori.
4. A «Special» finito: una ricetta aveva il danno sbagliato (Selvaggio con Corridore fa 3d8+12, non 3d8+9; ora ha un test e i passi sono separati); nome del menu allineato alla description.
5. Dopo l'unione, prima dei fix: stato salvato lungo la stessa strada di `apocalypseAttack`, bonus del buio per ultimo, componenti nuovi nell'audit del testo, numeri di I4b da ricontrollare, fixture nuova invece di toccare le vecchie.
6. A lavoro finito: codice a posto; completati checklist e report, controllati gli altri lettori delle Abilità e le liste degli audit.
