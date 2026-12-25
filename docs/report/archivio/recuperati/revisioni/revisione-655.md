# Revisione #655: seconda classe, PR 9 (pannelli e lettori), di V

- Branch `claude/seconda-classe-pannelli`, punta `8d4fff1a9`.
- Base: `claude/seconda-classe-privilegi-sistemi` (#656), merge-base `3eb99b0ce`.
- Report del delegato: `docs/report/seconda-classe-pannelli.md` nel suo branch.
- Revisione in sola lettura: nessun test lanciato.

**Esito: 0 alte, 0 medie, 1 bassa.**

## B1 (bassa): la riga del primo maleficio sta sotto la prima classe
- **Dove.** In `src/utils/featurePlanChoices.ts:192` la riga `witch-hex` usa sempre `parentId 'class'`. In `levelSections.ts:732` una scelta del piano si aggancia alla riga con `id === parentId`.
- **Effetto.** Con la Strega come seconda classe, al livello 1 la scelta dei malefici compare sotto la riga della prima classe (per esempio «Guerriero»). La seconda classe ha una riga sua (`id: 'secondaryClass'`, `levelSections.ts:380`), dove la mette già la scelta d'abilità della seconda classe (`featurePlanChoices.ts`, `second-class-skill`). Funziona, ma al tavolo chi cerca il maleficio sotto «Strega» non lo trova lì.
- **Correzione.** Il genitore dipende dalla classe:
  ```ts
  add('witch-hex', classFeatSlotOf(character, 'Witch') === 'secondClass' ? 'secondaryClass' : 'class', …)
  ```
  Un'asserzione `parentId === 'secondaryClass'` va aggiunta al test `secondClassPanels.dom.test.tsx:370`.
- **Spazio mancante.** Nella stessa riga manca lo spazio in `add('witch-hex','class', …`.
- **Combat Flexibility (#656, `featurePlanChoices.ts:178-185`).** Ha lo stesso schema, ma le sue righe sono al 9°/15°, dove al livello non c'è una riga `class` a cui agganciarsi: si vede come scelta a sé. Non lo segnalo.

## Cosa ho controllato

### Doppia applicazione rispetto ad activeRules (#656)
- **Azioni di classe** (`characterActions.ts:242-248`). Si costruisce un elenco di id per vista e il filtro usa `includes`, quindi un id presente due volte non duplica l'azione. Le azioni dei privilegi (`featGrantedActions`, che con la #656 legge le due classi) passano dallo stesso `includedActionIds`.
  - Il test «niente doppioni» (`secondClassPanels.dom.test.tsx:219-238`) è fatto bene: Mago + X al 17°, 8 classi. Confronta le ripetizioni delle azioni con il riferimento della classe sola, e richiede zero ripetizioni in talenti, lingue, buff e resistenze.
- **Blocco con lo Scudo del Taumaturgo** (`thaumaturgeImplement.ts:548-560`). Ha un suo tag di concessione e convive con quello di `classFeatureGrantedFeats` (Guerriero/Campione/Guardiano seconda o prima classe) grazie al passo (b) di `ensureGrantedFeats`.
  - Con lo Scudo come primo implemento (livello 1), resta la copia di chi la scrive per primo.
  - Con lo Scudo come secondo implemento (livello 5) e un Guerriero, dopo un ricalcolo ci sono due voci (5 e 1). Al ricalcolo seguente quella del Taumaturgo cade, perché la copia del Guerriero ha un livello minore o uguale. Nel frattempo `getEffectiveFeats` scarta la copia ridondante (`redundantFeatCopies`), quindi l'effetto è sempre uno.
- **Incrementi di abilità del Taumaturgo (9/17) e abilità del Tomo.** Si leggono una volta sola, in `recalcAbilitiesSkills.ts:428,440`, sul personaggio intero. `secondClassSkills.ts` non li richiama sulla vista. Quelli del Tomo sono gradi (vince il più alto).
- **Divine Effusion** (`applyOracleFreeCasts`). La chiama solo `characterRecalculator.ts:230`, una volta, sulla risorsa del personaggio. La proiezione torna indietro intatta da `recalculateCharacter`, quindi nessuna seconda risorsa.
- **Gifted Power.** Lo slot resta su `classSpellExtras.ts:336` (per il blocco della classe Oracolo, cioè la vista quando l'Oracolo è la seconda classe). Il delta non lo tocca, quindi niente slot nel blocco della prima classe.
- **Rifocalizza** (`RestModal.tsx:176-190`). È un `Math.max` di tutte le fonti. Hex Focus e Revelation's Focus leggono la vista della loro classe, le altre il personaggio, quindi non c'è somma.
- **Lingue di Voice of Elements** (`recalcMovementSenses.ts:519-523`). Leggono i cancelli dalla vista del Cineticista, una volta. Le lingue sono un insieme; il test «niente doppioni» controlla `languages`.
- **Tattiche del Comandante** (`SheetTabContent.tsx:261`, `WeaponsPanel.tsx:419`, `levelSections.ts:565`, `CharacterSheetPage.tsx:858`). Sono condizioni di visibilità e non applicano effetti. Lo stato delle tattiche è sul personaggio, uno solo.

### Vista solo in lettura
- Tutte le correzioni passano la vista solo ai lettori: `ImpulsePanel`, `CraftingPanel`, `FeatBrowser`, `RestModal`, `bombOwnDamage`, i lettori dell'Oracolo, `summonerEidolon`, `inventorInnovation`, `wearsInnovationArmor`, `featChoiceOptions`.
- Le scritture partono dal personaggio intero: `onCharacterUpdate(character…)` in `ImpulsePanel` e `CraftingPanel`, `select` della riga del maleficio. Il test alla riga 377 verifica che dopo la scelta la classe resti Guerriero.
- Con la classe come prima, `viewForClass` restituisce il personaggio stesso, quindi il comportamento è invariato. Le dipendenze del `useMemo` di `ImpulsePanel` passano a `kineticist`, che cambia a ogni cambio del personaggio: corretto.

### Ogni candidato verificato su una scheda Classe Doppia
- Il file `secondClassPanels.dom.test.tsx` (50 casi) costruisce le schede con `recalculateCharacter(initializeSpellcastingForClass(…))`, Guerriero (o Mago) come prima classe e `dualClass: true`.
  - Quasi ogni caso confronta con il riferimento della classe sola (`first`) e con la variante spenta (`on = false`), che deve far sparire l'effetto.
  - I pannelli veri (Impulsi, Artigianato, Armi/Azioni, riposo) sono montati nel DOM.
- Ho incrociato le righe della tabella del report con i nomi dei test. Hanno un test con scheda doppia:
  - azioni di 8 classi, Impulsi, Compagni, eidolon, famiglio, innovazione e armatura d'innovazione, maledizione e riepilogo;
  - Blocco con lo Scudo, alchimia avanzata, schizzo delle bombe, incrementi del Taumaturgo, Tomo, Turibolo, Investigatore, costrutto;
  - Effusione Divina, Hex Focus, Revelation's Focus, tattiche e folio, maleficio, filtro degli impulsi e Sovrapposizione Elementale.
- Senza test proprio, come dichiara il delegato:
  - il **Tomo modello per l'iniziativa** (`initiativeSkill.ts:38-44`). Il codice è giusto: `hasParagonBenefit` sulla vista del Taumaturgo;
  - gli slot di **Gifted Power / Oracular Providence**, «già presenti», letti nel codice.
- Secondo il report, 35 dei 50 casi erano rossi sulla base senza le correzioni.

### Regole (GMG pp. 192-193)
- Nessuna regola di classe cambia: cambia solo chi la legge, cioè le due classi invece della prima. È coerente con «add everything from each class [...] class features».

## Note, non rilievi
- **Funzioni mancanti trovate dal delegato e non toccate:**
  - scelte dei cancelli del Cineticista nel piano;
  - righe di Guerriero, Monaco e Psichico in `levelSections`;
  - Rifocalizza di Mago (Bonded Focus), Druido e Psichico;
  - Snarecrafter in `sheetTabs`;
  - ricontrollo delle voci del Comandante dopo la #656.
  - Per la decisione dell'utente («funzioni mancanti: subito») vanno assegnate come lotto successivo.
  - In `RestModal.tsx:176-190`, `hasBondedFocusActive`, `hasDruidPrimalFocus` e `getRefocusGain` leggono ancora il personaggio, quindi con Mago/Druido/Psichico come seconda classe non scattano: è la stessa voce dell'elenco.
- **`getImpulseElements` non vede Fork the Path**, come dichiara il delegato. Vale anche per la prima classe: è preesistente.
- **Controlli non lanciati dal delegato:** `tsc` dopo `3eb99b0ce`, `test:guardie`, `check:delegato`, suite completa, audit e build. Sono controlli del coordinatore. `levelSections.ts` e `CharacterSheetPage.tsx` sono fuori dall'elenco del brief, come dichiarato.

## Comandi eseguiti
- `git merge-base`, `git log --oneline` e `git diff --stat` di `3eb99b0ce...8d4fff1a9`.
- Diff di `characterActions.ts`, `thaumaturgeImplement.ts`, `initiativeSkill.ts`, `recalcMovementSenses.ts`, `battleFormView.ts`, `classFeatureChoices.ts`, `inventorInnovation.ts`, dei lettori dell'Oracolo, di `summonerEidolon.ts`, `sheetTabs.ts`, `leshyFamiliar.ts`, `runesmithFamiliar.ts`, `bombOwnDamage.ts`, `featChoiceOptions.ts`, `featurePlanChoices.ts` e dei componenti (`RestModal`, `CraftingPanel`, `FeatBrowser`, `ImpulsePanel`, `SheetTabContent`, `WeaponsPanel`, `levelSections`, `CharacterSheetPage`).
- `git show` di `oracleExtras.ts`, `witchSimpleFeats.ts` (`getFocusAfterRefocus`), `RestModal.tsx` (righe 160-200), `secondClassSkills.ts` e `secondClassPanels.dom.test.tsx` (helper, «niente doppioni», piano).
- `git grep` dei chiamanti di `getThaumaturgicSkillIncreases`, `getTomeSkillRanks`, `ensureThaumaturgeShieldBlock`, `applyOracleFreeCasts`, `buildOracleGiftedPowerSlot`, `getFocusAfterRefocus` e di `parentId` in `levelSections.ts`.

## Da ricontrollare nel browser (italiano)
Fixture: Guerriero di 5°, Classe Doppia accesa, seconda classe indicata.
1. **Cineticista (Porta del Fuoco).**
   - C'è la linguetta Impulsi; nel pannello ci sono l'Esplosione Elementale di fuoco ed Extract Element.
   - Nel pannello Azioni c'è «Canalizzare gli Elementi».
   - Nello slot «talento della seconda classe» di 1° c'è Flying Flame e non Four Winds.
   - Spenta la variante, la linguetta sparisce.
2. **Evocatore (eidolon drago).** C'è la linguetta Compagni; «aggiungi eidolon» ha il drago preselezionato.
3. **Oracolo (Fiamme).** Dalla finestra dell'Oracolo alza la maledizione a 1: chiusa la finestra il valore resta e la classe della scheda è ancora Guerriero.
4. **Alchimista (Dinamitardo).** Artigianato, oggetti giornalieri: il «+» si ferma al numero di slot dell'alchimia avanzata. Sulla carta della bomba lo schizzo segue il campo di ricerca.
5. **Comandante.**
   - Nel piano del 1° c'è la riga delle tattiche (0/5).
   - Scelte le tattiche, in Armi compare «Tattiche giornaliere» e in Azioni il pannello Tattiche, sia su desktop sia sul telefono.
6. **Taumaturgo (Tomo).** Nel riposo lungo ci sono le due scelte «abilità del Tomo».
7. **Taumaturgo (Scudo) + Guerriero.** Blocco con lo Scudo compare una volta tra i talenti.
8. **Strega.**
   - Nel piano del 1° c'è la scelta del primo maleficio; dopo B1 deve stare sotto la riga «Strega», non sotto «Guerriero».
   - Scelto Phase Familiar, nella linguetta Incantesimi compare al posto di Patron's Puppet.
9. **Strega di 12° con Hex Focus.** Rifocalizza riempie tutta la riserva.

---

# Delta: da 8d4fff1a9 a 20dc83d15

**Esito del delta: 0 alte, 0 medie, 0 basse. B1 risolta.**
In più c'è **1 difetto preesistente (P1, medio)**, dichiarato dal delegato e non introdotto qui, da assegnare subito.

## Cosa ho controllato
- **B1** (`featurePlanChoices.ts:192-195`). Il genitore della riga è `classFeatSlotOf(character, 'Witch') === 'secondClass' ? 'secondaryClass' : 'class'` e lo spazio è a posto. Il test controlla tutti e due i genitori: `'class'` per la Strega prima classe e `'secondaryClass'` per la seconda.
- **Guerriero** (`levelSections.ts:617-623`):
  - le schede del gruppo d'armi (5°) e dell'arma leggendaria (13°) compaiono anche per la seconda classe;
  - Guerriero Leggendario solo per la prima classe;
  - il test verifica l'effetto: maestria nelle spade al 5° con `fighterWeaponGroup: 'sword'`.
- **Monaco** (`levelSections.ts:624-626`). Il Sentiero della Perfezione compare al 7°, 11° e 15°. Il test verifica l'effetto: Riflessi maestro al 7°.
- **Psichico.** La mente subconscia della seconda classe c'era già (`featurePlanChoices.ts:145`, `second-psychic-subconscious`). Il test nuovo verifica che sia una riga sola e che manchi la scheda della prima classe (`choice-psychicSubconscious`). La riga di `levelSections.ts:629` è ancora legata a `character.classId`: niente doppione.
- **Cineticista** (`kineticistPlanChoices.ts:108-123`):
  - Come prima classe resta il ramo di sempre (`kineticistSlots(character)`).
  - Come seconda classe le righe si costruiscono sulla vista. Solo il genitore `'class'` diventa `'secondaryClass'`; gli altri genitori sono id interni (`kinetic-gate-mode`, `kinetic-threshold-N`, `…-junction`, `…-skill`) e restano agganciati alle righe giuste.
  - La scelta si fa sulla vista e torna al personaggio con `applySecondaryClassModalUpdate`. I cancelli vanno in `secondaryClassSpecializationId`, perché il ritorno dalla proiezione rimetterebbe quello vecchio. Il personaggio intero si ricalcola una volta sola, e la proiezione resta intatta in `recalculateCharacter`.
  - La giunzione di abilità legge le abilità del personaggio intero (`whole`): con il Guerriero già addestrato in Atletica, l'abilità sostitutiva viene chiesta. Il test copre questo caso.

### Righe doppie
- **Stessa classe nelle due posizioni.** È impossibile: `getActiveSecondaryClassId` la esclude.
- **Classe solo prima.** `classFeatSlotOf` dà `'class'`; il ramo della seconda classe non parte.
- **Variante spenta.** `classFeatSlotOf` dà `undefined` per la seconda classe e `hasClassFeatureOf` dà falso, quindi niente righe. I test lo provano per Guerriero, Monaco e Cineticista, e per la Strega (#655).
- **Talenti doppi.** Il test del percorso dei cancelli (`gateWalk`: modalità, elemento, impulso, soglia, giunzione, Fork the Path) controlla a ogni passo che nessun talento compaia due volte allo stesso livello sotto qualunque etichetta di concessione. Confronta anche la forma delle righe passo per passo con il riferimento del Cineticista prima classe. Il Doppio Cancello scrive i due elementi nel campo della seconda classe e lascia la scuola del Mago.

### Builder-mode
- Le righe dipendono dalla classe e dal livello della riga, non dal livello del personaggio. Il piano mostra anche le righe future, come per la prima classe, e scegliere non cancella niente.
- I campi (`fighterWeaponGroup`, `fighterWeaponLegend`, `monkPathToPerfection`, `kineticistGateMode`, `kineticistJunctions`, `witchHexSpell`) sono quelli già usati dalla prima classe e restano salvati anche quando la riga non si vede (variante spenta, livello più basso).
- I cancelli scelti come seconda classe stanno in `secondaryClassSpecializationId`, che resta salvato anche a variante spenta.

## P1 (medio, preesistente): Guerriero Leggendario come seconda classe dà i vantaggi senza lo svantaggio
- **Causa.** `getWarriorOfLegendType` (`fighterWarriorOfLegend.ts:26-31`) guarda solo `character.classId`.
- **Effetto, sulla vista della seconda classe** (`classId` = Guerriero):
  - `getOwnedClassFeatures` toglie Shield Block, e questo è giusto;
  - `getWarriorOfLegendSkills(view)` (`secondClassSkills.ts`) dà i gradi su lance e armi ad asta;
  - la Dedica dell'archetipo di classe (#656) parte dalla vista;
  - ma la debolezza maledetta (`WARRIOR_OF_LEGEND_WEAKNESS_ID`) e Duro a Morire leggono il personaggio intero, quindi non arrivano.
- **Come succede.** Secondo il report del delegato (non provato), la finestra del Guerriero offre la scelta anche alla seconda classe. Il delta toglie la scheda dal piano, ma resta raggiungibile dalla finestra.
- **Correzione.** Due strade:
  - far leggere a debolezza e Duro a Morire il tipo dalla vista del Guerriero, con `viewForClass(character, 'Fighter')`;
  - oppure, se si preferisce aspettare, nascondere la scelta anche nella finestra della seconda classe.
  - Consiglio la prima: è una funzione mancante della seconda classe e va assegnata subito. Poi va rimessa la scheda nel piano.

## Note, non rilievi
- `secondClassPanels.dom.test.tsx`, riga 1 del diff: due `import` sulla stessa riga (`…kineticistPlanChoices';import {…`). È solo formattazione, in un test.
- Lo scanner `rangeRules.known.ts:74` ora descrive Shootist's Edge con il rilevatore delle due classi. È coerente con `weaponRange.ts` della #656.
- Non ho lanciato test, `tsc` né guardie.

## Comandi eseguiti
- `git log --oneline`, `git diff --stat` e diff dei sorgenti da `8d4fff1a9` a `20dc83d15`.
- `git show 20dc83d15:` di `kineticistPlanChoices.ts` (righe 106-250), `featurePlanChoices.ts` (righe 140-150) e `fighterWarriorOfLegend.ts` (righe 20-40).
- Diff del test `secondClassPanels.dom.test.tsx`.

## Da ricontrollare nel browser
Fixture: Mago di 15°, Classe Doppia accesa.
10. **Mago + Guerriero.**
    - Nel piano c'è «gruppo d'armi» al 5° e «arma leggendaria» al 13°.
    - Al 1° non c'è «Guerriero Leggendario».
    - Scelto il gruppo spade, al 5° le spade sono a grado maestro.
11. **Mago + Monaco.**
    - Sentiero della Perfezione al 7°, 11° e 15°.
    - Riflessi al 7° → maestro.
12. **Mago + Cineticista.**
    - Al 1° le righe del cancello (modalità, elemento, impulso) stanno sotto la riga «Cineticista».
    - Al 5° c'è la soglia: scegli Fork the Path con Aria; la scuola del Mago resta invariata.
    - Spenta la variante, le righe spariscono; riaccesa, le scelte tornano.
13. **Mago + Strega.** La scelta del maleficio al 1° sta sotto la riga «Strega».

---

## Delta 20dc83d15..6e856985a: Guerriero Leggendario come seconda classe (P1)

Commit `b6cdfafff` (fix) e `6e856985a` (test). Sola lettura, nessun test lanciato.

**Esito: 0 alte, 0 medie, 0 basse. P1 chiusa.**

### Due lettori: chi usa quale
- **`getCharacterWarriorOfLegendType(character)`** (`fighterWarriorOfLegend.ts:31-33`), nuovo. È `getWarriorOfLegendType(viewForClass(character, 'Fighter'))` e vale per ciò che si applica una volta al personaggio intero. Lo usano:
  - la debolezza maledetta (`recalcDefenses.ts:323`);
  - Duro a Morire concesso (`applyWarriorOfLegend`, riga 62).
- **`getWarriorOfLegendType(c)`**, invariato. Vale solo se `c.classId` è il Guerriero e serve per ciò che appartiene alla classe. Gira su una vista o sul personaggio quando quella è la prima classe:
  - armature pesanti tolte (`recalcDefenses.ts:763`) e competenze in lancia e arma inastata (`classProficiency.ts:164`);
  - privilegi posseduti, cioè niente Blocco con lo Scudo: `getOwnedClassFeatures` in `activeRules.ts:804` sulla vista, e in `prereqValidator.ts:419` e `printLevels.ts:88` sul personaggio, che è la prima classe;
  - abilità: `recalcAbilitiesSkills.ts:228` per la prima classe, `secondClassSkills.ts:38` sulla vista della seconda;
  - Dedica dell'archetipo di classe (`classArchetypeDedication.ts:63`): il controllo gira sulle `classViews` (riga 136) e lo slot si sceglie con `hasClassArchetype(character)`, quindi la Dedica va in `secondClass` quando il Guerriero è la seconda classe.
- **La divisione è giusta.** Con Campione + Guerriero Leggendario, armature pesanti e Blocco con lo Scudo del Campione restano. Il test lo prova nei due ordini: `heavy: 'trained'`, `shieldBlock: 1`.

### Debolezza e Duro a Morire
- **Mago + Guerriero Leggendario (taglio) al 5°:**
  - debolezza al taglio 2, Duro a Morire una volta;
  - Dedica in `secondClass`, niente Blocco con lo Scudo e niente armature pesanti;
  - lancia a maestro, Atletica e Acrobazia addestrate.
- **Scritto dalla finestra della seconda classe** (vista e poi `applySecondaryClassModalUpdate`): stessa scheda. Anche il tasto del danno maledetto (`applyCursedDamageDoomed`) funziona dalla vista.

### Piano senza righe doppie
- **`levelSections.ts:617-621`.** La scheda al 1° c'è con il Guerriero prima o seconda classe (`hasClassFeatureOf`). Il test controlla che le righe `choice-fighterWarriorOfLegend` siano esattamente una, nei due casi.
- **Il campo è uno solo.** `character.fighterWarriorOfLegend` sta sul personaggio, e la stessa classe non può stare in tutte e due le posizioni.
- **Variante spenta:** nessuna riga.

### Variante spenta e builder-mode
- **Variante spenta.** `viewForClass` ricade sul personaggio, cioè sulla prima classe (Mago), quindi `getWarriorOfLegendType` è `undefined`: niente debolezza, niente Duro a Morire, niente Dedica, niente lancia, niente abilità.
  - Il campo resta salvato. Riaccesa la variante, la scheda torna identica (test `toggle(off, true)`).
- **Builder-mode.** La scelta non dipende dal livello e non si cancella. Duro a Morire è una concessione rigenerata da zero (`applyWarriorOfLegend`, idempotente).

### Comandi eseguiti
- `git log` e `git diff --stat 20dc83d15 6e856985a`, poi il diff dei sorgenti e del test DOM.
- `git grep` di `getWarriorOfLegendType` / `getCharacterWarriorOfLegendType` / `fighterWarriorOfLegend` su `6e856985a`, poi `git show` dei punti di chiamata (`classArchetypeDedication.ts`, `activeRules.ts`, `prereqValidator.ts`, `printLevels.ts`, `secondClassSkills.ts`, `recalcAbilitiesSkills.ts`) e di `viewForClass`.

### Da ricontrollare nel browser (italiano), in aggiunta
14. **Mago + Guerriero, 5°.**
    - Nel piano al 1° c'è una sola riga «Guerriero Leggendario»: scegli Taglio.
    - Nelle difese c'è debolezza al taglio 2; tra i talenti Duro a Morire e la Dedica del Guerriero Leggendario; lancia a maestro.
    - Spenta la variante sparisce tutto; riaccesa, torna.
15. **Campione + Guerriero Leggendario.** Armature pesanti e Blocco con lo Scudo del Campione restano.
