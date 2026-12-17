# Comandi, test, controlli pesanti e deploy

Da leggere prima di lanciare qualcosa di più dei test mirati, e prima di CI o deploy. Le regole brevi che valgono sempre stanno in [AGENTS.md](../AGENTS.md).

## Commands

```bash
npm run dev              # Dev server on port 5173 (host exposed); restart it after editing JSON data, check the console after changing rules data
npm run build            # tsc -b && vite build
npm run lint             # ESLint (--cache: only changed files are re-linted)
npm test -- --run        # Vitest, single run (plain `npm test` = watch mode)
npm test -- path/to/file # Single test file
npm run test:guardie     # guard tests that scan the whole codebase (i18n parity, glossary, duplicate names, import cycles, storage/raw-feat scans, QA fixtures, coverage ratchets; main+audit+isolated configs, maxForks=2; -- --skip-audit); delegates run it before opening the PR (docs/DELEGA.md, «Prima di aprire la PR»)
npm run test:shuffle     # main suite in singleFork with shuffled files, seeds 1/42/1234 (12 GB heap; -- --seeds 7,99, -- --heap N); fails on red tests, OOM, crashed worker or missing files (~7 min per seed)
npm run validate:data    # node .claude/validate.js — validates src/data/pf2e JSON
npm run audit:effects    # effect audit (src/audit): known-case lists (*.known.ts, KNOWN_BUGS), baselines and ruleCoverage turn it red; class/classfeats/classgrants/situational/suboptions/sweep only write raw JSON in audit-out/; tracker: docs/EFFECTS-AUDIT.md
npm run deploy           # npm run build && firebase deploy (Hosting + Firestore rules)
npm run deploy:hosting   # npm run build && firebase deploy --only hosting
npm run qa:lingua-layout # browser QA before every deploy: ~150 screens at 1440 and 375 (player + GM, fake session, no cloud), language and layout vs docs/audit/lingua-layout-noti.json, plus the fixed-notice guard (`-- --solo avvisi`: ~11 min alone, production build); ~23 min (the two widths run in parallel), alone on the PC; Playwright once: npm install --prefix "$HOME\.pf2e-qa" playwright@1.64.1
npm run qa:flussi        # 11 full flows in the browser (levels, JSON, inventory, inventory states, runes, rest, werecreature, werecreature types, GM, GM scrolling, strike) vs their known list; ~5 min (AUDIT_FULL=1: ~6 min) with 3 flows in parallel, alone on the PC; `-- --riusa-build` right after qa:lingua-layout reuses its build; after fixing a known defect run it with -- --abbassa
npm run obsidian:esporta # generated Obsidian view of the repo in E:\Cervello\Pathfinder 2e\ (-- --vault <dir> for another); sources stay in the repo, edits made in the vault are overwritten (docs/report/obsidian-export.md)
```

## Test

Per il banco imposta `CERT_PROGRESSO` su una cartella nuova per ogni giro prima di `npm run test:cert -- src/certificazione/strati --poolOptions.forks.maxForks=2`. Con la stessa variabile, `node scripts/progresso-banco.mjs` mostra una riga per strato e parte con orari locali e scarti residui dopo le eccezioni note. Senza variabile il banco non scrive avanzamenti.

Tests live as `*.test.ts` next to the source file. `vitest.config.ts` runs them with `isolate: false` (the game dataset is imported once per worker instead of once per file: far faster than isolating each file), so tests must not depend on fresh module state: reset caches, globals and stubs in `beforeEach`/`afterEach`. Real timings: the main suite takes **~6 min locally with 3 forks**, but it now runs in CI; locally the cap for test files is **2 forks** (`--poolOptions.forks.maxForks=2`, see [AGENTS.md](../AGENTS.md); the config allows up to 6 forks, fewer on small runners). While working, run just the relevant test files (`npm test -- --run src/utils/x.test.ts`); `vitest related` is slower than the full suite here (it walks the whole import graph). Full suite: see Verifiche under Regole di lavoro in [AGENTS.md](../AGENTS.md).

Excluded from the main suite (`vitest.config.ts`, `exclude`) and run by `npm run test:isolated` (`vitest.isolated.config.ts`, `isolate: true`; both suites with `npm run test:all`): `src/services/gmItemLibraryCloud.test.ts`, `gmMonstersCloud.test.ts`, `gmSessionRemoved.test.ts`, `gmSessionCoinGifts.test.ts`, `src/utils/foundryCreatureToGMMonster.test.ts`, `src/utils/summonTexts.orphans.test.ts` (loads all 388 summon creatures, ~15 s), `src/utils/bestiaryTexts.orphans.test.ts`, `src/utils/creatureDescriptions.orphans.test.ts`, `src/utils/monsterRowsItScan.test.ts` (~1,100 Tranche 1 creatures), `src/hooks/useDiceRollerOutcome.test.tsx`, `src/data/i18n/index.test.ts`, `src/data/gameDataStore.loader.test.ts`, `src/App.gameDataGate.test.tsx`, `src/gameDataModuleScan.test.ts`. `src/audit/**` is also excluded: it has its own config (`npm run audit:effects`).

## Controlli pesanti in CI

- **Controlli pesanti in CI, non sul PC** (decisione utente 2026-11-21, dopo un blocco del PC): suite completa, `test:isolated`, audit degli effetti, build e `tsc -b` completo girano nella CI di GitHub sulla PR in bozza. In locale solo i singoli file di test pertinenti (`--poolOptions.forks.maxForks=2`) e `check:delegato` **senza** `--audit`; la chiusura del delegato è «PR in bozza aperta» (link nel report). Dal 2026-11-22 la CI parte solo a mano (`workflow_dispatch`, minuti di Actions esauriti): la lancia il coordinatore una volta per PR prima del merge, e finché è bloccata fa lui i controlli completi sul PC, uno alla volta. Dal 2026-12-12 c'è anche un repo pubblico solo per la CI, `Sacrifar/pathfinder-2e-app-ita-ci` (minuti gratuiti): `bash scripts/ci-pubblica.sh <ref>` vi manda l'albero del ramo senza storia e senza `reference/`, e il push su `ci/<nome>` avvia la CI completa (suite, isolati, audit, build). Con `ATTENDI=1`, lanciato in background, il comando finisce con l'esito del run (verde o rosso): è il segnale da aspettare, perché un run verde non manda altre notifiche. Mai due comandi pesanti contemporanei sul PC. **Eccezione (approvata dall'utente il 2026-11-23):** `npm run test:guardie` (circa 3,5-5 minuti, `maxForks=2`, rigenera i dati) è leggero e i delegati lo lanciano in locale prima di aprire la PR, mai insieme ad altri comandi pesanti ([DELEGA.md](DELEGA.md), «Prima di aprire la PR»).

## Deployment & Hosting ([firebase.json](../firebase.json))

- **Platform**: Firebase Hosting on project `pathfinder2e-ita`.
- **Live URLs**: [https://pathfinder2e-ita.web.app](https://pathfinder2e-ita.web.app) / [https://pathfinder2e-ita.firebaseapp.com](https://pathfinder2e-ita.firebaseapp.com).
- **Configuration**:
  - [.firebaserc](../.firebaserc): project default `pathfinder2e-ita`.
  - [firebase.json](../firebase.json): static root `dist`, SPA rewrite (`**` -> `/index.html`), PWA cache headers (no-cache for `sw.js` and `manifest.webmanifest`, immutable 1-year cache for `/assets/**`), and [firestore.rules](../firestore.rules).
