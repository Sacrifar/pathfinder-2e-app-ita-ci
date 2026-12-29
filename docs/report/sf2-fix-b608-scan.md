# SF2 fix scansione B608 (storageFailureText)

Branch: `lavoro/sf2-fix-b608-scan` (da `lavoro/seguiti-finali-2`, 68d836bfc).

## Causa
`src/utils/storageFailureText.ts` citava le chiavi `'pf2e-pending-saves'` / `'pf2e-pending-deletes'` come letterali (testo avviso, 4333fbb8b): la scansione «code cloud in sospeso solo da characterStorage (B608)» le segnalava.

## Fix
- `storageFailureText.ts`: la mappa `FAILED_KEY_CATEGORIES` usa come chiavi computate le costanti `PENDING_SAVES_KEY` / `PENDING_DELETES_KEY` (già esportate da `characterStorage.ts`, nessuna modifica lì). Nessun ciclo di import: `characterStorage` importa solo `safeStorage` e un tipo; `storageFailureText` è usato solo da `StorageErrorNotice` e dal suo test. Commento d'intestazione aggiornato.
- La scansione segue anche i nomi delle costanti (`PENDING_QUEUE_KEY_NAMES`), quindi serviva un'eccezione stretta in `storageWritesScan.test.ts`: per il solo file `utils/storageFailureText.ts` sono ammesse solo la riga di import da `./characterStorage` e le chiavi computate `[COSTANTE]: 'categoria'`. Qualunque altro uso (getItem, letterale…) resta un errore. Nuovo test che verifica che il filtro ammette quelle due forme e rifiuta un accesso allo storage.

## Verifiche
- `npx vitest run src/utils/storageWritesScan.test.ts src/utils/storageFailureText.test.ts src/components/common/StorageErrorNotice.test.tsx`: 3 file, 47 test verdi (scan 24/24 col test aggiunto).
- `npm run check:delegato`: vedi messaggio al coordinatore.

## Non verificato
Suite completa, tsc -b e lint sull'intero stato integrato (spetta al coordinatore); il check delegato copre l'area.
