# SF2 basse K: lapide offline senza cache persistente

## Esito
Fatto. Branch `lavoro/sf2-basse-k` (da `lavoro/seguiti-finali-2`); hash nel messaggio al coordinatore.

## File e comportamento
- [firebaseSync.ts](../../src/services/firebaseSync.ts), `deleteCharacterFromCloud`: l'id entra in `PENDING_DELETES_KEY` PRIMA della `setDoc` della lapide e ne esce solo a scrittura confermata (prima entrava solo nel `catch`, quindi mai se la promessa restava in attesa). Se la scrittura viene rifiutata l'id resta in coda e l'errore si propaga come prima.
- `syncCharactersWithCloud`, passo 0: ogni ritentativo di lapide è limitato a 10 s (`withTimeout`, stessa soglia di `waitForPendingWrites`), altrimenti con la coda piena una `setDoc` mai risolta bloccava tutto il sync. Gli id ancora in coda dopo il passo 0 (`stillDeleting`) vengono scartati dalla lista del cloud: il documento vivo sul server non viene riscaricato in locale (era il bug: dopo la ricarica il personaggio risorgeva).
- Scelta: coda prima della scrittura (e non solo timeout sulla scrittura), perché è l'unico registro che sopravvive alla ricarica quando la cache di Firestore è in memoria. Caso online invariato: scrittura risolta, id aggiunto e subito tolto.
- [CharacterListPage.tsx](../../src/pages/CharacterListPage.tsx): solo il commento in `confirmDelete`, ora descrive il comportamento reale.
- Nessuna regola di gioco toccata (persistenza/sync).

## Comandi eseguiti
- Test scritti prima del fix in `src/services/firebaseSync.test.ts` (4): coda piena con `setDoc` in attesa; ricarica + sync con personaggio vivo nel cloud (non risorge, lapide riscritta, coda vuota); sync con anche la riscrittura in attesa (nessun download, id resta in coda); online (coda vuota). Sul codice vecchio: 3 rossi, il caso online verde.
- `npx vitest run src/services/firebaseSync src/utils/characterStorage src/pages/CharacterListPage`: 7 file, 83 test verdi (incluso `firebaseSync.twoDevices.test.ts`, lasciato com'è).
- `npx tsc -b`: pulito. `npx eslint` sui 3 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "..."`: verde (vedi sotto).

## Misure CSS
nessun CSS toccato.

## Da ricontrollare nel browser
Nessuna voce: l'effetto reale richiede Firestore offline con IndexedDB bloccato (navigazione privata), non riproducibile dal kit QA. Prova manuale possibile: finestra privata, account loggato, rete offline, cancella un personaggio, ricarica, riconnetti: il personaggio non deve ricomparire.

## Non verificato
- Comportamento su Firestore reale (solo test con `setDoc` finto).
- Il logout (`clearLocalCharacters`) azzera anche `PENDING_DELETES_KEY`: una lapide non ancora confermata al momento del logout si perde (comportamento preesistente, fuori ambito).
- Un id in coda con una copia locale ancora presente (non succede dopo `deleteCharacter`) viene trattato come «mancante nel cloud» e ricaricato dal passo 1.

## Lezione nuova / Candidato hook / Candidato strumento
Candidato strumento: scritture Firestore in coda fuori dalla promessa (`setDoc` offline non si risolve) → un test generico «setDoc mai risolta» per ogni funzione che scrive un'intenzione da non perdere (lapidi di GM biblioteche/bestiario/incontri usano lo stesso schema: verificare se hanno lo stesso buco).
