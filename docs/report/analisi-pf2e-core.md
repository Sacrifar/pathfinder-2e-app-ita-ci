# Analisi del chunk `pf2e-core` e piano per spezzarlo

Branch `lavoro/analisi-pf2e-core` (da `origin/main` @ b010da0c3). Solo analisi: nessuna modifica al codice dell'app. Misure del 2026-11-18, Windows 11, Node 24.12, Vite 6.4.1, build di produzione con la `vite.config.ts` attuale.

## 0. Sintesi

1. `pf2e-core` pesa **23,5 MB** (non 42): 4,44 MB gzip, 3,15 MB brotli. È quasi solo **un modulo**, `src/data/generated/pf2e-data.generated.js` (24,4 MB): un unico `JSON.parse("…")` con tutte le categorie. Il resto (loader, parser, `embedResolver`…) sono ~1 MB.
2. **Oggi la home `/` scarica e analizza tutto**: la chiusura statica dell'entry (entry + `bootstrap`) è **29,4 MB** raw (~4,4 MB brotli), di cui 23,5 MB sono `pf2e-core`. In italiano si aggiungono i chunk delle traduzioni di contenuto (~12 MB raw: `equipment.it` 4,6 + `feats.it` 3,9 + `spells.it` 2,2 + `equipment-combat.it` 1,2), caricati da `main.tsx` prima del bootstrap.
3. Il motivo: il loader (`pf2e-loader.ts`) è importato **staticamente da 179 moduli** del bundle di produzione, e `src/types/character.ts` (importato da ~619 file) lo importa per una sola funzione (`sanitizeCustomGrantedSpells`, riga 2085). Qualunque pagina raggiunge il loader entro 1-3 passi: tagliare gli import uno a uno non funziona.
4. La soluzione che regge è **sul loader**, non sugli import: renderlo sottile (senza il blob dei dati), con i dati caricati da una `loadGameData()` asincrona dietro un gate di rotta (come già si fa per le traduzioni in `main.tsx`). I getter restano sincroni, quindi i 219 file che li chiamano non cambiano.
5. Guadagno stimato (NON misurato, da rimisurare con `bench:avvio -- --confronta`): la chiusura statica della home scende da 29,4 a **~5,9 MB** raw (~4,4 → ~1,3 MB brotli); la home smette di fare `JSON.parse` di 23,7 MB e di compilare un file da 25 MB. La scheda `/sheet` non guadagna (serve tutto): ma con un prefetch a idle dalla home il dato arriva mentre l'utente guarda la home.
6. Piano: 3 lotti principali di 3 punti (preparazione senza cambio di comportamento → gate di rotta → prefetch e traduzioni) più 3 lotti opzionali.

## 1. Cosa contiene `pf2e-core`

`vite.config.ts` righe 120-157 (`manualChunks`): le regole per `/pf2e/spells/`, `/pf2e/feats/`, `/pf2e/equipment/`… (righe 136-153) **non scattano più** per i dati di gioco, perché il generatore (`scripts/generate-pf2e-data.mjs`) ha sostituito i JSON sparsi con un solo modulo. Il modulo `generated/pf2e-data.generated.js` non corrisponde a nessuna regola e finisce nello stesso chunk di chi lo importa per primo, `pf2e-loader` → `pf2e-core` (regola riga 156, `id.includes('pf2e-loader')`). Le regole per categoria sono oggi codice morto per i dati (valgono solo per `class-features`: `pf2e-classes` 1,78 MB).

Chunk `pf2e-core-BEC3Rulj.js`: 23,49 MB raw, 126 moduli, somma `renderedLength` 25,4 MB.

| Modulo | MB (rendered) |
|---|---|
| `src/data/generated/pf2e-data.generated.js` | 24,41 |
| `classSpecializationDescriptionsIt.ts` | 0,15 |
| `utils/embedResolver.ts` | 0,07 |
| `data/pf2e-loader.ts` | 0,05 |
| `classFeatureDescriptionsIt/*` (≈15 file) | ~0,3 in tutto |
| altri (featSupplementRules, pf2eAnnotationParser, customPack, types/character…) | ~0,3 |

Dentro il blob dati (23,7 MB di testo JSON; il file `.js` è 25,6 MB perché è un letterale stringa con `\"` di escape, +8%):

