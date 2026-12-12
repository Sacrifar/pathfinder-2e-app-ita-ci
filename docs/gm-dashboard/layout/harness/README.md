# Harness di misura del pannello GM (L16-analisi)

Playwright + sessione GM finta in memoria (nessun file dell'app toccato: `page.route` riscrive `firebaseSync`, `gmSession`, `gmMonstersCloud`, `gmEncounterLibrary`). Utile per misurare il layout del tracker senza accesso Google.

```bash
cd <cartella con node_modules/playwright>      # npm i playwright@1.64.1, fuori dal repo
cp <repo>/docs/gm-dashboard/layout/harness/*.mjs .
QA_PORT=5188 node measure.mjs d1440    # anche d1920, m375; scrive out/<vp>.json e out/<vp>-*.png
node sum.cjs                           # tabella layout; node sum2.cjs d1440 small|cr|trunc  per l'audit dei testi
```

Il Chromium è quello in cache `chromium-1248` (`h.mjs`, riga `EXE`); dev server: `npx vite --port 5188 --strictPort`. Scenario in `scen.mjs` (4 creature copiate dall'archivio dall'interfaccia, 5 combattenti, 3 giocatori). Limiti: tiri e scritture Firestore non simulati.
