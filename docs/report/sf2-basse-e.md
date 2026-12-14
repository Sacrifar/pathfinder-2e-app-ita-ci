# SF2 basse E: basse del reviewer su «seguiti bassi 2» (cancellazione cloud)

Branch `lavoro/sf2-basse-e` (da `lavoro/seguiti-finali-2`, che contiene gia' `sf2-seguiti-bassi-2` e il lotto 5 di L9). Report a Coord-A.

## Esito
Fatti i 4 punti. Nessun cambiamento di comportamento (nessun uso di `deleteFromCloud` esisteva).

## File e comportamento
1. [AuthContext.tsx](src/contexts/AuthContext.tsx): tolto `deleteFromCloud` dal tipo `AuthContextType`, dalla funzione e dal `value` del provider. `deleteCharacterFromCloud` resta importato (lo usa il `cloudSynchronizer` registrato al login). Mock dei test che fornivano `deleteFromCloud`: `CharacterListPage.cloud.dom.test.tsx` e `CharacterListPage.import.dom.test.tsx` (unici due; `grep -rn deleteFromCloud src` ora trova solo un commento).
2. [CharacterListPage.tsx](src/pages/CharacterListPage.tsx) (solo il commento in `confirmDelete`): la spiegazione ora dice che da loggati la cancellazione cloud la fa `deleteCharacter` (promessa tracciata da `waitForCloudOps`); offline la `setDoc` della lapide resta in attesa e la ripete la cache persistente di Firestore; la coda `PENDING_DELETES_KEY` (ritentata al sync successivo) copre il caso in cui la scrittura venga rifiutata.
3. [CharacterListPage.cloud.dom.test.tsx](src/pages/CharacterListPage.cloud.dom.test.tsx): nuovo test «la cancellazione dalla lista e' tracciata»: `cloudDelete` resta in attesa → `waitForCloudOps()` non si risolve (dopo 20 ms `done === false`); risolta la cancellazione, si risolve. Tolte le asserzioni `auth.deleteFromCloud` non piu' possibili (restano i conteggi su `cloudDelete`, 1 volta con `'da-cancellare'`).
4. [testResetModulesScan.test.ts](src/utils/testResetModulesScan.test.ts): il motivo di `firebaseSync.twoDevices` era gia' specifico (lotto 5); tolto solo «da spostare in test:isolated» e scritto che resta di proposito (decisione Coord-A 2026-11-18).

## Prova che il test nuovo vede il codice
Mutazione temporanea in `characterStorage.deleteCharacter`: tolto `trackCloudOp` (la promessa non e' piu' tracciata) → il test nuovo FALLISCE (gli altri 4 restano verdi); ripristinato con `git checkout` (il file non e' nel diff).

## Comandi eseguiti
- `npx tsc -b`: 0 errori.
- `npx vitest run src/pages/CharacterListPage.cloud.dom.test.tsx src/pages/CharacterListPage.import.dom.test.tsx src/utils/testResetModulesScan.test.ts src/utils/importCycles.test.ts`: 4 file, 25 test verdi (importCycles incluso, verde).
- `npx eslint` sui file toccati e `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi sotto.

## Non verificato
Suite completa (compito del coordinatore); revisione `pf2e-reviewer` (la richiede il coordinatore dopo la consegna); nessuna prova nel browser (commento + tipo + test).

## Lezione nuova / Candidato hook / Candidato strumento
Nessuno.
