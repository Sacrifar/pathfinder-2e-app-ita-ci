# Controlli L8: build e tooling (K3)

Branch `claude/controlli-l8-20cdbc` (base `test/controlli-audit` = `08f00e7b`). Nessun fix: nessun file di produzione in `src/` toccato.

## Esito
- **Smoke del build**: `npm run smoke:build` verde sull'attuale build (4/4 pagine, 47 s con build); variante `-- --react-dev` verde (55 s). Rosso provato su due casi (sotto).
- **Cicli di import**: `src/utils/importCycles.test.ts` verde con baseline di **5 gruppi di cicli** (sotto); rosso provato su un ciclo nuovo e su un grafo fittizio.

## File
- `scripts/smoke-build.mjs` (nuovo), `package.json` (solo la riga `smoke:build`).
- `src/utils/importCycles.test.ts` (nuovo, 5 test), `src/utils/importCycles.baseline.json` (nuovo).
- `docs/QA-PLAYBOOK.md` (sezione "Smoke del build"), `docs/LEZIONI-AGENTI.md` (una riga), questo report.
- `src/utils/moduleInitOrder.test.ts`: non modificato (resta il test d'ordine d'import dei moduli del parser).

## Come funziona
**Smoke**: `generate-pf2e-data` + `vite build`, `vite preview` su porta libera, Chromium (Playwright, kit `scripts/qa/pw.mjs`), PG seminato `A-guerriero-hardlight-buckler-L6` e lingua IT via `addInitScript`. Per ogni rotta (`/`, `/characters`, `/browse`, `/sheet/<id>`): rosso se `#root` vuoto o testo < 40 caratteri, `pageerror`, `console.error` (salvo `IGNORED_CONSOLE`, oggi solo risorse esterne offline), HTTP ≥ 400 sulla stessa origine, warning React "same key" / "Maximum update depth" / "setState durante il render". Chiude Chromium e termina il preview (`taskkill /T`). Playwright non è nel repo: `QA_PLAYWRIGHT_DIR=<cartella>`.

**Cicli**: scansione di `src/` con il TypeScript del repo (nessuna dipendenza nuova): ogni file passa da `ts.transpileModule` (come fa esbuild: via `import type`, `import { type X }` e import usati solo come tipi, perché il tsconfig non ha `verbatimModuleSyntax`), si leggono import e re-export statici rimasti, componenti fortemente connesse con Tarjan. Non contano `import()` dinamici (lazy). Esclusi test, `src/audit`, `__fixtures__`, `data/pf2e`, `data/generated` e il codice Foundry legacy. Il test è rosso se compare un gruppo non in baseline (ciclo nuovo, o noto che cresce) e anche se un gruppo della baseline sparisce (ratchet: va tolto con `UPDATE_CYCLE_BASELINE=1 npx vitest run src/utils/importCycles.test.ts`).

## Prove del rosso (tutte su modifiche NON committate, ripristinate con `git checkout`/`rm`)
1. **Pagina bianca (TDZ, stessa classe di B263)**: due file di prova `zzProbeA.ts`↔`zzProbeB.ts` che usano il valore dell'altro all'inizializzazione, importati da `main.tsx`. Smoke: ROSSO su tutte e 4 le pagine, `ReferenceError: Cannot access 'J' before initialization` + "pagina bianca: #root con 0 figli", exit code 1. Il test dei cicli è rosso sulla stessa coppia (`utils/zzProbeA.ts` + `utils/zzProbeB.ts`).
2. **Ricostruzione letterale di B263** (spostare `REPEAT_MARKER` in fondo a `pf2eAnnotationParser.ts` e far importare al parser il loader): lo **smoke è rimasto verde** con l'ordine dei chunk di oggi (nessun TDZ a runtime), mentre il test dei cicli è rosso (nuovo gruppo con `pf2eAnnotationParser.ts`, 11 file). Cioè il test dei cicli vede il ciclo prima che il chunking lo trasformi in schermata bianca; lo smoke prende solo quelli che crashano davvero. I due controlli si completano.
3. **Chiave duplicata (B173/B242)**: `{[1, 1].map(k => <i key={k} />)}` nel ritorno di `CharacterListPage`. Il build di produzione resta **verde** (React di produzione non emette il warning); con `-- --react-dev` lo smoke è ROSSO su `/characters`: `Warning: Encountered two children with the same key`, exit 1.

