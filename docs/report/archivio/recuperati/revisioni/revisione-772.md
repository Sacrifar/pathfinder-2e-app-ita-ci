# Revisione PR #772: abilità della divinità e abilità fisse delle Dedizioni

Punta `f7258ecb5`, diff contro `origin/lavoro/migliorie-6` (`7cea582a9`). Codice letto: circa 800 righe di diff in `src` senza test e fixture, più i test riscritti, i lettori del dato e le description del JSON.

## Esito

**0 alte, 0 medie, 0 basse, 3 cosmetiche.** Nessuna richiede di fermare l'unione.

Non ho eseguito test né aperto il browser: il ramo non è in questo worktree. Le schede sotto sono verificate leggendo il codice.

## Rilievi

### C1 (cosmetica). Hellbreaker: `whenAny` legge i gradi con dentro le due Lore Aggiuntive concesse dallo stesso talento

- **Dove:** `featSkillGrantWalk.ts`, ramo `whenAny`. Usa `ctx.rankOf`, non `ctx.baselineRankOf` come fa il passo `granted`.
- **Perché succede:** nel ricalcolo, `resolveLoreSkills` addestra le Lore Aggiuntive prima della passata dei talenti. Ora quelle bonus di Hellbreaker hanno «Devil» e «Hellknight» dall'errata. Quindi la condizione «già addestrato in una delle due» è sempre vera, e la passata crea sempre la casella 0.
- **Perché non si vede:** il piano giudica sulla build senza il talento e senza le sue concessioni (`grantedBy` filtrato). La casella compare quindi solo quando il personaggio era addestrato davvero, e solo allora c'è una scelta salvata. Senza scelta salvata, la casella del ricalcolo non applica niente.
- **Correzione suggerita (una riga):** `ctx.baselineRankOf ?? ctx.rankOf` nel ramo `whenAny`. Così il ricalcolo usa la stessa condizione del piano.

### C2 (cosmetica). Damerino (Dandy): sulle schede salvate restano le etichette «Esperto» / «Addestrato» sotto il talento

- **Perché succede:** `dropRankChoices` toglie le due caselle `deceptionRank` / `societyRank`, ma il Dandy non è in `FORMER_RANK_BOX_FEATS`. Una scheda salvata con `choices: ['2','1']` li conserva.
- **Cosa si vede:** `getFeatChoiceDisplayLabels` li mostra con `proficiencyRankOptionLabel` («Esperto», «Addestrato»), senza nome dell'abilità e senza una casella dietro.
- **Effetto sul grado:** nessuno. La concessione `up('Deception'), up('Society')` non ha scelte, e `getFeatChoiceTrainings` salta i talenti con concessione curata.
- **Cosa manca nel report:** dichiara le etichette rimaste per Linguista, Propagandista, Maresciallo dello Scudo, Guerrigliero e Segnato dalle Rune, non per il Damerino.
- **Correzione suggerita:** aggiungere `dandy-dedication` / `4M5zIlJ8EvjQDtg9` a una pulizia che tolga TUTTE le scelte di grado (qui sono due e il talento non ne ha altre). In alternativa, dichiararlo nelle note per il deploy.

### C3 (cosmetica). Finestra «Addestramento abilità»: le abilità della stirpe della Dedizione dello Stregone sono ancora «fisse» al 1° livello

- **Dove:** `SkillTrainingModal.tsx:56` chiama ancora `getBloodlineTrainedSkills(character)` senza `classOnly`.
- **Effetto:** la finestra mostra come già addestrate, e non selezionabili, le abilità di una stirpe presa con la Dedizione al 2° livello o oltre. Intanto `skillTrainingSlots` non le conta più.
- **Esempio:** un Guerriero che al 1° vuole Occultismo e al 2° prende la Dedizione (stirpe Aberrante) non può sceglierlo. Il risultato finale è equivalente: la Dedizione lo addestra e la casella al 1° va su un'altra abilità.
- **Correzione suggerita:** usare `{ classOnly: true }` anche lì, per avere una sola regola.

## Schede provate, per funzione

Legenda: ✓ = la scheda regge (verificato sul codice); i rilievi sono sopra.

### `featSkillGrants`: `DEITY_DEDICATION` (Chierico, Campione)

