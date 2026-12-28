# Lotto R3a: i tiri in attesa dei dadi 3D sopravvivono alla ricarica

## Esito
Implementato, **non ancora provato**: per ordine del coordinatore (controlli completi in corso) in questo giro non ho lanciato né test né `tsc`. I test sono scritti (`src/utils/rollPublishing.reload.test.ts`) ma non eseguiti; vanno lanciati con `eslint`, `tsc -b` e i test pertinenti dopo il via. Branch `claude/lotto-r3-tiri-attesa` da `origin/lavoro/migliorie-6` (56b87495e), PR in bozza.

## Causa
`createPendingRollTracker` (lotto K3, `src/utils/rollPublishing.ts`) tiene i tiri con dadi 3D in una `Map` in memoria e li pubblica quando i dadi atterrano (o dopo 45 s dal lancio). Una ricarica della pagina prima dell'atterraggio svuotava la mappa: il tiro non arrivava mai al GM. La coda in uscita di `gmSession` (`pf2e-session-roll-outbox`) sopravvive già alla ricarica, ma riceve il tiro solo DOPO la pubblicazione.

## Cosa è cambiato
- `src/utils/rollPublishing.ts`: il tracker accetta un quarto parametro opzionale `{ store, now, maxAgeMs }`.
  - Ogni tiro che entra in attesa viene salvato nello store con l'istante di ingresso (`at`); ogni uscita (atterraggio, ripiego, tiro nuovo che lo sostituisce, `settleAll`/`settleUnarmed`) aggiorna lo store; con la mappa vuota la chiave sparisce.
  - `restore()`: dopo la ricarica rilegge lo store e rimette in attesa i tiri validi, marcati «ripresi» (i loro dadi non ci sono più). `settleRestored()`: li pubblica col valore già tirato (lo stesso ripiego che il tracker usa quando il risultato 3D non arriva) e li dimentica. `hasRestored()` dice se ce ne sono.
  - `restorePendingRolls(raw, now, maxAge)` (pura, esportata): scarta JSON rotto, voci senza id o `at`, tiri senza dadi da aspettare (manuali o piatti), doppioni dello stesso id, tiri più vecchi di `PENDING_ROLL_MAX_AGE_MS` (5 minuti) e tiri «dal futuro» (orologio cambiato). Non lancia mai.
  - Scadenza anche in attesa della sessione: un tiro ripreso che invecchia oltre i 5 minuti prima che la sessione si colleghi non viene inviato.
- `src/utils/sessionMemberStorage.ts`: nuovo slot `pendingRollsSlot()` sulla chiave `pf2e-pending-rolls` (stessa famiglia degli slot di sessione: `write` non lancia mai, copia in memoria se lo storage è pieno). Nessuna nuova scrittura diretta su `localStorage`: `storageWritesScan` non richiede una nuova eccezione (la scrittura resta quella già registrata in `sessionMemberStorage.ts`).
- `src/hooks/useDiceRoller.tsx`: il tracker nasce con `{ store: pendingRollsSlot() }` e fa subito `restore()`; un `useEffect` iniziale, se ci sono tiri ripresi, aspetta che la sessione sia collegata (`hasStoredSession()` + `activeSessionLazy()`, che avvia il caricamento del modulo di sessione; all'arrivo l'evento `pf2e-session` fa riprovare) e chiama `settleRestored()`. Senza una sessione salvata nulla parte e i tiri scadono da soli.
- **Proprietario del tiro** (correzione richiesta dal coordinatore): ogni tiro in attesa porta con sé `owner = { code, uid }` della sessione attiva salvata in quel momento (`readActiveSessionOwner()` in `sessionMemberStorage.ts`, legge lo slot `pf2e-active-session` senza caricare Firebase). Al ripristino il tracker pubblica un tiro ripreso solo se la sessione e il giocatore attivi in quel momento coincidono con quelli salvati; altrimenti lo scarta e lo toglie dallo store. Vale per ogni via di uscita di un tiro ripreso (`settleRestored`, un tiro nuovo che lo sostituisce, `settleAll`, il ripiego dei 45 s). Un tiro entrato in attesa senza sessione attiva (owner nullo) non si pubblica mai dopo la ricarica.
- Regole di K3 invariate: il tiro passa da `shareSessionRollLazy` → `shareSessionRoll` → `sessionRollPayload`, quindi al server arriva solo `SessionRoll` (`Pick<DiceRoll, …>`), nessun dato in più. Nello storage locale c'è il `DiceRoll` intero (resta sul dispositivo, scade in 5 minuti).
- **Nessun doppione**: l'id del tiro è la chiave della mappa e del documento in sessione (ID deterministico del documento: un secondo invio sostituisce, non aggiunge; `deduplicateRolls` nella coda); un tiro già pubblicato esce dallo store prima della ricarica; due schede che riprendono lo stesso tiro scrivono lo stesso documento.
- `docs/MAPPA-APP.md`: riga «Tiro in sessione» aggiornata.

## Test scritti (non eseguiti)
`src/utils/rollPublishing.reload.test.ts`: salvataggio → nuova istanza → invio una sola volta (e non alla ricarica seguente); scadenza (all'avvio e durante l'attesa della sessione); nessun doppione (stesso id salvato due volte, o rimesso in attesa); un tiro atterrato o in ripiego esce dallo store; i tiri finali non si salvano; storage corrotto o malformato; senza store comportamento di prima; proprietario: stessa sessione e stesso giocatore → pubblica; **tiro salvato per la sessione A e giocatore rientrato nella sessione B → non pubblicato e tolto dallo store**; altro giocatore nella stessa sessione → no; nessuna sessione prima o dopo la ricarica → no; tiro nuovo che sostituisce un ripreso di un'altra sessione → il vecchio non esce.

