# Seguiti fase 8: B572 + B573 (scan dei moduli)

Esito: fatti entrambi. Branch `lavoro/seguiti-fase8-scan` (da `origin/lavoro/seguiti-fase8`).

## Cosa è cambiato
- `src/gameDataModuleScan.helpers.ts` (nuovo, funzioni pure):
  - `dynamicImportSpecifiers(text)` (B572): conta solo i veri import dinamici. Esclude `typeof import('./x')` e `import('./x').Tipo`; un `.then/.catch/.finally` dopo l'import resta un import vero (serve a `lazy(() => import(...).then(...))`, il caso reale di HomePage).
  - `checkModalInsideGate(src, modal)` (B573): analisi testuale del JSX; ogni `<Modale` deve stare tra apertura e chiusura corrispondente (annidamento contato, `>` dentro le graffe ignorati) di un `<GameDataGate overlay ...>`. Errore anche se il modale non è renderizzato, se manca il gate, se il gate non ha `overlay` o è autochiuso.
- `src/gameDataModuleScan.helpers.test.ts` (nuovo, 14 test, test normale): le prove del brief (`const m = await import('./a')` → `['./a']`, `type T = import('./b').Foo` → `[]`, `typeof import('./c')` → `[]`) più i casi limite del gate (dentro → ok, fuori → errore, ecc.).
- `src/gameDataModuleScan.test.ts`: usa i due helper; il controllo GATED ora verifica il modale (nome ricavato dalla chiave `importatore -> modulo`) con `checkModalInsideGate` sul sorgente dell'importatore, invece del solo `/<GameDataGate\b/`.
- Conseguenza di B572: le 3 voci SAFE `types/character.ts -> utils/inventorWeapon.ts`, `types/character.ts -> utils/inventorConstruct.ts`, `utils/sorcererEvolutions.ts -> utils/situationalEffects.ts` erano falsi positivi (sono tipi `import('…').Tipo`, verificato con grep): rimosse. Aggiunta una guardia: una voce GATED/SAFE senza più un import dinamico corrispondente fa fallire il test (così una motivazione obsoleta non resta).

## Comandi
- `npx vitest run src/gameDataModuleScan.helpers.test.ts`: 14/14 verdi.
- `npm run test:isolated -- src/gameDataModuleScan.test.ts`: 2/2 verdi (prima e dopo la rimozione delle voci SAFE).
- `npx tsc -b`: 0 errori. `npx eslint` sui 3 file: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-fase8`: VERDE (area saltata: nessun `--allow`).

## Non verificato
- Non ho fatto la prova "mutazione" sul vero `HomePage.tsx` (spostare il modale fuori dal gate e vedere il test rosso): la copre solo il test unitario su stringhe JSX.
- Suite completa non lanciata (compito limitato a questi file).
- `checkModalInsideGate` è testuale: non gestisce un gate/modale scritto in una stringa o in un commento JSX (`{/* <CustomPackModal /> */}` conterebbe come uso).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato hook: `npx eslint a b 2>&1` → l'hook B4 legge `2>&1` come percorso: lanciare eslint senza redirect e usare `| tail`.
- Candidato strumento: nessuno.
