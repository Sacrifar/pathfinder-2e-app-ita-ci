# SR11 — B193: logout con salvataggio cloud della libreria/bestiario GM fallito

## Esito
Punti 1 e 2 fatti, test verdi. Il comportamento di base c'era già (flush che rigetta → `signOut` non chiamato, nulla cancellato; esisteva un test per la libreria GM). Mancavano: errore riconoscibile, test per i mostri GM, e gestione nel chiamante (prima `void logout()`: rifiuto non gestito, nessun messaggio).

## Modifiche
- `src/services/logoutCloudSaveError.ts` (nuovo, senza dipendenze Firebase, così si testa senza mock): `LogoutCloudSaveError` (con `cause`), `isLogoutCloudSaveError`, `logoutErrorMessageKey(error)`. File nuovo fuori dall'elenco del brief: scelto per testare la mappatura senza inizializzare Firebase.
- `src/services/firebaseSync.ts`: `logoutAndClearLocal` avvolge `flushGMItemLibraryCloud` + `flushGMMonstersCloud` in try/catch e rigetta con `LogoutCloudSaveError` PRIMA di `signOut`; riesporta classe e guard. Un errore di `signOut` resta un `Error` normale.
- `src/components/common/useLogoutConfirm.tsx` (unico punto da cui partono tutti i pulsanti Esci: Home, Elenco PG, MainMenu, ResponsiveLayout): il dialogo resta aperto durante il logout (pulsanti disabilitati), in caso di errore mostra `role="alert"` con il messaggio e riabilita i pulsanti (riprova/annulla); a successo si chiude.
- `src/i18n/en.ts`, `it.ts`: `auth.logoutCloudSaveFailed` (IT «Salvataggio nel cloud non riuscito: logout annullato, i dati locali sono intatti. Riprova.») e `auth.logoutFailed` (generico, per errori di `signOut`: «Logout non riuscito: i dati locali sono intatti. Riprova.»; stringa mia, da confermare per terminologia).
- `src/styles/components.css`: classe `.logout-confirm-error` (colore `--color-danger`) in fondo al file, perché `components.css` è globale (via `index.css`) e il dialogo compare in più pagine; niente `style={{}}` nuovo.

## Test
- `src/services/firebaseSync.test.ts` (19 verdi): flush libreria che rigetta → `LogoutCloudSaveError` con `cause`, `signOut` non chiamato, libreria e personaggi locali intatti; flush mostri che rigetta (setDoc su `gmMonsters`) → idem, bestiario locale intatto; `signOut` che rigetta → errore NON `LogoutCloudSaveError`. Il test esistente è stato adeguato (`toBeInstanceOf(LogoutCloudSaveError)` al posto di `toThrow('offline')`).
- `src/services/logoutCloudSaveError.test.ts` (2 verdi): mappatura errore → chiave, parità EN/IT delle due stringhe.
- Il componente non ha infrastruttura di test con DOM (solo `renderToStaticMarkup`): il flusso a clic va nel browser.
- `npx tsc -b` pulito; eslint pulito sui file toccati.

## Da ricontrollare nel browser (1440 e 375 px)
1. Da loggati con libreria GM o bestiario con modifiche locali non sincronizzate: DevTools → Network offline (o blocca Firestore), poi Esci → Conferma. Atteso: il dialogo resta aperto, in rosso «Salvataggio nel cloud non riuscito: logout annullato…», account ancora connesso, personaggi/libreria/mostri locali intatti, pulsanti riabilitati.
2. Tornare online e premere di nuovo Esci: logout riuscito, dialogo chiuso, dati locali azzerati come prima.
3. Durante il tentativo i pulsanti Annulla/Esci/X sono disabilitati; riaprendo il dialogo dopo un errore il messaggio non resta.
4. Punti da cui parte l'Esci: Home, Elenco personaggi, MainMenu, barra del layout (stesso hook).

## Non verificato
Suite completa, browser/dev server (non richiesti dal brief).
