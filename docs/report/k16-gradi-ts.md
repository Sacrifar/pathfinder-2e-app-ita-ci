# L-K16-3a: gradi di successo sui tiri salvezza (AdjustDegreeOfSuccess)

Branch `claude/k16-gradi-ts` (base `origin/lavoro/k16-fix`). Stato: punti 0 e 1 fatti; punto 2 in corso.

## Punto 0: analisi

### Dove si tira un tiro salvezza oggi
- `SurvivalHeader.tsx` (desktop; stesso schema per il mobile): clic su Tempra/Riflessi/Volontà → `applyArmedModifiers('fortitude'|'reflex'|'will', mod, buffs)` + `rollDice('1d20±mod', etichetta)`.
- La finestra dadi (`GlobalDiceDisplay.tsx`, risultato `RollResult` di `useDiceRoller.tsx`) mostra totale e banner nat 20/1. **Non esiste una CD né un grado di successo per i tiri del PG**: l'app non sa contro cosa si tira (la CD la dice il DM o l'incantesimo).
- Le regole `AdjustDegreeOfSuccess` oggi:
  - statiche di classe (Juggernaut, Evasion…): `saveDegreeUpgrades.ts` calcola `SaveDegreeAdjustment` e ha `adjustSaveDegree()`, ma **nessun componente la chiama**: restano un tooltip e un «[nota]» nell'etichetta del tiro;
  - le altre (talenti, patrimoni, oggetti, effetti): `situationalEffects.ts` (`case 'AdjustDegreeOfSuccess'`) le tiene come `degreeAdjustments` e le offre come spunta con `degreeNote` (testo); la spunta aggiunge solo il testo all'etichetta, nessun grado cambia.

### Quante sono (dati grezzi, `src/data/pf2e`, selettori `saving-throw|fortitude|reflex|will`)
171 regole, 65 senza predicato (quasi tutte privilegi di classe, già in `saveDegreeUpgrades`), ~106 condizionate: tratto dell'effetto (`item:trait:emotion|fear|disease|poison|mental|visual|inhaled|incapacitation|polymorph`, anche in forma «bare» `emotion`, `fear`, `poison`), azione (`action:grab-an-edge`), fatto o effetto del PG (`self:effect:raise-a-shield`, `feature:bravery`, `self:heritage:…`), origine (`origin:trait:undead|fiend|fey|hag`). Gli aggiustamenti usati: `success → one-degree-better | to-critical-success`, `criticalFailure → one-degree-better | to-failure`, `failure → one-degree-worse | to-success | to-critical-failure`, `all → …`.