| Categoria | Voci | MB |
|---|---|---|
| `equipment` | 6005 | 9,19 (di cui type `equipment` 3,71; `consumable` 2,37; `weapon` 1,89; armor 0,36) |
| `feats` | 6486 | 7,36 |
| `spells` | 2036 | 3,28 |
| `backgrounds` | 547 | 0,86 |
| `actions` | 592 | 0,64 |
| `heritages` | 357 | 0,35 |
| `effects` | 378 | 0,32 |
| `battleForms` | 74 | 0,30 |
| `classes`, `ancestries`, `conditions`, `auraEffects` | 29/54/43/41 | 0,13 / 0,08 / 0,05 / 0,03 |

Per campo (feats / equipment / spells): `system.description` pesa **48% / 57% / 60%** (11,4 MB su 21,6 MB di item), `system.rules` 13% nei talenti, `system.publication` 5-7%.

Dimensioni compresse dei chunk rilevanti (livello gzip 9, brotli 9):

| Chunk | raw | gzip | brotli |
|---|---|---|---|
| `pf2e-core` | 23,49 | 4,44 | 3,15 |
| `bootstrap` | 2,82 | 0,83 | 0,68 |
| `pf2e-classes` | 1,78 | 0,39 | 0,27 |
| `equipment.it` / `feats.it` / `spells.it` | 4,65 / 3,89 / 2,17 | 1,28 / 1,15 / 0,59 | 0,80 / 0,84 / 0,45 |
| `vendor` + `react-vendor` + `translations` + `class-data` + `index` | 1,34 | ~0,37 | ~0,33 |

Il `JSON.parse` dei 23,7 MB costa 110 ms in Node sul desktop (×4 con CPU 4x del bench mobile, più la compilazione del file da 25 MB).

Altri importatori del blob oltre al loader (vanno tutti passati dallo stesso punto): `effectLibrary.ts`, `utils/embedResolver.ts`, `battleFormMinRank.ts`, `battleForms.ts`, `auraEffects.ts` (le chiavi `effects`, `battleForms`, `auraEffects` stanno nello stesso blob). Anche test e audit lo leggono: `src/audit/loader.fidelity.audit.test.ts` e altri sei file `src/audit/*.test.ts`.

## 2. Chi importa `pf2e-core` all'avvio

Grafo reale del bundle (plugin di analisi temporaneo, vedi appendice), non solo regex sui sorgenti:

- Chunk `index` (entry): 0,01 MB; import statici: `vendor`, `translations`, `react-vendor`. Chiusura = 1,19 MB.
- `main.tsx` importa `loadContentTranslations` e, dopo, fa `import('./bootstrap')` dinamico. **`bootstrap` importa staticamente** `pf2e-core`, `pf2e-classes`, `class-data`, `vendor`, `translations`, `react-vendor`. Le pagine (`HomePage`, `CharacterListPage`, `CharacterSheetPage`, `BrowsePage`, GM…) sono lazy, ma i moduli che importano il loader finiscono nel chunk `bootstrap` per i riferimenti statici dal resto dell'app, e il chunk `bootstrap` carica `pf2e-core` prima di partire.
- Catena più breve da `bootstrap.tsx`: `bootstrap.tsx → App.tsx → components/common/GlobalDiceDisplay.tsx → utils/spellText.ts → data/pf2e-loader.ts`. `App.tsx` importa `GlobalDiceDisplay`, `DiceRollerProvider`, `SessionQueue`, `AuthProvider` e `ResponsiveLayout` in modo statico: 1422 moduli raggiungibili da `bootstrap`, 96 dei quali importano direttamente il loader.
- Anche senza `App.tsx`, le pagine leggere raggiungono il loader in 1-3 passi:
  - `HomePage.tsx → types/index.ts → types/character.ts → pf2e-loader.ts` (`createEmptyCharacter` viene da `types`). Stessa catena per `CharacterListPage`.
  - `ResponsiveLayout.tsx → contexts/AuthContext.tsx → services/gmItemLibraryCloud.ts → utils/gmItemLibrary.ts → types/character.ts → loader`.
  - `BrowsePage.tsx → data/index.ts → loader` (il barrel `src/data/index.ts`); `GMSessionPage → services/gmSessionCharacter.ts → data/index.ts`; `GMMonstersPage → utils/monsterConditionRolls.ts → loader`.
  - Solo `NotFoundPage` non lo raggiunge (39 moduli).
