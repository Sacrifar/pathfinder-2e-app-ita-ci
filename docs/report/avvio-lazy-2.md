# Avvio leggero, passo 2: Firebase e dizionari UI su richiesta

Branch `claude/lucid-ramanujan-13ec6b` (da `lavoro/migliorie-6`). Seguito di [lotto-c3b-avvio.md](lotto-c3b-avvio.md). Stesso metodo: `npm run build` poi `npm run measure:dist` (colonna «Home» = ingresso + `bootstrap` + i loro import statici, senza i chunk di rotta).

## Prima e dopo

| | Ingresso raw / gzip | Home raw / gzip |
|---|---|---|
| Prima (base del lavoro) | 1,99 MB / 561 KB | 4,87 MB / 1,40 MB |
| Solo dizionari + moduli dell'avvio senza Firebase | 1,99 MB / 562 KB | 3,70 MB / 1,05 MB |
| **Dopo** (+ chunk `firebase-vendor` separato) | **1,36 MB / 407 KB** | **3,08 MB / 924 KB** |

Totale: **home -37% (raw), -34% (gzip)**; `bootstrap` da 2,51 MB / 788 KB a 1,34 MB / 429 KB; `vendor` da 804 KB a 159 KB; il nuovo `firebase-vendor` (659 KB) e i chunk `en` / `it` (~460 KB ciascuno), `gmSession`, `firebase`, `SessionQueue` non sono più nell'avvio.

Nota: le build sono state due (non una): la prima ha mostrato che il resto del SDK Firebase restava nel chunk `vendor` (statico), quindi in `vite.config.ts` `manualChunks` ha ora la regola `firebase-vendor`.

## Cosa è cambiato