- ✓ Guerriero di Iomedae, background Bracciante: Religione e Intimidire addestrate, 0 caselle. Il passo Religione viene prima della regola AEL, che poi non cambia niente.
- ✓ Campione di Iomedae con la Dedizione del Chierico: Religione dalla classe, Intimidire da `applyChampionDivineSkill`, che gira prima dei talenti (`recalcAbilitiesSkills.ts:385-388`, ordine invariato). Due caselle libere; `excludeGranted` toglie Religione e Intimidire.
- ✓ Dedizione senza divinità: `@deitySkill` non si risolve, quindi resta solo il passo di Religione.
- ✓ Divinità la cui abilità è Religione (Turvu): Religione e una scelta libera. È una lettura dichiarata nelle decisioni; accettabile.
- ✓ Il vecchio ramo `byFlag.deity` di `getFeatChoiceTrainings` resta morto: nessuna delle due Dedizioni ha una ChoiceSet `deity` (verificato nel JSON), quindi l'abilità non viene addestrata due volte.
- ✓ Slug e `_id`: il ricalcolo passa da `getFeatById` e dal nome del talento, quindi vanno bene entrambi.
- ✓ Livello abbassato sotto quello del talento: la passata non lo legge; tornando su, il talento riprende effetto.

### Shelyn (`walkSkillGrant`, `getClassDeitySkills`, riga «Abilità divina» del piano)

- Regola verificata: Player Core, riga 3407: «Divine Skill select Crafting or Performance». È l'unica divinità con due abilità in `deitiesData.json` (483 voci).
- ✓ Dedizione del Campione con Shelyn e nessuna delle due addestrata: una casella con Artigianato e Intrattenere, che addestra quella scelta.
- ✓ Background Accolito (Religione già addestrata) e Shelyn: due caselle. Le schede reggono anche se il giocatore mette Artigianato nella casella libera: nel ricalcolo la casella di Shelyn diventa libera e applica comunque il valore salvato, quindi il risultato coincide col piano.
- ✓ Campione di classe con Shelyn (`deitySkillChoice: 'crafting'`) e Dedizione del Chierico: Artigianato è addestrato prima dei talenti, quindi la casella di Shelyn diventa libera. Equivale a scegliere Intrattenere, che la casella libera propone.
- ✓ Chierico di classe con Shelyn: niente finché non si sceglie; il cambio tra le due abilità sposta l'addestramento.
- ✓ Doppia classe: `hasClassFeatureOf` copre la seconda classe.
- ✓ Un `deitySkillChoice` rimasto dopo un cambio di divinità non fa danni: con una sola abilità divina non viene letto.
- Schede già salvate: Chierici e Campioni di Shelyn perdono le due abilità finché non scelgono nel piano. È dichiarato nelle Decisioni e conforme alla regola; lo segnalo solo come voce da confermare al coordinatore.

### Druido, Oracolo, Stregone (`@druidOrderSkill`, `@mysterySkill`, `@bloodlineSkillN`)

- ✓ Druido, Ordine Animale, background Bracciante: Natura addestrata; Atletica già addestrata, quindi una casella libera che esclude Natura.
- ✓ Oracolo: `getOracleMysteryFeatures().slug` coincide con le chiavi di `ORACLE_MYSTERIES` (ancestors, ashes, battle…; verificato sui file delle class feature). `getMysteryById` accetta lo slug.
- ✓ Stregone: `getDedicationBloodlineSkills` restituisce le abilità nell'ordine della stirpe; con una sola abilità il secondo passo viene saltato.
- ✓ Stregone di classe: `classOnly` lascia invariati lui, le caselle di sovrapposizione al 1° e la seconda classe.
- ✓ Schede salvate: le scelte libere salvate con la vecchia analisi generica stavano dopo le scelte proprie del talento, e `storedGrantPicks` le legge da lì: le posizioni coincidono.
- La casella in più al 1° data dallo Stregone su schede vecchie è dichiarata nelle note per il deploy.

### `@ownSkill` (Lama del Leone, Leone Splendente, Guerriero Magico, Allievo della Perfezione)

- ✓ Leone Splendente con Inganno già addestrato e scelto: la concessione dà esperto prima della regola AEL, che poi non cambia niente.
- ✓ Allievo della Perfezione: i valori della casata non sono nomi di abilità, quindi `getOwnSkillChoice` prende solo Acrobazia o Atletica.
- ✓ Lama del Leone: la scelta di Lore libera è una Lore, esclusa dalla ricerca.
- ✓ Nel piano, la scelta propria si legge dal personaggio al livello della casella (`owner`): la scelta propria e il talento sono letti a quel livello.
- Guerriero Magico: «expert in the skill», non nella Lore. È la lettura del commento e la condivido.

