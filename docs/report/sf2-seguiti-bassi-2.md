# SF2 seguiti bassi 2: chiamate cloud doppie in CharacterListPage

Branch `lavoro/sf2-seguiti-bassi-2` (da `lavoro/seguiti-finali-2` @ 81cb443ec). File: `src/pages/CharacterListPage.tsx`, `src/pages/CharacterListPage.cloud.dom.test.tsx`. Nessun servizio toccato.

## 1. Verifica dei rami (prima di togliere la chiamata)
- **(b) duplica**: gia' fatto in 2f330980c (UX-L10 seguiti): `handleDuplicate` chiama solo `upsertCharacter(copy, { immediate: true })`, niente `saveToCloud`; il test «duplica» esisteva gia' (`cloudSave` 1 volta, `auth.saveToCloud` mai). Nessuna modifica.
- **(a) cancella**: `deleteCharacter` (characterStorage.ts) fa `saveCharacters(..., { immediate: true })`, poi `removePendingSave`, poi, se `cloudSynchronizer` e' impostato, `cloudSynchronizer.delete(id)` (errore catturato e loggato; se la tombstone fallisce la coda `PENDING_DELETES_KEY` sta nel livello sync, non nella pagina). Rami:
  - **Loggato**: `AuthContext` imposta `setCloudSynchronizer({ save, delete })` con lo stesso utente nello stesso istante in cui imposta `user`, e lo azzera nel logout prima di `setUser(null)`: `user` truthy implica sincronizzatore presente, e `delete` = `deleteCharacterFromCloud(id, currentUser)`, la stessa funzione della `deleteFromCloud` del contesto. Quindi la chiamata della pagina era un doppione identico.
  - **Sessione GM**: `deleteCharacter` non ha rami GM; il sincronizzatore dipende solo dal login. Nessuna differenza.
  - **Salvataggio locale fallito** (`getStorageSaveError`): `flushCharacterStorage` non lancia mai e `deleteCharacter` ignora l'esito del salvataggio locale: la cancellazione cloud parte comunque (il test lo prova con `QuotaExceededError`).
  - **Non loggato**: sincronizzatore nullo, la pagina non chiamava nulla (`if (user)`): invariato.
- Conclusione: in tutti i rami la cancellazione cloud la fa gia' `deleteCharacter`; tolta la chiamata della pagina. Per questo `deleteFromCloud` non e' piu' destrutturato da `useAuth()`.

## 2. Modifica
`confirmDelete` ora chiama solo `deleteCharacter(id)` (con commento sul perche'). Una sola cancellazione cloud per id.

## 3. Test (cloud.dom, servizi simulati, utente loggato)
- «cancella: il cloudSynchronizer cancella una sola volta e deleteFromCloud della pagina non viene chiamato»: `cloudDelete` 1 volta con `'da-cancellare'`, `auth.deleteFromCloud` 0 volte, la carta sparisce.
- «cancella con il salvataggio locale fallito»: `localStorage.setItem` lancia `QuotaExceededError` prima della conferma; `getStorageSaveError().reason === 'quota'`, `cloudDelete` 1 volta, `auth.deleteFromCloud` 0 volte. **Comportamento con salvataggio locale fallito = quello di prima**: la cancellazione cloud avviene comunque (prima la faceva la pagina + `deleteCharacter`, ora solo `deleteCharacter`) e l'avviso di salvataggio resta.
- «duplica» e «importa da file» (gia' presenti): invariati e verdi (`saveToCloud` 1 volta nel sincronizzatore, mai nel contesto).
- Prova: reinserita temporaneamente la chiamata `deleteFromCloud` nella pagina: i 2 test nuovi FALLISCONO; poi tolta (fix reale rimesso).

## 4. Verifiche
- `CharacterListPage*.test`, `characterStorage*.test`: verdi (5 file su 6). `npx tsc -b` 0 errori.
- `importCycles.test.ts`: **ROSSO su questa punta, non per questo lotto**: e' il ciclo gmSession/sessionCharacter/sessionMemberStorage gia' sistemato nel branch `lavoro/sf2-baseline-rossa` (non ancora unito in `lavoro/seguiti-finali-2`). Il diff di questo lotto non tocca moduli del ciclo.
- `check:delegato`: vedi messaggio di consegna.

## Non verificato
Suite completa; revisione `pf2e-reviewer` (a cura del coordinatore); prova nel browser con un account reale (Firestore).

## Candidato strumento / Lezione nuova / Candidato hook
Nessuno. Nota: `git checkout <file>` per annullare una mutazione di prova annulla anche il fix non ancora committato nello stesso file: committare (o copiare) il fix prima di mutare.
