# Revisione #656: seconda classe, PR 8 (privilegi e sistemi su tutte e due le classi)

- Branch `claude/seconda-classe-privilegi-sistemi`, punta `72fc1047d`.
- Base: `claude/seconda-classe-privilegi-unici` (merge-base `3e427afe7`).
- Report del delegato: `docs/report/seconda-classe-privilegi-sistemi.md`.
- Revisione in sola lettura: nessun test lanciato.

**Esito: 0 alte, 1 media, 0 basse.**

## M1 (media): `tsc -b` fallisce su `classSpeedBonus.test.ts`
- **Dove.** `src/utils/classSpeedBonus.ts:16` cambia la firma di `getClassSpeedBonus` da `Pick<Character, 'classId' | 'level'>` a `Character`. Il test già esistente `src/utils/classSpeedBonus.test.ts:10-13` passa invece oggetti letterali `{ classId, level }`.
- **Effetto.** `Character` ha campi obbligatori (`id`, `name`, `ancestryId`, …), quindi `tsc -b` dà errore di assegnazione su tre chiamate. Il `tsconfig.json` include tutto `src`, test compresi: si fermano `npm run build` e quindi il deploy. Il delegato dichiara `tsc` non lanciato.
- **Correzione, a scelta.**
  - (a) Firma larga con cast interno, come già fanno `isExemplarCharacter`, `isMonk` e `fistStrike` nella stessa PR: `getClassSpeedBonus(character: Pick<Character, 'classId' | 'level'> & Partial<Character>, armored)` e `hasClassFeatureOf(character as Character, 'Monk')`.
  - (b) Nel test, personaggi interi (`createEmptyCharacter()` con `classId` e `level`).
  - Consiglio (a): non tocca i chiamanti e resta coerente con gli altri rilevatori della PR.
- **Controllo.** `tsc -b` verde.
- **Altre firme cambiate.** Ho controllato anche `isBarbarian`: i chiamanti passano tutti un `Character` (`barbarianFeatEffects.ts:26,35`, `barbarianDualClass.test.ts`). I cast `character as Character` (`hasBestialRage`, `fistStrike`, `monkStrikeAlterations`, `gunslingerPrecision`, `exemplarStrikes`) partono da tipi `Pick`, sottotipi compatibili, quindi il cast compila. A runtime non si rompono su oggetti parziali: `getActiveSecondaryClassId` legge solo `variantRules?.dualClass` e `secondaryClassId`, e `secondClassDCFields` usa `classDCs?.find`.

## Cosa ho controllato

### Effetti applicati due volte
- **Stessa classe nelle due posizioni.** È impossibile: `getActiveSecondaryClassId` (`secondaryClassView.ts:94-96`) esclude `secondaryClassId === classId`, quindi `classViews` ha una vista sola.
- **Privilegio presente in tutte e due le classi** (Reflex Expertise del Mago e dello Stregone):
  - `reachedWithView` (`activeRules.ts:815-826`) lo tiene una volta, per `source.id`, sulla vista della prima classe;
  - `getClassFeatureRules`, `getAppliedClassFeatureRules`, i fatti `feature:<slug>` e `getReachedClassFeatures` ereditano la deduplicazione;
  - `situationalEffects.ts:914-915` ha tolto il suo ciclo per vista (PR 7) e ora usa solo `getClassFeatureRules`: niente doppia lettura.
- **Concessioni** (`classFeatureGrantedFeats.ts:70-71`):
  - stesso talento dallo stesso privilegio di due classi (Guerriero + Guardiano, Shield Block): una voce sola;
  - stesso talento da privilegi diversi (Guerriero `shield-block` + Magus `sparkling-targe`; Esemplare con la sua concessione in `exemplarImmanence.ts:399`): due tag diversi, ma il passo (b) di `ensureGrantedFeats` salta una concessione se c'è già una copia di un'altra fonte. Al ricalcolo successivo il risultato resta stabile.