### Errata (`dropRankChoices`, Maresciallo, Hellbreaker)

- ✓ Linguista, Mantide Rossa, Animal Actor, Damerino: vengono tolte la ChoiceSet e la regola che la legge (`rulesSelections.<flag>`). L'altra ChoiceSet della Mantide (santificazione, senza flag) resta.
- ✓ Maresciallo: il predicato accetta `imtimidation-trained` e `intimidation-trained`.
- ✓ Hellbreaker: il ramo anticipato non scavalca altre correzioni, perché lo slug non ha voci in `FEAT_RULE_VALUE_FIXES` / `SHAPE_FIXES`. `normalizeLoreName('Devil')` dà «Devil Lore», lo stesso nome della Lore della regola. Il caso della condizione «già addestrato» è C1.
- Schede Hellbreaker vecchie con le Lore Aggiuntive vuote: dichiarato.

### `normalizeFeatEntries` / `withoutRankPick`

- ✓ Mantide Rossa `['2','unholy']`, solo `choices`, oppure `[null,'unholy']`: la santificazione sale a indice 0. `null` diventa `''` prima del controllo.
- ✓ Mantide nuova `['unholy']`, oppure `['']` con una sola voce: non viene toccata.
- ✓ Animal Actor `['2','Canine Lore']`: diventa `['Canine Lore']`, cioè la scelta 0 della concessione.
- ✓ Linguista `['1']` diventa `[]`; le chiavi `_rank_` della choiceMap vengono tolte.
- ✓ La pulizia è idempotente: un secondo caricamento non trova più un grado in testa.
- Damerino: vedi C2.

### `storedGrantPicks` (Evocatore, schede vecchie; il mio C2 della revisione 768-d)

- ✓ Alias vecchio `grantPick_0_{own+1}`: va alla casella 1 grazie alla posizione.
- ✓ Alias nuovo `grantPick_1_{own+1}`: resta alla casella 1.
- ✓ Alias cancellato dal vecchio `setFeatPlanChoice`: il valore si legge per posizione da `choices`, e solo se un alias con posizione dimostra che la scheda è stata scritta dal piano.
- Il caso non gestito (alias senza posizione insieme alla tradizione nascosta) è dichiarato; nessun codice dell'app lo scrive.

### Restanti

- ✓ `dedicationSpellcasting`: i buchi in `choices` vengono filtrati.
- ✓ `featChoiceParsing`: lo spazio mancante (mio C1 della 768-d).
- ✓ Testi IT ed EN: «Abilità divina (scegline una)» / «Divine skill (choose one)», coerenti con `deity.skill` e con `builder.classSkillChoice`.
- ✓ Test riscritti (`rankChoices`, `featSkillEffects`, `featChoiceDisplay`): difendevano la casella del grado che la regola non prevede, e la nuova versione prova il grado automatico. Non sono stati indeboliti senza motivo.

## Regole verificate sulle description complete del JSON

- Chierico, Campione, Druido, Oracolo, Stregone: «for each of these skills in which you were already trained… a skill of your choice».
- Hellbreaker: «If you were already trained in one or both of those Lore skills».
- Linguista, Mantide Rossa, Animal Actor, Damerino: grado automatico; nessun testo lascia scegliere.
- Lama del Leone, Leone Splendente, Allievo della Perfezione, Aldori, Cavaliere Infernale, Lastwall, Mutaforme, Harrower, Danzatore Stellare, Propagandista: le concessioni corrispondono al testo.

## Confronto col report del delegato

Il report corrisponde al codice in tutti i punti controllati: file, Decisioni, note per il deploy, `byFlag.deity` morto, schede vecchie dell'Evocatore.

Unica omissione: le etichette rimaste sulle vecchie schede del Damerino (C2).

Le voci «visto di passaggio» (Narratore del Falò, Bandito Avenger con Shelyn, prerequisito di Mortal Herald) sono preesistenti e fuori da questa PR.

## Da ricontrollare nel browser

- Le ricette DD1-DD6 e 7-10 del report del delegato.
- In aggiunta: una scheda Hellbreaker con Conoscenza (Diavoli) già addestrata dal background mostra una casella «Lore a tua scelta» sotto la Dedizione; senza quella Lore, nessuna casella.
