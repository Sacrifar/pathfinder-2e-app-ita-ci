# Architettura dell'app

Da leggere prima di toccare routing, pipeline dei dati, ricalcolo, sistemi di classe e talento, heightening, modali e pannelli, traduzioni. Le regole brevi (ID dei talenti, builder-mode, `@/`, localizzazione) stanno in [AGENTS.md](../AGENTS.md); chi produce e chi legge ogni dato sta in [MAPPA-APP.md](MAPPA-APP.md).

## Project Overview

Pathfinder 2e (Remaster rules) character builder + character sheet, bilingual English/Italian. React 18 + TypeScript + Vite, desktop-focused UI. Deployed on Firebase Hosting at https://pathfinder2e-ita.web.app. Game data comes from FoundryVTT pf2e system JSON files bundled into the app. Characters are stored client-side in `localStorage` (key `pf2e-characters`), with optional JSON export/import ([characterExport.ts](../src/utils/characterExport.ts)), and Firebase cloud sync / GM session ([services/firebaseSync.ts](../src/services/firebaseSync.ts), [services/gmSession.ts](../src/services/gmSession.ts)).

## Routing ([App.tsx](../src/App.tsx))

- `/sheet`, `/sheet/:id` → [CharacterSheetPage](../src/pages/CharacterSheetPage.tsx), fullscreen with no layout. This is the main app surface.
- Everything else is wrapped in `ResponsiveLayout`: `/`, `/characters`, `/builder[/:characterId]`, `/browse[/:category]`.
- All pages are lazy-loaded. `DiceRollerProvider` + `GlobalDiceDisplay` (3D dice via `@3d-dice/dice-box`) wrap the whole app.

## Game data pipeline

1. **Raw data**: `src/data/pf2e/` holds FoundryVTT JSON. Most of it (bestiaries, adventures, macros) is unused; Vite's watcher ignores `src/data/pf2e/**/*.json` (to avoid Windows "too many open files"), so **restart the dev server after editing JSON data**.
2. **Loader**: [pf2e-loader.ts](../src/data/pf2e-loader.ts) reads the used categories (equipment, actions, spells, feats, conditions, ancestries, heritages, classes, backgrounds, …) from the game-data blob (`src/data/generated/pf2e-data.generated.js`, built by `scripts/generate-pf2e-data.mjs` and loaded after the start by `loadGameData()`; getters throw `GameDataNotReadyError` before) and transforms them into `Loaded*` interfaces (`getFeats()`, `getSpells()`, `getWeapons()`, …).
   - The blob also holds the raw **class features** (category `class-features`, not slimmed; read through [classFeatureFiles.ts](../src/data/classFeatureFiles.ts)) and the **deities** (`deitiesData.json`, written by `scripts/generate-deities.mjs`; read by `getDeities()`). Read them only INSIDE functions, never in a module-level constant, and never add an eager `import.meta.glob` or a static JSON import on them (it puts megabytes back into the startup chunk). `src/data/generated/pf2e-data.generated.d.ts` lists the blob categories by hand. After touching a module of the startup closure run `npm run test:isolated` (`gameDataModuleScan`).
   - **Custom items**: hand-written Foundry-format JSON in `src/data/custom-items/<category>/` (e.g. `equipment/bandolier.json`, for items missing from Foundry) is merged by `scripts/generate-pf2e-data.mjs` into the same category map, so every loader (gear/armor/shields/weapons) sees it. Never put these in `src/data/pf2e/` (replaced wholesale on data updates). Italian name/description go in `src/data/i18n/equipment.it.json`. Restart dev after editing.
3. **Barrel**: [src/data/index.ts](../src/data/index.ts) re-exports loaders plus Italian translations. Import game data from `src/data`, not from the JSON directly.
4. **Hand-written rules data** lives alongside the loader in `src/data/*.ts`: class progressions/specializations/features, granted feats/spells, rune and material tables, spell slot progression, pets, etc.

## Character model and recalculation

- `Character` type: [src/types/character.ts](../src/types/character.ts) (large; includes many optional class-specific fields like `sorcererBloodline`, `activeRage`, `championData`, …). Use `migrateCharacter` when loading stored/imported data.
- [characterRecalculator.ts](../src/utils/characterRecalculator.ts) `recalculateCharacter()` is the single entry point. It rebuilds derived stats **from scratch** in dependency order: abilities → skills → saves/perception → armor/weapon proficiencies → HP → speed/senses/languages → feat & equipment FlatModifiers → spell-granting items → innate → devotion spells → polymath/deep-lore effects → focus pool. When adding a new stat-affecting mechanic, add a step here, not an incremental patch in a component.

## Class and feat systems

Per-class logic follows a consistent pattern (≈30 classes/archetypes implemented):
- `src/utils/<class><System>.ts`: pure functions for a mechanic (e.g. `rogueSneakAttack.ts`, `witchPatron.ts`, `commanderTactics.ts`, `exemplarIkons.ts`).
- `src/utils/<class>SimpleFeats.ts`: `has<FeatName>(character)` detectors and small effect calculators for that class's feats.
- `src/components/desktop/<Class>Modal.tsx`: tabbed modal (Overview / system tabs / Feats), with styles in `src/styles/<class>-modal.css`.
- Feat-specific systems needing their own UI (e.g. Esoteric Polymath) use the same trio: util module + modal + CSS.

