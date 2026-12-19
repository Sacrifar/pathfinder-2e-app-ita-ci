# CR6 — seguiti della revisione di CR1 (dadi)

Esito: i 3 punti fatti. Test verdi (weaponCriticalDamage 3, optionalRollStore 18, impulseDamageTitle 14 senza modificare nessuna aspettativa, GlobalDiceDisplay.typedDice 3, quickRollTitle 2), `tsc -b` pulito, eslint 0 errori (2 warning react-refresh preesistenti in `GlobalDiceDisplay.tsx`).

## 1. Title critico delle armi = tiro critico reale
- Nuovo `src/utils/weaponCriticalDamage.ts`: `weaponCriticalDamage({ formula, criticalExtra, criticalDice })` → `{ rollFormula, title }`. `rollFormula` = `doubleDamageFormula(formula) + criticalExtra + criticalDice` (la stessa espressione che stava nel tiro); `title` = `(<formula>)×2 + <extra> + <dadi letali>`, es. `(1d8+4+1)×2 + 1d10`.
- `GlobalDiceDisplay.tsx`: `handleWeaponDamageRoll` usa `.rollFormula`, il title del bottone Crit usa `.title` con `weaponData.criticalDice` (prima mancava: i dadi del tratto letale non comparivano e il «2×» davanti faceva sembrare raddoppiato anche `criticalExtra`).
- Test (`weaponCriticalDamage.test.ts`): arma letale d10 con Inno +1 armato → title `(1d8+4+1)×2 + 1d10`, tiro `2d8+8+2+1d10` (il tiro raddoppia ogni termine, non li fonde), e il tiro vero (`applyArmedToFormula`) costruisce la stessa formula dell'anteprima; solo raddoppio; extra critico + letale; extra negativo.
- Nessuna regola di talento nuova (solo visualizzazione).

## 2. Test dell'anteprima non consumante (`optionalRollStore.test.ts`)
- Nuovo test: con `subscribeConsumedModifiers` e `subscribeArmedModifiers`, dopo `previewArmedToFormula` (anche critico) nessun ascoltatore è chiamato e la spunta resta armata; dopo `applyArmedToFormula` il consumo è notificato (1 chiamata, con la spunta Inno) e le spunte sono 0.
- Test «coincide con applyArmedToFormula»: commento allineato all'asserzione; l'asserzione sul `criticalExtra` (riga 154, passava a vuoto perché le spunte erano già state consumate dal ciclo) ora ri-arma le spunte e verifica `formula = 1d8+4+2` e `criticalExtra = +1d6`, con la spunta bloccata da `extraAccept` fuori.

## 3. Impulso sull'anteprima comune
- `impulseDamageTitle.ts`: `previewArmedDamage` ora è `previewArmedToFormula('impulse-damage', '', [], scope, critical)` (formula = solo suffisso, `criticalExtra` invariato); copia locale e import (`getArmedForScope`, `stackOptionalBonus`, `modifierAppliesToRoll`, `selectorMatches`, `OptionalRollModifier`) eliminati. Guadagna anche `sharedAcross` (prima ignorato). I 14 test esistenti restano verdi senza modifiche.
- Nota: il title critico dell'impulso resta `2× <termini> <extra>` (formato invariato: le aspettative dei test non si toccano); per le armi il formato è `(…)×2 + …`. Se si vuole allinearli, è una modifica di aspettative dei test dell'impulso: decisione del coordinatore.

## Seguito: impulso (decisione di Coord-A)
- Il title critico dell'impulso è allineato a quello delle armi: `(<termini>)×2 + <extra>` (prima `2× <termini> <extra>`). `weaponCriticalDamage.ts` esporta `formatCriticalTitle(corpo, ...extra)` (usato anche da `weaponCriticalDamage`); `formatImpulseDamageTitle` lo usa col corpo tipizzato (es. `(2d6 fuoco + 1d4 fuoco persistente)×2 + 1d6`).
- Test dell'impulso toccati SOLO nel formato del title critico (stessi termini, stesso extra): due `toBe` (`2× 2d6 fuoco` → `(2d6 fuoco)×2`, `2× 2d6+1 fuoco` → `(2d6+1 fuoco)×2`) e un test nuovo con più termini + extra del critico (`+1d6`). Suite mirata: impulseDamageTitle 15, weaponCriticalDamage 3.

## Da ricontrollare nel browser
- Scheda → arma letale (es. con tratto deadly d10) → «Tira attacco», nella finestra dadi hover su Crit: il title deve mostrare `(1d8+4)×2 + 1d10` (dadi dell'arma/bonus della scheda) e il tiro critico dà gli stessi termini; con Inno Coraggioso armato `(…+1)×2 + 1d10`. 1440 e 375 px.
- Impulso del Cinetico con Inno armato: hover su Danno/Crit → il title critico ora è `(2d6+1 fuoco)×2` (con persistente: `(… + 1d4 fuoco persistente)×2`); il title non critico è invariato. 1440 e 375 px.

## Non verificato
Suite completa e browser non lanciati (da brief).
