# Suite instabile k16-seguiti: esito parziale (sospetto NON confermato)

## Esito
Punto 1 eseguito: il sospetto (grantedItemsShield.test.ts con resetModules) NON è confermato come causa unica.
Nessun fix applicato (come da brief: se ancora rossa, riportare prima di correggere). I file di config sono stati
modificati e poi ripristinati: nessun file cambiato in questa consegna, salvo questo report.

## Comando e risultato
`npx vitest run --exclude src/utils/grantedItemsShield.test.ts` (suite principale, senza il file sospetto):
- 13 file falliti, 722 passati (735); 10197 test passati; durata 197 s (su main la suite dura ~130 s).
- Tutti i fallimenti osservati sono `Timeout calling "fetch" with ["/src/data/pf2e-loader.ts","ssr"]`
  (rogueSneakAttack, runesmithRunes, sorcererBloodlineSpells, spellSources, ClassModalsCr13Texts, levelRoundTrip, ...).
  Cioè lo stesso sintomo del giro 1 (timeout RPC di vite-node), non un modulo "caricato a metà" da resetModules.

## Causa probabile (confondente trovato)
Durante la corsa girava in parallelo un'altra suite vitest di un'altra sessione (worktree `buff3-u2-ffb29a`:
`vitest run src/components/d...` con ~12 processi figlio node), mentre la CPU era al ~60% prima ancora di lanciare altro.
Il commento in vitest.config.ts già descrive questo meccanismo: con troppi fork in competizione il processo principale di
vite-node non regge le richieste "fetch" dei JSON e scatta il timeout RPC fisso di 60 s. Quindi con ogni probabilità
il rosso è carico della macchina (due suite contemporanee), non una regressione del diff origin/main..HEAD.
Il diff (48 file) non tocca vitest.config.ts, package.json, vite.config.ts, testSetup.ts, pf2e-loader.ts né i18n dati.

## Non verificato
- Una corsa della suite su una macchina senza altre suite vitest in parallelo (non controllabile da qui): serve per
  confermare che sia verde con o senza grantedItemsShield.test.ts.
- Il sospetto resetModules resta un rischio teorico (con isolate:false lascia lo stato modificato nel worker); spostare il
  file nella suite isolata (vitest.isolated.config.ts: include + setupFiles ./src/testSetup.ts, escluderlo in vitest.config.ts)
  è la mitigazione preparata ma non applicata né provata.
- `npx tsc -b` non eseguito (nessun codice toccato).

## Decisione richiesta al coordinatore
1. Rilanciare `npm run test:all` quando nessun'altra sessione sta eseguendo vitest (controllare i processi node con "vitest")
   e dire se vuoi comunque che sposti grantedItemsShield.test.ts nella suite isolata (consigliato per igiene, ma non risolve da solo).
2. Valutare di serializzare le suite complete tra sessioni (una sola alla volta), come per il QA nel browser.

## Lezione nuova
docs/lezioni/test-tipi-lint.md — Prima di leggere un rosso della suite completa come regressione, controlla se un'altra sessione
sta eseguendo vitest (`Get-CimInstance Win32_Process` filtrando "vitest"): con 2 suite in parallelo compaiono `Timeout calling "fetch"` a file diversi.
(Non aggiunta al file: fuori dai file consentiti dal brief.)
