# SF-L2: logout con salvataggio fallito e safeSetItem

## Esito
Fatto (2 punti, test verdi). Branch `lavoro/sf-logout` (da `lavoro/strumenti-test` 3163d3c69), commit `2874890c7` (punto 1) e `f8eb75691` (punto 2). Nessun push.

## File e comportamento
Nessuna regola di gioco coinvolta.

**Punto 1 — logout**
- `src/services/firebaseSync.ts`: `logoutAndClearLocal(options?: { discardUnsaved?: boolean })`. Dopo `flushCharacterStorage()`, se `hasCharacterSaveError()` e non `discardUnsaved`, rifiuta con `UnsavedLocalChangesError` PRIMA di qualunque altra azione (niente `waitForCloudOps`, niente flush GM, niente `signOut`, archivio e cache intatti). Se il flush ha riparato il salvataggio, o senza errore, comportamento invariato.
- `src/services/logoutCloudSaveError.ts`: classe `UnsavedLocalChangesError` + `isUnsavedLocalChangesError` (file non nell'elenco del brief, necessario: è dove stanno gli errori di logout).
- `src/contexts/AuthContext.tsx`: `logout(options?)` inoltra l'opzione (file non nell'elenco; edit di 3 righe necessario perché il dialog passa da `useAuth().logout`).
- `src/components/common/useLogoutConfirm.tsx`: unico chiamante del logout. Se il logout viene rifiutato con `UnsavedLocalChangesError` il dialog mostra l'avviso `auth.logoutUnsavedChanges` e tre pulsanti: «Annulla», «Esci senza salvare» (`discardUnsaved`), «Esporta ed esci» (scarica i JSON poi `discardUnsaved`). Senza errore il dialog è identico a prima.
- `src/components/common/StorageErrorNotice.tsx`: estratta `exportAllCharactersStaggered()` (stesso codice dell'azione «Esporta» dell'avviso, ora condiviso col dialog; file non nell'elenco, refactor minimo).
- `src/i18n/en.ts`, `it.ts`: 3 chiavi `auth.logoutUnsavedChanges`, `auth.logoutExportAndLeave`, `auth.logoutWithoutSaving`. Nota di terminologia: il brief diceva «Esporta e esci»; ho scritto «Esporta ed esci» (eufonia, nessuna scelta di termini).
- Scelta: il rifiuto guarda solo l'errore dell'ARCHIVIO PERSONAGGI (`hasCharacterSaveError()`), non quello di altre chiavi (custom gear…): il logout non cancella quelle chiavi e l'esportazione dell'avviso riguarda solo i personaggi, quindi bloccare il logout per esse sarebbe un falso allarme.

**Punto 2 — safeSetItem**
- `src/utils/safeStorage.ts` (nuovo): `safeSetItem(key, value): boolean`. Non lancia mai; in caso di eccezione `console.error`, alimenta lo store dell'avviso e ricorda l'ultimo valore per il riprova. Senza `localStorage` non fa nulla.
- `src/utils/characterStorage.ts` (store dell'avviso): `reportKeyWriteFailure(key, error, retry)`, `reportKeyWriteSuccess(key)`, `hasCharacterSaveError()`. Errore pubblicato = quello dell'archivio personaggi, altrimenti il primo errore di altra chiave; un write riuscito della stessa chiave lo toglie. `flushCharacterStorage()` (e quindi «Riprova a salvare», pagehide, visibilitychange) riprova anche le chiavi fallite. L'evento `storage` e `flushCharacterStorage().result` guardano solo l'errore dei personaggi (invariati). `_resetCharacterStorageForTests` azzera anche le chiavi.
- `src/utils/customGear.ts`, `customPack.ts`, `customPets.ts` (percorsi reali: `src/utils/`, non `src/data/`): `setCustom*` usa `safeSetItem` (prima: try/catch che inghiottiva in silenzio).
- Test: `src/utils/safeStorage.test.ts` (9: quota → errore `quota` senza eccezione, altra eccezione → `unavailable`, riuscita dopo fallimento, riprova col valore più recente, errore che resta finché una chiave fallita resta tale, nessun localStorage, custom weapon/pets/pack con setItem che lancia → avviso e poi riscrittura al riprova); `src/services/firebaseSync.test.ts` (+4: logout rifiutato con errore attivo (archivio, memoria, signOut non chiamato), con `discardUnsaved` esce e cancella, errore di una chiave non-personaggio non blocca, flush riuscito → logout senza chiedere).

## Altre scritture localStorage (NON toccate, elenco con proposta)
Grep `localStorage.setItem` fuori dai test (percorsi reali): `utils/characterStorage.ts` (pending-deletes/pending-saves: solo `console.error`), `hooks/useLanguage.tsx`, `components/desktop/DesktopCharacterLayout.tsx`, `components/desktop/SheetInitiativePanel.tsx`, `services/gmSession.ts`, `services/gmSessionCharacterParty.ts`, `services/gmEncounterLibrary.ts`, `utils/gmEncounterLibrary.ts`, `utils/gmEncounterLibrarySync.ts` (tombstone), `utils/gmItemLibrary.ts`, `utils/gmItemLibrarySync.ts` (tombstone), `utils/gmMonsterStorage.ts`, `utils/gmMonsterSync.ts` (tombstone), `utils/googleDriveSync.ts`, `utils/sessionMemberStorage.ts`. Proposta: passare `gmItemLibrary`, `gmMonsterStorage`, `gmEncounterLibrary` (dati dell'utente del GM) a `safeSetItem` per primi; gmSession/outbox e le chiavi di sessione solo se serve l'avviso (dati ricostruibili: log e `console.error` bastano); tombstone e pending-saves/deletes hanno già un ritorno `false`/rete cloud, da lasciare. (`src/data/scripts/macros/xp/dialog.ts` è codice legacy Foundry escluso.)

## Comandi eseguiti
- `npx vitest run src/utils/safeStorage.test.ts src/services/firebaseSync.test.ts src/utils/characterStorage src/components/common/StorageErrorNotice.test.tsx src/hooks/useLanguage.saveError.test.ts src/utils/customPets.test.ts`: 7 file, 90/90 verdi.
- `npx vitest run src/utils/customGear.test.ts src/utils/customPack.test.ts src/services/logoutCloudSaveError.test.ts`: 20/20 verdi.
- `npx tsc -b`: 0 errori. `npx eslint <file toccati>`: 0 errori (6 warning `react-refresh/only-export-components`, di cui uno in più in `StorageErrorNotice.tsx` per la funzione esportata; il file ne aveva già 4).
- `npm run check:delegato -- --base lavoro/strumenti-test --allow "<15 file + report>"`: VERDE (area, residui, i18n, tsc, eslint OK; unico avviso: `flexWrap` aggiunto allo `style` inline già esistente del footer di `useLogoutConfirm.tsx`).

## Misure CSS
Nessun CSS toccato (il dialog riusa `modal-overlay`/`selection-modal`/`btn`; solo `flexWrap: 'wrap'` nello `style` già inline del footer, per tre pulsanti a 375 px).

## Da ricontrollare nel browser
- Qualsiasi pagina con login (home, `/characters`, menu scheda): in console `localStorage.setItem = () => { throw new DOMException('x','QuotaExceededError') }`, modifica un valore della scheda, poi «Esci»: dopo la conferma il dialog resta aperto con l'avviso rosso e tre pulsanti (Annulla / Esci senza salvare / Esporta ed esci), senza uscire. A 1440 e 375 px i pulsanti vanno a capo senza scroll orizzontale.
- «Annulla»: dialog chiuso, ancora loggato, personaggi e avviso di salvataggio intatti.
- «Esporta ed esci»: scarica un JSON per personaggio (il browser può chiedere il permesso per download multipli) ed esce. «Esci senza salvare»: esce subito.
- Senza errore: logout identico a prima (un solo pulsante «Esci»).
- Con stub su un solo salvataggio di custom gear (`localStorage.setItem` che lancia mentre salvi un'arma custom): compare l'avviso persistente; «Riprova a salvare» (dopo `delete localStorage.setItem`) lo fa sparire e il valore viene scritto.

## Non verificato
- Nessun browser/dev server: il dialog (React) non è testato in DOM (progetto senza testing-library); testati funzione di logout e store.
- Il dialog non ha un test del passaggio «rifiutato → tre pulsanti»: logica coperta solo dal test della funzione di logout.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: `localStorage.setItem` diretti sparsi (15 file) → un test/grep in `check:delegato` che elenca le scritture fuori da `safeSetItem`/`characterStorage` e fallisce se ne compare una nuova senza try o senza essere in una lista nota (già proposto nel report storage; ora il wrapper esiste).
- Candidato strumento: i test del dialog di logout (e dei componenti con più passi) non si possono scrivere senza DOM → aggiungere testing-library/jsdom per un set ristretto di test di componente. (Risolto nel correttivo: test happy-dom `useLogoutConfirm.dom.test.tsx`.)

## Correttivo (revisione pf2e-reviewer, commit 17730b95d sul branch `lavoro/sf-logout`)
Le parti sopra su «Esporta ed esci», sull'errore delle chiavi custom nello store dei personaggi (`reportKeyWriteFailure`, `hasCharacterSaveError`) e su `flushCharacterStorage` che riprova le chiavi custom sono SUPERATE da questa sezione.

1. **safeSetItem non lancia mai** (`src/utils/safeStorage.ts`): l'accesso a `localStorage` è dentro il `try` (anche il getter che lancia SecurityError); anche il `console.error` è protetto. Test: getter di `localStorage` che lancia → nessuna eccezione, `false`, errore registrato (`safeStorage.test.ts`).
2. **Dialog di logout** (`useLogoutConfirm.tsx`): tolto «Esporta ed esci». Con salvataggio locale fallito: avviso + «Esporta i personaggi» (solo scarica, NON chiama il logout, dialog aperto, riesportabile), «Esci senza salvare» (`discardUnsaved`), «Annulla». Chiavi `auth.logoutExport` (nuova), `auth.logoutExportAndLeave` rimossa, testo `auth.logoutUnsavedChanges` aggiornato (en/it). Prova: `useLogoutConfirm.dom.test.tsx` (happy-dom, 5 test: Esporta non chiama logout e dialog aperto, Esci senza salvare → `{discardUnsaved:true}`, Annulla, tre pulsanti, un solo avviso se il cloud fallisce).
3-7. **Stati separati**. `characterStorage.ts` è tornato identico a `lavoro/strumenti-test`: `hasStorageSaveError()` e quindi lingua, import da link («sostituisci»), collasso dell'avviso e logout guardano solo i personaggi come prima di SF-L2 (`hasCharacterSaveError` e `reportKeyWrite*` eliminati; il logout usa `hasStorageSaveError`). Le chiavi custom hanno uno store proprio in `safeStorage.ts`: `hasCustomSaveError()`, `getFailedCustomKeys()`, `getCustomSaveError()`, `subscribeCustomSaveError()`, `retryCustomSaves()`. `safeSetItem(key, value, current?)`: `current` dà il valore ATTUALE da riscrivere; `customGear/Pack/Pets` passano `() => JSON.stringify(getCustom*())`.
   - `StorageErrorNotice.tsx`: se fallisce SOLO una chiave custom mostra la variante `variant="custom"` (testo `storageError.customUnsaved` + `storageError.customHint`, senza «Esporta»); se falliscono anche i personaggi, l'avviso dei personaggi. Il collasso della variante custom (`CollapsedNotice.custom`, `isCustomNoticeCollapsed`) non dipende dai salvataggi riusciti dei personaggi. «Riprova» = `flushCharacterStorage()` + `retryCustomSaves()`.
   - Il riprova delle chiavi custom avviene SOLO col «Riprova» esplicito: `flushCharacterStorage` (pagehide/visibilitychange) non le tocca più, quindi non riscrive un valore vecchio sopra quello più nuovo di un'altra scheda.
   - `useLanguage.tsx` e `ShareLinkImport.tsx` NON toccati: tornando a «solo personaggi» il loro comportamento è quello di prima.
   - Test: `safeStorage.test.ts` (12: custom-only → `hasStorageSaveError()` false; retry scrive il valore attuale anche se la libreria cambia dopo il fallimento; il flush dei personaggi NON riscrive la chiave custom sopra il valore di un'altra scheda); `StorageErrorNotice.test.tsx` (+4: avviso con testo custom e senza Esporta, il collasso non si riapre per salvataggi di personaggi, Riprova scrive il valore attuale, personaggi+custom → avviso dei personaggi); `firebaseSync.test.ts` (chiave custom fallita non blocca il logout, via `safeSetItem`).
8. **Doppio avviso / doppio download**: l'export non fa più parte del logout, quindi un fallimento del cloud dopo «Esci senza salvare» non scarica nulla; nel dialog l'avviso «salvataggio locale» si nasconde quando compare l'errore del cloud (un solo `role="alert"`, test dedicato) e riprovare non riscarica.

**Comandi**: `npx vitest run` su safeStorage, StorageErrorNotice, firebaseSync, useLogoutConfirm.dom, characterStorage*, useLanguage.saveError, ShareLinkImport.requests, customPets/Gear/Pack: verdi. `npx tsc -b`: 0 errori. `npx eslint <file toccati>`: 0 errori (6 warning react-refresh in StorageErrorNotice.tsx, 2 in più di prima: due funzioni esportate).

**Da ricontrollare nel browser** (aggiornamento): con `localStorage.setItem` che lancia solo per `pf2e-custom-gear`, salva un'arma custom: avviso con «Le modifiche a oggetti, pacchetti o compagni personalizzati…» e solo «Riprova»; modifica un personaggio (salvataggio riuscito): l'avviso ridotto resta ridotto. Logout con archivio personaggi in errore: «Esporta i personaggi» scarica e il dialog resta aperto; «Esci senza salvare» esce.

**Lezione nuova**: `docs/lezioni/test-tipi-lint.md` — errori di salvataggio locale separati (personaggi vs chiavi custom).
**Candidato hook**: `npx eslint … 2>&1` → l'hook B4 tratta `2>&1` come percorso (già in LEZIONI-AGENTI, ripetuto): lanciare eslint senza redirect.

## Correttivo 2 (secondo ricontrollo pf2e-reviewer)
Branch `lavoro/sf-logout-2` (da `lavoro/sf-logout` c996ee89f: `lavoro/sf-logout` è aperto nel worktree `hungry-hellman-e2e756`, quindi git non permette il checkout qui; il coordinatore unisce `lavoro/sf-logout-2`, che contiene tutto SF-L2). Commit `2166ae1ae` (punto 1) e commit del punto 2-3 + report.

1. **Riduzione dell'avviso custom** (`StorageErrorNotice.tsx`, `safeStorage.ts`): ogni errore custom porta un numero di «episodio» (`CustomSaveError.episode`, +1 ogni volta che l'errore compare dopo essere stato azzerato); `CollapsedNotice.episode` lo ricorda e `isCustomNoticeCollapsed` confronta motivo ED episodio. Stesso effetto di azzerare la riduzione quando `getCustomSaveError()` torna null, ma senza effetti collaterali nel render e verificabile con render statico. Test: `StorageErrorNotice.test.tsx` «Riduci vale per UN errore» (errore custom → riduci → Riprova riuscito → nuovo errore custom con lo stesso motivo → avviso espanso); rosso prima, verde dopo.
2. **Cambio lingua con errore solo custom** (`useLanguage.tsx`): nuova `flushAllSaves()` = `flushCharacterStorage().ok` + `retryCustomSaves()` (valore attuale) e vero solo se anche `hasCustomSaveError()` è falso; usata nel cambio lingua e in `reloadWhenSafe` (che dopo l'attesa del cloud blocca anche se `hasCustomSaveError()`). `armReloadListener` ascolta entrambi gli store (personaggi e custom): il reload parte al primo salvataggio riuscito (un errore custom che si azzera conta come salvataggio riuscito) quando NESSUNO dei due errori resta. Lo stato dei personaggi resta separato. Test in `useLanguage.saveError.test.ts` (+4, rossi prima): errore custom che resta → lingua cambiata, nessun reload, dopo un salvataggio custom riuscito il reload parte (una volta); retry riuscito al cambio lingua → valore attuale scritto e reload subito; personaggi E custom → il reload aspetta entrambi; ritorno a EN annulla il reload in sospeso.
3. **Spia console** (`useLogoutConfirm.dom.test.tsx`): `consoleError` ripristinato con `mockRestore()` nell'`afterEach`.

**Comandi**: `npx vitest run src/components/common src/hooks/useLanguage.saveError.test.ts src/hooks/useLanguage.names.test.ts src/utils/safeStorage.test.ts src/services/firebaseSync.test.ts src/utils/characterStorage`: 21 file, 297/297 verdi. `npx tsc -b`: 0 errori. `npx eslint <6 file toccati>`: 0 errori (15 warning react-refresh già presenti). `check:delegato` vedi messaggio al coordinatore.

**Da ricontrollare nel browser**: con `localStorage.setItem` che lancia solo per `pf2e-custom-gear`, salva un'arma custom, cambia lingua in italiano (prima volta nella sessione): l'interfaccia passa all'italiano, la pagina NON si ricarica e l'avviso resta; togli lo stub e salva di nuovo l'arma (o «Riprova»): la pagina si ricarica da sola. Avviso custom: «Riduci», «Riprova» riuscito, poi altro errore custom: l'avviso compare espanso.

**Non verificato**: nessun browser; `lavoro/sf-logout` non aggiornato (aperto in un altro worktree).

## Correttivo 3 (terzo ricontrollo)
Branch `lavoro/sf-logout-3` (da `lavoro/sf-logout-2`).

1. **Frase «ricarica in sospeso» nella variante custom** (`StorageErrorNotice.tsx`): `{reloadPending && <p>…}` (tolto `&& !custom`): il cambio lingua può ora restare in sospeso anche per un errore solo custom. Test: `StorageErrorNotice.test.tsx` «ricarica del cambio lingua in sospeso…» (render con `variant="custom"` e `reloadPending=true` → frase e testo custom presenti; con `false` assente).
2. **`armReloadListener` segue lo stato ATTUALE** (`useLanguage.tsx`): `customFailedAtArm` (letto una volta) sostituito da `customFailing`/`customRecovered`, aggiornati a ogni notifica dei due store: «un errore custom che si azzera conta come salvataggio riuscito» vale quando la transizione avviene davvero (anche per un errore custom comparso dopo l'armo). Test `useLanguage.saveError.test.ts` «se si risolve il custom ma i personaggi restano in errore…»: errore personaggi + custom, cambio lingua → custom torna scrivibile e si risolve, personaggi ancora in errore → nessun reload; poi i personaggi salvano → reload (una volta). Nota: questo test passava già col codice di prima (il listener esce presto finché i personaggi sono in errore): è una prova di non regressione; il comportamento cambia solo nel caso «custom fallito dopo l'armo, poi risolto, poi errore personaggi azzerato senza salvataggio» (ora ricarica, prima annullava).
3. **Commenti**: intestazione di `safeStorage.ts` (il reload del cambio lingua aspetta anche le chiavi custom) e commento di `retryCustomSaves` («solo su richiesta: bottone Riprova e reload del cambio lingua via `flushAllSaves`»). Il test «riprova riuscito al cambio lingua» ora usa un valore attuale (`a:3`) diverso da quello scritto al fallimento (`a:1`) e verifica che sia `a:3` quello scritto.

**Non verificato**: nessun browser.