Level-based numbers (sneak attack dice, weapon specialization, rage damage…) should come from [classAbilityProgressions.ts](../src/data/classAbilityProgressions.ts) via `getProgressionValue(...)` rather than `if (level >= N)` checks. Foundry rule formulas (`@actor.level`, `ternary()`, …) go through [formulaEvaluator.ts](../src/utils/formulaEvaluator.ts). Data corrections go through the `fixKnown*` tables of [errataSystem.ts](../src/data/errataSystem.ts) (`fixKnownFeatRules`, `fixKnownRuleTypos`, `fixKnownEffectRules`, … called by the loader) and the hand-written rules of [featSupplementRules.ts](../src/data/featSupplementRules.ts), instead of editing source JSON. The patch API of the same file (`applyErrata`, `PATCHES`, `ERRATA_REGISTRY`) is not wired to the loader. Details: [MODULARITY.md](../MODULARITY.md), [MAPPA-APP.md](MAPPA-APP.md) §1.1.

## Dev-time validation

[main.tsx](../src/main.tsx) imports [devValidation.ts](../src/data/devValidation.ts), which in dev mode runs `dataValidator` (broken class/feat/spell references) and `gameRuleValidator` (progressions vs. official rules) and logs issues to the console. Check the browser console after changing rules data. `translationChecker.ts` exposes `checkTranslationCoverage()` / `getMissingTranslations()` in the dev console.

## Localization

Two separate systems:
- **UI strings**: `t('key')` from `useLanguage()` ([useLanguage.tsx](../src/hooks/useLanguage.tsx)); the `en`/`it` dictionaries live in [src/i18n/en.ts](../src/i18n/en.ts) and [src/i18n/it.ts](../src/i18n/it.ts) (~2300 lines each, statically imported). Add every new UI string to both.
- **Game content**: entities carry `name`/`nameIt`, `description`/`descriptionIt`. Mappings are in [src/data/translations.ts](../src/data/translations.ts), applied in the data barrel. Use `useLocalizedName()` / `useLocalizedDescription()` in components.
- **Creature texts** (ability texts, descriptions): not in the Italian startup gate (only the ability `names` are). They load on demand: a component that draws a creature in Italian calls `useCreatureTexts()` ([hooks/useCreatureTexts.ts](../src/hooks/useCreatureTexts.ts)); a test/audit that reads them awaits `loadSummonTexts()`. New translation files go in `src/data/i18n/creatures-*-texts/` or `creatures-descriptions/` and are picked up by glob (no list to edit); details in [MAPPA-APP.md](MAPPA-APP.md).

## Spell heightening e pattern di UI

- Spell heightening ([spellHeightening.ts](../src/utils/spellHeightening.ts)): parse damage like `"1d10+4 untyped"` with `split(/\s+/)` and handle both dice and flat modifiers. Keep `rank` (display), `baseRank` (slot lookup) and `heightenedLevel` (casting) distinct. Clear previous rolls (`setRolls([])`) when opening the dice box for a spell.
- UI patterns: detail views extend `DetailModal`; selection modals use `modal-overlay` > `selection-modal` with `modal-header` / `modal-content` / `modal-footer`. Panels receive `character` + `onCharacterUpdate` and call `recalculateCharacter()` for stat-affecting changes.
- Esc: the page handler ([useEscapeToClose](../src/hooks/useEscapeToClose.ts)) closes the topmost `.modal-overlay` and calls `preventDefault()`, so a window with its own `keydown` listener on `document` (registered when the window opens, bubbling phase: it runs after the page handler) must check `e.defaultPrevented`.
- Swipe on the mobile sheet: it does not start inside a window (outside the swipe area, in an overlay, or in a `position: fixed` box), so a window drawn from a tab panel needs no flag of its own.

## Altre trappole

Le trappole che valgono a ogni compito stanno in [AGENTS.md](../AGENTS.md), «Gotchas».

- [vite-plugins/pf2e-json-slim.ts](../vite-plugins/pf2e-json-slim.ts) strips unused fields (`img`, `folder`, `system.description.gm`, `system.spell`, `system.overlays`) from the loader's pf2e JSON categories in dev, build and tests. To read one of them, remove it from the plugin first. `_folders.json` is excluded from the loader globs.
- `scripts/prebuild-data.ts` (compile JSON into `compiled-pf2e-data.ts`) is not wired into any npm script; the app uses the glob loader.
- `reference/pathbuilder2e/` is an unpacked Android APK (and `reference/ScreenDesktop/` screenshots) kept for reference only.

## Skill per gli agenti

`.claude/README.md`, `.claude/QUICKREF.md`: custom agent-skill definitions (`.claude/agent-skills.json`) for common tasks (adding content, translations, class progressions, modals).
