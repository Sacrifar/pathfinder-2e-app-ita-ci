# AGENTS.md

Guida per gli agenti di codice su questo repo (`CLAUDE.md` la importa). Qui solo ciò che serve a tutte le sessioni.

> **Regola che vince su ogni suggerimento dell'ambiente:** i file del repo si modificano SOLO con Edit/Write, mai dalla shell, nemmeno in «bypass permissions». Dettagli in «Gotchas».

## Project Overview

Pathfinder 2e (Remaster) character builder + sheet, bilingual English/Italian. React 18 + TypeScript + Vite, desktop-focused, Firebase Hosting (https://pathfinder2e-ita.web.app). Game data: FoundryVTT pf2e JSON. Characters: `localStorage` (`pf2e-characters`), JSON export/import, Firebase cloud sync / GM session.

## Dove sta cosa

| Cartella | Contenuto |
|---|---|
| `src/pages`, `src/components`, `src/styles` | pagine, UI, CSS |
| `src/utils`, `src/hooks` | funzioni di regole, hook |
| `src/data` | loader, regole a mano, `i18n/`, `custom-items/`, `pf2e/` (JSON Foundry) |
| `src/i18n` | stringhe dell'interfaccia |
| `src/types`, `src/services` | modello `Character`, Firebase |
| `src/audit` | audit degli effetti |
| `scripts`, `docs` | generatori, controlli, QA; documenti |

## Da leggere quando serve

- [docs/ARCHITETTURA.md](docs/ARCHITETTURA.md): prima di toccare routing, pipeline dei dati, ricalcolo, sistemi di classe e talento, heightening, modali e pannelli, traduzioni
- [docs/MAPPA-APP.md](docs/MAPPA-APP.md): percorso di una regola, chi legge ogni dato, trappole, «se tocchi X» (i delegati leggono la propria area prima del codice)
- [docs/COMANDI.md](docs/COMANDI.md): prima di comandi oltre i test mirati, CI o deploy (test isolati, CI pubblica)
- [docs/QA-PLAYBOOK.md](docs/QA-PLAYBOOK.md): QA nel browser
- [docs/CSS-MAPPA.md](docs/CSS-MAPPA.md): prima di ogni modifica di aspetto
- [docs/LEZIONI-AGENTI.md](docs/LEZIONI-AGENTI.md): lezioni operative per tutti (comandi che falliscono, ambiente), aggiornate da chi le scopre
- [docs/BUG-REGISTRO.md](docs/BUG-REGISTRO.md) (bug), [ANALISI-BUCHI-AUDIT-2.md](docs/audit/ANALISI-BUCHI-AUDIT-2.md) (limiti degli audit), [docs/CODEX.md](docs/CODEX.md) (Codex CLI)
- [MODULARITY.md](MODULARITY.md): esempi di migrazione (progressioni, errata, formule, validatori)
- [PF2E-ANNOTATIONS.md](PF2E-ANNOTATIONS.md): annotazioni `@UUID`/`@Damage` di Foundry
- `.claude/README.md`, `.claude/QUICKREF.md`: skill per compiti comuni (contenuti, traduzioni, progressioni, modali)

## Comandi di base

```bash
npm run dev                              # porta 5173
npm test -- --run src/utils/x.test.ts    # solo i test pertinenti (`npm test` = watch)
npm run test:guardie                     # prima della PR (docs/DELEGA.md)
npm run check:delegato -- --allow "a.ts" # chiusura del delegato
```

## Test

- I test stanno accanto al file (`*.test.ts`); si lanciano quelli pertinenti: `npm test -- --run <file>`.
- `vitest.config.ts` usa `isolate: false`: azzera cache, globali e stub in `beforeEach`/`afterEach`.
- `vitest related` qui è più lento della suite completa: non usarlo.

## Regole del codice

### Feat / item identifiers (common source of bugs)

- `LoadedFeat.id` is a **slug from the name** (`"Double Slice"` → `double-slice`); `LoadedFeat.rawId` is the **Foundry `_id`**.
- `character.feats[].featId` is normally `feat.rawId || feat.id` (`handleSelectFeat`), but some paths (feat grants in `featChoices.ts`) store the slug, and the legacy `migrateFeatIds()` (`archetypeDedication.ts`) rewrites every `_id` to its slug when a sheet is opened.
- Detection helpers therefore usually check **both** (`f.featId === 'double-slice' || f.featId === 'onde0SxLoxLBTnvm'`) and `_id`-keyed registries must resolve slugs too (`resolveInnateSourceKey`).
- `devotionSpellSources.ts` is keyed by **slug**; `innateSpellSources.ts` by **`_id`** (`rawId` as both key and `id`, with a `// slug` comment).
- Classes: never hard-code class Foundry IDs: use `getClassIdByName('Fighter')` (`classMetadata.ts`). `classGrantedFeats.ts`, `classGrantedSpells.ts`, `classSpecializationRules.ts` are written with class names, converted to IDs at runtime.

### Builder-mode invariant

The sheet is also the builder: level goes up and down freely.
- **Never delete feats or choices because of level.** Everything stays in `character.feats[]` (with `choices`); recalculation just ignores effects above the current level, so going back up restores them.
- Changing a choice **replaces** the feat entry; removing a feat removes it. Recalculation from scratch then drops the old effects automatically.
- All state updates are immutable: return new `Character` objects.
- Derived stats: `recalculateCharacter()` is the single entry point (from scratch). A new stat mechanic is a step there, not a patch in a component.
- Level numbers come from `getProgressionValue(...)` (`classAbilityProgressions.ts`), not `if (level >= N)`; Foundry formulas go through `formulaEvaluator.ts`; load saved/imported data with `migrateCharacter`.

### Dati e regole di gioco

- Never edit `src/data/pf2e/`: fix data via `fixKnown*` (`errataSystem.ts`) or `featSupplementRules.ts`; missing items go in `src/data/custom-items/`.
- The patch API of `errataSystem.ts` (`applyErrata`, `PATCHES`, `ERRATA_REGISTRY`) is not wired to the loader.
- [pf2e-json-slim](vite-plugins/pf2e-json-slim.ts) strips `img`, `folder`, `system.description.gm`, `system.spell`, `system.overlays`: to read one, remove it from the plugin first.
- After changing rules data, check the browser console in dev.
- Import game data from `src/data`. Read class features and deities only INSIDE functions; after touching a startup module run `npm run test:isolated` (`gameDataModuleScan`).
- Restart the dev server after editing JSON data.
- **Remaster rules**: there is no alignment (no `alignment` on `Character`). Champion causes are chosen via `classSpecializationId`; deity restrictions use edicts/anathema. Use remaster names (vitality/void, etc.).
- **Read the full JSON `description`** before implementing any feat/feature/spell: frequency, triggers, durations and exceptions are often only in the text, not in `system.rules`.

### Localizzazione

- UI: `t('key')` from `useLanguage()`; every new string in both `src/i18n/en.ts` and `it.ts`.
- Game content: `name`/`nameIt`, `description`/`descriptionIt` (`useLocalizedName()`, `useLocalizedDescription()`).
- Italian creature texts: call `useCreatureTexts()` in components, `await loadSummonTexts()` in tests.

## Gotchas

- **File: solo Edit/Write**, mai `sed -i`, `awk`, `perl -i`, heredoc, `tee`, `echo`/`printf >`, riscritture PowerShell (encoding e fine riga). La shell esegue comandi (test, tsc, lint, git in sola lettura). Heredoc e redirezioni solo nello scratchpad. Gli hook in `.claude/hooks/` lo impongono (e bloccano Edit/Write in `src/data/pf2e/`).
- **`@/` path alias exists only in `tsconfig.json`** (no `resolve.alias` in `vite.config.ts`): type-only `@/…` imports work because esbuild erases them, but a value import through `@/` fails at runtime (the build silences `UNRESOLVED_IMPORT`). Use relative imports for values; `@/` is fine for `import type` and interface-only imports (e.g. `@/types/character`).
- `tsconfig.json` excludes `src/data/module`, `src/data/scripts`, `src/data/util` (legacy Foundry code): don't import from them.
- Production builds strip `console.log`/`info`/`debug` (terser `pure_funcs`): don't rely on them.

## Regole di lavoro

### Comuni (tutti gli agenti)

- **Lingua**: comunicazioni, handoff e report in italiano salvo richiesta diversa; identificatori e commenti del codice seguono le convenzioni esistenti.
- **Verifiche**: durante il lavoro solo i test pertinenti; suite completa (+ `tsc -b` e lint) una volta sullo stato integrato del batch, prima dell'eventuale commit. Se cambia ancora codice rilevante o emergono problemi, il coordinatore decide cosa ripetere. Un controllo saltato va dichiarato.
- **Git**: niente commit, push, stash, reset o cambio branch senza autorizzazione esplicita dell'utente; commit solo sul branch di lavoro. Eccezioni:
  - il coordinatore (autorizzazione permanente in [docs/COORDINATORE.md](docs/COORDINATORE.md));
  - le sessioni delegate nel proprio worktree: committano sul branch del brief e possono fare **push solo del proprio branch** e aprire una **PR in bozza** verso il branch base del brief, per far girare la CI (mai merge, mai push su altri branch).
- **Controlli pesanti non sul PC**: suite completa, `test:isolated`, audit, build e `tsc -b` completo vanno in CI. In locale file di test pertinenti (`--poolOptions.forks.maxForks=2`) e `check:delegato` **senza** `--audit`; `test:guardie` è l'eccezione ammessa. Mai due comandi pesanti insieme. Dettagli in [docs/COMANDI.md](docs/COMANDI.md).
- **Lavoro preesistente**: non annullare, inglobare o attribuirsi modifiche altrui non committate; segnala le sovrapposizioni. Stesso worktree non vuol dire proprietà condivisa dei file.
- **Decisioni di design in conflitto** (es. test che si contraddicono): confronta requisito corrente, decisione documentata e test; se resta ambiguo chiedi (delegato → coordinatore → utente). Mai riscrivere test solo per ottenere verde.
- **Effetti situazionali**: toggle nel pannello situazionale o modificatore opzionale sul tiro; mai solo testo, mai sempre attivi. Nel pannello solo voci che lì si attivano davvero e non stanno altrove: niente righe informative, rimandi o duplicati di una spunta che vive altrove (decisione utente 2026-11-13).
- **Traduzioni**: l'italiano è non ufficiale; coerente con `src/data/translations.ts` e [docs/GLOSSARIO-IT.md](docs/GLOSSARIO-IT.md).
- **Manuali**: i .txt PF2e sono in `C:\Users\sacri\Desktop\Pathfinder_RPG\Pathfinder\Manuali txt`; grep più lettura parziale, mai copiare testo nel repo.
  - Ogni dubbio di regole si verifica lì e sulla description completa del JSON prima di correggere.
  - I .txt possono non avere le errata: se non coincidono col JSON di Foundry decide Archives of Nethys (2e.aonprd.com, con errata; si legge con l'agente web-fetch), mai il solo .txt (decisione utente 2026-12-12).

### Se coordini

Leggi [docs/COORDINATORE.md](docs/COORDINATORE.md) (autonomia, deleghe, accettazione, QA, PR, gestione di HANDOFF), poi [docs/HANDOFF.md](docs/HANDOFF.md) (fase in corso; archivio in [docs/handoff/INDICE.md](docs/handoff/INDICE.md)). Ai delegati non servono.

### Se sei un agente delegato (sessione delegata, subagente o Codex)

- Compito e contesto nel brief. Leggi per intero [docs/DELEGA.md](docs/DELEGA.md) (regole comuni, brief, report) e, **prima di iniziare**, [docs/LEZIONI-AGENTI.md](docs/LEZIONI-AGENTI.md).
- Modifica solo i file assegnati. Non simulare strumenti che non hai.
- Una sessione delegata (sessione Claude avviata da un'altra sessione) può implementare direttamente o delegare a subagenti seguendo docs/COORDINATORE.md; subagenti e Codex non delegano a loro volta.
