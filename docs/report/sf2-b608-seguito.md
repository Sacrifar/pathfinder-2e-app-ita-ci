# sf2-b608-seguito: `wipeIdQueue` dimentica le chiavi fallite

Branch `lavoro/sf2-b608-seguito` (da `lavoro/seguiti-finali-2`, 3dd6dfe08).

## Cosa è cambiato
- `src/utils/characterStorage.ts`: `wipeIdQueue` (logout) ora, dopo `removeItem`, chiama `forgetFailedCustomKey(queue.key)` invece di tentare `persistIdQueue` (scrittura di `"[]"`). Le delta in memoria erano già azzerate da `clearDeltas`.
- `src/utils/characterStorage.pendingQueues.test.ts`: il test che documentava il seguito (riga ~204) ora asserisce che dopo `clearLocalCharacters` con storage che rifiuta tutto le chiavi delle code non sono più tra le fallite, l'avviso è spento, e dopo la riprova (storage di nuovo disponibile) nessuna chiave viene riscritta. Aggiunto un secondo test: nuovo account con storage ancora pieno, la sua coda contiene solo i suoi id.

## Prova
Il test riscritto fallisce sul codice precedente (`getFailedCustomKeys()` restituiva entrambe le chiavi dopo il logout) e passa con il fix.

## Nota sul rischio descritto nel brief
La riprova non può riscrivere gli id del vecchio account: la chiusura `current` registrata da `persistIdQueue` è dinamica (`mergedIds(queue)` = storage + delta al momento della riprova) e al logout storage e delta sono già svuotati. Il difetto reale era un altro: la chiave restava tra le fallite per il nuovo account (avviso di errore di salvataggio ereditato e una riprova che scriveva `"[]"`). Il secondo test aggiunto documenta che gli id vecchi non ricompaiono; passa anche senza il fix.

## Comandi
- `npx vitest run src/utils/characterStorage src/utils/safeStorage src/utils/storageWritesScan.test.ts`: 5 file, 70 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui due file: pulito.

## Non verificato
- Suite completa (compete al coordinatore).
- Se `removeItem` stesso lancia (storage bloccato) gli id vecchi restano nello storage e `readStoredIds` li vedrebbe: caso preesistente, fuori ambito.