- Nella chiusura della home restano 13 importatori diretti del loader (`types/character.ts`, `customPackLoaded`, `data/index`, `innateSpellSources`, `backgrounds`, `tactics`, `classMetadata`, `formulaEvaluator`, `grantedLore`, `conditionModifiers`, `barbarianRage`, `oracleMystery`, …). Tagliarli uno a uno richiede di toccare logica di molte classi: da evitare.
- Chiamate al loader **a livello di modulo**: la ricerca non ne ha trovate in codice di produzione (solo funzioni lambda: `hardlightBuckler.ts:37` e `__fixtures__/maxState.ts:51` sono pigre). Va riconfermato dal test del lotto 1 (il getter lancia se i dati non sono pronti).
- Chi chiama davvero i getter sulle pagine "leggere" (da verificare nel lotto 2, non misurato a runtime):
  - `CharacterListPage` chiama `migrateCharacter` (che per oggetti personalizzati con incantesimi concessi usa `getSpells()`).
  - `SessionQueue` (montato **fuori** dalle rotte, su ogni pagina) usa `publishSessionCharacter`/`getSessionCharacterStats` quando c'è una sessione GM attiva.
  - `HomePage` importa solo `createEmptyCharacter`, `upsertCharacter`: probabilmente nessuna chiamata.

Il peso residuo della home dopo il taglio del loader (≈5,9 MB raw): `bootstrap` 2,82 (di cui `deitiesData.ts` 464 KB, `i18n/it.ts` 422 KB, `i18n/en.ts` 397 KB, `pets.ts`, `weaponRunes.ts`, `armorRunes.ts`…), `pf2e-classes` 1,78 (883 JSON di `class-features`), `class-data` 0,15, `vendor` 0,78, `react-vendor` 0,17, `translations` 0,23.

## 3. Tempo di avvio oggi (`npm run bench:avvio -- --browser --runs 5`)

Server `vite preview` su loopback (nessuna latenza di rete reale), mediana di 5 corse, la prima scartata. JSON: `bench-out/avvio-2026-11-18T01-49-06.json` (cartella ignorata da git).

| Profilo | Scenario | FCP | pronta | long task |
|---|---|---|---|---|
| desktop 1440x900 | home `/` (nessun PG) | 1596 ms | 1607 ms | 1 (274 ms) |
| desktop | scheda Taren L5 (`/sheet`) | 1572 ms | 2124 ms | 3 (783 ms) |
| desktop | scheda Taren L20 | 1568 ms | 2185 ms | 3 (810 ms) |
| mobile 375x812, CPU 4x | home `/` | 2952 ms | 3053 ms | 6 (1727 ms) |
| mobile CPU 4x | scheda Taren L5 | 2992 ms | 6016 ms | 7 (4519 ms) |
| mobile CPU 4x | scheda Taren L20 | 2972 ms | 6275 ms | 7 (4794 ms) |

Lettura: l'FCP è identico tra home e scheda (1,6 s desktop, 3 s mobile): il costo di avvio è quello del bundle comune (`pf2e-core` incluso), non della pagina. La home mobile ha 1,7 s di long task per una pagina che mostra poco. Il bench Node (stessa corsa): `import loadContentTranslations` 1890 ms a freddo, `getFeats` a freddo 113 ms, `getGear` 40 ms, `getSpells` 18 ms (le cache si costruiscono per categoria al primo uso, quindi la parte lenta ineliminabile è il `JSON.parse` e il parsing del file). Il bench è in inglese: **non misura il caso italiano**, dove la home scarica in più ~12 MB di traduzioni (non misurato).

## 4. Opzioni

