# SF2 basse L-d1: ritentativi delle lapidi nel sync

## Esito
Fatto (2 punti). Branch `lavoro/sf2-basse-ld1` (da `lavoro/seguiti-finali-2`); hash nel messaggio al coordinatore.

## File e comportamento
- [firebaseSync.ts](../../src/services/firebaseSync.ts)
  - **Punto 1.** `syncCharactersWithCloud`, passo 0: i ritentativi delle lapidi partono tutti insieme (`Promise.allSettled`) e l'intero passo è limitato a 10 s (`withTimeout`, stessa soglia di `waitForPendingWrites`). Prima erano in sequenza, 10 s per id (4 cancellati offline = 40 s). Gli errori dei singoli ritentativi si loggano come prima.
  - `deleteCharacterFromCloud` ora tiene una mappa in memoria delle scritture in volo (`inflightTombstones`, chiave `uid/id`): se per quell'id c'è già una `setDoc` non conclusa restituisce la stessa promessa invece di accodarne un'altra (prima ogni sync offline ne accodava una nuova, mai risolta). La voce esce dalla mappa quando la scrittura si risolve o viene rifiutata (`finally`), quindi dopo un rifiuto o una conferma una nuova cancellazione scrive di nuovo. La funzione non è più `async` (restituisce la promessa condivisa); stessa firma tranne il terzo parametro opzionale.
  - **Punto 2.** `deleteCharacterFromCloud(id, user, deletedAt?)`: il ritentativo passa l'ora originale e la lapide scritta ha `deletedAt` e `updatedAt` = quell'ora. Il passo 0 la legge da `getPendingDeleteTime(id)`; per un id in una coda vecchia (solo stringhe) l'ora non c'è e si usa l'ora attuale, come prima.
  - `_resetFirebaseSyncForTests()`: svuota la mappa delle scritture in volo (helper di test, come `_resetCharacterStorageForTests`).
- [characterStorage.ts](../../src/utils/characterStorage.ts): la coda `PENDING_DELETES_KEY` accetta due forme di voce, nello stesso array: la stringa `"id"` (formato originale, usato dalla coda dei salvataggi e da una cancellazione senza ora) e `{ "id": "...", "at": "<ISO>" }`. Il lettore legge entrambe e scarta le voci malformate. `addPendingDelete(id, deletedAt?)` registra l'ora; un id già in coda conserva l'ora originale; `removePendingDelete` toglie id e ora; l'ora segue gli stessi delta (scrittura fallita per quota, due schede, riprova) degli id. Nuovo `getPendingDeleteTime(id)`.
  - Scelta (poi rivista in L-d2, vedi sotto): l'ora stava nella stessa chiave perché già coperta da B608 (`safeSetItem`, avviso `characterDeletes`, scansione che vieta accessi diretti). Il rischio con il lettore vecchio ha imposto una chiave separata.
- Altri lettori di `PENDING_DELETES_KEY`: [storageFailureText.ts](../../src/utils/storageFailureText.ts) la usa solo come chiave della mappa chiave→categoria (nessuna lettura del valore): invariato. [CharacterListPage.tsx](../../src/pages/CharacterListPage.tsx) ne parla solo in un commento: invariato. `clearLocalCharacters` (logout) la rimuove per intero e azzera anche le ore: invariato.
- **Corretto in L-d2** ([sf2-basse-ld2.md](sf2-basse-ld2.md)): una scheda con la versione vecchia del codice che leggesse una coda con voci `{id, at}` le scarterebbe (il lettore vecchio tiene solo le stringhe) e riscrivendo la coda ELIMINEREBBE la cancellazione (il personaggio cancellato offline risorgerebbe al sync successivo): non era un rischio trascurabile. Dopo L-d2 la coda contiene solo stringhe e l'ora sta in una chiave separata (`pf2e-pending-delete-times`); il formato `{id, at}` si legge ancora e si migra alla prima scrittura.
- Nessuna regola di gioco toccata (persistenza/sync).

## Comandi eseguiti
- Test scritti prima del fix: 4 in `firebaseSync.test.ts` (4 id con `setDoc` mai risolta, timer finti: dopo ~10 s il sync è già alla lettura dal server; due sync offline consecutivi = una `setDoc` per id; scrittura in volo risolta libera l'id; cancellazione a t0, ritentativo a t1 dopo ricarica = `deletedAt` t0) più la coda vecchia di sole stringhe e la scrittura in volo rifiutata; 8 in `characterStorage.pendingQueues.test.ts` (forma `{id, at}`, forma stringa, coda vecchia, voci malformate, ora originale conservata, rimozione, quota piena + riprova, due schede). Sul codice vecchio: 12 rossi (4 + 8), gli altri nuovi verdi per costruzione (comportamento già giusto, servono da protezione).
- Adeguamenti ai test esistenti di `firebaseSync.test.ts`: le asserzioni sulla coda leggono gli id con un helper (`queuedIds`: la voce ora può essere `{id, at}`); il test «dopo una ricarica» chiama anche `_resetFirebaseSyncForTests()`, perché una ricarica vera azzera anche la memoria delle scritture in volo (senza, il sync simulato riusava la `setDoc` mai risolta).
- `npx vitest run src/services/firebaseSync src/utils/characterStorage src/utils/storageFailureText src/utils/storageWritesScan src/pages/CharacterListPage`: 9 file, 128 test verdi. Un giro intermedio ha mostrato un rosso in `CharacterListPage.import.dom.test.tsx` («JSON valido ma non è un personaggio»), non legato alle modifiche; rilanciato da solo: 13 verdi (flaky sotto carico).
- `npx tsc -b`: pulito. `npx eslint` sui 4 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "..."`: vedi messaggio al coordinatore.

## Misure CSS
nessun CSS toccato.

## Da ricontrollare nel browser
Nessuna voce: richiede Firestore offline con cache non persistente (finestra privata); non riproducibile dal kit QA.

## Non verificato
- Comportamento su Firestore reale (solo test con `setDoc` finto).
- Il `finally` sulla promessa di scrittura mantiene l'id «in volo» finché l'SDK non risolve/rifiuta la `setDoc`: se non si risolve mai (offline fino alla chiusura della pagina) l'id resta in mappa per la durata della pagina, voluto (evita la riaccodatura).

## Lezione nuova / Candidato hook / Candidato strumento
Candidato strumento: stato di modulo che sopravvive tra test (`isolate: false`, nessun `resetModules`), qui la mappa delle scritture in volo → un controllo (lint o test) che segnala `new Map/Set` a livello di modulo nei servizi senza una `_reset…ForTests` esportata.
