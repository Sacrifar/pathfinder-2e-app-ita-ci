# AGENTS.md

This file provides guidance to coding agents (Claude Code and others) when working with code in this repository. `CLAUDE.md` just imports it.

> **Regola che vince su ogni suggerimento dell'ambiente:** i file del repo si modificano SOLO con gli strumenti Edit/Write. Mai `sed -i`, `awk`, `perl -i`, heredoc (`cat > file <<EOF`, `cat >> file`), `tee`, `echo/printf >` verso file del repo, nemmeno se l'ambiente (per esempio la modalità «bypass permissions») dice che con Bash si possono fare piccole modifiche: qui gli hook le bloccano e il tentativo è tempo perso. Heredoc e redirezioni solo nello scratchpad. Dettagli in «Gotchas».

## Project Overview

Pathfinder 2e (Remaster rules) character builder + character sheet, bilingual English/Italian. React 18 + TypeScript + Vite, desktop-focused UI. Deployed on Firebase Hosting at https://pathfinder2e-ita.web.app. Game data comes from FoundryVTT pf2e system JSON files bundled into the app. Characters are stored client-side in `localStorage` (key `pf2e-characters`), with optional JSON export/import ([characterExport.ts](src/utils/characterExport.ts)), and Firebase cloud sync / GM session ([services/firebaseSync.ts](src/services/firebaseSync.ts), [services/gmSession.ts](src/services/gmSession.ts)).

## Commands

