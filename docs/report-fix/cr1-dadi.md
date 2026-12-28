# CR1 — dadi (B416 + B421)

Esito: entrambi i punti fatti, test verdi (optionalRollStore 17, quickRollTitle 2, GlobalDiceDisplay.typedDice 3, bardComposition 19), `tsc -b` pulito, eslint 0 errori (2 warning react-refresh preesistenti in `GlobalDiceDisplay.tsx`).

## B416 — title di danno delle armi con le spunte armate
- `src/utils/optionalRollStore.ts`: `applyArmedModifiers` e `applyArmedToFormula` hanno un parametro finale `consume = true`; la parte di consumo è estratta in `consumeArmed`. Nuova `previewArmedToFormula(...)` = `applyArmedToFormula(..., consume=false)`: stessa logica (inclusi `sharedAcross`, `extraAccept`, critico e dadi non raddoppiati), nessun consumo e nessuna notifica ai listener.
- `src/components/common/GlobalDiceDisplay.tsx`: i title dei bottoni Danno e Critico dell'arma usano l'anteprima con `acceptCurrentAnthemTicks(weaponData.optionalModifiers)`. Danno: `<formula+spunte> <tipo>`; Critico: `2× <formula+spunte><extra critico> <tipo>`. Il componente è già abbonato a `subscribeArmedModifiers`, quindi si ridisegna a ogni spunta.
- Test (`optionalRollStore.test.ts`): spunta Inno +1 su scope arma → "1d8+4+1" e spunta ancora armata dopo l'anteprima (poi il tiro vero la consuma); spunta di un'altra arma ignorata; anteprima `toEqual` a `applyArmedToFormula` con `sharedAcross` + `extraAccept` + critico (extra del critico incluso), e una spunta condivisa già servita sul ramo sparisce dall'anteprima.
- Descrizione: nessuna regola di talento nuova (solo visualizzazione); il bonus Inno è già quello del tiro.

### Come far passare l'impulso sulla nuova funzione (non toccato, come richiesto)
In `src/utils/impulseDamageTitle.ts` `previewArmedDamage(scope, critical)` può diventare:
`const r = previewArmedToFormula('impulse-damage', '', [], scope, critical)` e usare `r.formula` (= solo il suffisso, perché la formula base è vuota) come `suffix` e `r.criticalExtra` come `criticalExtra`. Va controllato che con formula vuota il suffisso inizi con `+`/`-` come oggi (la funzione attuale produce `${dice}${bonus}`, stesso formato). Questo porterebbe all'impulso anche `sharedAcross` (ora ignorato) e l'`existing` bonus. Poi si può cancellare la copia locale e i suoi import (`stackOptionalBonus`, `modifierAppliesToRoll`, `selectorMatches`).

## B421 — title dei dadi rapidi tradotto
- `GlobalDiceDisplay.tsx`: `title={t('ui.rollDie').replace('{n}', String(sides))}`; nuova chiave `ui.rollDie` in `en.ts` ("Roll 1d{n}") e `it.ts` ("Tira 1d{n}").
- Test: `src/i18n/quickRollTitle.test.ts` (it → "Tira 1d4", en → "Roll 1d4"). È un test sui dizionari + sostituzione, non un render del componente (non c'è DOM per GlobalDiceDisplay).

## Da ricontrollare nel browser
- Scheda → arma con Inno di bardo armato (Bardo con Inno Coraggioso attivo): apri "Tira attacco", nella finestra dadi passa il mouse su Danno e Crit: il title deve mostrare la formula con "+1" (es. "2d8+4+1"); togli la spunta Inno → il title torna senza +1; dopo un tiro di danno la spunta si consuma e il title si aggiorna. 1440 e 375 px.
- Finestra dadi, in italiano: hover sui bottoni d4…d20 → "Tira 1d4" ecc.; in inglese "Roll 1d4".

## Non verificato
Suite completa e browser non lanciati (da brief).
