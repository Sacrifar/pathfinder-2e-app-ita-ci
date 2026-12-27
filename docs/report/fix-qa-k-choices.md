# Fix QA giro K: talento con `choices` non array

## Esito
Fatto. Branch `claude/fix-qa-k-choices` (da `origin/lavoro/migliorie-6`), PR in bozza verso `lavoro/migliorie-6`.

## File e comportamento
- `src/types/character.ts`: `normalizeStoredFeatChoices` e `normalizeFeatEntries`. Un `choices` non array diventa array: oggetto con chiavi numeriche = i valori in ordine di chiave (nessuna scelta valida persa), altro = `[]`; elementi di un array: testo com'è, numero → testo, altro → `''`. Un array di sole stringhe torna lo stesso oggetto (nessuna copia). `undefined` resta `undefined`.
- `migrateCharacter` normalizza `feats` (percorso di importazione e di caricamento da archivio).
- `src/utils/characterRecalculator.ts`: `recalculateCharacter` normalizza all'inizio, perché `migrateFeatPlanChoices` (`(entry.choices || [])` non iterabile, `featChoiceMigration.ts`) e le funzioni `ensure*` prima di lui leggono `choices` come array, e una scheda può arrivare al ricalcolo senza passare da `migrateCharacter` (test, stato già in memoria).
- Ricerca di altri `choices` letti come array senza guardia: `CharacterFeat.choices` è l'unica dichiarazione `string[]` dei tipi (`character.ts:529`); circa 120 file lo leggono, quindi la correzione è alla fonte (le due entrate: migrazione e ricalcolo) e non per ogni lettore. Gli altri `choices` dei tipi sono `Record<string,string>` (effetti, ereditarietà), non iterati come array. Non verificato lettore per lettore (vedi sotto).

## Comandi eseguiti
- `featChoicesNormalize.test.ts` (4 test): rosso prima (`TypeError: (entry.choices || []) is not iterable`, e `{0:'a',1:'b'}` non convertito), verde dopo.
- Test mirati (maxForks=2): `src/types/character.test.ts`, `characterExport*.test.ts`, `characterRecalculatorInactiveOrder`, `featChoice*.test.ts`: 13 file, 189 test verdi.
- `npx tsc -b` pulito; eslint sui file toccati: 0 errori.
- `npm run test:guardie`: verde (37 file / 3183 test, audit 8 file / 74 test, isolata 1 file / 2 test).

## Checklist
1. Test rosso prima del fix: sì (`featChoicesNormalize.test.ts`).
2-3. Stringhe / nomi inglesi: n.a. (nessun testo).
4. Slug e `_id`: n.a. (la normalizzazione non guarda il talento).
5. Livello: n.a.; il talento resta in `feats` (invariante del builder).
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati: sì, la normalizzazione scrive solo `choices` sul talento.
8. Desktop e mobile: n.a.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a.
12. Advisor: n.a.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì (importazione, migrazione, ricalcolo, scelte dei talenti).

## Test visti rossi prima del fix
`featChoicesNormalize.test.ts` › «recalculateCharacter non va in errore con choices: {}», «anche con una stringa, un numero o null», «migrateCharacter: oggetto con chiavi numeriche», «oggetto senza chiavi numeriche…».

## Non verificato
- Suite completa e guardie (coordinatore).
- Altri campi non array di una scheda importata (non solo `choices`): fuori dal compito; `migrateCharacter` già normalizza gli array di primo livello.
- Il caso nel browser («Qualcosa è andato storto» con una scheda importata): provato solo a livello di funzione.

## Da ricontrollare nel browser
Importare una scheda JSON con un talento con `"choices": {}` e aprirla: deve aprirsi.