| # | Opzione | Guadagno | Rischio | Costo |
|---|---|---|---|---|
| A | **Loader sottile + `loadGameData()` asincrona + gate di rotta** (getter sincroni invariati) | home −80% di JS (29,4 → ~5,9 MB), niente `JSON.parse` da 23,7 MB sulla home; stesso schema già usato per le traduzioni | medio: chiamate ai getter prima del gate (da far fallire a voce alta); test e audit devono impostare i dati | 3 punti di preparazione + gate |
| B | Tagliare gli import statici fino al loader dalle pagine leggere | uguale ad A sulla carta | **alto**: 13 importatori diretti nella sola home, più catene dal layout e da `types/character.ts` (~619 file): inseguire import a uno a uno non converge | alto |
| C | Spezzare il blob per categoria (equipment 9,2 / feats 7,4 / spells 3,3 / resto 3,2 MB) | download in parallelo, `/browse/<cat>` carica solo la sua categoria; `/sheet` non guadagna (serve tutto) | medio: embed `@UUID` (`embedResolver`) leggono più categorie, `battleForms`/`effects` usano chiavi proprie | medio, dopo A |
| D | Ridurre il payload: descrizioni (11,4 MB, 53% degli item) in shard separati caricati al dettaglio, escape da letterale stringa (+8%) | `/sheet` stesso: −40-50% del download | **alto**: 18 moduli leggono `rawDescription`, parte della meccanica è derivata dal testo (es. `SPELL_PERSISTENT_FROM_TEXT`), `description` lazy del loader; regola di progetto «leggere la descrizione» | alto, ultimo |
| E | Prefetch a idle dalla home | la scheda si apre subito dopo la home; la home non aspetta | basso (rispettare `saveData`/connessione lenta) | piccolo |

Scelta: **A + E**, poi C solo se serve, D come studio a parte.

## 5. Rischi comuni (da portare in ogni brief)

- **Test con `isolate: false`** (`vitest.config.ts`): il modulo del loader resta in cache nel worker. `src/testSetup.ts` (che già fa `await loadContentTranslations()`) deve impostare i dati **sincronamente** con un import statico del blob e `setGameData(data)`, idempotente. Stesso per `src/audit/setup.ts`, `scripts/bench/vitest.bench.config.ts` e gli script che usano il loader. Un test che importa il loader senza setup deve lanciare `GameDataNotReadyError`, non restituire `[]`. 432 file di test importano il loader: nessuno deve cambiare.
- **Ordine traduzioni → loader**: le cache del loader «cuociono» `nameIt`/`descriptionIt` alla prima chiamata. `loadGameData()` deve eseguire `loadContentTranslations()` (se la lingua è `it`) **prima** di rendere i dati disponibili. `useLanguage.setLanguage('it')` e il ricarico restano come oggi.
- **Cache PWA** (`vite.config.ts` riga 55): `globIgnores: ['**/pf2e-core-*.js', …]` tiene il chunk fuori dal precache. Il limite `maximumFileSizeToCacheInBytes` è 6 MiB: **un nuovo chunk dati sotto 6 MiB senza il prefisso `pf2e-core-` verrebbe precacheato** (scaricato a ogni installazione del service worker). Chunk dati e shard devono chiamarsi `pf2e-core-<nome>` (es. regola `manualChunks`: `pf2e-data.generated` → `pf2e-core-data`) e va controllato `dist/sw.js` che non li elenchi. Aperto (non verificato): il chunk è «solo rete» e dipende dalla cache HTTP (`immutable` 1 anno su `/assets/**`, `firebase.json`): l'uso offline della scheda al primo avvio senza rete non è stato misurato.
- **Loader sincroni chiamati da molti moduli** (219 diretti + test): l'API non cambia. Rischio = una chiamata prima del gate. Mitigazione: `GameDataNotReadyError` con il nome del getter, test E2E delle rotte, e controllo `grep` a livello modulo.
- **`SessionQueue`** è montato fuori dalle rotte e usa dati di gioco quando c'è una sessione GM: deve fare `await loadGameData()` prima di `publishSessionCharacter` (o stare sotto il gate).
- **Vite `manualChunks`** raggruppa per id: se `pf2e-data.generated` finisce in un chunk con codice che il bootstrap importa staticamente, il caricamento torna statico. Controllo: nell'analisi il chunk dati deve comparire solo in `dynamicImports`.
- **Errata/traduzioni a mano** (`translations.ts`, `errataSystem`) non cambiano: lavorano sui `Loaded*` costruiti dai getter.

## 6. Lotti proposti

Ogni lotto: una sessione, 2-3 punti nella stessa area, in un worktree dedicato (`npm run check:delegato`). Prova attesa sotto ogni punto.

### Lotto 1 — Loader sottile, nessun cambio di comportamento (area `src/data`, test setup, `vite.config.ts`)

