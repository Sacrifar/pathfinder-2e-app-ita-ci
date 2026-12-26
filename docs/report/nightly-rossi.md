# I due rossi della nightly

## Esito

Primo intervento su `claude/nightly-rossi`, base `d9693991b`. Il timeout si è ripresentato dopo il correttivo 1. Il [correttivo 2](#correttivo-2) riproduce e corregge il problema al cambio di file. Resta la conferma sulla nightly Linux completa.

## File e comportamento

- `.claude/hooks/shell-pitfalls.cjs` riconosce le unità Windows anche sotto POSIX. I nomi relativi dopo `cd` seguono l'unità. Prima di calcolare il percorso relativo si distinguono radici POSIX e unità Windows.
- `.claude/hooks/hooks.test.cjs` esercita `findRepoWrites` con `path.posix`, comprese le scritture interne dopo un cambio di directory e il rientro nel repo tramite percorso assoluto.
- `src/components/desktop/TopBarLanguages.test.tsx` e `TopBarSituationalSpeeds.test.tsx` restituiscono la lingua solo per `pf2e-language` e `null` per le altre chiavi. Una prova aggiuntiva per file controlla che la sola lingua non faccia rilevare una sessione. Le otto prove esistenti conservano tutte le aspettative.
- Tolta la riga chiusa in `docs/report/seguiti-in-attesa.md`. Aggiunta una lezione in `docs/lezioni/test-tipi-lint.md`.

Altri lettori controllati: W5 usa lo stesso controllo delle redirezioni, B4 usa la risoluzione dei percorsi e B5 mantiene il controllo indipendente sugli heredoc. Per la sessione ho seguito `defaultLanguage`, `sessionMemberStorage`, `SessionLink`, `sessionLazy`, `useDiceRoller`, `SessionQueueGate` e `gmSession`. Anche `keyboardControls.dom` monta TopBar ma usa chiavi distinte. `sessionClosedIndicator.dom` controlla esplicitamente la sessione.

## Diagnosi del timeout

I tre log di GitHub Actions sono precedenti alla matrice della #812. Tutti usano il seme 1. Ogni messaggio «Session module failed to load» viene da `activeSessionLazy`. Il numero dei messaggi corrisponde al numero di render originali della testata nella parte interessata.

| Run | Parte e test della testata | Messaggi e modulo in timeout | File falliti |
|---|---|---|---|
| [15 dicembre](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/49651875186) | 1/2, TopBarLanguages | 3, gmSessionLogic | CombatantStatsEditor, CommanderArchetype |
| [17 dicembre](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/50008337827) | 1/2, TopBarLanguages | 3, gmSessionLogic | lottoG0VisibilitaTiri, ClassModalsCr13Texts, GearPanelGranted, PetsPanelFamiliarCard |
| [18 dicembre](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/50252309467) | 2/2, TopBarSituationalSpeeds | 5, gmCombatantStats | ActiveFeatsComponents.dom, PetsPanelPrey, SummonPickerModal |

Durante il render di `TopBar`, `SessionLink` inizializza lo stato con `activeSessionLazy`. I due stub di `localStorage.getItem` restituivano anche per `pf2e-active-session` un valore non vuoto (`en` o `it`). Così `hasStoredSession()` dava vero e partiva `import('./gmSession')` in background. Le chiamate condividono la promessa di caricamento. Ripulire lo storage alla fine del test lascia in corso l'import già avviato.

Vitest 2.1.9 usa un canale RPC per lavoro. In uscita `rpcDone()` attende le richieste pendenti in quel momento, ma l'import può ancora chiedere le dipendenze dopo la chiusura del canale. Con `isolate: false`, vite-node riusa nello stesso worker anche la promessa fallita del modulo. Questo spiega perché cambiano i file colpiti e perché il problema sopravvive al primo timeout. Il limite RPC di 60 s viene da `createBirpc`. I limiti dei test e degli hook sono separati.

`gmSessionLogic.ts` importa a runtime solo `gmGroupInitiative`, `gmCombatantStats` e `gmCombatantConditions`. Il rimando da `gmGroupInitiative` è un `import type`. Nella prova locale Vite ha trasformato `gmSessionLogic.ts` in 4,84 ms prima della correzione. Nessun cambiamento a Firebase, al codice dell'app, alle dipendenze Vite o ai timeout.

### Prova a un fork

Con `DEBUG=vite:transform`, `--sequence.shuffle.files --sequence.seed=3` e minimo e massimo un fork, prima `TopBarLanguages` e poi `lottoG0VisibilitaTiri`. Con lo stub precedente il log mostra la trasformazione di `gmSession.ts` dopo la fine del primo file. Il secondo file supera le tre prove ma la corsa dura 76,91 s. A ordine invertito (seme 1) dura 16,85 s. Con la correzione, seme 3, `gmSession.ts` non viene più caricato, 7/7 in 16,69 s. Il ritardo di 60,22 s scompare. In locale si sono riprodotti il caricamento indebito e l'attesa, senza il messaggio RPC esplicito dei log Linux.

### Processi dopo la #812

`nightly.yml` usa `scripts/ci-matrice/matrice.mjs` e `pacchetto.mjs`. Quattro parti di esecuzione su runner distinti. Ogni parte usa un processo principale Vitest e da 1 a `max(1, min(6, CPU disponibili - 1))` fork secondo `vitest.config.ts`, quindi fino a 3 su 4 vCPU. Le due parti di raccolta della suite hanno un tetto separato di 2 fork ciascuna. La riproduzione con un solo fork giustifica mantenere la configurazione.

## Comandi eseguiti

- `node .claude/hooks/hooks.test.cjs` da 131/133 a 133/133. Invariati i 129 casi originari.
- `npm.cmd test -- --run` sui due file TopBar con `DEBUG=vite:transform`, da 8/10 a 10/10. Confronto a un fork descritto sopra.
- `npm.cmd test -- --run … --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --sequence.shuffle.files --sequence.seed=1` verde. Prima 147/147 su 10 file, poi 244/244 su 14 in 34,66 s. Inclusi i nove file falliti nei tre run, i due TopBar, `gmSessionLogic`, `gmCombatantStats` e `sessionLazy.dom`.
- test:guardie: verde in 482 s con `npm.cmd run test:guardie`. Principale 96 file (6.048 superate, 32 saltate), audit 14 file (195 superate, 3 saltate), isolati 3 file (14 superate). Totale 6.257 superate e 35 saltate.
- `npx.cmd eslint --no-ignore` sui sette file, zero errori e tre avvisi per i Markdown senza configurazione. Controllo aggiuntivo sui due CJS con `no-unused-vars`, `no-unreachable` e `no-dupe-keys` verde.
- `npm.cmd run check:delegato -- --base lavoro/migliorie-6 --no-tsc --allow "…"` verde sui sette file, con `VITEST_MIN_FORKS=1` e `VITEST_MAX_FORKS=2`, comprese le fixture QA e le due suite TopBar. `git diff --check` pulito.

## Test visti rossi prima del fix

- `hooks.test.cjs` › B6 POSIX con `C:/Users/u/Desktop/note.txt` e con `cd /c/Users/u` seguito da scrittura relativa. Il confronto includeva erroneamente `C:/Users/…` sotto la radice POSIX, come nel run 50008337827.
- `TopBarLanguages.test.tsx` › la lingua salvata non fa rilevare a SessionLink una sessione GM.
- `TopBarSituationalSpeeds.test.tsx` › la lingua italiana salvata non fa rilevare a SessionLink una sessione GM.

## Checklist

1. Sì. Riprodotti i due falsi blocchi e i due falsi positivi di sessione. I due controlli POSIX sulle scritture interne erano già verdi.
2. N.a. Nessuna stringa UI aggiunta.
3. N.a. Nessun testo a schermo modificato.
4. N.a. Nessun identificativo Foundry toccato.
5. N.a. Nessuna soglia di livello.
6. N.a. Nessuna riga situazionale modificata.
7. N.a. Inventario invariato.
8. N.a. Nessuna variazione di interfaccia desktop o mobile.
9. N.a. Nessun effetto di gioco applicato.
10. Sì. Confrontati diff, log, tempi e conteggi.
11. N.a. Nessuna regola di gioco.
12. N.a. Advisor indisponibile.
13. N.a. Nessuna estensione a oggetti o talenti.
14. Sì. Provati i file coinvolti in tutti e tre i run e i servizi pertinenti.
15. Sì. Seguiti i percorsi delle redirezioni e della lettura della sessione.
16. Sì. Separate le chiavi della lingua e della sessione negli stub.

## Da ricontrollare nel browser

Nessuna schermata interessata.

## Non verificato

Nessun nuovo run Linux, suite completa, build o `tsc -b` completo. Il controllo CIM dei processi è stato negato e la richiesta di autorizzazione non è riuscita. Prima delle guardie, letture successive con `Get-Process` hanno mostrato solo il vecchio Node 22712 del 13 dicembre, fermo a 0,25 s CPU e 20.668.416 byte.

## Decisioni richieste

Nessuna.

## Advisor

Nessuna consultazione, strumento non disponibile.

## Lezione nuova / Candidato strumento

Lezione nuova: `docs/lezioni/test-tipi-lint.md` — negli stub della lingua restituire `null` per le altre chiavi, altrimenti SessionLink avvia un import in background. Candidato strumento: rilevare gli stub di `localStorage.getItem` che ignorano la chiave nei test che montano la testata.

## Correttivo 1

Base `6af6ffdb1` su `claude/nightly-rossi`. Nessun commit.

### R1/C1 — Radice e cartella iniziale

In `.claude/hooks/shell-pitfalls.cjs` la forma `/x/` indica un'unità solo con `path.win32`. La cartella iniziale di `findRepoWrites` passa per la stessa risoluzione della radice. I quattro casi aggiunti in `.claude/hooks/hooks.test.cjs` passano da `analyze` con `CLAUDE_PROJECT_DIR` e cwd coincidenti e verificano sia il blocco Bash B6 sia l'avviso PowerShell W5.

Con `node .claude/hooks/hooks.test.cjs` si passa da 134/137 a 137/137. Prima sfuggiva `docs/a.md` sia da `/a/repo` su POSIX sia da `/c/Pathbuilder2e Ita/repo` su Windows. Su POSIX veniva anche bloccato per errore `A:/repo/docs/a.md`. Il percorso Windows assoluto sul drive C era già riconosciuto correttamente.

### R2/C2 — Caricamento della sessione durante il render

In `TopBarLanguages.test.tsx` e `TopBarSituationalSpeeds.test.tsx` restano reali `TopBar`, `SessionLink` e `sessionLazy`. Una spia sulla factory del mock di `gmSession` rileva la richiesta del modulo. Dopo `vi.dynamicImportSettled()` i test verificano zero chiamate e conservano il controllo su `hasStoredSession()`. Firebase è simulato e `_resetSessionLazyForTests()` azzera la cache dopo ogni prova.

Con il vecchio stub, che restituiva la lingua per tutte le chiavi, entrambe le prove «con la sola lingua … salvata il render non carica la sessione GM» sono fallite sulla spia, una chiamata per file. Ripristinata la lettura per chiave, Vitest sui due file con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` ha superato 10/10 prove in 17,33 s. Nessuna modifica al codice dell'app.

Altri lettori controllati: B4, B6 e W5 per i percorsi, `SessionLink`, `useSessionClosed`, `useDiceRoller` e `activeSessionSlot` per la sessione. Controllato anche il ripristino dei moduli in `src/testSetup.ts`.

### Verifiche del correttivo

- `npx.cmd eslint --no-ignore` sui cinque file ha dato zero errori e un avviso per il Markdown senza configurazione. Verdi anche `no-unused-vars`, `no-unreachable` e `no-dupe-keys` sui due CJS.
- `npm.cmd run check:delegato -- --base 6af6ffdb1 --no-tsc --allow "…"` verde sui cinque file, incluse le fixture QA e le due suite TopBar. `git diff --check` pulito.
- Prove locali su Windows con `path.posix` e `path.win32`. Nessun nuovo run Linux. Per questo correttivo della PR già aperta non ho ripetuto `test:guardie`, suite completa, build o `tsc -b`. Advisor non disponibile.

## Correttivo 2

Base `4a7108f4e` su `claude/nightly-rossi`. Il [run 50274804070](https://github.com/Sacrifar/pathfinder-2e-app-ita-ci/actions/runs/50274804070) usa `--shard=1/4 --sequence.shuffle.files --sequence.seed=23660763` (riga 326 di `log-813-suite1.txt`). Il brief indica anche il seme 23. Ricostruendo l'ordine di Vitest sui 503 percorsi del log, nel gruppo happy-dom con il seme del run `DesktopCharacterLayout.turnControls` è 7° e `InventorModal.talentiRipetuti` 14°. Con 23 sono rispettivamente 32° e 21°. L'assegnazione ai fork dipende dai tempi.

### Cronologia UTC di suite-1

- 10:26:43,078. Termina `DesktopCharacterLayout.turnControls`. La scheda chiede con React.lazy il pannello Armi di `sheetPanels.tsx`, che importa `WeaponOptionsModal` e da lì `equipmentSelection.ts`. Il test mobile sostituisce il pannello Difesa. Lo stesso modulo è una dipendenza di `InventorConstructOptions`, importato da `InventorModal`.
- 10:26:44,017 – 10:27:12,583. Terminano altri 65 file, fino a `FeatBrowser.offerte`. Il server continua a servire la suite. Nessun errore di memoria nel log. I 272,12 s di trasformazione sono aggregati sull'intero shard (426,75 s).
- 10:27:43,135. Due avvisi React di risorsa sospesa risolta fuori da `act` e raccolta fallita di `InventorModal.talentiRipetuti` (zero test), 60,057 s dopo la fine del file della scheda. Il limite di birpc in Vitest 2.1.9 è 60 s. Il modulo in timeout pesa 351 byte su Windows, senza import.

Nel log fornito compare una sola volta ciascun errore simulato. `gmSessionClosedRolls.test.ts` rifiuta `setDoc` con `Error('offline')` alle 10:21:14 e `CharacterListPage.cloud.dom.test.tsx` simula `QuotaExceededError` su `setItem` alle 10:26:49. Entrambi verdi. Nessun indizio di un nesso con il timeout.

### Test visti rossi prima del fix

Riprodotto su Windows lo **stesso errore** di raccolta in `InventorModal.talentiRipetuti.dom.test.tsx`, stessa richiesta `fetch ["/src/utils/equipmentSelection.ts","web"]` e stessi due avvisi React. Durata 82,53 s. Per tenere i due file nello stesso processo ma con un canale per file ho usato minimo e massimo 1 fork, senza `singleFork`.

```sh
node node_modules/vitest/vitest.mjs run src/components/desktop/DesktopCharacterLayout.turnControls.dom.test.tsx src/components/desktop/InventorModal.talentiRipetuti.dom.test.tsx --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1 --sequence.shuffle.files --sequence.seed=1
```

Con `DEBUG=vite:transform` e una sonda temporanea nello scratchpad sugli invii e sulle risposte IPC del fork, alle 10:37:36,706 UTC il worker comunica la fine di `turnControls` con `WeaponsPanel` e `WeaponOptionsModal` ancora in valutazione. Un millisecondo dopo invia il fetch di `equipmentSelection` e inizia il secondo file. Vite trasforma il modulo in 1,42 ms e la risposta con lo stesso identificativo arriva al processo alle 10:37:36,711. La chiamata scade comunque 60 s dopo.

In Vitest 2.1.9 `createForksPool` assegna un canale a ogni lavoro. `worker.js` in uscita chiama `rpcDone()`, che aspetta le RPC pendenti in quell'istante. Le dipendenze chieste in seguito da un import dinamico possono superare quel confine. Al lavoro successivo `disposeInternalListeners()` rimuove il gestore del vecchio canale e `createRuntimeRpc` crea un'altra mappa di richieste. Con `isolate: false`, `vite-node` conserva invece la promessa del modulo in `cachedRequest`. Così il secondo file aspetta la vecchia promessa anche se la risposta è già arrivata al processo. Il caso si verifica con un solo fork e una trasformazione di pochi millisecondi. Nessun motivo di ridurre il parallelismo, modificare `server.deps.inline` o l'ottimizzazione, o aumentare i timeout di test e hook.

### Correzione

- `src/testSetup.ts` attende con `vi.dynamicImportSettled()` gli import avviati e le loro dipendenze una volta per file, in `afterAll`, mentre il canale è ancora attivo. Con questa sola modifica e la stessa traccia, 4/4 in 23,17 s. Zero moduli pendenti alla fine del primo file. Restavano i due avvisi React.
- `src/components/desktop/DesktopCharacterLayout.turnControls.dom.test.tsx` attende anche in `act` prima dello smontaggio, come `DesktopCharacterLayout.shortColumn`. Con entrambe le modifiche, 4/4 in 23,28 s senza i due avvisi. Risposta di `equipmentSelection` alle 10:46:05,341 e fine del primo file alle 10:46:05,883, zero moduli pendenti. Nessuna modifica ad asserzioni, mock, esclusioni, comandi o app.

Altri lettori controllati: `sheetPanels`, `WeaponsPanel`, `WeaponOptionsModal`, `DefensePanel`, `ArmorOptionsModal`, `InventorConstructOptions` e `InventorModal`. Controllati anche la cache condivisa e il reset selettivo del setup. Candidato hook: un render con pannelli lazy si chiude mentre sono sospesi → attenderli in `act` prima di smontare (lezione del 13 dicembre in `docs/lezioni/test-tipi-lint.md`).

### Verifiche del correttivo 2

Prima della modifica, `npm.cmd test -- --run --config vitest.config.ts --reporter=default --reporter=json --outputFile.json=<scratchpad>/esito.json --shard=1/4 --sequence.shuffle.files --sequence.seed=<seme> --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` ha superato tutti i 503 file sia con 23660763 (345,29 s) sia con 23 (366,93 s). In entrambi i casi 7.146 prove superate e 5 saltate. Il rosso locale è quello della coppia a un fork.

- Dopo la modifica, stesso shard con 23660763 in 309,19 s. Confrontati i tre JSON ordinando le triple percorso, titolo completo e stato. Identiche tutte le 7.151 voci dei 503 file, nessun timeout. Tempo aggregato di setup con questo seme da 50,23 a 49,66 s.
- Mirati con due fork e file mescolati, seme 23, 102/102 in 52,65 s. Cinque file di `DesktopCharacterLayout`, i due TopBar, `InventorModal.talentiRipetuti`, `equipmentSelection`, `sessionLazy.dom`, `testResetModulesScan`, `gmSessionClosedRolls` e `CharacterListPage.cloud`.
- test:guardie: verde in 525 s con `npm.cmd run test:guardie`. Principale 96 file (6.048 superate, 32 saltate), audit 14 file (195 superate, 3 saltate), isolati 3 file (14 superate). Totale 6.257 superate e 35 saltate.
- `npx.cmd eslint --no-ignore` sui tre file, zero errori e un avviso per il Markdown privo di configurazione. `npm.cmd run check:delegato -- --base 4a7108f4e --no-tsc --allow "src/testSetup.ts,src/components/desktop/DesktopCharacterLayout.turnControls.dom.test.tsx,docs/report/nightly-rossi.md"` verde con `VITEST_MIN_FORKS=1` e `VITEST_MAX_FORKS=2`, comprese fixture QA e prova del file modificato. `git diff --check` pulito.

### Limiti e checklist

Nessun nuovo run Linux, suite completa, build o `tsc -b` completo. Il log CI permette di ricostruire i tempi ma non gli identificativi RPC dei singoli fork. La traccia IPC è locale. CIM ha negato l'accesso e la richiesta di autorizzazione non è riuscita. Prima delle guardie, letture successive con `Get-Process` hanno mostrato solo il Node 22712 del 13 dicembre, fermo a 0,25 s CPU. Nessun commit, nessuna modifica a workflow o comandi. Nessuna verifica a schermo necessaria.

Checklist del correttivo rispetto alle 16 voci sopra. 1 sì, raccolta rossa riprodotta prima del fix. 2–9, 11 e 13 non applicabili a una modifica del ciclo di vita dei test. 10 sì, verificati tempi e conteggi. 12 non applicabile, Advisor indisponibile. 14–16 sì, provati produttore e consumatore nello stesso worker, controllati i percorsi di import e la cache tra file.

## Correttivo 3

Base `a283e227f` su `claude/nightly-rossi`. Nessun commit.

### R3 — Unicità dei comandi a pannello montato

In `DesktopCharacterLayout.turnControls.dom.test.tsx` la prova desktop attende `vi.dynamicImportSettled()` dentro `act` dopo il primo render. All'uscita verifica la presenza di `.weapons-panel` e poi confronta i pulsanti di tutta la scheda con le tre etichette attese. Resta l'attesa in `afterEach` per eventuali import residui.

Test visti rossi prima del fix: con la sola nuova asserzione e cache fredda, «al computer, una volta sola» ha trovato `null` al posto del pannello. La prova mobile era verde. Dopo l'attesa, la riproduzione del correttivo 2 con `InventorModal.talentiRipetuti`, un fork e seme 1, è passata con 4/4 in 23,41 s senza avvisi React.

Con una seconda copia temporanea dei tre pulsanti nel componente lazy che rende Armi, il confronto delle etichette ha rilevato tutti e sei i pulsanti ed è fallito come previsto.

### N2b — Import annidati prima dello smontaggio

Applicato il candidato hook in `src/components/desktop/sheetPanelTestUtils.ts`. Vitest 2.1.9 esegue gli `afterEach` in ordine inverso e risale dalle suite interne. L'eventuale attesa in `src/testSetup.ts` arriverebbe dopo gli smontaggi locali. Per questo i sette file che montano direttamente `DesktopCharacterLayout` o `SheetTabContent` chiamano `unmountSheet` dal proprio `afterEach`. Il primo `act` attende gli import e lascia a React il render che può avviarne un altro. Il secondo attende questi nuovi import prima di smontare. In `secondClassPanels` si attende anche prima di cercare il pannello delle tattiche.

Una prova temporanea con due `React.lazy` annidati (import di `SpellsPanel` e poi di `DefensePanel`) ha registrato l'ordine degli eventi. Con la precedente attesa singola il secondo import era stato richiesto e la radice smontata prima della risoluzione. Con `unmountSheet` la sequenza è stata richiesta, risoluzione, smontaggio. Entrambe le simulazioni temporanee sono state rimosse.

Altri lettori controllati: `DesktopCharacterLayout` (prove `dualClass`, `level`, `shortColumn`, `spellsTab`, `turnControls`), `SheetTabContent` (prove `qaN253Scheda` e `secondClassPanels`), `sheetPanels`, `WeaponsPanel` e `TurnControls`. Invariati gli smontaggi intermedi durante le prove di livello, compreso quello che verifica la cancellazione di un timer. Restano l'attesa globale a fine file e i limiti per i timer futuri e la sola raccolta (N2a e N2c).

### Verifiche del correttivo 3

- Vitest sugli stessi sette file, `InventorModal.talentiRipetuti`, `sessionLazy.dom` e i due TopBar con minimo 1 e massimo 2 fork, `--sequence.shuffle.files --sequence.seed=23660763`. Prima di N2b, 146/146 in 53,21 s con avvisi React in `spellsTab` e `secondClassPanels`. Dopo, 146/146 in 54,59 s senza quegli avvisi.
- Riproduzione a un fork del correttivo 2 sul codice finale, seme 1, 4/4 in 23,20 s senza avvisi React.
- `npx.cmd eslint` sugli otto file TypeScript e sul report, zero errori e un avviso per il Markdown senza configurazione.
- `npm.cmd run check:delegato -- --base a283e227f --no-tsc --allow "…"` verde sui nove file con `VITEST_MIN_FORKS=1` e `VITEST_MAX_FORKS=2`. Verdi le fixture QA e tutti e sette i file di test modificati. ESLint pulito sugli otto sorgenti. `git diff --check` pulito.

Checklist del correttivo rispetto alle 16 voci sopra. 1 sì per R3, per N2b avvisi prima dell'intervento e confronto dell'ordine degli eventi con la vecchia pulizia dopo l'intervento. 2–9, 11 e 13 non applicabili, nessuna modifica all'app. 10 e 14–16 sì, controllati il diff, i sette lettori diretti e il duplicato simulato. 12 non applicabile, Advisor indisponibile.

Verifiche locali su Windows. Per questo correttivo della PR già aperta non ho ripetuto `test:guardie`, suite completa, build, `tsc -b` o nightly Linux. Nessuna verifica a schermo necessaria.

ESITO: R3 chiuso sì, N2 applicato sì, prove verdi sì