## Cicli di import presenti oggi (baseline, 5 gruppi)
| # | File | Note |
|---|---|---|
| 1 | 10 file: `data/pf2e-loader.ts`, `types/character.ts`, `data/customAncestryLoaded/ClassLoaded/GearLoaded/PackLoaded/SpellsLoaded.ts`, `utils/customGear.ts`, `customMaterials.ts`, `customPack.ts` | **Il più delicato**: contiene il loader dei dati e `types/character.ts` (che ha import di valore, non solo tipi: `getSpells`, `sanitizeCustomEffect`, `generateInstanceId`). È la zona di B263/B176/B297. |
| 2 | 10 file: `activeRules`, `championBlessingSystem`, `championFeatEffects`, `championSanctification`, `classFeatureChoices`, `exemplarEpithets`, `exemplarIkons`, `exemplarSpark`, `exemplarStrikes`, `weaponFamiliarity` (tutti `utils/`) | Campione/Exemplar. |
| 3 | `utils/archetypeDomainFeats.ts` ↔ `utils/featChoiceParsing.ts` | |
| 4 | 11 file: `armorSpecialization`, `barbarianFeatEffects`, `bardComposition`, `classFeatureStrikes`, `fighterStrikeModifiers`, `initiativeSkill`, `investigatorVials`, `optionalRollStore`, `pf2e-math`, `recalcDefenses`, `situationalEffects` | Nucleo dei calcoli d'attacco/difesa. |
| 5 | `utils/fistStrike.ts` ↔ `utils/rangerFeatEffects.ts` | |

La fonte è `importCycles.baseline.json`. Una prima scansione sul solo testo degli import dava 6 gruppi: il sesto (`dedicationAnalyzer`, `featChoices`, `featSkillEffects`) era un falso positivo, perché quegli import sono usati solo come tipi e l'esbuild li elimina; con `ts.transpileModule` i gruppi sono 5.

Nessuno dei cicli oggi manda in crash la build (lo smoke è verde); il ciclo `parser → translations → loader → parser` di B263 non c'è più.

## Warning trovati oggi
- Build di produzione: nessun errore/warning in console sulle 4 pagine.
- `--react-dev`: nessun warning React fatale. Con `NODE_ENV=development` i validatori dei dati (`gameRuleValidator`) scrivono ~100 forme di warning `[proficiency] <Classe>: weapon:… reaches expert at level 5 (usually level 7+)` (livelli 5/6/13/14 per Fighter, Monk, Guardian, Gunslinger, Inventor, Thaumaturge, Exemplar…): sono note non fatali dello smoke; in dev sono la prima coda di B129 (validatore non collegato) e valgono un'occhiata del coordinatore.

## Comandi con durata
| Comando | Durata | Esito |
|---|---|---|
| `npm install` | ~1 min | ok |
| `npx vitest run src/utils/importCycles.test.ts` | ~8 s | 5/5 verdi |
| `npm run smoke:build` (build + 4 pagine) | 47 s | verde |
| `npm run smoke:build -- --react-dev` | 55 s | verde |
| `npm run smoke:build -- --skip-build` | 20 s | verde |

## Non verificato
- Solo viewport desktop 1280×800, lingua IT, un solo PG (Guerriero L6): niente mobile, niente altre rotte (`/builder`, `/browse/<categoria>`, GM), nessuna interazione (i difetti a runtime nei flussi restano al QA).
- `--react-dev` costruisce con `NODE_ENV=development`: stesso chunking, ma minificazione/dead-code diversi dal build reale; per i warning basta, non sostituisce il build di produzione.
- Il test dei cicli esclude `import()` dinamici e `src/audit`; non vede cicli passanti per JSON/glob (`import.meta.glob`) né per `vite.config.ts`.
- Lo smoke non è agganciato a `check:delegato --full` (script npm separato, richiede Playwright esterno): l'aggancio è una scelta del coordinatore.
- Suite completa e lint dell'intero repo non lanciati (spetta al coordinatore sullo stato integrato). Lanciati: `npx tsc -b` (pulito) ed `npx eslint` sul test nuovo (pulito; `scripts/` è ignorato da eslint).

## Da ricontrollare nel browser
Nessuna voce (nessuna modifica a UI).

## Pulizia
Preview terminato e Chromium chiuso (0 processi `chrome.exe`). Cartelle temporanee: `<tmp>/pf2e-smoke-dev`, scratchpad `qa/` con Playwright 1.64.1.
