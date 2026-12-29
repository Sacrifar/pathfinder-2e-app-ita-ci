# K16: i 6 test rossi della suite dopo L-K16-3a

Branch `claude/busy-fermi-a8fcf6` (base `origin/lavoro/k16-fix` 3f6c7a06d). Esito: **tutti e 6 erano attese vecchie**, nessuna regressione nel codice. Cambiati solo i 3 file di test; nessun file di codice toccato.

## Esito per test

| Test | Causa | Decisione |
|---|---|---|
| `MobileCharacterSheet.test.tsx` «publishes a save roll as label parts…» | L-K16-3a: il tiro salvezza mobile passa `saveRoll: { rules, save }` come parte del terzo argomento di `rollDice` (`MobileCharacterSheet.tsx:209-210`, `buildSaveRollDegree`) | Attesa aggiornata: `saveRoll: { rules: [], save: 'fortitude' }`. |
| `MobileCharacterSheet.test.tsx` «keeps the text label in the language of the roller» | Stessa causa | Idem. |
| `equipmentPredicates.test.ts` «an armed attack modifier is added…» | `applyArmedModifiers` ora restituisce anche `used` (i modificatori usati dal tiro, serve a `buildSaveRollDegree`); alla seconda chiamata il modificatore è già consumato, quindi `used: []` | Attesa aggiornata: `{ modifier: 5, labelSuffix: '', used: [] }`. Il valore del modificatore (5, applicato una volta sola) è invariato. |
| `featOptionPicks.test.ts` Web Walker «+2 against webbing and +1 against other snares» | Con «webbing» la regola `AdjustDegreeOfSuccess` (successo → critico, predicato `web-walker:webbing`) è ora una spunta del tiro salvezza (`OptionalRollModifier` con `degreeRule`, bonus 0): requisito di L-K16-3a (le regole di grado dei TS diventano spunte, `situationalEffects.ts` `isSaveDegreeEffect`). L'helper `featMods` la contava tra i modificatori | `featMods` esclude le spunte di grado (`!m.degreeRule`); nuovo helper `featDegreeTicks`. Il +2 resta UN solo modificatore col valore giusto (+1 con «other-snaring»), come prima. |
| `featOptionPicks.test.ts` «Web Walker lists no degree-of-success row…» | Il report di L-K16-3a (punto 5 «Da ricontrollare») dichiara che le righe «un grado migliore» sui TS non stanno più tra i «non risolti» ma sono spunte sul tiro | Test riscritto: nessuna riga non risolta in nessun caso; spunta di grado assente senza scelta e con «other-snaring»; con «webbing» esattamente una spunta `{ bonus: 0, degreeRule: { success: 'to-critical-success' }, conditions: [], selectors: ['all-saves'] }`. Nessun «if» residuo: il predicato `web-walker:webbing` è già risolto dalla scelta. |
| `featOptionPicks.test.ts` «no double counting…» | Stessa causa del primo Web Walker (`featMods(...)` lunghezza 2 = +2 e spunta di grado) | Si copre con lo stesso filtro di `featMods`: un solo modificatore di bonus, mai buff permanente. |

## Sulla domanda `1d20+0` del brief
Il `+0` del primo argomento è `createEmptyCharacter()` (Tempra senza bonus): è il valore atteso, non un modificatore perso. La regex `/^1d20[+-]\d+$/` lo accettava e non è ciò che falliva: falliva la mancanza di `saveRoll` nel terzo argomento.

## Verifiche
- `npx vitest run` di `MobileCharacterSheet.test.tsx`, `equipmentPredicates.test.ts`, `featOptionPicks.test.ts`, `saveRollDegree.test.ts`, `situationalEffects*`, `optionalRollStore*`, `degreeOfSuccess.test.ts`: 7 file, 124 test verdi.
- `npx tsc -b`: 0 errori. `npm run check:delegato -- --base lavoro/k16-fix`: VERDE (residui, stili, i18n, dati, tsc, eslint su 3 file; controllo area saltato: manca `--allow`).
- NON eseguita: suite completa (spetta al coordinatore), browser.