- **Classi nei fatti della scheda.** `classSlugs` è un `Set`. `hasClassSlug` sostituisce i confronti su `classSlug` (`class:<slug>`, santificazione di Campione e Chierico, `fireworkTypeIsChosen`).
- **Scelte di classe** (`buildSheetFacts`, `activeRules.ts:996-1001`): le opzioni della prima classe vincono e quelle della seconda si aggiungono solo per chiavi nuove; le roll option si sommano.
- **Rilevatori diventati `hasClassFeatureOf`:** Spadaccino, Pistolero, Monaco, Guardiano, Comandante, Esemplare, Guerriero, Barbaro, Ladro, Ranger.
  - Rispondono una volta per personaggio. I sistemi che leggono la scelta della classe (stile, via, istinto, racket, vantaggio) passano da `viewForClass`, che con la classe come prima restituisce il personaggio stesso: comportamento invariato.
  - Sulla carta del Colpo:
    - Spadaccino (`weaponOptionalModifiers.ts:293-294`), Esemplare e Pistolero (`classFeatureStrikes.ts:268-302`): ognuno sulla sua vista, una chiamata sola;
    - `getAppliedClassFeatureRules(character)` porta ora anche le regole della seconda classe.
  - I due oracoli del delegato (A + B = massimo per voce di A e di B, nei due ordini) sono il controllo giusto contro i doppi; non li ho rilanciati.
- **Ladro.**
  - `isRogue` ora vale anche per la seconda classe. I suoi lettori sono l'Attacco Furtivo, le Debilitazioni migliorate/critiche, `canUseDexToDamage` e `getCharacterRacket`: tutti effetti al tavolo, non contabilità per classe.
  - `specializationSkills.ts:26-27` resta protetto da `character.classId === Rogue`: le abilità del racket si addestrano una volta, dalla vista giusta.
  - `hasArchetypeSneakAttack` esclude correttamente la seconda classe Ladro: niente Attacco Furtivo da archetipo sommato a quello di classe.

### Builder-mode
- Nessuna cancellazione per livello:
  - `ensureClassFeatureFeats` legge i privilegi a `MAX_LEVEL`;
  - `ensureClassArchetypeDedication` non guarda il livello del personaggio;
  - la riga di Combat Flexibility (`featurePlanChoices.ts:178-179`) ora dipende da `getCombatFlexibilityFeatCount > 0`, che sotto il 9° valeva già 0 anche prima: nascondere la riga non cancella `fighterFlexibility`.
- **Dedica della seconda classe** (`classArchetypeDedication.ts:134-165`):
  - sostituisce il talento della seconda classe al 2°, slot `secondClass`, e non quello della prima;
  - con la Classe Doppia spenta, o cambiando racket/via, la Dedica sparisce e lo slot resta vuoto, come per la prima classe quando cambia la specializzazione. È il comportamento già documentato («cambiare una scelta sostituisce la voce»).
- **Slot dei talenti di classe** (`classFeatSlotOf`, `classFeatureOf.ts:49-58`):
  - nella proiezione dà `'secondClass'` per la classe della proiezione e `'class'` per l'altra, quindi è corretto anche dalla finestra della seconda classe;
  - `getChampionFeats` esclude per la prima classe le voci `source: 'class'` con `slotType: 'secondClass'`, cioè le scelte manuali della seconda classe e la Dedica concessa;
  - Investigatore e Taumaturgo con `?? 'class'` restano come prima.

### Proiezione e ricalcolo
- Il marchio della proiezione è una chiave `Symbol` e sopravvive allo spread. `getReachedClassFeatures({ ...character, level: MAX_LEVEL })` su una proiezione resta quindi una proiezione con una vista sola, mai la vista di una vista.
- `recalculateCharacter` resta l'unico punto di ricalcolo: la PR aggiunge solo letture e un passo di `ensure*` già esistente.

### Regole (GMG pp. 192-193)
- «add everything from each class except Hit Points and starting skills [...] class features». Sono coerenti:
  - privilegi e azioni di entrambe;
  - Shield Block dal privilegio della seconda classe;
  - Movimento Incredibile del Monaco;
  - Ira e istinto;
  - Dedica dell'archetipo di classe nello slot della sua classe;
  - aure del Campione e del Comandante.
