# SF – Locomozione Arcana (Arcane Locomotion), +5 ft senza miglioria

## Esito
Bug confermato e corretto tramite errata (`src/data/errataSystem.ts`, JSON in `src/data/pf2e/` intatto).

## Analisi
- Talento: `src/data/pf2e/feats/ancestry/automaton/level-13/arcane-locomotion.json`. Descrizione: la miglioria (Enhancement) permette di «increase your land Speed by 5 feet»; il talento base dà solo velocità di scalata o nuoto 20 ft.
- La regola `FlatModifier` `land-speed` +5 non aveva predicato; il `BaseSpeed` successivo (velocità scelta = Velocità terrestre) ha già `enhancement:arcane-locomotion:increase`.
- Prova del bug (test scritto prima del fix, rosso): Automa L13 con il talento (scelta climb, swim o nessuna) → `speed.land` = 30 invece di 25.

## Fix
`FEAT_RULE_SHAPE_FIXES` in `errataSystem.ts`, applicata da `fixKnownFeatRules` (già usata dal loader, `pf2e-loader.ts:1029`): al `FlatModifier` `land-speed` di `arcane-locomotion` senza predicato aggiunge `['enhancement:arcane-locomotion:increase']`. Idempotente, non tocca le altre regole né gli altri talenti. Il meccanismo è generico (altre correzioni di forma della regola, per slug).

## Test (`src/data/errataArcaneLocomotion.test.ts`)
- senza miglioria la Velocità terrestre = base dell'Automa (25) per scelta climb, swim, nessuna scelta (prima 30);
- la regola è `value 5` con predicato `enhancement:arcane-locomotion:increase`;
- con la miglioria il predicato passa (+5 ft = +1,5 m), senza no (`evaluateSheetPredicate`);
- idempotenza e nessun effetto su altre regole/talenti.
Comandi: `npx vitest run` su questo file + `errataSystem.test.ts` + `recalcMovementSenses.test.ts`: 39 verdi.

## Limite noto (decisione richiesta)
Nell'app NON esiste ancora un modo per attivare le migliorie dell'Automa: gli atomi `enhancement:*` sono sempre «condizionali» (`activeRules.ts`, ramo finale). Con il fix, il +5 ft non si applica a nessuno (corretto senza miglioria), ma anche chi avesse la miglioria `increase` non lo ottiene finché non esiste una scelta/un toggle della miglioria (stesso discorso per il `BaseSpeed` di `increase`, che resta tra le velocità condizionali). La prova «+1,5 m con increase» è quindi verificata a livello di predicato, non in un ricalcolo end-to-end. Seguito proposto: modellare le migliorie dell'Automa (scelta per talento nella scheda → opzione di tiro `enhancement:<talento>:<scelta>` nei `choiceOptions`; vale anche per Magical Resistance e Automaton Lore).

## Correttivo (revisione pf2e-reviewer): il +5 non è più una spunta inerte
Problema: col predicato `enhancement:*` (sempre «conditional») il `FlatModifier` `land-speed` finiva tra le spunte di tiro del pannello situazionale (`bonusSelectors ['speed']` → `rollModifiers` → `listOptionalRollModifiers`), ma nessun tiro legge `speed`: spuntarla non cambiava nulla.
- Fix (`situationalEffects.ts`, `collectSituationalEffects`): un modificatore il cui `bonusSelectors` sono solo `speed` non va in `rollModifiers`; scende al ramo «unresolved» con `manualKey`, come il `BaseSpeed` «increase» fratello. Confermato a mano, `applyManualConfirmations` toglie il predicato e `recalculateSpeed` lo applica. Chi ha davvero la miglioria conferma BaseSpeed + +5.
- Test (`errataArcaneLocomotion.test.ts`, 4 rossi senza il fix → verdi): senza conferma terrestre 25 e nessuna voce `speed` in `listOptionalRollModifiers`; il +5 compare tra le conferme manuali con `manualKey`; confermate le due voci → terrestre 30 e scalata/nuoto 30 (scelta climb e swim).
- Controllo di non regressione: `npx vitest run` su `situational*`, `recalcMovementSenses`, `audit/situational`, `SituationalOnlyIfText`, `activeEffects`, `TopBarSituationalSpeeds`, `rollModifiers`, `attackRollDegree` + il file nuovo: 10 file, 202 verdi. Effetto collaterale voluto: ogni altro `FlatModifier` di velocità con predicato di tiro (senza toggle necessari) passa da spunta inerte a conferma manuale.

## Non verificato
Browser non usato.
