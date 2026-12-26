# Ciclo di import nato con 3b-3: rimosso

## Esito
`importCycles.test.ts` verde senza toccare `importCycles.baseline.json`. Nessun cambio di comportamento.

## Causa
`situationalEffects.ts` → `weaponPredicateFilter.ts` → `pf2e-math.ts` (solo per `isRangedWeapon`) → `classFeatureStrikes` / `fighterStrikeModifiers` / … → `situationalEffects.ts`. L'arco che chiudeva il ciclo (12 moduli) era `weaponPredicateFilter → pf2e-math`; `situationalEffects → weaponPredicateFilter` era solo il tratto d'ingresso.

## File
- `src/utils/weaponIsRanged.ts` (nuovo, modulo foglia senza import): `isRangedWeapon`, copia identica della funzione.
- `src/utils/pf2e-math.ts`: importa `isRangedWeapon` dal foglia e lo ri-esporta (`export { isRangedWeapon }`), così gli altri chiamanti non cambiano.
- `src/utils/weaponPredicateFilter.ts`: importa dal foglia invece che da `pf2e-math`.

Nota: l'obiettivo suggeriva di spostare `evaluateWeaponPredicate` + tipo; non serviva, bastava staccare l'unica dipendenza verso il ciclo (`isRangedWeapon`). `evaluateWeaponPredicate` e `PredicateWeapon` restano dove sono.

## Comandi e risultato
- `npx vitest run src/utils/importCycles.test.ts` → 5/5 verde (prima: 1 rosso, ciclo nuovo di 12 moduli).
- `npx vitest run importCycles attackRollDegree swashbucklerFixes fighterStrikeModifiers checkRollDegree weaponPredicateFilter* weaponRange` → 7 file, 99 test verdi.
- `npx tsc -b` → 0 errori.
- `npm run check:delegato -- --base lavoro/k16-3b` → VERDE (area saltata: manca `--allow`).

## Non verificato
Suite completa (`npm test -- --run`) e QA nel browser: non lanciate (toccano solo la posizione di una funzione pura).

## Lezione nuova
docs/lezioni/modificare-file.md — `Write` su un percorso che esiste già lo sovrascrive senza avviso (il risultato dice "updated", non "created"): prima di creare un modulo nuovo controlla con `ls`/Glob che il nome sia libero (`weaponRange.ts` esisteva già, l'ho ripristinato con `git checkout`).

## Candidato hook
Write su file tracciato non letto in precedenza → avviso/blocco se il file esiste già (il tool lo richiede solo per file letti, qui è passato).

## Candidato strumento
Nessuno.
