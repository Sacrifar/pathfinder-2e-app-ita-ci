# BF9 — ciclo di import cresciuto (importCycles.test.ts rosso)

**Esito**: risolto. `npx vitest run src/utils/importCycles.test.ts` verde senza toccare `importCycles.baseline.json`.

## Causa
Il componente già in baseline (`activeRules` … `weaponFamiliarity`, 10 file) è cresciuto di 4 file: `customEffects`, `graveSpellEffects`, `innateSpellStats`, `necromancerThrallModel`.
Commit colpevole: **35db88c4** (`fix(SR19): effetti custom sui gradi degli incantesimi per tradizione…`, 2026-11-15), che ha aggiunto in `innateSpellStats.ts` l'import di `getCustomSpellRankForTradition` da `customEffects.ts`.
Il giro chiuso: `activeRules → classFeatureChoices → graveSpellEffects → innateSpellStats → customEffects → activeRules` (+ `graveSpellEffects → necromancerThrallModel → innateSpellStats`). L'arco `classFeatureChoices → graveSpellEffects` (f8d58cfa, 2026-11-05) e `customEffects → activeRules` (32a8c769, 2026-11-12) esistevano già; l'arco nuovo li ha chiusi in un anello.

## Taglio
`customEffects.ts` importava da `activeRules.ts` solo due funzioni pure, `evaluateRuleNumber` e `isItemActive`. Spostate (codice identico, nessun cambio di comportamento) in un nuovo modulo foglia **`src/utils/ruleValues.ts`**, insieme a `SELECTION_REF` e `resolveSelectionRef` (che `evaluateRuleNumber` usa). Dipende solo da `formulaEvaluator` e dai tipi.
- `activeRules.ts`: importa `SELECTION_REF`, `isItemActive`, `evaluateRuleNumber` dalla foglia e **le ri-esporta** (`export { resolveSelectionRef, evaluateRuleNumber, isItemActive }`), così nessun altro import da `./activeRules` cambia.
- `customEffects.ts`: importa da `./ruleValues` invece che da `./activeRules` → esce dal ciclo.

## File
- nuovo `src/utils/ruleValues.ts`
- `src/utils/activeRules.ts` (blocco funzioni sostituito da import + re-export)
- `src/utils/customEffects.ts` (una riga di import)
- `docs/LEZIONI-AGENTI.md` (una riga)

## Comandi
- `npx vitest run src/utils/importCycles.test.ts` → rosso prima (componente di 14 file), verde dopo (5/5).
- `npx vitest run src/utils/customEffects src/utils/activeRules src/utils/innateSpellStats src/utils/formulaEvaluator` → 5 file, 141 test verdi.
- `npx tsc -b` → nessun errore. `npx eslint` sui 3 file → pulito.
- `npm run check:delegato -- --shared --allow "<file>"` → ESITO: VERDE (area, residui, stili, i18n, dati, tsc -b, eslint).

## Ricontrollo dopo le unioni di BF3/BF8/BF2
Rilanciato `importCycles.test.ts` sulla punta f326c716 (con BF3 `spellDescriptionDamage.ts`, BF8, BF2 già uniti) più il mio taglio non committato: 5/5 verde. BF3 non introduce cicli nuovi; l'unico ciclo corretto qui è quello di SR19 (35db88c4).

## Non verificato
Suite completa (la lancia il coordinatore). Nessun cambio di comportamento atteso: sono funzioni spostate tali e quali.

## Da sapere
Il ciclo residuo `activeRules ↔ classFeatureChoices ↔ …` (baseline) resta: ora i 4 file nuovi ne sono fuori, ma `graveSpellEffects/innateSpellStats` restano raggiungibili da `classFeatureChoices` — se in futuro `innateSpellStats` importasse un modulo che torna ad `activeRules`, il ciclo ricresce. Tenere `innateSpellStats` verso moduli foglia.