- La GMG non è tra i manuali .txt (già annotato nella #654); verificato sulle citazioni nel repo.
- **Masterful Hunter.** Ora è solo del Ranger (`weaponRange.ts:146-147`) e non più di «chi non è Vendicatore»: corretto, il Vendicatore non ha quel privilegio.

## Note, non rilievi
- **Costo di `hasClassFeatureOf`.** Con la Classe Doppia accesa ogni chiamata costruisce la vista (spread del personaggio). Ora la chiamano rilevatori frequenti: `isSwashbuckler` per abilità, `describe` per regola, `isExemplarCharacter` in una dozzina di punti. Non è un difetto; se il profilo della scheda rallenta, si può memorizzare la vista con una `WeakMap` per personaggio.
- **Nessun chiamante.** `getInvestigatorFeats`, `getThaumaturgeFeats`, `getWizardFeatsByLevel` e `getCharacterClassArchetype` non hanno chiamanti (dichiarato dal delegato).
- **Lotto di V, segnalato dal delegato:** il pannello delle Tattiche del desktop (`SheetTabContent.tsx:261`), la Strega in `featurePlanChoices.ts` e gli impulsi del Cineticista in `FeatBrowser.tsx` restano sulla prima classe. Sono funzioni mancanti della seconda classe da assegnare subito, come da decisione dell'utente.
- **Controlli non lanciati dal delegato:** `tsc` (vedi M1), `test:guardie`, `check:delegato`, suite completa, audit e build.

## Comandi eseguiti
- `git log` / `git diff --stat` da `3e427afe7` a `72fc1047d`.
- Diff di `activeRules.ts`, `classFeatureOf.ts`, `classFeatureGrantedFeats.ts`, `classArchetypeDedication.ts`, `classFeatureStrikes.ts`, `situationalEffects.ts`, `rogueRacket.ts`, `rogueAvenger.ts`, `weaponRange.ts`, `barbarianRage.ts`, `barbarianFeatEffects.ts`, `classSpeedBonus.ts`, `DesktopCharacterLayout.tsx`, `auraDefaultOn.ts`, `featurePlanChoices.ts` e dei rilevatori marziali.
- `git show` di `projectionMark.ts`, `secondaryClassView.ts` (righe 85-200), `ensureGrantedFeat.ts`, `specializationSkills.ts`, `fighterCombatFlexibility.ts` (`getCombatFlexibilityFeatCount`, `getEligibleFlexibilityFeats`), `classSpeedBonus.test.ts` e `tsconfig.json`.
- `git grep` dei chiamanti di `getReachedClassFeatures` / `getClassFeatureRules` / `getAppliedClassFeatureRules`, `isRogue`, `getCharacterRacket`, `getClassSpeedBonus`, `isBarbarian`, `isExemplarCharacter`, `hasBestialRage` e degli slot `secondClass`.
- Nessun test e nessun `tsc` lanciati (sola lettura; controlli pesanti al coordinatore).

## Da ricontrollare nel browser (italiano)
1. **Mago + Spadaccino (Battledancer), 9°, Classe Doppia accesa.** Carta dello stocco: ci sono le spunte di Bleeding Finisher e di Flamboyant Cruelty; con la spunta del panache accesa, il danno di Colpo Preciso.
2. **Mago + Pistolero (cecchino), 9°.** Carta del moschetto: precisione di Slinger's Precision e spunta «One Shot, One Kill». Con Pistolero + Mago i valori sono uguali.
3. **Mago + Guerriero, 9°.**
   - Piano dei privilegi: c'è la riga «Flessibilità in combattimento», con talenti da Guerriero di livello ≤ 8.
   - Scelto il talento, compare una volta.
   - Shield Block compare una volta tra i talenti.
   - Riportando il livello all'8 la riga sparisce; tornando al 9 il talento scelto è ancora lì.
4. **Guerriero + Magus (Sparkling Targe), 7°.** Shield Block compare una volta sola tra i talenti, anche dopo due ricalcoli (per esempio cambiando livello avanti e indietro).
5. **Mago + Comandante, 1°, sul telefono.** Linguetta Azioni: c'è il pannello delle Tattiche e si prepara una tattica.
6. **Mago + Pistolero (Spellshot), 2°.**
   - Tra i talenti della seconda classe al 2° c'è la Dedica di Spellshot al posto del talento da Pistolero.
   - Il talento del Mago al 2° resta.
   - Spenta la Classe Doppia, la Dedica sparisce; il talento del Mago resta.
7. **Mago + Campione, 2°.** Finestra del Campione, linguetta dei talenti: compaiono i talenti del Campione, non quelli del Mago. L'Aura del Campione è accesa di partenza nel pannello situazionale.
8. **Mago + Monaco, 3°, senza armatura.** Velocità +3 m (10 ft); con un'armatura il bonus sparisce.
9. **Guerriero + Barbaro (animale), 1°.** Linguetta Azioni: c'è il tasto dell'Ira; accesa l'Ira, gli attacchi di mascelle/artigli dell'istinto animale sono sulla scheda.

---

# Delta: da 72fc1047d a 3eb99b0ce

**Esito: 0 alte, 0 medie, 0 basse. M1 risolta.**

Il delta contiene l'unione della #654 (`d117c7a64`), già rivista lì (deltas 3e427afe7 e fcdd9c0ae) e unita in `lavoro/migliorie-6`. La fusione non tocca le righe della #656 in `activeRules.ts` e `classFeatureOf.ts`; in `weaponOptionalModifiers.ts` arriva solo lo spazio di `dbb0d5127`. Ho rivisto il commit nuovo `3eb99b0ce`.

## Cosa ho controllato
- **M1** (`classSpeedBonus.ts:16-18`). La firma torna `Pick<Character, 'classId' | 'level'> & Partial<Character>`, con `hasClassFeatureOf(character as Character, 'Monk')` dentro: lo stesso schema di `isExemplarCharacter` e `isMonk`. Le chiamate di `classSpeedBonus.test.ts:10-13` con `{ classId, level }` compilano di nuovo, e i chiamanti di produzione (`recalcMovementSenses.ts:164`, `MonkModal.tsx:86`) passano un personaggio intero.
- **`getActiveFeats` nei lettori di Mago, Investigatore e Taumaturgo** (builder-mode, il punto chiesto):
  - `getActiveFeats` (`featSlotUsage.ts:78-80`) filtra soltanto. Toglie le voci inattive per variante: slot `archetype` con l'Archetipo Gratuito spento, slot `secondClass` e concessioni della seconda classe con la Classe Doppia spenta, talenti di abilità della sola seconda classe. **Non ha filtro di livello, non riscrive `level` e restituisce gli stessi oggetti.** I livelli dei talenti restano quelli salvati.
  - `getWizardFeatsByLevel` confronta ancora `feat.level === level` sul valore salvato.
  - Le voci di livello futuro restano nell'elenco: il commento a `wizardSimpleFeats.ts:227` lo dice («planned entries included»), e le voci di `READERS` in `featLevelReaders.audit.test.ts` sono marcate `'elenco'` per lo stesso motivo.
  - L'unica differenza di comportamento:
    - con la Classe Doppia spenta, le voci di classe concesse dalla seconda classe non compaiono più tra i talenti della prima. È corretto: sono inattive;
    - nella proiezione la variante è per forza accesa (la proiezione esiste solo così), quindi la finestra della seconda classe vede tutti i talenti del suo slot `secondClass`.
  - Dal report del delegato, questi quattro lettori non hanno ancora chiamanti di produzione.
- **`characterHasImpulses`** (`DesktopCharacterLayout.tsx:114-116`). Con `hasClassFeatureOf(character, 'Kineticist')`, Mago + Cineticista ha la linguetta Impulsi; con la variante spenta no. Il ramo della Dedica del Cineticista (`getEffectiveFeats`) è invariato. Il test DOM nuovo copre tutte e due le direzioni.
- **Chiavi dell'oracolo sul consumatore** (`consumerOracleDualClass.test.ts:67,71`). Prima le chiavi usavano `f.source`, `g.toggle ?? g.id`; ora usano `f.name` e `g.toggle`. Il nuovo `f.name` distingue le voci fisse per nome (Spirit Striking, Slinger's Precision) invece di una stringa vuota: l'oracolo è più severo, non più debole.
- **Commento dello scanner** (`featSlugUnknownLib.ts:51`). Ora descrive la regola senza attribuirla a featSlugConstantsLib: risolta la nota del delta fcdd9c0ae della #654.

## Note, non rilievi
- `g.toggle` nella chiave dell'oracolo, se un gruppo non avesse interruttore, diventerebbe la stringa «undefined». È solo un'etichetta di test, uguale nei due lati del confronto: nessun effetto.
- Non ho lanciato `tsc`, test né guardie: restano i controlli del coordinatore. Il delegato ha aggiunto i tre file a `READERS`, e `rawFeatsReads` dovrebbe ora essere verde.

## Comandi eseguiti
- `git log --oneline` e `git diff --stat` da `72fc1047d` a `3eb99b0ce`.
- `git show 3eb99b0ce`: sorgenti e test.
- `git show 3eb99b0ce:src/utils/featSlotUsage.ts`: righe 25-120, cioè `isInactiveSecondClassGrant`, `isInactiveArchetypeFeat`, `getActiveFeats`, `getEffectiveFeats`.

## Da ricontrollare nel browser
10. **Mago + Cineticista, 1°, Classe Doppia accesa.** C'è la linguetta Impulsi; spenta la variante, la linguetta sparisce.
11. Le righe 1-9 sopra restano valide. Per la riga 8 (Monaco) la correzione M1 è solo di tipo: il comportamento non cambia.