**Dizionari UI** ([dictionaries.ts](../../src/i18n/dictionaries.ts), [useLanguage.tsx](../../src/hooks/useLanguage.tsx)): `en.ts` / `it.ts` non sono più importati in modo statico. Il `LanguageProvider` carica la lingua attiva prima del primo render (non mostra nulla finché il dizionario non c'è: niente chiavi grezze; se il caricamento fallisce rende i figli con le chiavi, come ultima risorsa). `t()` resta sincrono. Il cambio lingua scarica prima il dizionario dell'altra lingua, poi cambia lingua (se il download fallisce la lingua resta com'era). `rollLabel.ts` leggeva solo `ui.manualRoll`: ora ha due costanti, con un test che le confronta con i dizionari. Nei test i dizionari sono registrati in modo sincrono (`gameDataTestSetup.ts`), quindi il primo render resta sincrono. I chunk `en-*.js` / `it-*.js` sono nel precache del service worker (non combaciano con `*.it-*`, che resta fuori).

**Firebase**:
- [AuthContext.tsx](../../src/contexts/AuthContext.tsx): `firebaseSync` si carica con `import()`. Un promemoria locale ([authHint.ts](../../src/services/authHint.ts), chiave `pf2e-auth-hint`) dice se all'avvio serve: `'1'` (collegato l'ultima volta) o assente (primo avvio dopo l'aggiornamento: si scarica una volta e si salva la risposta) → si scarica subito e `onAuthStateChanged` ripristina l'utente come prima; `'0'` → home e scheda locale partono senza Firebase. `login()` / `logout()` / sync lo scaricano al momento. Un'altra scheda che accede (evento `storage` sul promemoria) lo fa partire. La verità resta Firebase Auth: il promemoria decide solo se scaricarlo subito.
- [sessionLazy.ts](../../src/services/sessionLazy.ts): `useDiceRoller` (pubblicazione dei tiri) e `SessionLink` passano da qui. Senza sessione salvata (`pf2e-active-session`) non si scarica nulla; con una sessione salvata si scarica `gmSession`, si aspetta `auth.authStateReady()` e si lancia `pf2e-session` (gli ascoltatori rileggono). `activeSessionLazy()` risponde `null` finché non è pronto, come già faceva prima dell'auth.
- [SessionQueueGate.tsx](../../src/components/desktop/SessionQueueGate.tsx): `SessionQueue` (heartbeat, regali, avvisi) è `lazy` e si monta solo se esiste una sessione salvata (o quando se ne avvia una: `pf2e-session` / `storage`).
- Link di condivisione (`ShareLinkImport` → `shareCloud`) era già dinamico.

**Test e guardie**: [startupClosure.test.ts](../../src/startupClosure.test.ts) (nuovo, suite principale) fallisce se la chiusura statica di `main`/`bootstrap` rimette dentro l'SDK Firebase, i servizi Firebase, `SessionQueue` o `en.ts`/`it.ts`. `gameDataModuleScan.test.ts`: 9 import dinamici nuovi nell'elenco SAFE con la ragione. Nuovi: `dictionaries.test.ts`, `sessionLazy.dom.test.ts` (3: nessun caricamento senza sessione; carica+aspetta auth+annuncia; tiro in coda). Aggiornati i mock di `useDiceRollerLabelParts` / `useDiceRollerOutcome` (ora `sessionLazy`).

## Verifiche eseguite (in locale, senza `--audit`, senza suite completa)

- `npx tsc -b`: pulito. ESLint sui file toccati: 0 errori (solo gli avvisi `react-refresh` già esistenti).
- Vitest (maxForks=2) sui file pertinenti: useLanguage*, useDiceRoller*, SessionQueue*, rollLabel, i18nParity, WeaponsPanel*, DefensePanel*, layouts, CharacterListPage*, GMMonstersPage.saveError, useLogoutConfirm, testResetModulesScan, gmSessionStorageQuota, firebaseSync, startupClosure, dictionaries, sessionLazy: verdi.
- `npm run test:isolated` (una volta; la prima riga di `gameDataModuleScan` era rossa per i 9 import nuovi, poi sistemata): 12 file, `gameDataModuleScan` e `App.gameDataGate` verdi.
- `check:dist-assets`: 342 file, 0 duplicati. `dist/sw.js` contiene `firebase-vendor`, `en-*`, `it-*` nel precache.

**Non verificato**: `smoke:build` (serve Playwright, non installato in questa sessione), nessuna prova nel browser; suite completa, `test:all`, audit e build in CI sulla PR in bozza.

## Correzioni dopo CI e revisione (secondo giro)

- **CI rossa (8 test, `SituationalOnlyIfText`, `SituationalPanelUnits`)**: i test fanno `vi.resetModules()`, il modulo dei dizionari si rivalutava con la cache vuota e il provider non rendeva nulla. La cache dei dizionari sta ora sull'oggetto globale (`__pf2eUiDictionaries`). In produzione il provider non rende nulla finché il dizionario attivo non c'è: mai stringhe vuote. Asserzioni dei test invariate.
- **Timeout `gmGroupInitiative.ts` nel log**: rumore su stderr del caricamento in background di `gmSession` nei test con una sessione salvata finta, sotto carico del runner; non un test rosso. Non è stato isolato il file preciso. Nell'app ora `loadGmSessionRetrying` (3 tentativi) e, nel gate, avviso con «Riprova» e nuovo tentativo al ritorno della rete.
- **ALTA (gate smontava SessionQueue)**: il gate ora «aggancia» `SessionQueue` e non la smonta più quando lo slot si svuota (espulsione del GM): restano avviso di rimozione, `gm.sessionError` e avvisi dei regali. Test `SessionQueueGate.dom.test.tsx` (5).
- **MEDIA (popup di accesso)**: i pulsanti di accesso hanno `data-auth-login`; `pointerover` / `touchstart` / `focusin` su di essi scaricano Firebase prima del clic. Se al clic il modulo non c'era e il popup è bloccato (`auth/popup-blocked`), avviso «Tocca di nuovo Accedi» (Firebase ormai in memoria). Non ho usato `signInWithRedirect` (cambia il flusso di ritorno). Test `AuthContext.lazy.dom.test.tsx` (5).
- **BASSA, tiri in coda offline**: il gate monta `SessionQueue` anche con soli tiri in coda (`hasPendingSessionRolls`), che li svuota all'avvio e all'evento `online`; senza coda né sessione Firebase non si carica.
- **BASSA, chunk mancanti**: dizionario non scaricabile → una ricarica protetta (`handleBootstrapFailure`), poi chiavi grezze, e nuovo tentativo a `online`. Firebase (`AuthContext`) e `gmSession` (gate) riprovano a `online` / `visibilitychange`.
- **BASSA, `authHint`**: se la scrittura fallisce si fa `removeItem` (un `'0'` vecchio non resta).
- **BASSA, test asincroni dei dizionari**: `useLanguage.dictionaryAsync.dom.test.tsx` (primo render in attesa, cambio lingua che aspetta, caricamento fallito, cambio fallito), senza toccare il setup sincrono degli altri test.

## Terzo giro (revisione delta)

- **CI del secondo giro rossa**: `storageWritesScan.test.ts` (scritture dirette sullo storage) non conosceva `authHint.ts`; aggiunte due eccezioni motivate (promemoria e uid) e aggiornata quella di `bootstrapRetry.ts`. Era l'unico test rosso (569/570 file).
- **MEDIA, ricarica senza fine**: il dizionario ha un segno di ricarica suo (`pf2e-dictionary-reload`, opzione `reloadKey` di `handleBootstrapFailure`), non cancellato da `main.tsx`; si cancella solo quando il dizionario arriva. Dopo UNA ricarica fallita compaiono le chiavi (ripiego). Test: sessionStorage pulito, due fallimenti di fila, una sola ricarica.
- **BASSA, Firebase a ogni avvio per tiri non pubblicabili**: `hasPendingSessionRolls` conta solo i tiri col uid dell'ultimo utente collegato (nuova chiave `pf2e-auth-uid`, scritta con il promemoria) e solo se il promemoria è `'1'`; scollegato o tiri di un altro account → niente caricamento, niente avviso.
- **BASSA, avviso scritto a mano**: ora `auth.signInAgain` nei due dizionari, con il testo vero del pulsante (`auth.loginGoogle`).
- **BASSA, test**: il setup comune toglie dopo ogni test la sessione salvata e la coda dei tiri (nessun caricamento di `gmSession` in background nei file dopo).

## Rischi

1. **Promemoria `pf2e-auth-hint` sbagliato a `'0'`** mentre l'utente è collegato (es. archivio svuotato a metà): la sessione Firebase è comunque salva in IndexedDB; la sincronizzazione automatica parte solo dopo un `login()` o una scheda che scrive `'1'`. Una scheda collegata scrive sempre `'1'`: il caso richiede promemoria manomesso. Mitigazione: con valore assente si scarica sempre.
2. **Tiro o regalo nei primi istanti dopo l'avvio** con sessione salvata: `activeSessionLazy()` è `null` finché Firebase non ha ripristinato l'utente (prima succedeva solo mentre l'auth rispondeva). Un tiro fatto in quella finestra viene accodato e pubblicato appena `gmSession` è pronto (`shareSessionRollLazy`).
3. **Primo avvio offline dopo l'aggiornamento**: i chunk nuovi sono nel precache solo dopo che il service worker nuovo li ha scaricati; un avvio offline prima di quel momento usa il vecchio precache (consistente), nessun caso misto atteso.
4. **Dizionario non scaricabile** (rete caduta con SW non ancora installato): il provider rende i figli con le chiavi grezze invece di restare bianco; il cambio lingua resta nella lingua attuale.
5. **Schermo vuoto per pochi ms** prima del primo render (attesa del dizionario): `index.html` non ha uno splash; nessun lampo di chiavi.
6. Nessuna modifica a `GameDataGate`, `bootstrapRetry`, regole del precache (`globIgnores` invariato).

## Da ricontrollare nel browser

1. **Login** con Google dalla home (popup), ricarica pagina: l'utente resta collegato e i personaggi si sincronizzano; uscita dall'account (con e senza modifiche non salvate).
2. **Sync**: modifica di un personaggio collegato, ricomparsa sull'altro dispositivo; evento `online` / ritorno in primo piano.
3. **Sessione GM**: creazione e ingresso in una sessione, tiro pubblicato nel registro, regali di oggetti/monete al giocatore, heartbeat, link «sessione attiva» (barra in alto e chip fluttuante); ricarica con sessione attiva (il link ricompare dopo il ripristino dell'utente).
4. **Link di condivisione**: apertura di un link `?share=…` da loggato e da scollegato.
5. **Cambio lingua** EN↔IT (anche con salvataggi in errore: ricarica differita), assenza di chiavi grezze alla ricarica in italiano e in inglese, primo avvio con browser in italiano.
6. **Avvio offline**: dopo una prima visita online, ricaricare offline in entrambe le lingue; home e scheda locale senza richieste a Firebase (Network: nessun `firebase-vendor` all'apertura della home da scollegato).
7. Home da scollegato: in Network non devono comparire `firebase-vendor-*`, `en-*`/`it-*` della lingua non attiva.

Lezione nuova: nessuna (la nota sui due flag `minForks`/`maxForks` c'è già nella lista breve).
