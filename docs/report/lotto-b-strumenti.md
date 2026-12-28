# Lotto B strumenti (B10, B12)

## Fatto (un commit per punto, nessun push)
1. `check:delegato` esegue i test vicini ai file cambiati: per ogni `src/**/x.ts(x)` i `x.test.ts(x)` e `x.*.test.ts(x)` della stessa cartella (un test cambiato conta da sé; esclusi `src/audit`, `*.audit.test.ts`, dati pf2e). Funzione pura `testsForChangedFiles` in `scripts/check-delegato-lib.mjs`, testata in `src/utils/delegateCheck.test.ts`. Niente `vitest related`.
2. MODULE_NOT_FOUND del passo `--audit`: causa = nei worktree dei delegati `node_modules` è vuoto e vitest sta nel checkout principale (`../../../node_modules`); `auditRun.mjs` cercava `<worktree>/node_modules/vitest/vitest.mjs` e collegava quella cartella vuota alla copia della base. Ora `locateNodeModules` risale le cartelle (test in `auditRun.test.ts`). Riga in `docs/lezioni/test-tipi-lint.md`. Non riprodotto direttamente (qui `node_modules` è pieno): corretto dalla causa descritta nei report sf2-qa1-b/c/h. `scripts/test-shuffle.mjs`, `test-load.mjs`, `bench-avvio.mjs` usano ancora `<root>/node_modules/vitest`: stesso difetto in un worktree vuoto, non toccati.
3. `.github/workflows/nightly.yml` (cron 02:00 UTC + `workflow_dispatch`, input `seed`): audit:effects, qa:lingua (con Playwright installato fuori dal repo e vite su 5181), smoke:build, hooks.test.cjs, test:shuffle con un seme (heap 6 GB). `ci.yml` intatto. NON provato su GitHub.
4. B12: `scansioneIt.test.ts` ora fallisce se le stringhe IT identiche all'EN (>2 parole) superano `SOGLIA_IDENTICHE` = 0 (conteggio attuale 0; la soglia può solo scendere).

## Dopo la revisione
- check:delegato: i test esclusi dalla suite principale (elenco letto da `vitest.isolated.config.ts`) girano col config isolato; modifiche a `scripts/check-delegato*.mjs` o `scripts/checkDelegato/*` lanciano `delegateCheck.test.ts` e `auditRun.test.ts`.
- nightly.yml: `test:shuffle` sostituito da due shard con `--sequence.shuffle.files --sequence.seed` + `test:isolated` (seme via env, validato; il test:shuffle a processo unico morirebbe su un runner da ~7 GB); Playwright con `if: always()`; vite con `trap` e errore se non parte in 120 s.

## Non fatto
5. CI in job paralleli: non iniziato (nessun budget sicuro per modificare `ci.yml` senza poterlo provare).

## Verifiche
`check:delegato --base 2ba0c364a --allow … --audit --audit-only src/audit/ancestry.audit.test.ts`: VERDE (tsc, eslint, test dei file cambiati, audit). Vitest mirati verdi: delegateCheck, auditRun, scansioneIt.
Non verificato: nightly.yml su GitHub; ramo «confronto con la base» di `--audit` (si attiva solo con test rossi) con node_modules vuoto.

Lezione nuova: docs/lezioni/test-tipi-lint.md — `check:delegato --audit` MODULE_NOT_FOUND in worktree con node_modules vuoto.
Da ricontrollare nel browser: niente.