### Regola (Player Core, «Checks», passi 3-4)
- Successo critico se il risultato supera la CD di 10 o più, fallimento critico se è inferiore di 10 o più.
- 20 naturale: un grado meglio; 1 naturale: un grado peggio (con CD molto alta un 20 può dare solo un successo o un fallimento).
- «When resolving such an ability, apply the adjustment from a natural 20 or natural 1 before anything else»: il d20 naturale vale PRIMA della regola di aggiustamento.
- Più aggiustamenti sullo stesso tiro: i manuali non dicono nulla. Si segue Foundry (`degree-of-success.ts`, `check.ts`): un solo aggiustamento, mai due passi; le regole si fondono per esito (l'ultima con lo stesso esito vince) e si applica il primo che combacia nell'ordine `all`, fallimento critico, fallimento, successo, successo critico. «Un grado migliore» su un successo critico non si sceglie (e «peggiore» su un fallimento critico), lasciando posto a un'altra regola. **Decisione di design registrata** (non decisa nei manuali): comportamento di Foundry.

## Punto 1: `src/utils/degreeOfSuccess.ts`
`degreeFromRoll(total, dc, natural)`, `adjustDegree(base, rules)`, `resolveDegree({total, natural, dc}, rules)`, `applyAmount`, `effectiveApplied`, `parseDegreeAdjustmentRecord`. 21 test in `degreeOfSuccess.test.ts` (confronto con la CD, 20/1 naturali, CD alta, clamp, to-*, «uno migliore» sul critico, più regole = un solo passo, `all` primo, d20 prima della regola).

## Punto 2: applicazione ai tiri salvezza

### Come funziona ora
- **Regola con predicato condizionato** (Emotionless, Adaptive Vision, Grim Insight, Divine Health, Bravery…, ~106 sui TS): non è più un promemoria nella lista «non risolti». `situationalEffects.ts` la tratta come un `OptionalRollModifier` con `degreeRule` (stesso meccanismo delle spunte del pannello situazionale: «Solo se: emozione / paura»). Armata la spunta e tirato il TS, il tiro la consuma (`applyArmedModifiers` ora restituisce anche `used`).
- **Privilegi di classe statici** (Juggernaut, Evasion, Majestic Will, Greater Resolve…): `saveDegreeUpgrades.ts` (`getSaveDegreeAdjustments`) li calcola già dalla progressione; `staticSaveDegreeRules` li trasforma in regole e si applicano da soli.
- **CD**: il TS del PG non aveva una CD. La finestra dadi (`SaveRollOutcome.tsx`, dentro `GlobalDiceDisplay`) mostra per ogni TS un campo «CD» (la CD la dice il DM o l'incantesimo); con la CD compilata appare «Esito: Successo critico (Emotionless)»: grado dai numeri, ±1 per il d20 naturale, poi la regola (un solo aggiustamento, vedi sopra). Senza CD niente esito.
- **Rimosso** il vecchio promemoria: `saveDegreeAdjust.ts` (e il suo test) cancellato (le sue tre note per Majestic Will / Mysterious Resolve / Greater Mysterious Resolve sono coperte da `saveDegreeUpgrades`, il tiro non mette più «[nota]» nell'etichetta; il tooltip `chevron-up` sulla scheda resta). `degreeNote` delle altre prove (Atletica ecc.) resta un promemoria.
- Punti di tiro collegati: `SurvivalHeader.tsx` (desktop; tre handler unificati in `rollSave`) e `MobileCharacterSheet.tsx` (`roll`, quando il selettore è Tempra/Riflessi/Volontà). `StatsHeader.tsx` e `RollableStatBox.tsx` NON sono montati nella scheda (solo test): non toccati. I TS dei mostri/GM non passano di qui.

### Frase della `description` implementata
Emotionless (android, L1): «If you roll a success on a saving throw against an emotion or fear effect, you get a critical success instead.» — regola `AdjustDegreeOfSuccess` `success → one-degree-better`, predicato `item:trait:emotion|item:trait:fear`; l'app offre la spunta, il successo diventa critico. (Il +1 circostanza è già una spunta sua.)

### Prove (test)
- `degreeOfSuccess.test.ts` 21 test (punto 1).
- `saveRollDegree.test.ts` 8 test: Emotionless armato + successo contro CD → critico (applicata «Emotionless»); non armato → invariato; senza CD → nessun esito; Barbaro 11 Juggernaut su Tempra (20 vs 20 → critico, 19 vs 20 → fallimento); Stregone 17 Majestic Will su Volontà ma non su Tempra; il vecchio promemoria «Majestic Will» sparito dal pannello; privilegio statico + tick sullo stesso esito = un solo passo.
- Verificati: `optionalRollStore`, `situationalEffects`, `situationalUnresolved`, `saveDegreeUpgrades`, `activeEffects`, `guardianFixes`, `SituationalEffectsPanel.*`, `GMEffectApplyPopover`, `GlobalDiceDisplay.*`, audit `ruleCoverage` (183 → 106 occorrenze non coperte).

### Casi limite e decisioni
- d20 naturale PRIMA della regola (Player Core): fallimento con 20 naturale → successo → Emotionless → critico (testato); 1 naturale su un successo → fallimento, la regola non lo tocca.
- Più regole: un solo aggiustamento (Foundry). Per lo stesso esito vince l'ultima regola della lista (privilegi statici prima, poi le spunte nell'ordine in cui sono state armate). I manuali non dicono nulla: **scelta da confermare**.
- «Un grado migliore» su un successo critico non conta (e lascia posto a un'altra regola); fallimento critico → fallimento da `to-failure` o `one-degree-better`.
- Il grado «Esito» ignora il 20/1 naturale solo se il tiro non è un d20 singolo (tiro con vantaggio del DM, ecc.).
- Quando il DM tira per un incantesimo il giocatore non conosce la CD: può digitarla dopo (il campo resta modificabile finché la finestra è aperta); non si memorizza.

### CSS
`src/styles/components.css` (fondo del file, classi `.save-outcome*`): lì stanno `.dice-box-total` / `.total-value`, gli stili della finestra dadi (CSS-MAPPA: «dadi 3D, componenti condivisi»). Niente `!important`, niente stile in linea.

## Da ricontrollare nel browser
1. Desktop 1440 e mobile 375: scheda di un Androide con Emotionless (o il PG di test), clic su Volontà → nella finestra dadi compare «CD» sotto il totale; digitare un numero → «Esito: …»; il campo non sfora a 375 px.
2. Armare nel pannello situazionale la spunta «Emotionless (solo se: emozione / paura)», tirare Volontà, digitare una CD uguale al totale → «Esito: Successo critico (Emotionless)»; senza la spunta → «Successo».
3. Barbaro L11, Tempra: CD uguale al totale → «Successo critico (Juggernaut)».
4. Tiro non salvezza (abilità, attacco): nessun campo CD.
5. Il pannello situazionale non mostra più righe «un grado migliore» sui TS tra i «non risolti» (restano solo come spunte sul tiro); quelle di abilità restano.

## Revisione (branch `claude/k16-gradi-ts-2`)

### Punto 1: privilegi di classe condizionati all'esito
Frasi implementate (`description`): Bravery «When you roll a success at a Will save against a fear effect, you get a critical success instead.»; Mental Wards «When you roll a success at a Will save against a mental or possession effect caused by an undead or haunt, you get a critical success instead.»; Guardian Mastery «If you get a success when you do this, you get a critical success instead.» (Riflessi contro un effetto che infligge danni).
- Causa: `getAppliedClassFeatureRules` filtra su `APPLIED_CLASS_FEATURES`, che non contiene questi tre privilegi, e `staticSaveDegreeRules` scarta i condizionati.
- Soluzione: in `collectSituationalEffects` (`situationalEffects.ts`) si aggiungono `getClassFeatureRules(character, ['AdjustDegreeOfSuccess'])` dei privilegi **fuori** da `APPLIED_CLASS_FEATURES` (e non da aura): solo quel tipo di regola, quindi le altre regole di Guardian Mastery (FlatModifier/AdjustModifier sul Riflessi) non scattano. Gli slug NON sono stati aggiunti ad `APPLIED_CLASS_FEATURES`. Le regole senza predicato (Juggernaut…) restano escluse dalla lista (non c'è doppione con i privilegi statici: test «Barbaro 11: nessuna spunta Juggernaut»).
- Prove (`saveRollDegree.test.ts`): Guerriero 3, Volontà, totale = CD → spunta Bravery armata → «Successo critico» (applicata «Bravery», grado base successo); non armata → resta successo; Bravery assente a livello 2 e per un Mago; Necromante 3 (Mental Wards) e Guardiano 19 su Riflessi (Guardian Mastery) → critico.

### Punto 2: nomi veri e localizzati
- `saveDegreeUpgrades.ts`: `FEATURE_NAMES` completata (Majestic Will, Mysterious Resolve, Evasive Reflexes, Agile Mind, Tempered Reflexes, Battle Hardened, Performer's Heart, Resolute Faith, Blast Dodger, Lead Constitution, Savvy Reflexes, Dogged Will, Twofold Will, Warden's Endurance, Natural Reflexes, Confident Evasion, Reinforced Ego, Will of the Pupil, Master of Mind and Spirit), presi dal primo livello di maestria di ogni classe (script sui dati Foundry + progressioni): niente più «Class feature». Il Mutageno Juggernaut ora è «Juggernaut Mutagen (Greater|Major)» (esiste il nome italiano per qualità).
- `saveRollDegree.ts` `saveSourceLabel`: un'etichetta di più privilegi («Juggernaut, Juggernaut Mutagen (Greater)») si traduce un nome alla volta; usata da `SaveRollOutcome.tsx`.
- `optionalRollStore.ts`: la nota del grado nell'etichetta del tiro usa `degreeNoteIt` con l'app in italiano.
- Prove: Stregone 17 in italiano → «Volontà Maestosa»; test sistematico su tutte le classi e salvezze (nessun «Class feature»); «Titano, Mutageno Juggernaut (Superiore)»; nota spunta in italiano.
- Nota: la versione «Greater …» (fallimento critico → fallimento) usa lo stesso nome del privilegio base; i nomi «Greater» non sono distinti nell'etichetta.

### Verifiche
`saveRollDegree`, `saveDegreeUpgrades`, `degreeOfSuccess`, `optionalRollStore`, `situationalEffects`, `situationalUnresolved`, `guardianFixes`, `SituationalEffectsPanel.*`, `GlobalDiceDisplay.*`, audit `ruleCoverage` (nessuna variazione) verdi; `tsc -b` e eslint puliti.

## Resta fuori (L-K16-3b)
Le 106 regole su prove di abilità, Atletica/Acrobazia, attacchi e «qualsiasi prova»: nessun punto di tiro ha una CD; stesso schema (campo CD sulla finestra del tiro) ma con selettori di abilità, da fare in un secondo lotto.

## Vincoli del coordinatore (approvazione della proposta)
- Campo CD opzionale, vuoto di default, solo sui tiri TS (`roll.saveRoll`); lo stato è del componente con `key={roll.id}`: vale per il tiro aperto e si azzera al tiro successivo, niente localStorage.
- Ordine come Foundry (`src/data/module/system/degree-of-success.ts`: `#calculateDegreeOfSuccess` → `#adjustDegreeByDieValue`, poi `#getDegreeAdjustment`; fusione in `check/check.ts`, «there are no rules for selecting among multiple adjustments»): caso documentato nei test di `degreeOfSuccess.test.ts` («più regole») e `saveRollDegree.test.ts`.
- Il mobile usa la stessa `buildSaveRollDegree` dentro il suo unico `roll`: nessun doppione.
- Le spunte senza CD tengono la nota nell'etichetta del tiro («Emotionless: success → one degree better»): ripristinato dopo l'approvazione, con test.