1.1 **Punto d'accesso ai dati** `src/data/gameDataStore.ts`: `setGameData(data)`, `isGameDataReady()`, `getGameData()` (lancia `GameDataNotReadyError('<getter>')`). Il loader legge `data.equipment` ecc. **dentro** i getter (oggi sono costanti a livello di modulo, righe 33-41); i cinque altri importatori (`effectLibrary`, `embedResolver`, `battleFormMinRank`, `battleForms`, `auraEffects`) passano dallo store.
   Prova: nuovo test `gameDataStore.test.ts`: prima di `setGameData` `getFeats()` lancia; dopo, `getFeats().length === 6486`, `getSpells().length === 2036`, `getGear().length === 4626` (valori del bench). `loader.fidelity.audit` e i test `pf2e-loader.*` invariati e verdi.
1.2 **`loadGameData()`** (idempotente, promessa condivisa): `await loadContentTranslations()` se la lingua salvata è `it`, poi `import('./generated/pf2e-data.generated.js')` → `setGameData`. `main.tsx` fa `await loadGameData()` prima di `import('./bootstrap')`: **stesso comportamento di oggi**, il blob esce dal chunk statico.
   Prova: avvio in dev e `npm run build` OK; in `dist` il blob è in un chunk proprio, raggiunto solo da `dynamicImports`; `bench:avvio -- --browser` con scheda Taren L5 senza regressione (±5%).
1.3 **Setup dei test e degli audit** impostano i dati in modo sincrono (import statico del blob + `setGameData`, nessun `await`): `src/testSetup.ts`, `src/audit/setup.ts`, `vitest.bench.config`, `vitest.isolated.config`.
   Prova: suite completa (`test:all`) verde con lo stesso numero di test; `npm run audit:effects` invariato. Regola di `manualChunks` `pf2e-data.generated` → `pf2e-core-data` e controllo che `dist/sw.js` non contenga `pf2e-core`.

### Lotto 2 — Gate di rotta (area `App.tsx`, `main.tsx`, `pages`, `SessionQueue`)

