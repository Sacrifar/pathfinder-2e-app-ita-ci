# Report F1: condizioni (Condannato, "+" su Morente, `restoreHitPoints`)

Branch `claude/buff-chiusura-f1-2c3c0a`, base `fix/buff-chiusura` (`71889626`). Stato: 3 punti su 3 chiusi.

## Punto 1: Condannato riduce il massimo di Morente
Regola (`doomed.json`): "The dying value at which you die is reduced by your doomed value." (`dying.json`: si muore a Morente 4.) Non sotto 1, come da brief.
- Nuova `effectiveDyingMax(conditions, baseMax)` in `src/utils/conditionModifiers.ts`: base meno il valore di Condannato (id Foundry o slug), minimo 1.
- Le funzioni che usano il massimo leggono il Condannato dalla lista condizioni che già ricevono: `gainedConditionValue` (solo il tetto di Morente), `updateConditionValue` (idem). Il tetto di Ferito resta `baseMax - 1` (vedi correzioni sotto). I chiamanti continuano a passare la base (`getGeneralFeatStats(...).dyingMax` / `getDyingMax`), che resta la base (documentato nel commento): nessuna modifica a RestModal, Mobile, Negromante, Cura ferite.
- `ActiveConditions.tsx`: "+" disabilitato al massimo effettivo (Morente) e a base - 1 (Ferito); la nota "you die at dying N" mostra il valore effettivo.
- Test (`conditionModifiers.test.ts`, `ActiveConditions.test.tsx`): base 4 + Condannato 1 → 3; Robusto (5) + Condannato 2 → 3; Condannato 4 → 1 (minimo); `gainedConditionValue` con Ferito 2 + Condannato 1, Morente 2 → 3 (non 4); Ferito limitato a massimo - 1; "+" di Morente disabilitato a 3 (libero a 2) e di Ferito a 2 con Condannato 1.

### Correzioni dopo la revisione opus
- **Ferito non dipende da Condannato** (temporaneo: ridurre Ferito farebbe perdere punti in modo permanente). Il Condannato riduce solo il massimo di Morente; il tetto di Ferito torna a `baseMax - 1` in `loseDyingCondition`, `gainedConditionValue`, `updateConditionValue` e nel "+" di `ActiveConditions.tsx`. Test: Ferito 2 + Condannato 1, perdi Morente → Ferito 3; Ferito 3 + Condannato 2, "-" → 2; "+" fermo a 3 anche con Condannato.
- **`loseDyingCondition` con Ferito doppio** (slug e `_id`): una sola voce, valore più alto + 1. Test: `[wounded(slug) 1, wounded(_id) 1]`, perdi Morente → una voce Ferito 2.
- **`ActiveConditions.test.tsx`**: i bottoni si cercano per scheda (`buttonsOf(character, nome)`), non per indice; aggiunto un caso con Morente + Condannato + Ferito insieme.

## Punto 2: "+" su Morente non somma Ferito
Regola (`dying.json`): "Your dying condition increases by 1 if you take damage while dying"; Ferito si aggiunge solo quando si ottiene Morente. Il codice faceva già `{...c, value}` (nessun Ferito), ma senza test e senza tetto sul valore.
- Nuova `updateConditionValue(conditions, id, value, dyingMax)` (puro, immutabile): imposta il valore senza sommare Ferito, con tetto Morente = massimo effettivo, Ferito = massimo - 1. `handleUpdateConditionValue` di `DesktopCharacterLayout.tsx` ora la usa (unico chiamante del "+").
- Test: Morente 1 + Ferito 1, "+" → Morente 2 (non 3), Ferito invariato; tetto con Condannato 1; altre condizioni invariate.

## Punto 3: `restoreHitPoints` con più voci
Regola (`unconscious.json`/`dying.json`): "You lose the dying condition automatically and wake up if you ever have 1 Hit Point or more"; Ferito +1 una volta per perdita di Morente.
- `restoreHitPoints` toglie tutte le voci di Morente (slug e id Foundry) e tutte quelle di Privo di sensi (prima ne toglieva una sola con `find`); Ferito +1 una volta sola.
- Test: `[dying(slug) 2, dying(_id) 2]`, PF 0 → 5: nessun Morente né Privo di sensi, Ferito 1 (una voce); con Ferito 1 già presente → 2; doppio Privo di sensi → resta solo Prono.

## Verifiche
- `npx vitest run src/utils/conditionModifiers.test.ts src/components/desktop/ActiveConditions.test.tsx`: 97 test verdi (dopo le correzioni).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: 0 problemi.
- Non eseguita la suite completa (compito del coordinatore).

## Nota di area
`DesktopCharacterLayout.tsx` non è nell'elenco esplicito dei file del brief, ma è il gestore del "+" (`handleUpdateConditionValue`), citato come "limite del '+'": modificata solo quella funzione e un import.

## Da ricontrollare nel browser
1. Scheda desktop (1440) e mobile (375, tab Difesa): aggiungi Condannato 1 e Morente; il "+" di Morente si ferma a 3 e la nota dice "you die at dying 3" (it: stesso numero). Con Ferito 2 + Condannato 1 il "+" di Ferito resta libero fino a 3.
2. Con Morente 1 + Ferito 1: premi "+" su Morente → Morente 2 e Ferito resta 1.
3. PF a 0 con Morente, poi cura a ≥1 PF dal campo PF: Morente e Privo di sensi spariscono, Ferito +1.
