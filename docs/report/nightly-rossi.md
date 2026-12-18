# I due rossi della nightly

## Esito

Corrette entrambe le cause su `claude/nightly-rossi`, base `d9693991b`, senza commit. Prove mirate verdi. Resta la conferma sulla nightly Linux completa.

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