2.1 **`GameDataGate`**: toglie l'`await loadGameData()` da `main.tsx` e avvolge `/sheet*`, `/sheet/:id/print`, `/browse*`, `/gm/*`, `/join`, `/characters` (decisione da prendere: la lista chiama `migrateCharacter`; tenerla dentro il gate è la scelta sicura). `/` e `NotFoundPage` restano fuori. Fallback: lo stesso `PageLoader` delle rotte lazy.
   Prova: test del gate (non rende i figli prima della promessa; mostra il fallback; gestisce l'errore con il pulsante «Riprova»); Playwright su 6 percorsi: `/` (nessun errore in console, **nessuna richiesta a `pf2e-core-data`** prima del prefetch), `/characters`, `/sheet/<Taren>`, `/browse/feats`, `/gm/session` (sessione di prova su 5173/5198 loggati), 404.
2.2 **`SessionQueue`** (e ogni altro consumatore fuori rotta, da confermare con l'elenco dei 96 importatori della chiusura di `bootstrap`): `await loadGameData()` prima di usare i getter, solo se c'è una sessione attiva.
   Prova: test con sessione finta: nessuna chiamata ai getter prima della promessa; con sessione attiva i dati arrivano e `publishSessionCharacter` pubblica.
2.3 **Audit di chiamate premature**: test di fumo che monta `App` con `loadGameData` non risolto e naviga `/` e 404: nessun `GameDataNotReadyError`.
   Prova: il test fallisce se si rimette un import di dati nella home; `bench:avvio -- --browser --confronta bench-out/avvio-2026-11-18T01-49-06.json`: home desktop/mobile FCP e long task in calo (atteso: long task mobile home 1727 ms → <700 ms; **stima**).

### Lotto 3 — Prefetch e traduzioni (area `HomePage`, `data/i18n`, `useLanguage`)

3.1 **Prefetch a idle** dalla home: `requestIdleCallback(() => loadGameData())` dopo il primo render, salvo `navigator.connection?.saveData` o `effectiveType` 2g/3g.
   Prova: Playwright: la home mostra il contenuto prima della richiesta a `pf2e-core-data`; aprire `/sheet/<id>` dopo 5 s non mostra il caricamento (gate già risolto).
3.2 **Traduzioni di contenuto fuori da `main.tsx`**: il caricamento `it` resta solo dentro `loadGameData()` (lotto 1.2) e la home italiana non scarica più i ~12 MB di `*.it`.
   Prova: home in `it`: nessuna richiesta a `feats.it-*`/`equipment.it-*`/`spells.it-*` prima del prefetch; la scheda italiana mostra i nomi tradotti; test `useLanguage` e `i18n/index.test.ts` verdi (via `test:isolated`).
3.3 **Misura finale**: aggiungere al bench lo scenario «home in italiano» e rilanciare tutti gli scenari con `--confronta`.
   Prova: tabella prima/dopo nel report del lotto.

### Lotti opzionali (dopo 1-3, ognuno un'analisi o una sessione a sé)

- **Lotto 4 — soffitto della home (≈5,9 MB)**: 4.1 `deitiesData.ts` (464 KB) caricato al bisogno; 4.2 dizionari UI `it.ts`/`en.ts` (820 KB): caricare solo la lingua attiva; 4.3 `pf2e-classes` (1,78 MB, `class-features` JSON) dietro il gate se i consumatori lo permettono. Prova: chiusura statica della home misurata con il plugin; test di traduzione `checkTranslations.js` verde.
- **Lotto 5 — blob per categoria** (opzione C): il generatore emette un modulo per categoria con prefisso `pf2e-core-`; `loadGameData(['spells'])` per `/browse/spells`. Prova: `/browse/<cat>` richiede un solo shard; confronto `loader.fidelity` identico. Dipende dal lotto 1.
- **Lotto 6 — payload** (opzione D): studio misurato prima di qualsiasi codice: quali moduli leggono `rawDescription`, quanta meccanica è derivata dal testo, quanto pesa `publication`/`rules` tolti ai non usati; poi eventuale shard delle descrizioni. Prova: `pf2e-loader.lazyDescription.test` e `loader.fidelity.audit` verdi, bench `/sheet` in calo.

## 7. Misure non fatte

- Tempo reale su rete (il bench usa loopback), tempo del caso italiano, uso offline del chunk «solo rete», effettivo numero di chiamate ai getter sulla home a runtime (la conclusione «la home non ne ha bisogno» viene dall'analisi statica + dal test del lotto 1/2).
- I guadagni dei lotti sono **stime** dall'analisi del grafo e dai pesi dei chunk, da sostituire con i numeri del bench a fine lotto.
- La cifra «~42 MB» del brief non coincide con nessuna misura qui: `pf2e-core` è 23,49 MB; la somma `pf2e-core` + traduzioni italiane (11,9) + `bootstrap` arriva a ~38 MB raw; il file sorgente del blob è 25,6 MB. Se la cifra veniva da un'altra build (dev, o dist vecchio) conviene rimisurarla con il metodo sotto.

## Appendice — metodo di misura (senza toccare il repo)

File temporaneo non committato `vite.analyze.tmp.config.ts` (cancellato a fine analisi): `mergeConfig(config attuale, {build:{outDir:'dist-analyze'}, plugins:[{name:'analyze-chunks', generateBundle(_o, bundle){…}}]})`. Nel hook: per ogni `chunk` salvare `file`, `name`, `code.length`, `imports`, `dynamicImports` e `modules[id].renderedLength`; con `this.getModuleIds()`/`this.getModuleInfo(id)` salvare `importedIds` e `dynamicallyImportedIds` per ricostruire la catena degli import statici (visita in ampiezza da `src/bootstrap.tsx` verso `src/data/pf2e-loader.ts`). Lancio: `ANALYZE_OUT=<file> npx vite build --config vite.analyze.tmp.config.ts`. Dimensioni compresse con `zlib.gzipSync`/`brotliCompressSync` sui file di `dist-analyze/assets/js`. Il bench: `QA_PLAYWRIGHT_DIR=<cartella con node_modules/playwright> npm run bench:avvio -- --browser --runs 5`.

Lezione nuova: docs/lezioni/dev-server-browser.md — `Bash` con `../../..` da un worktree (`.claude/worktrees/<nome>`) è la radice del checkout principale, non dello scratchpad: scrivere log e JSON di analisi con percorso assoluto nello scratchpad.
