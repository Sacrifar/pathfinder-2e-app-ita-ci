# Seguiti buff 3, lotto Z: loader e pulizia

Branch: `claude/buff3-z-29b236` (da `fix/seguiti-buff-3` `ebb9bd9f`). Esito: 4 punti su 4 chiusi.

## 1. Loader: ripiego `save` e "tipo mancante = stato" (`src/data/pf2e-loader.ts`)
Letti tutti i `FlatModifier` delle condizioni in `src/data/pf2e/conditions/`.
- **Ripiego `save`** (`mapConditionSelector`): `s.includes('save') || s.includes('saving')` mandava a "tutti i TS" qualunque selettore contenente quelle lettere. Sui dati reali l'unica voce che ne dipende è Fatigued (`saving-throw`, −1 di stato a CA e a tutti i TS: corretto). Nessun valore sbagliato oggi, ma il ripiego era una trappola: ora sono ammessi solo `saving-throw`/`saving-throws`/`save`/`saves`, il resto (es. `hp`, `str-damage`, `fortitude`) viene saltato.
- **Tipo mancante = stato** (`rule.type || 'status'`): in Foundry un `FlatModifier` senza tipo è `untyped`. Sui dati reali l'unica regola senza tipo è Encumbered `all-speeds −10` (era "status", ora `untyped`). Nessun cambio di valore (la Velocità legge solo il valore), ma il tipo dichiarato ora è giusto. Nuovo `mapConditionRuleType`: assente o sconosciuto → `untyped`.
- Test (`src/data/conditionRules.test.ts`): Encumbered `untyped`; Fatigued `saving-throw` −1 di stato; scansione di tutti i JSON reali: per ogni `FlatModifier` con selettore modellato il tipo caricato è quello dei dati (assente = untyped).

## 2. Assordato con iniziativa non a Percezione (`src/utils/situationalEffects.ts`)
Causa: `getDeafenedRollModifiers` elencava sempre la spunta `condition:deafened:initiative` ("−2 Stato – Iniziativa (Percezione)"). Ora la riga c'è solo se `getSelectedInitiativeSkill(character) === 'perception'` (una scelta non disponibile ricade su Percezione, quindi la riga resta). La spunta uditiva sulle abilità non cambia.
Test (`src/utils/initiativeSkill.test.ts`): Furtività → solo `condition:deafened:auditory`; Percezione (anche per default o scelta non valida) → anche `condition:deafened:initiative`.

## 3. `SkillsPanel` codice morto
Verificato: `SkillsPanel` non è montato da nessuna parte (la lista abilità è in `CombatColumn` e nel foglio mobile, che calcolano già da sé il tiro con `getSkillConditionExisting`; il prop `character` serviva solo a lui). Tolto il componente e l'export in `index.ts`. In `SkillsPanel.tsx` resta solo il tipo `SkillDisplay` (importato da `sheetStats.ts`, `MobileCharacterSheet.tsx`, `CombatColumn.tsx`): spostarlo avrebbe toccato file fuori dal lotto. `CombatColumn.tsx`: import diventato `import type`. Nessun cambio di comportamento (tsc pulito).
Seguito possibile (fuori lotto): spostare `SkillDisplay` in `src/types` e togliere le regole `.skills-panel` morte in `src/styles/desktop.css` (~riga 661, 670, 1917).

## 4. Dalle revisioni
- `src/utils/situationalToggles.ts`: spegnere una spunta `self:condition:<slug>` ora passa da `removeConditionWithGrants` (per ogni id della condizione con quello slug): Privo di sensi spento → resta Prono, Spaventato spento → via, le altre restano. Test in `situationalToggles.test.ts`.
- `src/utils/rogueSneakAttack.ts`: tolto `getDamageAbilityForThief` (morto, ignorava finesse) e l'import `canUseDexToDamage` diventato inutile. Test: l'export non esiste più.

## Comandi e risultati
- `npx tsc -b`: 0 errori.
- `npx vitest run` su `conditionRules`, `initiativeSkill`, `situationalToggles`, `situationalEffects`, `rogue*`: 87 + 15 test passati.
- `npm run check:delegato -- --base fix/seguiti-buff-3`: VERDE (residui, stili, i18n, dati, tsc 0, eslint 0 problemi su 10 file; area saltata: nessun `--allow`).

## NON verificato
Suite completa, lint dell'intero repo, browser.

## Da ricontrollare nel browser (1440 e 375 px)
- Assordato + iniziativa a Furtività (scheda → pannello iniziativa/situazionale): la riga "Iniziativa (Percezione)" non c'è; con Percezione c'è.
- Pannello situazionale: spunta "Privo di sensi" accesa e poi spenta → tra le condizioni attive resta Prono.