## Da lanciare dopo il via
`npx vitest run src/utils/rollPublishing.reload.test.ts src/utils/rollPublishing.test.ts` (maxForks=2); i test che montano `DiceRollerProvider` (`useDiceRoller*.test.tsx`, `useDiceRollerLabelParts`, `inlineRollResult`, `rollFrom3DResults`). Il setup comune dei test (`src/testSetup.ts`, `afterEach`) svuota ora anche la chiave `pf2e-pending-rolls`, accanto a `pf2e-active-session` e alla coda dei tiri, così un `DiceRollerProvider` montato in un test dopo non ripubblica tiri dei test precedenti (un solo punto per tutti i file). `storageWritesScan`, `eslint`, `tsc -b`, `gameDataModuleScan` (il hook importa ora `sessionMemberStorage`, già nell'avvio).

## Rischi e limiti
- Il tiro ripubblicato ha il valore già tirato, non quello dei dadi 3D mai lanciati; è il ripiego che il tracker già usa dopo 45 s (K3). Il giocatore, dopo la ricarica, non lo vede nella propria cronologia (che non sopravvive alla ricarica); il GM sì.
- Lo store è condiviso tra le schede dello stesso browser (`localStorage`): una scheda che si ricarica e una che tira insieme si sovrascrivono la lista. Il caso (due schede dei dadi insieme) è raro, e la perdita sarebbe solo la sopravvivenza alla ricarica.

## Da ricontrollare nel browser
Giocatore in sessione: tirare un d20 e ricaricare la pagina entro pochi secondi, prima che i dadi atterrino → dopo il ricollegamento il tiro compare nel registro del GM (una sola volta); aspettare oltre 5 minuti prima di ricaricare → non compare. 1440 e 375 px.

## Verifiche (dopo il via, su 7bf6e9bd4 = merge di origin/lavoro/migliorie-6 con R1 e R2)
- `eslint` sui file toccati: nessun errore (un avviso react-refresh già presente in `useDiceRoller.tsx`). `tsc -b`: pulito.
- `vitest` (maxForks=2) su `rollPublishing`, `rollPublishing.reload`, `storageWritesScan`, `inlineRollResult`, `rollFrom3DResults` e tutti i 91 file che montano `DiceRollerProvider` / usano `useDiceRoller`: 95 file, 912 test verdi. Un file (`SpellsPanel.innateSummon.test.tsx`) è andato in timeout dell'RPC di vitest sotto carico («Timeout calling resolveId»), da solo passa (2 test).
- `vitest --config vitest.isolated.config.ts src/gameDataModuleScan.test.ts`: verde (2 test).
- `test:guardie`: tutto verde in 225 s (principale 147, audit 47, isolati 30).

## Correzione della revisione di #253: lo store dei tiri in attesa è per scheda
- Problema: `localStorage` è condiviso fra le schede del browser: la scheda B ripristinava e pubblicava un tiro ancora in attesa nella scheda A (il numero al GM cambiava) e ogni `persist()` cancellava la lista dell'altra scheda.
- `src/utils/sessionMemberStorage.ts`: l'implementazione dello slot è ora `makeSlot(key, area, sharedAcrossTabs)`; `sessionStorageSlot` (invariato per i chiamanti: localStorage, con l'ascolto dell'evento `storage`) e il nuovo `tabStorageSlot` (sessionStorage: per scheda, sopravvive alla ricarica, stesso try/catch e copia in memoria, nessun ascolto di `storage`). `pendingRollsSlot()` usa `tabStorageSlot`.
- `src/utils/storageWritesScan.test.ts`: l'unica eccezione di `sessionMemberStorage.ts` ora cerca `area().setItem(key, value)` (stessa scrittura, count 1); la scansione delle chiavi di sessione non riguarda `pf2e-pending-rolls` (non è una chiave di sessione) e le asserzioni sugli slot restano verdi.
- `src/testSetup.ts`: l'`afterEach` svuota la chiave in `sessionStorage` (non più in `localStorage`). Nota: spostare il blocco prima del `return` anticipato faceva scattare la scansione `storageWritesScan` sul `removeItem('pf2e-active-session')` del setup (flag a riga 94); lasciato il blocco originale com'era e aggiunto quello nuovo dopo, la scansione è verde.
- Test: `rollPublishing.reload.test.ts` («due schede dello stesso giocatore, con store separati, non si toccano»: il persist di B non cancella il tiro di A, il ripristino di B pubblica solo il suo, quello di A resta in attesa); `sessionMemberStorage.tabSlot.dom.test.ts` (happy-dom: `tabStorageSlot` scrive in sessionStorage e non in localStorage; `pendingRollsSlot` idem; storage pieno → valore in memoria, nessuna eccezione; lo slot condiviso resta in localStorage).
- Verifiche: eslint e `tsc -b` puliti; vitest (maxForks=2) sui 100 file che toccano `DiceRollerProvider`/`useDiceRoller`/`sessionMemberStorage`/slot, più reload, tabSlot e `storageWritesScan`: verdi (un file, `SpellsPanel.innateSummon`, era andato in timeout dell'RPC sotto carico e da solo passa); `test:guardie` verde in 204 s (principale 134, audit 44, isolati 26).

## Non verificato
Browser (ricarica vera con la sessione collegata). Suite completa, audit completo.
