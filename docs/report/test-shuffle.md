# test:shuffle: script che lancia la suite in singleFork con file mescolati

Branch `lavoro/test-shuffle` (da `lavoro/m5-memoria` fa337c1e3). Nessun codice applicativo.

## Esito
Nuovo `npm run test:shuffle`. Lancia la suite principale (`--pool=forks --poolOptions.forks.singleFork=true --sequence.shuffle.files --sequence.seed=N`) per i semi 1, 42, 1234, uno dopo l'altro, con `NODE_OPTIONS` esistenti + `--max-old-space-size=12288`. Esce ≠0 se un seme ha: test/file rossi, OOM o «Worker exited unexpectedly» (letti dall'output: vitest esce 0 in quel caso), exit code ≠0, riepilogo «Test Files» assente, file eseguiti < attesi (attesi = `vitest list --filesOnly`, 765 oggi). Una corsa con OOM/worker caduto viene interrotta subito (kill dell'albero con `taskkill /PID … /T /F`, mai `/IM`). A fine corsa una riga per seme: esito, file passati/totali, durata, problemi e primi 5 file rossi.

Uso: `npm run test:shuffle`, `npm run test:shuffle -- --seeds 7,99`, `npm run test:shuffle -- --heap 2048` (MB, per provare il rilevamento OOM).

## File
- `scripts/test-shuffle.mjs` (runner), `scripts/test-shuffle-lib.mjs` + `.d.mts` (analisi pura dell'output), `package.json` (solo la voce `test:shuffle`).
- `src/utils/testShuffle.test.ts`: 13 test puri (come `delegateCheck.test.ts` per check-delegato: i test vitest includono solo `src/**`).

## Prove
1. Run reale `-- --seeds 1`: exit 0, `seme 1: OK  file 765/765 in 408 s`, `VERDE: 1/1 semi`.
2. Rilevamento: `-- --seeds 1 --heap 1024`: exit 1 dopo 13 s (interrotta al primo OOM), riga `seme 1: ROSSO file 0/0 … crash: JavaScript heap out of memory; crash: FATAL ERROR…; vitest uscito con codice 134; riga «Test Files» assente`.
3. `npx vitest run src/utils/testShuffle.test.ts`: 13/13 verdi (rosso, OOM con exit 0, worker uscito con exit 0, file mancanti, tutto verde, ANSI, parsing, semi, NODE_OPTIONS, riga di riepilogo).
4. `npx tsc -b`: 0 errori. `npm run lint`: vedi sotto. `check:delegato -- --base lavoro/m5-memoria`: vedi sotto.

## Non verificato
- Solo il seme 1 in corsa completa (i semi 42 e 1234 non rilanciati: 2×~6 min). Il rilevamento del caso «file rossi» è coperto solo dai test puri sul formato del reporter default di vitest 2.1.9, non da una corsa reale con un test rotto.
- `scripts/*.mjs` sono ignorati da ESLint (config esistente).
- Su Linux/macOS il kill usa `SIGKILL` sul solo child (non provato qui).

## Riga da aggiungere in AGENTS.md sotto Commands
```
npm run test:shuffle     # suite principale in singleFork, file mescolati, semi 1/42/1234 (heap 12 GB; `-- --seeds 7,99`, `-- --heap N`); esce ≠0 su rossi, OOM, worker caduto o file mancanti (~7 min a seme)
```

## Lezione nuova / Candidato strumento
- Lezione nuova: nessuna (il caso «worker caduto / exit 0» è già in docs/lezioni/test-tipi-lint.md riga 59).
- Candidato strumento: nessuno.