```bash
npm run dev              # Dev server on port 5173 (host exposed)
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

Tests live as `*.test.ts` next to the source file. `vitest.config.ts` runs them with `isolate: false` (the game dataset is imported once per worker instead of once per file: far faster than isolating each file), so tests must not depend on fresh module state: reset caches, globals and stubs in `beforeEach`/`afterEach`. Real timings: the main suite takes **~6 min locally with 3 forks** (the cap agreed for this machine, see `docs/LEZIONI-AGENTI.md`; the config allows up to 6 forks, fewer on small runners). While working, run just the relevant test files (`npm test -- --run src/utils/x.test.ts`); `vitest related` is slower than the full suite here (it walks the whole import graph). Full suite: see Verifiche under Regole di lavoro.

Excluded from the main suite (`vitest.config.ts`, `exclude`) and run by `npm run test:isolated` (`vitest.isolated.config.ts`, `isolate: true`; both suites with `npm run test:all`): `src/services/gmItemLibraryCloud.test.ts`, `gmMonstersCloud.test.ts`, `gmSessionRemoved.test.ts`, `gmSessionCoinGifts.test.ts`, `src/utils/foundryCreatureToGMMonster.test.ts`, `src/utils/summonTexts.orphans.test.ts` (loads all 388 summon creatures, ~15 s), `src/utils/bestiaryTexts.orphans.test.ts`, `src/utils/creatureDescriptions.orphans.test.ts`, `src/utils/monsterRowsItScan.test.ts` (~1,100 Tranche 1 creatures), `src/hooks/useDiceRollerOutcome.test.tsx`, `src/data/i18n/index.test.ts`, `src/data/gameDataStore.loader.test.ts`, `src/App.gameDataGate.test.tsx`, `src/gameDataModuleScan.test.ts`. `src/audit/**` is also excluded: it has its own config (`npm run audit:effects`).

## Architecture

### Routing ([App.tsx](src/App.tsx))

- `/sheet`, `/sheet/:id` → [CharacterSheetPage](src/pages/CharacterSheetPage.tsx), fullscreen with no layout. This is the main app surface.
- Everything else is wrapped in `ResponsiveLayout`: `/`, `/characters`, `/builder[/:characterId]`, `/browse[/:category]`.
- All pages are lazy-loaded. `DiceRollerProvider` + `GlobalDiceDisplay` (3D dice via `@3d-dice/dice-box`) wrap the whole app.

### Game data pipeline

1. **Raw data**: `src/data/pf2e/` holds FoundryVTT JSON. Most of it (bestiaries, adventures, macros) is unused; Vite's watcher ignores `src/data/pf2e/**/*.json` (to avoid Windows "too many open files"), so **restart the dev server after editing JSON data**.
2. **Loader**: [pf2e-loader.ts](src/data/pf2e-loader.ts) reads the used categories (equipment, actions, spells, feats, conditions, ancestries, heritages, classes, backgrounds, …) from the game-data blob (`src/data/generated/pf2e-data.generated.js`, built by `scripts/generate-pf2e-data.mjs` and loaded after the start by `loadGameData()`; getters throw `GameDataNotReadyError` before) and transforms them into `Loaded*` interfaces (`getFeats()`, `getSpells()`, `getWeapons()`, …).
   - The blob also holds the raw **class features** (category `class-features`, not slimmed; read through [classFeatureFiles.ts](src/data/classFeatureFiles.ts)) and the **deities** (`deitiesData.json`, written by `scripts/generate-deities.mjs`; read by `getDeities()`). Read them only INSIDE functions, never in a module-level constant, and never add an eager `import.meta.glob` or a static JSON import on them (it puts megabytes back into the startup chunk). `src/data/generated/pf2e-data.generated.d.ts` lists the blob categories by hand. After touching a module of the startup closure run `npm run test:isolated` (`gameDataModuleScan`).
   - **Custom items**: hand-written Foundry-format JSON in `src/data/custom-items/<category>/` (e.g. `equipment/bandolier.json`, for items missing from Foundry) is merged by `scripts/generate-pf2e-data.mjs` into the same category map, so every loader (gear/armor/shields/weapons) sees it. Never put these in `src/data/pf2e/` (replaced wholesale on data updates). Italian name/description go in `src/data/i18n/equipment.it.json`. Restart dev after editing.
3. **Barrel**: [src/data/index.ts](src/data/index.ts) re-exports loaders plus Italian translations. Import game data from `src/data`, not from the JSON directly.
4. **Hand-written rules data** lives alongside the loader in `src/data/*.ts`: class progressions/specializations/features, granted feats/spells, rune and material tables, spell slot progression, pets, etc.

### Feat / item identifiers (common source of bugs)

- `LoadedFeat.id` is a **slug generated from the name** (`"Double Slice"` → `double-slice`). `LoadedFeat.rawId` is the **Foundry `_id`**.
- `character.feats[].featId` is normally set to `feat.rawId || feat.id` (see `handleSelectFeat` in CharacterSheetPage), but some code paths (e.g. feat grants in [featChoices.ts](src/utils/featChoices.ts)) store the slug, and the legacy `migrateFeatIds()` ([archetypeDedication.ts](src/utils/archetypeDedication.ts)) rewrites every `_id` to its slug when a sheet is opened, so `_id`-keyed registries must resolve slugs too (see `resolveInnateSourceKey`). Detection helpers therefore usually check **both**: `f.featId === 'double-slice' || f.featId === 'onde0SxLoxLBTnvm'`.
- Registry conventions differ:
  - [devotionSpellSources.ts](src/data/devotionSpellSources.ts) is keyed by **slug**.
  - [innateSpellSources.ts](src/data/innateSpellSources.ts) is keyed by **Foundry `_id`** (`rawId`). Use the `_id` as both key and `id`, with a `// slug` comment.
- Classes: never hard-code class Foundry IDs. Use `getClassIdByName('Fighter')` from [classMetadata.ts](src/data/classMetadata.ts). Files like `classGrantedFeats.ts` / `classGrantedSpells.ts` / `classSpecializationRules.ts` are written with class names and converted to IDs at runtime.

### Character model and recalculation

- `Character` type: [src/types/character.ts](src/types/character.ts) (large; includes many optional class-specific fields like `sorcererBloodline`, `activeRage`, `championData`, …). Use `migrateCharacter` when loading stored/imported data.
- [characterRecalculator.ts](src/utils/characterRecalculator.ts) `recalculateCharacter()` is the single entry point. It rebuilds derived stats **from scratch** in dependency order: abilities → skills → saves/perception → armor/weapon proficiencies → HP → speed/senses/languages → feat & equipment FlatModifiers → spell-granting items → innate → devotion spells → polymath/deep-lore effects → focus pool. When adding a new stat-affecting mechanic, add a step here, not an incremental patch in a component.

### Builder-mode invariant

The sheet is also the builder: level can go up and down freely.
- **Never delete feats or choices because of level.** Everything stays in `character.feats[]` (with `choices`); recalculation just ignores effects above the current level, so going back up restores them.
- Changing a choice **replaces** the feat entry; removing a feat removes it. Recalculation from scratch then drops the old effects automatically.
- All state updates are immutable: return new `Character` objects.

### Class and feat systems

Per-class logic follows a consistent pattern (≈30 classes/archetypes implemented):
- `src/utils/<class><System>.ts`: pure functions for a mechanic (e.g. `rogueSneakAttack.ts`, `witchPatron.ts`, `commanderTactics.ts`, `exemplarIkons.ts`).
- `src/utils/<class>SimpleFeats.ts`: `has<FeatName>(character)` detectors and small effect calculators for that class's feats.
- `src/components/desktop/<Class>Modal.tsx`: tabbed modal (Overview / system tabs / Feats), with styles in `src/styles/<class>-modal.css`.
- Feat-specific systems needing their own UI (e.g. Esoteric Polymath) use the same trio: util module + modal + CSS.

Level-based numbers (sneak attack dice, weapon specialization, rage damage…) should come from [classAbilityProgressions.ts](src/data/classAbilityProgressions.ts) via `getProgressionValue(...)` rather than `if (level >= N)` checks. Foundry rule formulas (`@actor.level`, `ternary()`, …) go through [formulaEvaluator.ts](src/utils/formulaEvaluator.ts). Data corrections go through the `fixKnown*` tables of [errataSystem.ts](src/data/errataSystem.ts) (`fixKnownFeatRules`, `fixKnownRuleTypos`, `fixKnownEffectRules`, … called by the loader) and the hand-written rules of [featSupplementRules.ts](src/data/featSupplementRules.ts), instead of editing source JSON. The patch API of the same file (`applyErrata`, `PATCHES`, `ERRATA_REGISTRY`) is not wired to the loader. Details: [MODULARITY.md](MODULARITY.md), [docs/MAPPA-APP.md](docs/MAPPA-APP.md) §1.1.

### Dev-time validation

[main.tsx](src/main.tsx) imports [devValidation.ts](src/data/devValidation.ts), which in dev mode runs `dataValidator` (broken class/feat/spell references) and `gameRuleValidator` (progressions vs. official rules) and logs issues to the console. Check the browser console after changing rules data. `translationChecker.ts` exposes `checkTranslationCoverage()` / `getMissingTranslations()` in the dev console.

### Localization

Two separate systems:
- **UI strings**: `t('key')` from `useLanguage()` ([useLanguage.tsx](src/hooks/useLanguage.tsx)); the `en`/`it` dictionaries live in [src/i18n/en.ts](src/i18n/en.ts) and [src/i18n/it.ts](src/i18n/it.ts) (~2300 lines each, statically imported). Add every new UI string to both.
- **Game content**: entities carry `name`/`nameIt`, `description`/`descriptionIt`. Mappings are in [src/data/translations.ts](src/data/translations.ts), applied in the data barrel. Use `useLocalizedName()` / `useLocalizedDescription()` in components.
- **Creature texts** (ability texts, descriptions): not in the Italian startup gate (only the ability `names` are). They load on demand: a component that draws a creature in Italian calls `useCreatureTexts()` ([hooks/useCreatureTexts.ts](src/hooks/useCreatureTexts.ts)); a test/audit that reads them awaits `loadSummonTexts()`. New translation files go in `src/data/i18n/creatures-*-texts/` or `creatures-descriptions/` and are picked up by glob (no list to edit); details in [docs/MAPPA-APP.md](docs/MAPPA-APP.md).

### Deployment & Hosting ([firebase.json](firebase.json))

- **Platform**: Firebase Hosting on project `pathfinder2e-ita`.
- **Live URLs**: [https://pathfinder2e-ita.web.app](https://pathfinder2e-ita.web.app) / [https://pathfinder2e-ita.firebaseapp.com](https://pathfinder2e-ita.firebaseapp.com).
- **Configuration**:
  - [.firebaserc](.firebaserc): project default `pathfinder2e-ita`.
  - [firebase.json](firebase.json): static root `dist`, SPA rewrite (`**` -> `/index.html`), PWA cache headers (no-cache for `sw.js` and `manifest.webmanifest`, immutable 1-year cache for `/assets/**`), and [firestore.rules](firestore.rules).

## Rules and conventions

- **Remaster rules**: there is no alignment (no `alignment` on `Character`). Champion causes are chosen via `classSpecializationId`; deity restrictions use edicts/anathema. Use remaster names (vitality/void, etc.).
- **Read the full JSON `description`** before implementing any feat/feature/spell. Frequency, triggers, durations and exceptions are often only in the text, not in `system.rules`.
- Spell heightening ([spellHeightening.ts](src/utils/spellHeightening.ts)): parse damage like `"1d10+4 untyped"` with `split(/\s+/)` and handle both dice and flat modifiers. Keep `rank` (display), `baseRank` (slot lookup) and `heightenedLevel` (casting) distinct. Clear previous rolls (`setRolls([])`) when opening the dice box for a spell.
- UI patterns: detail views extend `DetailModal`; selection modals use `modal-overlay` > `selection-modal` with `modal-header` / `modal-content` / `modal-footer`. Panels receive `character` + `onCharacterUpdate` and call `recalculateCharacter()` for stat-affecting changes.

## Gotchas

- **`@/` path alias exists only in `tsconfig.json`; `vite.config.ts` defines no `resolve.alias`.** Type-only `@/…` imports work because esbuild erases them, but a value import through `@/` will fail to resolve at runtime (and the build config silences `UNRESOLVED_IMPORT` warnings). Use relative imports for values; `@/` is fine for `import type` and interface-only imports (e.g. `@/types/character`).
- `tsconfig.json` excludes `src/data/module`, `src/data/scripts` and `src/data/util` (legacy Foundry code). Don't import from them. `reference/pathbuilder2e/` is an unpacked Android APK (and `reference/ScreenDesktop/` screenshots) kept for reference only.
- Production builds strip `console.log`/`info`/`debug` (terser `pure_funcs`), so don't rely on them for behavior.
- [vite-plugins/pf2e-json-slim.ts](vite-plugins/pf2e-json-slim.ts) strips unused fields (`img`, `folder`, `system.description.gm`, `system.spell`, `system.overlays`) from the loader's pf2e JSON categories in dev, build and tests. To read one of them, remove it from the plugin first. `_folders.json` is excluded from the loader globs.
- `scripts/prebuild-data.ts` (compile JSON into `compiled-pf2e-data.ts`) is not wired into any npm script; the app uses the glob loader.
- **Modifiche ai file: solo con lo strumento di edit dell'agente (Edit/Write), mai con `sed`, `awk`, `perl -i` o riscritture via PowerShell.** Su questa macchina (Windows, Git Bash) l'escaping di `sed` fallisce spesso e brucia tentativi; le riscritture da shell rischiano anche encoding e fine riga. La shell serve per eseguire comandi (test, tsc, lint, git in sola lettura), non per editare. Gli hook in `.claude/hooks/` lo impongono: uno blocca `sed -i`/`perl -i`/`awk -i inplace` e le redirezioni di scrittura (`>`, `>>`, `tee`, anche `printf`/`echo >>`) verso file del repo (B6; lo scratchpad/TEMP è libero), l'altro blocca Edit/Write dentro `src/data/pf2e/` (correzioni ai dati: errata).

## Regole di lavoro

### Comuni (tutti gli agenti)
- **Lingua**: comunicazioni, handoff e report in italiano salvo richiesta diversa; identificatori e commenti del codice seguono le convenzioni esistenti.
- **Verifiche**: durante il lavoro solo i test pertinenti; suite completa (+ `tsc -b` e lint) una volta sullo stato integrato del batch, prima dell'eventuale commit. Se cambia ancora codice rilevante o emergono problemi, il coordinatore stabilisce quali controlli ripetere. Un controllo saltato va dichiarato.
- **Git**: niente commit, push, stash, reset o cambio branch senza autorizzazione esplicita dell'utente; commit solo sul branch di lavoro. Eccezioni: il coordinatore (autorizzazione permanente in [docs/COORDINATORE.md](docs/COORDINATORE.md)) e le sessioni delegate nel proprio worktree, che committano sul branch indicato dal brief e possono fare **push solo del proprio branch** e aprire una **PR in bozza** verso il branch base del brief, per far girare la CI (mai merge, mai push su altri branch).
- **Controlli pesanti in CI, non sul PC** (decisione utente 2026-11-21, dopo un blocco del PC): suite completa, `test:isolated`, audit degli effetti, build e `tsc -b` completo girano nella CI di GitHub sulla PR in bozza. In locale solo i singoli file di test pertinenti (`--poolOptions.forks.maxForks=2`) e `check:delegato` **senza** `--audit`; la chiusura del delegato è «PR in bozza aperta» (link nel report). Dal 2026-11-22 la CI parte solo a mano (`workflow_dispatch`, minuti di Actions esauriti): la lancia il coordinatore una volta per PR prima del merge, e finché è bloccata fa lui i controlli completi sul PC, uno alla volta. Dal 2026-12-12 c'è anche un repo pubblico solo per la CI, `Sacrifar/pathfinder-2e-app-ita-ci` (minuti gratuiti): `bash scripts/ci-pubblica.sh <ref>` vi manda l'albero del ramo senza storia e senza `reference/`, e il push su `ci/<nome>` avvia la CI completa (suite, isolati, audit, build). Con `ATTENDI=1`, lanciato in background, il comando finisce con l'esito del run (verde o rosso): è il segnale da aspettare, perché un run verde non manda altre notifiche. Mai due comandi pesanti contemporanei sul PC. **Eccezione (approvata dall'utente il 2026-11-23):** `npm run test:guardie` (circa 3,5-5 minuti, `maxForks=2`, rigenera i dati) è leggero e i delegati lo lanciano in locale prima di aprire la PR, mai insieme ad altri comandi pesanti (docs/DELEGA.md, «Prima di aprire la PR»).
- **Lavoro preesistente**: non annullare, inglobare o attribuirsi modifiche altrui non committate; segnalare le sovrapposizioni. Stesso worktree non vuol dire proprietà condivisa dei file.
- **Decisioni di design in conflitto** (es. test che si contraddicono): confrontare requisito corrente, decisione documentata e test; se resta ambiguo chiedere (delegato → coordinatore → utente). Mai riscrivere test solo per ottenere verde.
- **Effetti situazionali**: attivabili (toggle nel pannello situazionale) o modificatori opzionali sul tiro; mai solo testo e mai sempre attivi. Nel pannello situazionale compaiono solo voci che lì si attivano davvero e che non stanno da nessun'altra parte: niente righe informative, rimandi o duplicati di una spunta che vive altrove (decisione utente 2026-11-13).
- **Traduzioni**: quelle italiane sono non ufficiali; coerenti con [translations.ts](src/data/translations.ts) e [docs/GLOSSARIO-IT.md](docs/GLOSSARIO-IT.md).
- **Manuali**: i .txt PF2e sono in `C:\Users\sacri\Desktop\Pathfinder_RPG\Pathfinder\Manuali txt`; grep più lettura parziale, mai copiare testo nel repo. Ogni dubbio di regole si verifica lì e sulla description completa del JSON prima di correggere. I .txt possono non avere le errata: se non coincidono col JSON di Foundry decide Archives of Nethys (2e.aonprd.com, che ha le errata; si legge con l'agente web-fetch), mai il solo .txt (decisione utente 2026-12-12).

### Se coordini
Leggi **[docs/COORDINATORE.md](docs/COORDINATORE.md)** (autonomia, deleghe, accettazione, QA, PR, gestione di HANDOFF) e poi **[docs/HANDOFF.md](docs/HANDOFF.md)** (stato della fase in corso). I delegati non hanno bisogno di nessuno dei due.

### Se sei un agente delegato (sessione delegata, subagente o Codex)
- Il compito e il contesto specifico stanno nel brief; le regole comuni dei delegati in [docs/DELEGA.md](docs/DELEGA.md). Non serve leggere HANDOFF né COORDINATORE.
- **Sessione delegata** (sessione Claude avviata da un'altra sessione): può implementare direttamente oppure delegare a subagenti seguendo [docs/COORDINATORE.md](docs/COORDINATORE.md). I subagenti e Codex non delegano a loro volta.
- Modifica solo i file assegnati; le letture delle dipendenze sono consentite entro i permessi dell'ambiente. Se serve scrivere fuori ambito, completa il lavoro indipendente e riporta percorso, motivo e dipendenza, senza toccare quel file.
- **Prima di iniziare leggi [docs/LEZIONI-AGENTI.md](docs/LEZIONI-AGENTI.md)** (lista breve, da leggere tutta: comandi che qui non funzionano, particolarità dell'ambiente) e fai grep prima di scrivere una lezione (dettagli in `docs/lezioni/`). Lezione nuova (assente dopo grep): UNA riga nel file per argomento giusto in `docs/lezioni/<argomento>.md` (mai nella lista breve) e nel report finale «Lezione nuova: <file> — <testo>». Lezione già scritta ma errore ripetuto: nessuna riga nuova; nel report «Candidato hook: <comando sbagliato> → <rimedio>». La lista breve la modifica solo il coordinatore.
- Non simulare strumenti che non hai.
- **Lista dei passi** (sessioni Claude): tienila aggiornata passo per passo (`update_plan`), anche se il brief non lo chiede; l'utente la usa per vedere a che punto sei.
- **Fine lavoro**: report al coordinatore e chiusura del turno; niente `clear_session` (il coordinatore archivia la sessione).
- **Report finale**: esito; file cambiati e comportamento; comandi eseguiti con risultato; cosa NON è verificato; righe «Da ricontrollare nel browser»; decisioni richieste.

## Other docs

- [docs/MAPPA-APP.md](docs/MAPPA-APP.md): indice dell'app per chi la modifica: percorso di una regola Foundry, aree con produttori e lettori di ogni dato, trappole già incontrate, «se tocchi X controlla anche Y» (i delegati leggono la sezione della propria area prima del codice)
- [MODULARITY.md](MODULARITY.md): progressions, errata, formula evaluator, validators (migration examples)
- [PF2E-ANNOTATIONS.md](PF2E-ANNOTATIONS.md) (Foundry `@UUID`/`@Damage` inline annotation parsing)
- `.claude/README.md`, `.claude/QUICKREF.md`: custom agent-skill definitions (`.claude/agent-skills.json`) for common tasks (adding content, translations, class progressions, modals)
- [docs/COORDINATORE.md](docs/COORDINATORE.md): regole della sessione che coordina
- [docs/DELEGA.md](docs/DELEGA.md): regole comuni dei delegati, dimensione dei compiti, modello di brief
- [docs/LEZIONI-AGENTI.md](docs/LEZIONI-AGENTI.md): lezioni operative condivise tra agenti (comandi che falliscono, ambiente), aggiornate da chi le scopre
- [docs/HANDOFF.md](docs/HANDOFF.md): stato operativo della fase in corso (non regole); archivio in `docs/handoff/` (indice: [docs/handoff/INDICE.md](docs/handoff/INDICE.md))
- [docs/BUG-REGISTRO.md](docs/BUG-REGISTRO.md): registro di tutti i bug emersi (fonte, area, classe di buco, stato, se un audit l'avrebbe visto)
- [docs/audit/ANALISI-BUCHI-AUDIT-2.md](docs/audit/ANALISI-BUCHI-AUDIT-2.md): perché gli audit non vedono certi bug, controlli K1-K15 e lotti L1-L10
- [docs/QA-PLAYBOOK.md](docs/QA-PLAYBOOK.md): kit e istruzioni per il QA nel browser con Playwright
- [docs/CSS-MAPPA.md](docs/CSS-MAPPA.md): quale file CSS governa ogni area, regole globali che vincono sulle altre, lista "Prima di toccare un CSS" (da leggere prima di ogni modifica di aspetto)
- [docs/CODEX.md](docs/CODEX.md): come invocare Codex CLI su questa macchina
