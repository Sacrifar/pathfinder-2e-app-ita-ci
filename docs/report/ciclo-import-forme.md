# Ciclo di import forme di battaglia (importCycles.test.ts)

Esito: risolto. `src/utils/importCycles.test.ts` verde, nessuna modifica all'elenco atteso.

## Arco che chiudeva il ciclo
`types/character.ts` importava il valore `getBattleFormById` da `data/battleForms.ts` (solo per leggere il rango minimo della forma in `migrateCharacter`, L3). `battleForms.ts` importa `utils/formulaEvaluator`, che per catena (customPack, witchPatron, oracleMystery, specializationKeys, classMetadata, pf2e-loader…) torna a `types/character.ts`: componente cresciuto di 21 file.

## Fix
- Nuovo modulo foglia `src/data/battleFormMinRank.ts` (importa solo il bundle generato e `battle-form-library.json`): `getBattleFormMinRank(id)`, stessa fonte e stesso filtro (regola `BattleForm` presente, `system.level.value ?? 1`) di `getBattleForms()`.
- `types/character.ts`: l'import e l'uso in `migrateCharacter` passano da `getBattleFormById(...).rank` a `getBattleFormMinRank(...)`. Comportamento invariato (rango alzato al minimo della forma; id sconosciuto lascia lo stato com'è).
- `data/battleForms.ts` e `utils/battleForm*.ts` NON toccati.
- Test nuovo `src/data/battleFormMinRank.test.ts`: per ogni forma del catalogo il rango coincide con `BattleFormDef.rank`; id sconosciuto/vuoto → undefined.

## Verifiche
- `importCycles.test.ts`, `battleFormState`, `battleForms`, `battleFormTab`, `battleFormView`, `battleFormMinRank`, `types/character.test.ts`: verdi (86 test in totale).
- `npx tsc -b` 0 errori; eslint sui 3 file 0 problemi.
- `npm run check:delegato -- --shared --allow …`: VERDE.
- Suite completa non lanciata (compito del coordinatore).

## Da ricontrollare nel browser
Nessuna voce (nessuna modifica di interfaccia).

## Decisioni richieste
Nessuna.
