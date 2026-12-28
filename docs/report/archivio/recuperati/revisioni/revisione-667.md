# Revisione #667: ciclo tra chunk class-data e pf2e-core (U, claude/fix-ciclo-chunk)

Base 6ca776b15, commit 58ed0abb6. File: `vite.config.ts`, `vite-plugins/chunk-cycles.ts`, `src/utils/chunkCycles.test.ts`, `scripts/test-guardie.mjs`, `docs/report/fix-ciclo-chunk.md`.

**Esito: da correggere, 1 rilievo basso (B1).** Il fix e la guardia sono corretti; il test della foglia ha un buco.

## Punti richiesti

1. **classProgressions è una foglia: sì.** `classProgressions.ts` a 58ed0abb6 non ha nessun `import`/`export … from`, né `require` o `import()`. La regola `/\/classProgressions\.ts(\?.*)?$/` sta dopo `pf2e-loader` e prima di quella di `class-data`, e nessuna regola precedente la intercetta: le regole `/pf2e/...` e `pf2e-data.generated` non corrispondono al suo percorso. `classProgressionsBuilder.ts` resta in `class-data` per via di `includes('classProgressions')`, come dice il report.
   Il test però blocca solo gli import **con apici singoli**: vedi B1.
2. **La guardia vede gli import giusti: sì.**
   - `generateBundle` legge `chunk.imports` di Rollup. Lì ci sono tutti i file importati staticamente dal chunk: import normali, re-export (`export … from`), chunk condivisi e import transitivi sollevati (`hoistTransitiveImports`).
   - Gli import dinamici stanno in `dynamicImports` e restano fuori, com'è giusto.
   - Gli import di file che non sono chunk vengono saltati (`!graph.has(next)`).
   - La visita in profondità trova almeno un arco all'indietro per ogni componente con un ciclo, quindi qualunque ciclo fa fallire la build. `this.error` in `generateBundle` interrompe `vite build`.
   - Il plugin è registrato con `apply: 'build'` e gira con `npm run build`/`deploy`.
3. **Precache PWA: sì.** `class-progressions-<hash>.js` finisce in `assets/js/` (`chunkFileNames`) e corrisponde a `**/*.{js,…}`. Non corrisponde a nessun `globIgnores` (`pf2e-core-data-*`, `*.it-*`, `shard-*`, `creature-index.generated-*`). Pesa circa 15 KB, ben sotto `maximumFileSizeToCacheInBytes`. L'avvio offline resta coperto.
4. **Nessun altro ciclo: non verificato da me.** Non ho lanciato la build (controllo pesante), e la `dist-repro` di U nel suo worktree non c'è più. La garanzia è strutturale: la guardia gira in ogni `vite build`, quindi la build del coordinatore prima del merge/deploy lo conferma o fallisce con il nome del ciclo. Secondo il report di U è verde, con 196 voci di precache.
5. **Il test non dipende da una build: sì.** Legge solo i sorgenti (`readFileSync` su `new URL(…, import.meta.url)`) e prova `findChunkCycles` su grafi finti. Nessun `dist`, nessuno stato tra un file e l'altro, quindi compatibile con `isolate: false`.

## Rilievi

### B1 (bassa): il test della foglia non vede gli import con doppi apici
`chunkCycles.test.ts:14-15` cattura solo `from '…'` e `import '…'` con apici singoli. Nel repo non c'è nessuna regola eslint né prettier sulle virgolette, e il codice dell'app usa anche i doppi apici: per esempio `src/types/character.ts:1-2` (`import { generateInstanceId } from "../utils/equipmentInstance";`).

Scenario: domani qualcuno aggiunge a `classProgressions.ts` un `import { x } from "./pf2e-loader";`. Il test resta verde, il chunk smette di essere una foglia e il ciclo `class-progressions ↔ pf2e-core` lo ferma solo `vite build`, cioè nella CI o al deploy, non in `test:guardie`. Il brief chiedeva proprio che il test lo bloccasse.

Rimedio: accettare tutti e due gli apici, per esempio `from\s+(['"])([^'"]+)\1` e `import\s+(['"])…`. Aggiungere poi al test un caso che faccia vedere la regex rossa su una stringa con doppi apici, così da provare che il controllo morde davvero.

## Note (non bloccanti)
- Il titolo dell'ultimo test, «ignora gli import di file che non sono chunk e i chunk che importano sé stessi non servono (solo cicli veri)», è sgrammaticato e promette un caso, l'auto-import, che il test non prova. Una self-loop (`a.js` che importa `a.js`) verrebbe comunque segnalata come ciclo di un chunk. Basta togliere la seconda metà del titolo.
- `shortName` toglie un hash di 8 caratteri: va bene per Rollup 4. Se cambiasse la lunghezza, peggiorerebbe solo il messaggio, non il rilevamento.

## Comandi eseguiti
- `git fetch origin claude/fix-ciclo-chunk`, `git diff 6ca776b15 58ed0abb6`, `git show 58ed0abb6:<file>` (config, plugin, test, classProgressions.ts, report di U), `git grep` sulle virgolette degli import e sulla config eslint.
- Nessun test, build o tsc lanciato: lettura del codice, senza checkout.

## Da ricontrollare nel browser
- Build di produzione (`npm run build` + `vite preview`): home e scheda di un personaggio senza pagina bianca, console senza `ReferenceError: Cannot access … before initialization`.
- Nella stessa build, DevTools → Application → Cache Storage: il precache contiene `assets/js/class-progressions-*.js`. Poi offline (Network → Offline) e ricarica: la scheda si apre.
