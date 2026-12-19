# Report lotto D: CD di classe con le condizioni nei modali (2026-11-13)

Branch: `claude/buff-d-d49d53` (base `fix/buff-debuff`). Coordinatore: `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.

## Esito
Fatto. Nuova `calculateClassDCWithConditions(character, keyOptions, options)` in [classProficiency.ts](../../src/utils/classProficiency.ts): parte da `calculateClassDC` e somma `getDCPenalty(keyAbility, calculateConditionPenalties(getEffectiveConditions(character)))`, cioè la stessa regola di `sheetStats.getClassDC` (la peggiore penalità di stato sulla caratteristica chiave; stati diversi non si sommano). `calculateClassDC` resta senza condizioni: `characterRecalculator.ts` e `recalcDefenses.ts` (valori salvati) e `sheetStats.ts` (aggiunge già le penalità) NON sono toccati, quindi niente doppio conteggio.

Regola implementata (Player Core, condizioni): Spaventato, Instupidito, Maldestro ecc. sono penalità di stato alle prove e alle CD legate alla caratteristica; vale la peggiore.

## Chiamanti passati alla variante (nessuno aveva già le penalità)
- [KineticistModal.tsx](../../src/components/desktop/KineticistModal.tsx) (CD mostrata nel modale)
- [ThaumaturgeModal.tsx](../../src/components/desktop/ThaumaturgeModal.tsx) (CD in Scroll Thaumaturgy / Intensify Investiture)
- [AlchemistModal.tsx](../../src/components/desktop/AlchemistModal.tsx) (CD di Powerful Alchemy)
- [barbarianRageBlasts.ts](../../src/utils/barbarianRageBlasts.ts), [runesmithRunes.ts](../../src/utils/runesmithRunes.ts) (`getRuneDC`), [exemplarEpithets.ts](../../src/utils/exemplarEpithets.ts), [rogueDebilitations.ts](../../src/utils/rogueDebilitations.ts), [rangerFeatEffects.ts](../../src/utils/rangerFeatEffects.ts) (anche `getSnareDC` con Powerful Snares), [fighterStrikeModifiers.ts](../../src/utils/fighterStrikeModifiers.ts) (Dazing Blow), [alchemistElixirs.ts](../../src/utils/alchemistElixirs.ts) (modificatore di contrasto dell'Elisir Rinvigorente: CD − 10), [alchemistPoisons.ts](../../src/utils/alchemistPoisons.ts) (`calculatePoisonDC`)
- [inventorLightMortar.ts](../../src/utils/inventorLightMortar.ts): solo `launchDc` usa la variante. L'`ac` del mortaio resta senza condizioni: è un valore dell'arma d'assedio (oggetto separato), non una CD del personaggio. **Decisione da confermare** (vedi sotto).

## Test (tutti verdi)
- [classProficiency.test.ts](../../src/utils/classProficiency.test.ts), nuovo `describe('class DC with conditions…')`: senza condizioni = `calculateClassDC`; Spaventato 1 su Cinetista (Cos) → −1 e `calculateClassDC` invariata; Instupidito 1 su CD a Car → −1; Maldestro 1 su classe a For → invariato; Spaventato 2 + Instupidito 1 su Car → −2; senza classe → `undefined`; parità con `getClassDC` della scheda (3 combinazioni di condizioni).
- [runesmithRunes.test.ts](../../src/utils/runesmithRunes.test.ts): CD rune con Spaventato/Instupidito (−1) e Maldestro (0).
- [inventorLightMortar.test.ts](../../src/utils/inventorLightMortar.test.ts): Spaventato 1 → `launchDc` −1, `ac` invariata.

## Comandi
- `npx vitest run` su classProficiency, runesmithRunes, inventorLightMortar, barbarianRageBlasts, rangerFeatEffects, sheetStats, monkClassDC, psychicMind, characterChoices.recalc: 73 test verdi. Poi alchemistFixes, exemplarEpithets, fighterStrikeModifiers, kineticistReminders, thaumaturgeFeatRules, `src/utils/rogue*`, `src/utils/alchemist*`, `src/components/desktop`: 271 test verdi.
- `npx tsc -b`: pulito. `npx eslint <file toccati>`: pulito.
- `npm run check:delegato -- --base fix/buff-debuff --allow "<17 file>"`: ESITO VERDE (area, residui, stili, i18n, dati, tsc 0 errori, eslint 0 problemi su 16 file).

## Non verificato
- Suite completa, browser e dev server (come da brief).
- Nessun test diretto di `exemplarEpithets`, `rogueDebilitations`, `rangerFeatEffects`, `fighterStrikeModifiers`, `alchemistElixirs`, `alchemistPoisons`, modali: il cambio è la sola sostituzione della funzione, coperta dai test della variante.
- Possibile ciclo di import `classProficiency` → `conditionModifiers` → `barbarianRage`: `tsc` e tutti i test sono verdi, ma non l'ho analizzato oltre.

## Da ricontrollare nel browser (1440 e 375 px)
- Cinetista (Cos, es. liv 7): aprire il modale Cinetista con Spaventato 1 sulla scheda → la CD di classe mostrata = CD nel riquadro della scheda (1 in meno di senza condizioni).
- Taumaturgo: con Instupidito 1, la riga "CD di classe" di Scroll Thaumaturgy / Intensify Investiture = −1 rispetto a prima.
- Alchimista liv ≥ 5: la CD tra parentesi in Alchimia Potente cala con Instupidito/Spaventato.
- Inventore con Mortaio Leggero: con Spaventato 1 la CD di Lancio cala di 1, la CA del mortaio no.

## Decisioni richieste
- Mortaio Leggero: la CA (= CD di classe, ma di un oggetto separato) resta senza condizioni dell'Inventore; si vuole invece penalizzarla anch'essa? (Una riga in `inventorLightMortar.ts`.)
